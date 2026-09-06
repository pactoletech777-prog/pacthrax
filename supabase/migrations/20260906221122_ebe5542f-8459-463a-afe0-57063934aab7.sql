-- 1) current_plan no longer needs elevated privileges (only reads the caller's own profile)
ALTER FUNCTION public.current_plan(uuid) SECURITY INVOKER;

-- 2) Split ads visibility so visitors never need the admin-role helper
DROP POLICY IF EXISTS "Anyone can view active ads" ON public.ads;
CREATE POLICY "Anyone can view active ads"
  ON public.ads FOR SELECT
  TO anon, authenticated
  USING (is_active = true);
CREATE POLICY "Admins can view all ads"
  ON public.ads FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 3) Remove anonymous execute on the privileged role helper
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM anon;