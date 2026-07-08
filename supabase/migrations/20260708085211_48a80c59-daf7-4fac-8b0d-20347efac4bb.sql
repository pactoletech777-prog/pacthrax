ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS share_enabled_whatsapp boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS share_enabled_telegram boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS share_enabled_messenger boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS share_enabled_instagram boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS share_enabled_tiktok boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS share_enabled_facebook boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS share_enabled_facebook_marketplace boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS share_message_template text;