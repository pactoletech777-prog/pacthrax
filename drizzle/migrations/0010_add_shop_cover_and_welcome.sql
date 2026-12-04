ALTER TABLE public.profiles ADD COLUMN cover_url text NOT NULL DEFAULT '', ADD COLUMN welcome_message text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD CONSTRAINT profiles_welcome_message_length CHECK (char_length(welcome_message) <= 200);
CREATE OR REPLACE VIEW public.public_shops AS
SELECT id, user_id, business_name, phone,
CASE WHEN (payment_status = ANY (ARRAY['paid'::text, 'offered'::text])) AND (plan_expires_at IS NULL OR plan_expires_at > now()) THEN whatsapp_number ELSE NULL::text END AS whatsapp_number,
description, logo_url, slug, category, created_at, updated_at, is_premium, premium_until, visibility_boost_until, tiktok_url, instagram_url, facebook_url, facebook_marketplace_url, messenger_url, telegram_url, tiktok_username, tiktok_live_url,
tiktok_is_live AND (payment_status = ANY (ARRAY['paid'::text, 'offered'::text])) AND (plan_expires_at IS NULL OR plan_expires_at > now()) AND (COALESCE(plan, 'pro'::text) = ANY (ARRAY['pro'::text, 'business'::text])) AS tiktok_is_live,
tiktok_live_started_at,
(payment_status = ANY (ARRAY['paid'::text, 'offered'::text])) AND (plan_expires_at IS NULL OR plan_expires_at > now()) AS subscription_active,
cover_url, welcome_message FROM public.profiles;
GRANT SELECT ON public.public_shops TO anon, authenticated;