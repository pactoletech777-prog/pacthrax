
-- 1) Anti-fraude : dédoublonner par téléphone (empêche 2 comptes différents avec même numéro d'être crédités)
CREATE TABLE IF NOT EXISTS public.referral_phone_guard (
  phone text PRIMARY KEY,
  referrer_id uuid NOT NULL,
  referred_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.referral_phone_guard TO authenticated;
GRANT ALL ON public.referral_phone_guard TO service_role;
ALTER TABLE public.referral_phone_guard ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own guard read" ON public.referral_phone_guard FOR SELECT TO authenticated
  USING (referrer_id = auth.uid());

-- 2) Rate limiting des clics de parrainage (IP -> compteur fenêtre 1 min)
CREATE TABLE IF NOT EXISTS public.referral_click_rate (
  ip inet NOT NULL,
  window_start timestamptz NOT NULL,
  count int NOT NULL DEFAULT 1,
  PRIMARY KEY (ip, window_start)
);
GRANT ALL ON public.referral_click_rate TO service_role;
ALTER TABLE public.referral_click_rate ENABLE ROW LEVEL SECURITY;

-- 3) Track click avec rate limit
CREATE OR REPLACE FUNCTION public.track_referral_click(_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _referrer uuid;
  _ip inet;
  _bucket timestamptz;
  _count int;
BEGIN
  SELECT user_id INTO _referrer FROM public.profiles WHERE referral_code = _code LIMIT 1;
  IF _referrer IS NULL THEN RETURN; END IF;

  -- Rate limit: max 30 clics / IP / minute
  BEGIN
    _ip := inet_client_addr();
    _bucket := date_trunc('minute', now());
    IF _ip IS NOT NULL THEN
      INSERT INTO public.referral_click_rate (ip, window_start, count)
      VALUES (_ip, _bucket, 1)
      ON CONFLICT (ip, window_start) DO UPDATE SET count = referral_click_rate.count + 1
      RETURNING count INTO _count;
      IF _count > 30 THEN RETURN; END IF;
      -- Nettoyage best-effort
      DELETE FROM public.referral_click_rate WHERE window_start < now() - interval '10 minutes';
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  INSERT INTO public.referrals (referrer_id, code, clicks)
  VALUES (_referrer, _code, 1)
  ON CONFLICT DO NOTHING;
  UPDATE public.referrals SET clicks = clicks + 1
    WHERE referrer_id = _referrer AND code = _code AND status = 'pending' AND referred_id IS NULL;
END;
$$;

-- 4) handle_new_user : anti-fraude phone + no self-referral
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _ref_code text;
  _referrer uuid;
  _phone text;
  _existing_guard uuid;
BEGIN
  _phone := COALESCE(NEW.phone, NEW.raw_user_meta_data->>'phone', '');

  INSERT INTO public.profiles (user_id, phone, referral_code)
  VALUES (NEW.id, _phone, public.generate_referral_code());

  _ref_code := NEW.raw_user_meta_data->>'ref';
  IF _ref_code IS NOT NULL AND _ref_code <> '' THEN
    SELECT user_id INTO _referrer FROM public.profiles WHERE referral_code = _ref_code LIMIT 1;

    -- Bloque auto-parrainage
    IF _referrer IS NULL OR _referrer = NEW.id THEN
      RETURN NEW;
    END IF;

    -- Bloque doublon par téléphone
    IF _phone IS NOT NULL AND _phone <> '' THEN
      SELECT referred_id INTO _existing_guard FROM public.referral_phone_guard WHERE phone = _phone;
      IF _existing_guard IS NOT NULL THEN
        RETURN NEW; -- déjà utilisé pour un autre parrainage
      END IF;
      INSERT INTO public.referral_phone_guard (phone, referrer_id, referred_id)
      VALUES (_phone, _referrer, NEW.id)
      ON CONFLICT (phone) DO NOTHING;
    END IF;

    INSERT INTO public.referrals (referrer_id, referred_id, code, status, signed_up_at)
    VALUES (_referrer, NEW.id, _ref_code, 'signed_up', now())
    ON CONFLICT (referred_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- 5) Récompense simplifiée : uniquement 50 pts -> 24h boost visibilité
CREATE OR REPLACE FUNCTION public.claim_referral_reward(_kind text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _uid uuid := auth.uid();
  _cost int := 50;
  _hours int := 24;
  _current_points int;
  _new_until timestamptz;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _kind <> 'visibility_boost' THEN RAISE EXCEPTION 'Unknown reward kind'; END IF;

  SELECT referral_points INTO _current_points FROM public.profiles WHERE user_id = _uid FOR UPDATE;
  IF _current_points IS NULL OR _current_points < _cost THEN
    RAISE EXCEPTION 'Pas assez de points';
  END IF;

  UPDATE public.profiles
    SET referral_points = referral_points - _cost,
        visibility_boost_until = GREATEST(COALESCE(visibility_boost_until, now()), now()) + (_hours || ' hours')::interval
    WHERE user_id = _uid
    RETURNING visibility_boost_until INTO _new_until;

  INSERT INTO public.referral_rewards (user_id, kind, amount, points_spent)
  VALUES (_uid, 'visibility_boost', _hours, _cost);

  RETURN jsonb_build_object('kind', 'visibility_boost', 'hours', _hours, 'until', _new_until);
END;
$$;

-- 6) TikTok Live sur profils
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS tiktok_username text,
  ADD COLUMN IF NOT EXISTS tiktok_live_url text,
  ADD COLUMN IF NOT EXISTS tiktok_is_live boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tiktok_live_started_at timestamptz;

ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
