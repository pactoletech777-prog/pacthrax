
DROP VIEW IF EXISTS public.referral_leaderboard;
CREATE VIEW public.referral_leaderboard
WITH (security_invoker = on) AS
SELECT
  p.business_name,
  p.slug,
  COUNT(r.id) FILTER (WHERE r.status IN ('signed_up','rewarded')) AS referrals_count
FROM public.profiles p
LEFT JOIN public.referrals r
  ON r.referrer_id = p.user_id
  AND r.created_at > now() - interval '30 days'
GROUP BY p.user_id, p.business_name, p.slug
HAVING COUNT(r.id) FILTER (WHERE r.status IN ('signed_up','rewarded')) > 0
ORDER BY referrals_count DESC
LIMIT 10;
GRANT SELECT ON public.referral_leaderboard TO anon, authenticated;
