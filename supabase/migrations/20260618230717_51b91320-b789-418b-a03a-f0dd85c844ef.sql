CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_phone_hash TEXT,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.reviews TO anon, authenticated;
GRANT UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read reviews"
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY "Anyone can post a review"
  ON public.reviews FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Shop owner can update own shop reviews"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (shop_id = auth.uid())
  WITH CHECK (shop_id = auth.uid());

CREATE POLICY "Shop owner can delete own shop reviews"
  ON public.reviews FOR DELETE
  TO authenticated
  USING (shop_id = auth.uid());

CREATE INDEX reviews_product_id_idx ON public.reviews(product_id);
CREATE INDEX reviews_shop_id_idx ON public.reviews(shop_id);