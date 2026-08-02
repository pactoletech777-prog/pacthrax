-- 1. user_roles: restrict policies to authenticated role only (no anon)
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON public.user_roles FROM anon;

-- 2. reviews: fix broken ownership check (shop_id is profiles.id, not auth.uid())
DROP POLICY IF EXISTS "Shop owner can update own shop reviews" ON public.reviews;
DROP POLICY IF EXISTS "Shop owner can delete own shop reviews" ON public.reviews;

CREATE POLICY "Shop owner can update own shop reviews"
  ON public.reviews FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = reviews.shop_id AND pr.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = reviews.shop_id AND pr.user_id = auth.uid()));

CREATE POLICY "Shop owner can delete own shop reviews"
  ON public.reviews FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = reviews.shop_id AND pr.user_id = auth.uid()));

-- 3. Rate-limit tables: explicit deny-all policies documenting SECURITY DEFINER-only access
REVOKE ALL ON public.activation_redeem_rate FROM anon, authenticated;
REVOKE ALL ON public.referral_click_rate FROM anon, authenticated;

DROP POLICY IF EXISTS "No client access to activation_redeem_rate" ON public.activation_redeem_rate;
CREATE POLICY "No client access to activation_redeem_rate"
  ON public.activation_redeem_rate FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "No client access to referral_click_rate" ON public.referral_click_rate;
CREATE POLICY "No client access to referral_click_rate"
  ON public.referral_click_rate FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

COMMENT ON TABLE public.activation_redeem_rate IS 'Internal rate-limit table. Written only by public.redeem_activation_code() (SECURITY DEFINER). No client access.';
COMMENT ON TABLE public.referral_click_rate IS 'Internal rate-limit table. Written only by public.track_referral_click() (SECURITY DEFINER). No client access.';

-- 4. Revoke EXECUTE on SECURITY DEFINER / internal functions not meant to be called from the API
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_driver_id_by_token(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.award_referral_points() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.generate_referral_code() FROM PUBLIC, anon, authenticated;

-- Driver token RPCs must stay callable anonymously (driver dashboard uses an access token link),
-- but signed-in app users never call them directly.
REVOKE ALL ON FUNCTION public.driver_get_profile(text) FROM authenticated;
REVOKE ALL ON FUNCTION public.driver_list_orders(text) FROM authenticated;
REVOKE ALL ON FUNCTION public.driver_update_order_status(text, uuid, text) FROM authenticated;

-- Admin-only RPCs: keep authenticated (they enforce has_role internally), block anon explicitly.
REVOKE ALL ON FUNCTION public.generate_activation_codes(integer, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_activation_code(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.validate_shop_payment(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_shop_payment(text, text, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.redeem_activation_code(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_referral_reward(text) FROM PUBLIC, anon;