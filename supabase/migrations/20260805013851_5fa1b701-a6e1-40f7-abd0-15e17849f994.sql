-- 1) Profiles: explicit WITH CHECK + authenticated-only
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 2) Harden the privileged-column trigger: applies to every caller except
--    admins and internal/service (definer) contexts.
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Internal/service contexts (SECURITY DEFINER RPCs, service_role, migrations)
  -- run as postgres/supabase_admin/service_role and are trusted.
  IF current_user IN ('postgres', 'supabase_admin', 'service_role', 'supabase_auth_admin') THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  NEW.payment_status := OLD.payment_status;
  NEW.payment_reference := OLD.payment_reference;
  NEW.payment_phone := OLD.payment_phone;
  NEW.payment_operator := OLD.payment_operator;
  NEW.payment_amount := OLD.payment_amount;
  NEW.payment_submitted_at := OLD.payment_submitted_at;
  NEW.payment_validated_at := OLD.payment_validated_at;
  NEW.payment_admin_note := OLD.payment_admin_note;
  NEW.is_premium := OLD.is_premium;
  NEW.premium_until := OLD.premium_until;
  NEW.referral_points := OLD.referral_points;
  NEW.referral_code := OLD.referral_code;
  NEW.visibility_boost_until := OLD.visibility_boost_until;
  NEW.user_id := OLD.user_id;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged_columns
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- 3) Revoke blanket PUBLIC execute on all public functions, then re-grant
--    narrowly to the roles that actually need each function.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
  END LOOP;
END $$;

-- Driver portal (token-based, unauthenticated by design)
GRANT EXECUTE ON FUNCTION public.driver_get_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.driver_list_orders(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.driver_update_order_status(text, uuid, text) TO anon, authenticated;

-- Referral click tracking on public shop links (unauthenticated visitors)
GRANT EXECUTE ON FUNCTION public.track_referral_click(text) TO anon, authenticated;

-- Role checks used by RLS policies
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated;

-- Signed-in-only business RPCs (each performs its own auth/role checks)
GRANT EXECUTE ON FUNCTION public.claim_referral_reward(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_shop_payment(text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_activation_codes(integer, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_activation_code(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_shop_payment(uuid, text, text) TO authenticated;

-- Internal helper: not callable from the API at all
REVOKE ALL ON FUNCTION public.get_driver_id_by_token(text) FROM PUBLIC, anon, authenticated;

-- 4) Storage policies: explicitly scoped to authenticated owners / admins
DROP POLICY IF EXISTS "Owners upload logos" ON storage.objects;
DROP POLICY IF EXISTS "Owners manage their logos" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete their logos" ON storage.objects;
DROP POLICY IF EXISTS "Owners upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Owners manage their product images" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete their product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload banner images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete banner images" ON storage.objects;

CREATE POLICY "Owners upload logos" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'seller-logos' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Owners manage their logos" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'seller-logos' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'seller-logos' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Owners delete their logos" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'seller-logos' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Owners upload product images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'product-images' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Owners manage their product images" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'product-images' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'product-images' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Owners delete their product images" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'product-images' AND auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Admins can upload banner images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'banners' AND auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete banner images" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'banners' AND auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin'));