CREATE OR REPLACE FUNCTION public.generate_activation_codes(_count integer, _note text DEFAULT NULL::text, _days integer DEFAULT 60, _plan text DEFAULT 'pro'::text)
RETURNS SETOF public.activation_codes LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid(); _code text; _j integer; _row public.activation_codes%ROWTYPE;
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  IF _count IS NULL OR _count < 1 OR _count > 500 THEN RAISE EXCEPTION 'Nombre invalide (1 à 500)'; END IF;
  IF COALESCE(_plan,'pro') NOT IN ('basic','pro','business') THEN RAISE EXCEPTION 'Formule invalide'; END IF;
  IF _days IS NULL OR _days < 1 OR _days > 365 THEN RAISE EXCEPTION 'Validité invalide'; END IF;
  FOR _j IN 1.._count LOOP
    LOOP
      _code := upper(encode(extensions.gen_random_bytes(12), 'hex'));
      INSERT INTO public.activation_codes(code, created_by, note, expires_at, plan)
      VALUES (_code, _uid, _note, now() + make_interval(days => _days), COALESCE(_plan,'pro'))
      ON CONFLICT (code) DO NOTHING RETURNING * INTO _row;
      EXIT WHEN FOUND;
    END LOOP;
    RETURN NEXT _row;
  END LOOP;
END;
$function$;
REVOKE ALL ON FUNCTION public.generate_activation_codes(integer,text,integer,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_activation_codes(integer,text,integer,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.redeem_activation_code(_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid(); _bucket timestamptz; _cnt integer; _clean text;
  _row public.activation_codes%ROWTYPE; _active text; _days integer;
BEGIN
  IF _uid IS NULL THEN RETURN jsonb_build_object('ok',false,'error','Not authenticated'); END IF;
  _bucket := date_trunc('minute', now());
  INSERT INTO public.activation_redeem_rate(user_id,window_start,count) VALUES (_uid,_bucket,1)
  ON CONFLICT (user_id,window_start) DO UPDATE
  SET count = LEAST(activation_redeem_rate.count + 1, 6) RETURNING count INTO _cnt;
  IF _cnt > 5 THEN RETURN jsonb_build_object('ok',false,'error','Trop de tentatives, attends une minute'); END IF;
  DELETE FROM public.activation_redeem_rate WHERE window_start < now() - interval '10 minutes';
  _clean := upper(regexp_replace(coalesce(_code,''), '[[:space:]-]', '', 'g'));
  IF _clean !~ '^(\d{8}|[0-9A-F]{24}|[0-9A-F]{32})$' THEN
    RETURN jsonb_build_object('ok',false,'error','Code invalide');
  END IF;
  SELECT * INTO _row FROM public.activation_codes
  WHERE code = _clean OR qr_token = lower(_clean) FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','Code inconnu'); END IF;
  IF _row.status = 'used' THEN RETURN jsonb_build_object('ok',false,'error','Code déjà utilisé'); END IF;
  IF _row.status = 'revoked' THEN RETURN jsonb_build_object('ok',false,'error','Code révoqué'); END IF;
  IF _row.expires_at < now() THEN RETURN jsonb_build_object('ok',false,'error','Code expiré'); END IF;
  SELECT public.current_plan(_uid) INTO _active;
  IF _active IS NOT NULL AND _active = _row.plan THEN RETURN jsonb_build_object('ok',false,'error','Boutique déjà activée'); END IF;
  -- Expected failures return normally, committing the counter. The nested block
  -- rolls back activation writes on unexpected failure without losing the attempt.
  BEGIN
    UPDATE public.activation_codes SET status='used',used_by=_uid,used_at=now() WHERE id=_row.id;
    _days := public.plan_duration_days(_row.plan);
    PERFORM set_config('app.allow_privileged','on',true);
    UPDATE public.profiles SET payment_status='paid',plan=_row.plan,
      plan_expires_at=GREATEST(COALESCE(plan_expires_at,now()),now()) + make_interval(days => _days),
      payment_validated_at=now(),
      payment_admin_note=COALESCE(payment_admin_note,'') || ' [code:' || _row.code || ']'
    WHERE user_id=_uid;
    IF NOT FOUND THEN RAISE EXCEPTION 'Profil introuvable'; END IF;
    PERFORM set_config('app.allow_privileged','off',true);
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('ok',false,'error','Activation impossible, contacte le support');
  END;
  RETURN jsonb_build_object('ok',true,'code',_row.code,'plan',_row.plan);
END;
$function$;
REVOKE ALL ON FUNCTION public.redeem_activation_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated, service_role;