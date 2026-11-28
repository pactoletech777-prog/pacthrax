DROP POLICY IF EXISTS "Public can read reviews" ON public.reviews;

REVOKE SELECT ON public.reviews FROM anon, authenticated;
GRANT SELECT (id, product_id, shop_id, author_name, rating, comment, created_at)
  ON public.reviews TO anon, authenticated;

CREATE POLICY "Public can read reviews of active products"
  ON public.reviews
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = reviews.product_id
        AND p.is_active = true
    )
  );

CREATE POLICY "Shop owners and admins can read own shop reviews"
  ON public.reviews
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles pr
      WHERE pr.id = reviews.shop_id
        AND pr.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );