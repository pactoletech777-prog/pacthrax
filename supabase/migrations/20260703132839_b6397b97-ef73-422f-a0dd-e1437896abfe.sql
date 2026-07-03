
-- 1) Colonnes de paiement sur profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_reference text,
  ADD COLUMN IF NOT EXISTS payment_phone text,
  ADD COLUMN IF NOT EXISTS payment_operator text,
  ADD COLUMN IF NOT EXISTS payment_amount int,
  ADD COLUMN IF NOT EXISTS payment_submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_validated_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_admin_note text;

-- Contrainte de valeurs
DO $$ BEGIN
  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_payment_status_check
    CHECK (payment_status IN ('pending','submitted','paid','rejected','offered'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2) Table app_settings
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.app_settings TO anon, authenticated;
GRANT ALL ON public.app_settings TO service_role;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read settings" ON public.app_settings;
CREATE POLICY "public read settings" ON public.app_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "admin write settings" ON public.app_settings;
CREATE POLICY "admin write settings" ON public.app_settings FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Valeurs par défaut
INSERT INTO public.app_settings (key, value) VALUES
  ('shop_activation_fee', '{"amount": 2000, "currency": "FCFA", "enabled": true}'::jsonb),
  ('momo_accounts', '{"mtn": "", "moov": "", "celtiis": "", "instructions": "Envoie le montant exact au numéro ci-dessus, puis colle la référence de transaction que tu reçois par SMS."}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 3) Fonction : soumettre un paiement
CREATE OR REPLACE FUNCTION public.submit_shop_payment(
  _reference text,
  _phone text,
  _operator text,
  _amount int
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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

  UPDATE public.profiles
    SET payment_status = 'submitted',
        payment_reference = trim(_reference),
        payment_phone = _phone,
        payment_operator = _operator,
        payment_amount = _amount,
        payment_submitted_at = now(),
        payment_admin_note = NULL
    WHERE user_id = _uid
      AND payment_status IN ('pending','submitted','rejected');
END;
$$;

-- 4) Fonction : valider/rejeter (admin)
CREATE OR REPLACE FUNCTION public.validate_shop_payment(
  _target_user uuid,
  _decision text,
  _note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Admin only';
  END IF;
  IF _decision NOT IN ('paid','rejected','offered','pending') THEN
    RAISE EXCEPTION 'Décision invalide';
  END IF;

  UPDATE public.profiles
    SET payment_status = _decision,
        payment_admin_note = _note,
        payment_validated_at = CASE WHEN _decision IN ('paid','offered') THEN now() ELSE payment_validated_at END
    WHERE user_id = _target_user;
END;
$$;

-- 5) handle_new_user : marquer pending par défaut (colonne déjà default 'pending', rien à changer)
-- Les anciens profils déjà créés restent 'pending' → si tu veux les grand-fatherer :
-- UPDATE public.profiles SET payment_status = 'offered' WHERE created_at < now() - interval '1 minute';
-- (à décider par l'admin plus tard)
