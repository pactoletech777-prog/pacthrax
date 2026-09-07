ALTER TABLE public.banners ADD COLUMN IF NOT EXISTS click_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS click_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.track_promo_click(_kind text, _id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF _id IS NULL THEN RETURN; END IF;
  IF _kind = 'banner' THEN
    UPDATE public.banners SET click_count = click_count + 1 WHERE id = _id;
  ELSIF _kind = 'ad' THEN
    UPDATE public.ads SET click_count = click_count + 1 WHERE id = _id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.track_promo_click(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_promo_click(text, uuid) TO anon, authenticated;