-- 1) app_settings : masquer les comptes Mobile Money aux non-admins
DROP POLICY IF EXISTS "authenticated read settings" ON public.app_settings;
CREATE POLICY "authenticated read non sensitive settings"
ON public.app_settings FOR SELECT TO authenticated
USING (key <> 'momo_accounts' OR public.has_role(auth.uid(), 'admin'));

-- 2) Vues publiques : exécutées avec les droits du propriétaire, colonnes sûres uniquement
ALTER VIEW public.referral_leaderboard SET (security_invoker = off, security_barrier = true);

-- 3) Moindre privilège : on repart d'une base propre
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Lecture publique (catalogue / vitrine)
GRANT SELECT ON public.products, public.ads, public.banners, public.delivery_zones,
                public.reviews, public.public_shops, public.referral_leaderboard,
                public.app_settings TO anon, authenticated;

-- Écritures publiques strictement encadrées par RLS
GRANT INSERT ON public.orders TO anon, authenticated;
GRANT INSERT ON public.reviews TO anon, authenticated;
GRANT INSERT ON public.error_logs TO anon, authenticated;

-- Vendeurs / admins connectés
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.drivers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_zones TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activation_codes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.app_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT UPDATE, DELETE ON public.reviews TO authenticated;
GRANT SELECT ON public.error_logs TO authenticated;
GRANT SELECT ON public.referrals TO authenticated;
GRANT SELECT ON public.referral_rewards TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

-- service_role conserve l'accès complet (edge functions / administration)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;