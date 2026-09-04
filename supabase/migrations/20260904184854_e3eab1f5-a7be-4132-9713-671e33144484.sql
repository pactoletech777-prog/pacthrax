
-- 1. Colonnes plan
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS plan text,
  ADD COLUMN IF NOT EXISTS plan_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_plan text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_plan_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_plan_check CHECK (plan IS NULL OR plan IN ('basic','pro','business'));

CREATE INDEX IF NOT EXISTS idx_profiles_plan_expires ON public.profiles (plan_expires_at);

-- 2. Protection anti auto-upgrade
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role', 'supabase_auth_admin') THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  NEW.payment_status := OLD.payment_status;
  NEW.payment_reference := OLD.payment_reference;
  NEW.payment_phone := OLD.payment_phone;
  NEW.payment_operator := OLD.payment_operator;
  NEW.payment_amount := OLD.payment_amount;
  NEW.payment_submitted_at := OLD.payment_submitted_at;
  NEW.payment_validated_at := OLD.payment_validated_at;
  NEW.payment_admin_note := OLD.payment_admin_note;
  NEW.payment_plan := OLD.payment_plan;
  NEW.plan := OLD.plan;
  NEW.plan_expires_at := OLD.plan_expires_at;
  NEW.is_premium := OLD.is_premium;
  NEW.premium_until := OLD.premium_until;
  NEW.referral_points := OLD.referral_points;
  NEW.referral_code := OLD.referral_code;
  NEW.visibility_boost_until := OLD.visibility_boost_until;
  NEW.user_id := OLD.user_id;
  RETURN NEW;
END;
$function$;

