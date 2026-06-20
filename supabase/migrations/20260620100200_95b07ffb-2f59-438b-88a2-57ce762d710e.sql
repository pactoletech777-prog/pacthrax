
-- 1. Profile additions
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS referral_points integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS premium_until timestamptz,
  ADD COLUMN IF NOT EXISTS visibility_boost_until timestamptz;

CREATE INDEX IF NOT EXISTS idx_profiles_referral_code ON public.profiles(referral_code);

-- 2. Code generator
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
  exists_already boolean;
BEGIN
  LOOP
    code := 'PL-';
    FOR i IN 1..6 LOOP
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    END LOOP;
    SELECT EXISTS(SELECT 1 FROM public.profiles WHERE referral_code = code) INTO exists_already;
    EXIT WHEN NOT exists_already;
  END LOOP;
  RETURN code;
END;
$$;

-- Backfill existing profiles
UPDATE public.profiles SET referral_code = public.generate_referral_code() WHERE referral_code IS NULL;

-- 3. Referrals table
CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  code text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','signed_up','rewarded')),
  clicks integer NOT NULL DEFAULT 0,
  signed_up_at timestamptz,
  rewarded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(referred_id)
);

GRANT SELECT, INSERT, UPDATE ON public.referrals TO authenticated;
GRANT ALL ON public.referrals TO service_role;

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Referrers see their referrals" ON public.referrals
  FOR SELECT TO authenticated USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

CREATE TRIGGER update_referrals_updated_at
  BEFORE UPDATE ON public.referrals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON public.referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON public.referrals(code);

-- 4. Referral rewards history
CREATE TABLE IF NOT EXISTS public.referral_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('premium_days','visibility_boost')),
  amount integer NOT NULL,
  points_spent integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.referral_rewards TO authenticated;
GRANT ALL ON public.referral_rewards TO service_role;

ALTER TABLE public.referral_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see their own rewards" ON public.referral_rewards
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 5. Public click tracker (rate-limited at app layer)
CREATE OR REPLACE FUNCTION public.track_referral_click(_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _referrer uuid;
BEGIN
  SELECT user_id INTO _referrer FROM public.profiles WHERE referral_code = _code LIMIT 1;
  IF _referrer IS NULL THEN
    RETURN;
  END IF;
  INSERT INTO public.referrals (referrer_id, code, clicks)
  VALUES (_referrer, _code, 1)
  ON CONFLICT DO NOTHING;
  UPDATE public.referrals SET clicks = clicks + 1
    WHERE referrer_id = _referrer AND code = _code AND status = 'pending' AND referred_id IS NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_referral_click(text) TO anon, authenticated;

-- 6. Claim reward function
CREATE OR REPLACE FUNCTION public.claim_referral_reward(_kind text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _cost int;
  _amount int;
  _current_points int;
  _new_until timestamptz;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _kind = 'premium_days' THEN
    _cost := 50; _amount := 7;
  ELSIF _kind = 'visibility_boost' THEN
    _cost := 30; _amount := 3;
  ELSE
    RAISE EXCEPTION 'Unknown reward kind';
  END IF;

  SELECT referral_points INTO _current_points FROM public.profiles WHERE user_id = _uid FOR UPDATE;
  IF _current_points IS NULL OR _current_points < _cost THEN
    RAISE EXCEPTION 'Pas assez de points';
  END IF;

  IF _kind = 'premium_days' THEN
    UPDATE public.profiles
      SET referral_points = referral_points - _cost,
          premium_until = GREATEST(COALESCE(premium_until, now()), now()) + (_amount || ' days')::interval,
          is_premium = true
      WHERE user_id = _uid
      RETURNING premium_until INTO _new_until;
  ELSE
    UPDATE public.profiles
      SET referral_points = referral_points - _cost,
          visibility_boost_until = GREATEST(COALESCE(visibility_boost_until, now()), now()) + (_amount || ' days')::interval
      WHERE user_id = _uid
      RETURNING visibility_boost_until INTO _new_until;
  END IF;

  INSERT INTO public.referral_rewards (user_id, kind, amount, points_spent)
  VALUES (_uid, _kind, _amount, _cost);

  RETURN jsonb_build_object('kind', _kind, 'amount', _amount, 'until', _new_until);
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_referral_reward(text) TO authenticated;

-- 7. Award points when referred user signs up (trigger on referrals)
CREATE OR REPLACE FUNCTION public.award_referral_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'signed_up' AND (OLD.status IS DISTINCT FROM 'signed_up') THEN
    UPDATE public.profiles SET referral_points = referral_points + 10 WHERE user_id = NEW.referrer_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_referral_points ON public.referrals;
CREATE TRIGGER trg_award_referral_points
  AFTER UPDATE ON public.referrals
  FOR EACH ROW EXECUTE FUNCTION public.award_referral_points();

-- 8. Update handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _ref_code text;
  _referrer uuid;
BEGIN
  INSERT INTO public.profiles (user_id, phone, referral_code)
  VALUES (NEW.id, COALESCE(NEW.phone, ''), public.generate_referral_code());

  _ref_code := NEW.raw_user_meta_data->>'ref';
  IF _ref_code IS NOT NULL AND _ref_code <> '' THEN
    SELECT user_id INTO _referrer FROM public.profiles WHERE referral_code = _ref_code LIMIT 1;
    IF _referrer IS NOT NULL AND _referrer <> NEW.id THEN
      INSERT INTO public.referrals (referrer_id, referred_id, code, status, signed_up_at)
      VALUES (_referrer, NEW.id, _ref_code, 'signed_up', now())
      ON CONFLICT (referred_id) DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 9. Leaderboard view (public, anonymised-ish: business_name + count)
CREATE OR REPLACE VIEW public.referral_leaderboard AS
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
