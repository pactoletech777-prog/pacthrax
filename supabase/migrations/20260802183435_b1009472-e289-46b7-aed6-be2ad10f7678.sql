
-- 1. Fix mutable search_path
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS text
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
  exists_already boolean;
BEGIN
  LOOP
    code := 'PL-';
    FOR i IN 1..6 LOOP
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    END LOOP;
    SELECT EXISTS(SELECT 1 FROM public.profiles WHERE referral_code = code) INTO exists_already;
    EXIT WHEN NOT exists_already;
  END LOOP;
  RETURN code;
END;
$function$;

-- 2. Drivers: no public read of driver rows (phone + access_token leak)
DROP POLICY IF EXISTS "Anyone can view driver by access_token" ON public.drivers;

-- 3. Orders: remove broad driver policies
DROP POLICY IF EXISTS "Drivers can update their assigned orders" ON public.orders;
DROP POLICY IF EXISTS "Drivers can view their assigned orders" ON public.orders;

-- 4. Orders insert hardening (was WITH CHECK true)
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
CREATE POLICY "Anyone can create orders"
ON public.orders FOR INSERT TO anon, authenticated
WITH CHECK (
  driver_id IS NULL
  AND status = 'pending'
  AND delivery_fee >= 0
  AND length(coalesce(customer_name, '')) <= 120
  AND length(coalesce(customer_phone, '')) <= 30
  AND length(coalesce(delivery_address, '')) <= 500
  AND length(coalesce(delivery_notes, '')) <= 500
  AND EXISTS (
    SELECT 1 FROM public.products p
    WHERE p.id = product_id AND p.seller_id = orders.seller_id
  )
);

-- 5. Reviews insert hardening (was WITH CHECK true)
DROP POLICY IF EXISTS "Anyone can post a review" ON public.reviews;
CREATE POLICY "Anyone can post a review"
ON public.reviews FOR INSERT TO anon, authenticated
WITH CHECK (
  rating BETWEEN 1 AND 5
  AND length(trim(author_name)) BETWEEN 1 AND 80
  AND length(coalesce(comment, '')) <= 1000
  AND EXISTS (
    SELECT 1 FROM public.products p
    JOIN public.profiles pr ON pr.user_id = p.seller_id
    WHERE p.id = product_id AND pr.id = reviews.shop_id
  )
);

-- 6. Rate limit tables: server-side only (explicitly deny client roles)
REVOKE ALL ON public.activation_redeem_rate FROM anon, authenticated;
REVOKE ALL ON public.referral_click_rate FROM anon, authenticated;
GRANT ALL ON public.activation_redeem_rate TO service_role;
GRANT ALL ON public.referral_click_rate TO service_role;

-- 7. Driver token-scoped RPCs
CREATE OR REPLACE FUNCTION public.driver_get_profile(_token text)
RETURNS TABLE (id uuid, name text, status driver_status, zone text, total_deliveries integer)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT d.id, d.name, d.status, d.zone, d.total_deliveries
  FROM public.drivers d
  WHERE d.access_token = _token AND d.is_active = true
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.driver_list_orders(_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _driver uuid;
  _result jsonb;
BEGIN
  IF _token IS NULL OR length(_token) < 16 THEN RETURN '[]'::jsonb; END IF;
  SELECT id INTO _driver FROM public.drivers WHERE access_token = _token AND is_active = true LIMIT 1;
  IF _driver IS NULL THEN RETURN '[]'::jsonb; END IF;

  SELECT coalesce(jsonb_agg(row_to_json(t) ORDER BY t.created_at DESC), '[]'::jsonb)
  INTO _result
  FROM (
    SELECT o.id, o.status, o.customer_name, o.customer_phone, o.delivery_address,
           o.delivery_notes, o.delivery_fee, o.created_at, o.delivered_at, o.driver_id,
           jsonb_build_object('name', p.name, 'price', p.price, 'image_url', p.image_url) AS products
    FROM public.orders o
    JOIN public.products p ON p.id = o.product_id
    WHERE o.driver_id = _driver
  ) t;

  RETURN _result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.driver_update_order_status(_token text, _order_id uuid, _status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _driver uuid;
BEGIN
  IF _status NOT IN ('delivering', 'delivered') THEN
    RAISE EXCEPTION 'Statut invalide';
  END IF;
  SELECT id INTO _driver FROM public.drivers WHERE access_token = _token AND is_active = true LIMIT 1;
  IF _driver IS NULL THEN RAISE EXCEPTION 'Lien invalide'; END IF;

  UPDATE public.orders
    SET status = _status,
        delivered_at = CASE WHEN _status = 'delivered' THEN now() ELSE delivered_at END
    WHERE id = _order_id AND driver_id = _driver;
END;
$function$;

-- 8. Lock down SECURITY DEFINER execution
REVOKE ALL ON FUNCTION public.get_driver_id_by_token(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_referral_reward(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.redeem_activation_code(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_shop_payment(text, text, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.generate_activation_codes(integer, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_activation_code(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.validate_shop_payment(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.generate_referral_code() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.claim_referral_reward(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_shop_payment(text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_activation_codes(integer, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_activation_code(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_shop_payment(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.driver_get_profile(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.driver_list_orders(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.driver_update_order_status(text, uuid, text) TO anon, authenticated;

-- 9. Storage: public buckets should not be listable; scope writes to owner
DROP POLICY IF EXISTS "Product images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Seller logos are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view banner images" ON storage.objects;

DROP POLICY IF EXISTS "Users can update their product images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their product images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their logos" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload logos" ON storage.objects;

CREATE POLICY "Owners upload product images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'product-images' AND owner = auth.uid());

CREATE POLICY "Owners manage their product images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'product-images' AND owner = auth.uid())
WITH CHECK (bucket_id = 'product-images' AND owner = auth.uid());

CREATE POLICY "Owners delete their product images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'product-images' AND owner = auth.uid());

CREATE POLICY "Owners upload logos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'seller-logos' AND owner = auth.uid());

CREATE POLICY "Owners manage their logos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'seller-logos' AND owner = auth.uid())
WITH CHECK (bucket_id = 'seller-logos' AND owner = auth.uid());

CREATE POLICY "Owners delete their logos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'seller-logos' AND owner = auth.uid());
