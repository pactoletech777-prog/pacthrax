-- 1. Orders: prevent assigning orders to drivers owned by someone else
DROP POLICY IF EXISTS "Sellers can update their own orders" ON public.orders;
CREATE POLICY "Sellers can update their own orders"
ON public.orders FOR UPDATE TO authenticated
USING (auth.uid() = seller_id)
WITH CHECK (
  auth.uid() = seller_id
  AND (
    driver_id IS NULL
    OR EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_id AND d.seller_id = auth.uid())
  )
);

-- 2. Profiles: protect privileged columns from self-service edits
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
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
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.protect_profile_privileged_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged_columns
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- 3. Profiles: stop exposing payment fields publicly
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;

CREATE POLICY "Owners and admins can view profiles"
ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE VIEW public.public_shops
WITH (security_barrier = true) AS
SELECT
  p.id, p.user_id, p.business_name, p.phone, p.whatsapp_number, p.description,
  p.logo_url, p.slug, p.category, p.created_at, p.updated_at,
  p.is_premium, p.premium_until, p.visibility_boost_until,
  p.tiktok_url, p.instagram_url, p.facebook_url, p.facebook_marketplace_url,
  p.messenger_url, p.telegram_url,
  p.tiktok_username, p.tiktok_live_url, p.tiktok_is_live, p.tiktok_live_started_at
FROM public.profiles p;

ALTER VIEW public.public_shops SET (security_invoker = false);
GRANT SELECT ON public.public_shops TO anon, authenticated;

-- 4. app_settings: mobile money accounts only for signed-in users
DROP POLICY IF EXISTS "public read settings" ON public.app_settings;
CREATE POLICY "anon read non sensitive settings"
ON public.app_settings FOR SELECT TO anon
USING (key <> 'momo_accounts');
CREATE POLICY "authenticated read settings"
ON public.app_settings FOR SELECT TO authenticated
USING (true);