-- 3. Durée d'une formule
CREATE OR REPLACE FUNCTION public.plan_duration_days(_plan text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE _plan WHEN 'basic' THEN 7 WHEN 'pro' THEN 30 WHEN 'business' THEN 30 ELSE 30 END;
$$;

-- 4. Formule active de l'utilisateur courant
CREATE OR REPLACE FUNCTION public.current_plan(_user uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN p.payment_status IN ('paid','offered')
      AND (p.plan_expires_at IS NULL OR p.plan_expires_at > now())
    THEN COALESCE(p.plan, 'pro')
    ELSE NULL
  END
  FROM public.profiles p
  WHERE p.user_id = _user;
$$;

REVOKE ALL ON FUNCTION public.current_plan(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_plan(uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.plan_duration_days(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_duration_days(text) TO authenticated, service_role;

-- 5. Tarifs par défaut
INSERT INTO public.app_settings (key, value, updated_at)
VALUES ('shop_plans', jsonb_build_object(
  'basic',    jsonb_build_object('amount', 800,  'days', 7,  'label', 'Basique'),
  'pro',      jsonb_build_object('amount', 2500, 'days', 30, 'label', 'Pro'),
  'business', jsonb_build_object('amount', 3500, 'days', 30, 'label', 'Business'),
  'currency', 'FCFA'
), now())
ON CONFLICT (key) DO NOTHING;

-- 6. Soumission de paiement avec formule
CREATE OR REPLACE FUNCTION public.submit_shop_payment(_reference text, _phone text, _operator text, _amount integer, _plan text DEFAULT 'pro')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _reference IS NULL OR length(trim(_reference)) < 4 THEN
    RAISE EXCEPTION 'Référence invalide';
  END IF;
  IF _operator NOT IN ('mtn','moov','celtiis','autre') THEN
    RAISE EXCEPTION 'Opérateur invalide';
  END IF;
  IF COALESCE(_plan,'pro') NOT IN ('basic','pro','business') THEN
    RAISE EXCEPTION 'Formule invalide';
  END IF;

  UPDATE public.profiles
    SET payment_status = 'submitted',
        payment_reference = trim(_reference),
        payment_phone = _phone,
        payment_operator = _operator,
        payment_amount = _amount,
        payment_plan = COALESCE(_plan,'pro'),
        payment_submitted_at = now(),
        payment_admin_note = NULL
    WHERE user_id = _uid
      AND (payment_status IN ('pending','submitted','rejected')
           OR plan_expires_at IS NULL
           OR plan_expires_at <= now());
END;
$function$;

-- 7. Validation admin avec formule + échéance
CREATE OR REPLACE FUNCTION public.validate_shop_payment(_target_user uuid, _decision text, _note text DEFAULT NULL::text, _plan text DEFAULT NULL::text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _final_plan text;
  _days int;
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Admin only';
  END IF;
  IF _decision NOT IN ('paid','rejected','offered','pending') THEN
    RAISE EXCEPTION 'Décision invalide';
  END IF;
  IF _plan IS NOT NULL AND _plan NOT IN ('basic','pro','business') THEN
    RAISE EXCEPTION 'Formule invalide';
  END IF;

  IF _decision IN ('paid','offered') THEN
    SELECT COALESCE(_plan, payment_plan, plan, 'pro') INTO _final_plan
      FROM public.profiles WHERE user_id = _target_user;
    _days := public.plan_duration_days(_final_plan);

    UPDATE public.profiles
      SET payment_status = _decision,
          payment_admin_note = _note,
          plan = _final_plan,
          plan_expires_at = GREATEST(COALESCE(plan_expires_at, now()), now()) + (_days || ' days')::interval,
          payment_validated_at = now()
      WHERE user_id = _target_user;
  ELSE
    UPDATE public.profiles
      SET payment_status = _decision,
          payment_admin_note = _note
      WHERE user_id = _target_user;
  END IF;
END;
$function$;

-- 8. Codes d'activation par formule
ALTER TABLE public.activation_codes
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'pro';
ALTER TABLE public.activation_codes
  DROP CONSTRAINT IF EXISTS activation_codes_plan_check;
ALTER TABLE public.activation_codes
  ADD CONSTRAINT activation_codes_plan_check CHECK (plan IN ('basic','pro','business'));

CREATE OR REPLACE FUNCTION public.generate_activation_codes(_count integer, _note text DEFAULT NULL::text, _days integer DEFAULT 60, _plan text DEFAULT 'pro')
RETURNS SETOF activation_codes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _alphabet text := '0123456789';
  _code text;
  _i int;
  _j int;
  _exists boolean;
  _row public.activation_codes%ROWTYPE;
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Admin only';
  END IF;
  IF _count IS NULL OR _count < 1 OR _count > 500 THEN
    RAISE EXCEPTION 'Nombre invalide (1 à 500)';
  END IF;
  IF COALESCE(_plan,'pro') NOT IN ('basic','pro','business') THEN
    RAISE EXCEPTION 'Formule invalide';
  END IF;

  FOR _j IN 1.._count LOOP
    LOOP
      _code := '';
      FOR _i IN 1..8 LOOP
        _code := _code || substr(_alphabet, 1 + floor(random() * length(_alphabet))::int, 1);
      END LOOP;
      SELECT EXISTS(SELECT 1 FROM public.activation_codes WHERE code = _code) INTO _exists;
      EXIT WHEN NOT _exists;
    END LOOP;

    INSERT INTO public.activation_codes (code, created_by, note, expires_at, plan)
    VALUES (_code, _uid, _note, now() + (_days || ' days')::interval, COALESCE(_plan,'pro'))
    RETURNING * INTO _row;
    RETURN NEXT _row;
  END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION public.redeem_activation_code(_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _bucket timestamptz;
  _cnt int;
  _clean text;
  _row public.activation_codes%ROWTYPE;
  _active text;
  _days int;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  _bucket := date_trunc('minute', now());
  INSERT INTO public.activation_redeem_rate (user_id, window_start, count)
  VALUES (_uid, _bucket, 1)
  ON CONFLICT (user_id, window_start) DO UPDATE SET count = activation_redeem_rate.count + 1
  RETURNING count INTO _cnt;
  IF _cnt > 5 THEN
    RAISE EXCEPTION 'Trop de tentatives, attends une minute';
  END IF;
  DELETE FROM public.activation_redeem_rate WHERE window_start < now() - interval '10 minutes';

  _clean := upper(regexp_replace(coalesce(_code,''), '[^0-9A-Za-z]', '', 'g'));
  IF length(_clean) < 8 THEN RAISE EXCEPTION 'Code invalide'; END IF;

  SELECT * INTO _row FROM public.activation_codes
    WHERE code = _clean OR qr_token = lower(_clean)
    FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Code inconnu'; END IF;
  IF _row.status = 'used' THEN RAISE EXCEPTION 'Code déjà utilisé'; END IF;
  IF _row.status = 'revoked' THEN RAISE EXCEPTION 'Code révoqué'; END IF;
  IF _row.expires_at < now() THEN RAISE EXCEPTION 'Code expiré'; END IF;

  SELECT public.current_plan(_uid) INTO _active;
  IF _active IS NOT NULL AND _active = _row.plan THEN
    RAISE EXCEPTION 'Boutique déjà activée';
  END IF;

  UPDATE public.activation_codes
    SET status = 'used', used_by = _uid, used_at = now()
    WHERE id = _row.id;

  _days := public.plan_duration_days(_row.plan);

  UPDATE public.profiles
    SET payment_status = 'paid',
        plan = _row.plan,
        plan_expires_at = GREATEST(COALESCE(plan_expires_at, now()), now()) + (_days || ' days')::interval,
        payment_validated_at = now(),
        payment_admin_note = COALESCE(payment_admin_note, '') || ' [code:' || _row.code || ']'
    WHERE user_id = _uid;

  RETURN jsonb_build_object('ok', true, 'code', _row.code, 'plan', _row.plan);
END;
$function$;

-- 9. Bannières publicitaires des vendeurs Business
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS owner_id uuid;
CREATE INDEX IF NOT EXISTS idx_ads_owner ON public.ads (owner_id);

DROP POLICY IF EXISTS "Business owners manage their own ads" ON public.ads;
CREATE POLICY "Business owners manage their own ads"
ON public.ads FOR ALL
TO authenticated
USING (owner_id = auth.uid() AND public.current_plan(auth.uid()) = 'business')
WITH CHECK (owner_id = auth.uid() AND public.current_plan(auth.uid()) = 'business');

-- 10. Retro-compatibilité : les boutiques déjà payées passent en Pro 30 jours
UPDATE public.profiles
  SET plan = COALESCE(plan, 'pro'),
      plan_expires_at = COALESCE(plan_expires_at, now() + interval '30 days')
  WHERE payment_status IN ('paid','offered');
