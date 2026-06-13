ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS tiktok_url text,
  ADD COLUMN IF NOT EXISTS instagram_url text,
  ADD COLUMN IF NOT EXISTS facebook_url text,
  ADD COLUMN IF NOT EXISTS facebook_marketplace_url text,
  ADD COLUMN IF NOT EXISTS messenger_url text,
  ADD COLUMN IF NOT EXISTS telegram_url text;