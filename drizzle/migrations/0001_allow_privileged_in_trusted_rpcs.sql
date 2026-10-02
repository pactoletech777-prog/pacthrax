CREATE OR REPLACE FUNCTION public.submit_shop_payment(_reference text, _phone text, _operator text, _amount integer, _plan text DEFAULT 'pro'::text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _reference IS NULL OR length(trim(_reference)) < 4 THEN RAISE EXCEPTION 'Référence invalide'; END IF;
  IF _operator NOT IN ('mtn','moov','celtiis','autre') THEN RAISE EXCEPTION 'Opérateur invalide'; END IF;
  IF COALESCE(_plan,'pro') NOT IN ('basic','pro','business') THEN RAISE EXCEPTION 'Formule invalide'; END IF;
  PERFORM set_config('app.allow_privileged', 'on', true);
  UPDATE public.profiles
    SET payment_status = 'submitted', payment_reference = trim(_reference), payment_phone = _phone,
        payment_operator = _operator, payment_amount = _amount, payment_plan = COALESCE(_plan,'pro'),
        payment_submitted_at = now(), payment_admin_note = NULL
    WHERE user_id = _uid
      AND (payment_status IN ('pending','submitted','rejected') OR plan_expires_at IS NULL OR plan_expires_at <= now());
  PERFORM set_config('app.allow_privileged', 'off', true);
END;
$function$;

CREATE OR REPLACE FUNCTION public.redeem_activation_code(_code text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid(); _bucket timestamptz; _cnt int; _clean text;
  _row public.activation_codes%ROWTYPE; _active text; _days int;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  _bucket := date_trunc('minute', now());
  INSERT INTO public.activation_redeem_rate (user_id, window_start, count) VALUES (_uid, _bucket, 1)
  ON CONFLICT (user_id, window_start) DO UPDATE SET count = activation_redeem_rate.count + 1
  RETURNING count INTO _cnt;
  IF _cnt > 5 THEN RAISE EXCEPTION 'Trop de tentatives, attends une minute'; END IF;
  DELETE FROM public.activation_redeem_rate WHERE window_start < now() - interval '10 minutes';
  _clean := upper(regexp_replace(coalesce(_code,''), '[^0-9A-Za-z]', '', 'g'));
  IF length(_clean) < 8 THEN RAISE EXCEPTION 'Code invalide'; END IF;
  SELECT * INTO _row FROM public.activation_codes WHERE code = _clean OR qr_token = lower(_clean) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Code inconnu'; END IF;
  IF _row.status = 'used' THEN RAISE EXCEPTION 'Code déjà utilisé'; END IF;
  IF _row.status = 'revoked' THEN RAISE EXCEPTION 'Code révoqué'; END IF;
  IF _row.expires_at < now() THEN RAISE EXCEPTION 'Code expiré'; END IF;
  SELECT public.current_plan(_uid) INTO _active;
  IF _active IS NOT NULL AND _active = _row.plan THEN RAISE EXCEPTION 'Boutique déjà activée'; END IF;
  UPDATE public.activation_codes SET status = 'used', used_by = _uid, used_at = now() WHERE id = _row.id;
  _days := public.plan_duration_days(_row.plan);
  PERFORM set_config('app.allow_privileged', 'on', true);
  UPDATE public.profiles
    SET payment_status = 'paid', plan = _row.plan,
        plan_expires_at = GREATEST(COALESCE(plan_expires_at, now()), now()) + (_days || ' days')::interval,
        payment_validated_at = now(),
        payment_admin_note = COALESCE(payment_admin_note, '') || ' [code:' || _row.code || ']'
    WHERE user_id = _uid;
  PERFORM set_config('app.allow_privileged', 'off', true);
  RETURN jsonb_build_object('ok', true, 'code', _row.code, 'plan', _row.plan);
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_referral_reward(_kind text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid(); _cost int := 50; _hours int := 24; _current_points int; _new_until timestamptz;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _kind <> 'visibility_boost' THEN RAISE EXCEPTION 'Unknown reward kind'; END IF;
  SELECT referral_points INTO _current_points FROM public.profiles WHERE user_id = _uid FOR UPDATE;
  IF _current_points IS NULL OR _current_points < _cost THEN RAISE EXCEPTION 'Pas assez de points'; END IF;
  PERFORM set_config('app.allow_privileged', 'on', true);
  UPDATE public.profiles
    SET referral_points = referral_points - _cost,
        visibility_boost_until = GREATEST(COALESCE(visibility_boost_until, now()), now()) + (_hours || ' hours')::interval
    WHERE user_id = _uid RETURNING visibility_boost_until INTO _new_until;
  PERFORM set_config('app.allow_privileged', 'off', true);
  INSERT INTO public.referral_rewards (user_id, kind, amount, points_spent) VALUES (_uid, 'visibility_boost', _hours, _cost);
  RETURN jsonb_build_object('kind', 'visibility_boost', 'hours', _hours, 'until', _new_until);
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_referral_points()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'signed_up' AND (OLD.status IS DISTINCT FROM 'signed_up') THEN
    PERFORM set_config('app.allow_privileged', 'on', true);
    UPDATE public.profiles SET referral_points = referral_points + 10 WHERE user_id = NEW.referrer_id;
    PERFORM set_config('app.allow_privileged', 'off', true);
  END IF;
  RETURN NEW;
END;
$function$;