CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _caller uuid := auth.uid(); _request_role text := COALESCE(NULLIF(current_setting('request.jwt.claim.role',true),''), NULLIF(current_setting('request.jwt.claims',true),'')::jsonb->>'role');
BEGIN
  IF _caller IS NULL AND _request_role IN ('anon','authenticated') THEN RETURN false; END IF;
  IF _caller IS NOT NULL AND _user_id IS DISTINCT FROM _caller
    AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_caller AND role='admin') THEN RETURN false; END IF;
  RETURN EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role);
END $$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.seller_has_pro_entitlement(_seller uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS(SELECT 1 FROM public.profiles WHERE user_id=_seller AND payment_status IN ('paid','offered') AND (plan_expires_at IS NULL OR plan_expires_at > now()) AND COALESCE(plan,'pro') IN ('pro','business')); $$;
REVOKE ALL ON FUNCTION public.seller_has_pro_entitlement(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.seller_has_pro_entitlement(uuid) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.enforce_product_entitlement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _plan text;
BEGIN
  IF TG_OP='UPDATE' AND NEW.seller_id IS NOT DISTINCT FROM OLD.seller_id THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.seller_id::text, 0));
  SELECT CASE WHEN payment_status IN ('paid','offered') AND (plan_expires_at IS NULL OR plan_expires_at > now()) THEN COALESCE(plan,'pro') END INTO _plan FROM public.profiles WHERE user_id=NEW.seller_id;
  IF _plan IS NULL THEN RAISE EXCEPTION 'Une formule active est requise pour ajouter des produits' USING ERRCODE='42501'; END IF;
  IF _plan='basic' AND (SELECT count(*) FROM public.products WHERE seller_id=NEW.seller_id AND id IS DISTINCT FROM NEW.id) >= 10 THEN
    RAISE EXCEPTION 'La formule Basique est limitée à 10 produits' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_product_entitlement() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_product_entitlement() TO service_role;
CREATE TRIGGER enforce_product_entitlement BEFORE INSERT OR UPDATE OF seller_id ON public.products FOR EACH ROW EXECUTE FUNCTION public.enforce_product_entitlement();

CREATE OR REPLACE FUNCTION public.enforce_live_entitlement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.tiktok_is_live AND NOT public.seller_has_pro_entitlement(NEW.user_id) THEN
    RAISE EXCEPTION 'Le badge LIVE nécessite une formule Pro ou Business active' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_live_entitlement() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_live_entitlement() TO service_role;
CREATE TRIGGER enforce_live_entitlement BEFORE INSERT OR UPDATE OF tiktok_is_live,tiktok_live_started_at ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.enforce_live_entitlement();

CREATE OR REPLACE VIEW public.public_shops AS
SELECT id,user_id,business_name,phone,
CASE WHEN payment_status IN ('paid','offered') AND (plan_expires_at IS NULL OR plan_expires_at > now()) THEN whatsapp_number ELSE NULL::text END AS whatsapp_number,
description,logo_url,slug,category,created_at,updated_at,is_premium,premium_until,visibility_boost_until,tiktok_url,instagram_url,facebook_url,facebook_marketplace_url,messenger_url,telegram_url,tiktok_username,tiktok_live_url,
(tiktok_is_live AND payment_status IN ('paid','offered') AND (plan_expires_at IS NULL OR plan_expires_at > now()) AND COALESCE(plan,'pro') IN ('pro','business')) AS tiktok_is_live,
tiktok_live_started_at,
(payment_status IN ('paid','offered') AND (plan_expires_at IS NULL OR plan_expires_at > now())) AS subscription_active
FROM public.profiles;
GRANT SELECT ON public.public_shops TO anon,authenticated,service_role;

DROP POLICY "Products are viewable by everyone" ON public.products;
CREATE POLICY "Published products of active shops" ON public.products FOR SELECT TO anon,authenticated
USING (is_active AND EXISTS(SELECT 1 FROM public.public_shops s WHERE s.user_id=products.seller_id AND s.subscription_active));
CREATE POLICY "Owners and admins view their catalogue" ON public.products FOR SELECT TO authenticated
USING (seller_id=auth.uid() OR public.has_role(auth.uid(),'admin'));

ALTER POLICY "Sellers can view their own drivers" ON public.drivers TO authenticated USING (seller_id=auth.uid() AND public.current_plan(auth.uid()) IN ('pro','business'));
ALTER POLICY "Sellers can insert their own drivers" ON public.drivers TO authenticated WITH CHECK (seller_id=auth.uid() AND public.current_plan(auth.uid()) IN ('pro','business'));
ALTER POLICY "Sellers can update their own drivers" ON public.drivers TO authenticated USING (seller_id=auth.uid() AND public.current_plan(auth.uid()) IN ('pro','business')) WITH CHECK (seller_id=auth.uid() AND public.current_plan(auth.uid()) IN ('pro','business'));
ALTER POLICY "Sellers can delete their own drivers" ON public.drivers TO authenticated USING (seller_id=auth.uid() AND public.current_plan(auth.uid()) IN ('pro','business'));
ALTER POLICY "Admins can view all drivers" ON public.drivers TO authenticated USING (public.has_role(auth.uid(),'admin'));
ALTER POLICY "Sellers can manage their own zones" ON public.delivery_zones TO authenticated USING (seller_id=auth.uid() AND public.current_plan(auth.uid()) IN ('pro','business')) WITH CHECK (seller_id=auth.uid() AND public.current_plan(auth.uid()) IN ('pro','business'));
ALTER POLICY "Anyone can view active zones" ON public.delivery_zones TO anon,authenticated USING (is_active AND public.seller_has_pro_entitlement(seller_id));