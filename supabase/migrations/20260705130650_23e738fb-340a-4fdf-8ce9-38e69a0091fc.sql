
-- Table des codes d'activation
CREATE TABLE public.activation_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  qr_token text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  status text NOT NULL DEFAULT 'unused',
  used_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '60 days'),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT activation_codes_status_check CHECK (status IN ('unused','used','revoked'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.activation_codes TO authenticated;
GRANT ALL ON public.activation_codes TO service_role;

ALTER TABLE public.activation_codes ENABLE ROW LEVEL SECURITY;

-- Seuls les admins voient / gèrent la table directement
CREATE POLICY "Admins manage activation codes"
  ON public.activation_codes FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_activation_codes_updated_at
  BEFORE UPDATE ON public.activation_codes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX activation_codes_status_idx ON public.activation_codes(status);
CREATE INDEX activation_codes_qr_token_idx ON public.activation_codes(qr_token);

-- Rate limit table pour les tentatives d'échange
CREATE TABLE public.activation_redeem_rate (
  user_id uuid NOT NULL,
  window_start timestamptz NOT NULL,
  count int NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, window_start)
);
GRANT ALL ON public.activation_redeem_rate TO service_role;
ALTER TABLE public.activation_redeem_rate ENABLE ROW LEVEL SECURITY;

-- Fonction: génération de N codes (admin)
CREATE OR REPLACE FUNCTION public.generate_activation_codes(_count int, _note text DEFAULT NULL, _days int DEFAULT 60)
RETURNS SETOF public.activation_codes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  FOR _j IN 1.._count LOOP
    LOOP
      _code := '';
      FOR _i IN 1..8 LOOP
        _code := _code || substr(_alphabet, 1 + floor(random() * length(_alphabet))::int, 1);
      END LOOP;
      SELECT EXISTS(SELECT 1 FROM public.activation_codes WHERE code = _code) INTO _exists;
      EXIT WHEN NOT _exists;
    END LOOP;

    INSERT INTO public.activation_codes (code, created_by, note, expires_at)
    VALUES (_code, _uid, _note, now() + (_days || ' days')::interval)
    RETURNING * INTO _row;
    RETURN NEXT _row;
  END LOOP;
END;
$$;

-- Fonction: révoquer un code
CREATE OR REPLACE FUNCTION public.revoke_activation_code(_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Admin only';
  END IF;
  UPDATE public.activation_codes
    SET status = 'revoked'
    WHERE id = _id AND status = 'unused';
END;
$$;

-- Fonction: échange d'un code par un vendeur -> débloque la boutique
CREATE OR REPLACE FUNCTION public.redeem_activation_code(_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _bucket timestamptz;
  _cnt int;
  _clean text;
  _row public.activation_codes%ROWTYPE;
  _current_status text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  -- Rate limit: 5 tentatives / minute / utilisateur
  _bucket := date_trunc('minute', now());
  INSERT INTO public.activation_redeem_rate (user_id, window_start, count)
  VALUES (_uid, _bucket, 1)
  ON CONFLICT (user_id, window_start) DO UPDATE SET count = activation_redeem_rate.count + 1
  RETURNING count INTO _cnt;
  IF _cnt > 5 THEN
    RAISE EXCEPTION 'Trop de tentatives, attends une minute';
  END IF;
  DELETE FROM public.activation_redeem_rate WHERE window_start < now() - interval '10 minutes';

  -- Nettoyage: accepte "XXXX-XXXX" ou "XXXXXXXX" ou token QR
  _clean := upper(regexp_replace(coalesce(_code,''), '[^0-9A-Za-z]', '', 'g'));
  IF length(_clean) < 8 THEN RAISE EXCEPTION 'Code invalide'; END IF;

  -- Cherche par code (8 chiffres) ou par qr_token
  SELECT * INTO _row FROM public.activation_codes
    WHERE code = _clean OR qr_token = lower(_clean)
    FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Code inconnu'; END IF;
  IF _row.status = 'used' THEN RAISE EXCEPTION 'Code déjà utilisé'; END IF;
  IF _row.status = 'revoked' THEN RAISE EXCEPTION 'Code révoqué'; END IF;
  IF _row.expires_at < now() THEN RAISE EXCEPTION 'Code expiré'; END IF;

  -- Statut boutique déjà payée ?
  SELECT payment_status INTO _current_status FROM public.profiles WHERE user_id = _uid;
  IF _current_status IN ('paid','offered') THEN
    RAISE EXCEPTION 'Boutique déjà activée';
  END IF;

  -- Marque le code utilisé
  UPDATE public.activation_codes
    SET status = 'used', used_by = _uid, used_at = now()
    WHERE id = _row.id;

  -- Débloque la boutique
  UPDATE public.profiles
    SET payment_status = 'paid',
        payment_validated_at = now(),
        payment_admin_note = COALESCE(payment_admin_note, '') || ' [code:' || _row.code || ']'
    WHERE user_id = _uid;

  RETURN jsonb_build_object('ok', true, 'code', _row.code);
END;
$$;
