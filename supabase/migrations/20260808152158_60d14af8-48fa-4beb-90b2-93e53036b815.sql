ALTER TABLE public.banners
  ADD COLUMN IF NOT EXISTS starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz;

ALTER TABLE public.ads
  ADD COLUMN IF NOT EXISTS starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz;

CREATE INDEX IF NOT EXISTS banners_schedule_idx ON public.banners (is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS ads_schedule_idx ON public.ads (is_active, starts_at, ends_at);