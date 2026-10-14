CREATE TYPE public.payment_tx_status AS ENUM ('PENDING','SUCCESS','FAILED','CANCELLED','EXPIRED','REFUNDED');

-- Catalogue des agrégateurs (aucune clé API ici : les clés vivent dans les secrets serveur)
CREATE TABLE public.payment_providers (
  id text PRIMARY KEY,
  label text NOT NULL,
  countries text[] NOT NULL DEFAULT '{}',
  methods jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_enabled boolean NOT NULL DEFAULT false,
  mode text NOT NULL DEFAULT 'manual' CHECK (mode IN ('manual','sandbox','live')),
  sort_order int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_providers TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.payment_providers TO authenticated;
GRANT ALL ON public.payment_providers TO service_role;
ALTER TABLE public.payment_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read enabled providers" ON public.payment_providers FOR SELECT TO authenticated
  USING (is_enabled OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage providers" ON public.payment_providers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.payment_providers (id,label,countries,methods,is_enabled,mode,sort_order) VALUES
 ('manual_momo','Mobile Money (vérification manuelle)','{BJ}','[{"id":"mtn_momo","type":"mobile_money","label":"MTN Mobile Money","countries":["BJ"]},{"id":"moov_money","type":"mobile_money","label":"Moov Money","countries":["BJ"]},{"id":"celtiis_cash","type":"mobile_money","label":"Celtiis Cash","countries":["BJ"]}]',true,'manual',0),
 ('fedapay','FedaPay','{BJ,CI,SN,TG,BF,NE,ML}','[{"id":"mtn_momo","type":"mobile_money","label":"MTN Mobile Money","countries":["BJ","CI"]},{"id":"moov_money","type":"mobile_money","label":"Moov Money","countries":["BJ","TG","CI"]},{"id":"celtiis_cash","type":"mobile_money","label":"Celtiis Cash","countries":["BJ"]},{"id":"card","type":"card","label":"Carte bancaire","countries":["BJ","CI","SN","TG","BF","NE","ML"]}]',false,'sandbox',1),
 ('kkiapay','KKiaPay','{BJ,CI,SN,TG}','[{"id":"mtn_momo","type":"mobile_money","label":"MTN Mobile Money","countries":["BJ","CI"]},{"id":"moov_money","type":"mobile_money","label":"Moov Money","countries":["BJ","TG"]},{"id":"celtiis_cash","type":"mobile_money","label":"Celtiis Cash","countries":["BJ"]},{"id":"card","type":"card","label":"Carte bancaire","countries":["BJ","CI","SN","TG"]}]',false,'sandbox',2),
 ('cinetpay','CinetPay','{CI,SN,TG,BF,ML,BJ,CM}','[{"id":"mtn_momo","type":"mobile_money","label":"MTN Mobile Money","countries":["CI","BJ","CM"]},{"id":"moov_money","type":"mobile_money","label":"Moov Money","countries":["CI","BJ","TG","BF","ML"]},{"id":"orange_money","type":"mobile_money","label":"Orange Money","countries":["CI","SN","BF","ML","CM"]},{"id":"wave","type":"mobile_money","label":"Wave","countries":["CI","SN"]},{"id":"card","type":"card","label":"Carte bancaire","countries":["CI","SN","TG","BF","ML","BJ","CM"]}]',false,'sandbox',3);

CREATE TABLE public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product text NOT NULL CHECK (product IN ('basic','pro','business')),
  amount integer NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'XOF',
  provider text NOT NULL REFERENCES public.payment_providers(id),
  method text NOT NULL,
  country text NOT NULL,
  reference text,
  payer_phone text,
  status public.payment_tx_status NOT NULL DEFAULT 'PENDING',
  provider_response jsonb,
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  validated_at timestamptz
);
CREATE INDEX idx_payment_tx_user ON public.payment_transactions(user_id, created_at DESC);
CREATE INDEX idx_payment_tx_status ON public.payment_transactions(status);
CREATE UNIQUE INDEX uq_payment_tx_provider_ref ON public.payment_transactions(provider, reference) WHERE reference IS NOT NULL;
GRANT SELECT ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO service_role;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own tx" ON public.payment_transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER update_payment_tx_updated_at BEFORE UPDATE ON public.payment_transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Création d'une transaction : toujours PENDING, montant calculé côté serveur
CREATE OR REPLACE FUNCTION public.create_payment_transaction(_provider text, _method text, _country text, _plan text, _reference text DEFAULT NULL, _phone text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _p public.payment_providers%ROWTYPE; _amount int; _cur text; _id uuid; _op text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _plan NOT IN ('basic','pro','business') THEN RAISE EXCEPTION 'Formule invalide'; END IF;
  SELECT * INTO _p FROM public.payment_providers WHERE id = _provider AND is_enabled;
  IF NOT FOUND THEN RAISE EXCEPTION 'Agrégateur indisponible'; END IF;
  IF NOT (_country = ANY(_p.countries)) THEN RAISE EXCEPTION 'Pays non couvert'; END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_p.methods) m WHERE m->>'id' = _method AND (m->'countries') ? _country) THEN
    RAISE EXCEPTION 'Moyen de paiement indisponible';
  END IF;
  IF _p.mode = 'manual' AND (_reference IS NULL OR length(trim(_reference)) < 4) THEN RAISE EXCEPTION 'Référence invalide'; END IF;
  IF (SELECT count(*) FROM public.payment_transactions WHERE user_id=_uid AND status='PENDING') >= 3 THEN
    RAISE EXCEPTION 'Trop de paiements en attente';
  END IF;
  SELECT COALESCE((value->_plan->>'amount')::int, CASE _plan WHEN 'basic' THEN 800 WHEN 'pro' THEN 2500 ELSE 3500 END)
    INTO _amount FROM public.app_settings WHERE key='shop_plans';
  _amount := COALESCE(_amount, CASE _plan WHEN 'basic' THEN 800 WHEN 'pro' THEN 2500 ELSE 3500 END);
  _cur := 'XOF';
  INSERT INTO public.payment_transactions (user_id,product,amount,currency,provider,method,country,reference,payer_phone)
  VALUES (_uid,_plan,_amount,_cur,_provider,_method,_country,NULLIF(trim(_reference),''),_phone) RETURNING id INTO _id;

  -- Compatibilité avec le suivi existant (statut « à valider », jamais « payé »)
  _op := CASE _method WHEN 'mtn_momo' THEN 'mtn' WHEN 'moov_money' THEN 'moov' WHEN 'celtiis_cash' THEN 'celtiis' ELSE 'autre' END;
  PERFORM set_config('app.allow_privileged','on',true);
  UPDATE public.profiles SET payment_status='submitted', payment_reference=COALESCE(NULLIF(trim(_reference),''), _id::text),
    payment_phone=_phone, payment_operator=_op, payment_amount=_amount, payment_plan=_plan,
    payment_submitted_at=now(), payment_admin_note=NULL
  WHERE user_id=_uid AND (payment_status IN ('pending','submitted','rejected') OR plan_expires_at IS NULL OR plan_expires_at <= now());
  PERFORM set_config('app.allow_privileged','off',true);
  RETURN _id;
END $$;

-- Changement de statut : admin uniquement (les webhooks passent par service_role)
CREATE OR REPLACE FUNCTION public.set_payment_transaction_status(_id uuid, _status public.payment_tx_status, _note text DEFAULT NULL, _provider_response jsonb DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _tx public.payment_transactions%ROWTYPE; _days int; _is_service boolean;
BEGIN
  _is_service := coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','') = 'service_role';
  IF NOT _is_service AND (auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Admin only'; END IF;
  SELECT * INTO _tx FROM public.payment_transactions WHERE id=_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Transaction introuvable'; END IF;
  IF _tx.status = _status THEN RETURN; END IF;
  IF _tx.status IN ('SUCCESS') AND _status <> 'REFUNDED' THEN RAISE EXCEPTION 'Transaction déjà validée'; END IF;
  IF _tx.status IN ('FAILED','CANCELLED','EXPIRED','REFUNDED') THEN RAISE EXCEPTION 'Transaction clôturée'; END IF;
  IF _status = 'REFUNDED' AND _tx.status <> 'SUCCESS' THEN RAISE EXCEPTION 'Seul un paiement réussi peut être remboursé'; END IF;

  UPDATE public.payment_transactions SET status=_status, admin_note=COALESCE(_note,admin_note),
    provider_response=COALESCE(_provider_response,provider_response),
    validated_at = CASE WHEN _status='SUCCESS' THEN now() ELSE validated_at END
  WHERE id=_id;

  PERFORM set_config('app.allow_privileged','on',true);
  IF _status = 'SUCCESS' THEN
    _days := public.plan_duration_days(_tx.product);
    UPDATE public.profiles SET payment_status='paid', plan=_tx.product, payment_amount=_tx.amount,
      plan_expires_at = GREATEST(COALESCE(plan_expires_at, now()), now()) + (_days || ' days')::interval,
      payment_validated_at=now(), payment_admin_note=_note
    WHERE user_id=_tx.user_id;
  ELSIF _status = 'REFUNDED' THEN
    UPDATE public.profiles SET payment_status='rejected', plan_expires_at=now(), payment_admin_note=COALESCE(_note,'Remboursé')
    WHERE user_id=_tx.user_id;
  ELSE
    UPDATE public.profiles SET payment_status='rejected', payment_admin_note=COALESCE(_note,'Paiement '||lower(_status::text))
    WHERE user_id=_tx.user_id AND payment_status='submitted';
  END IF;
  PERFORM set_config('app.allow_privileged','off',true);
END $$;

REVOKE ALL ON FUNCTION public.create_payment_transaction(text,text,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_payment_transaction(text,text,text,text,text,text) TO authenticated;
REVOKE ALL ON FUNCTION public.set_payment_transaction_status(uuid,public.payment_tx_status,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_payment_transaction_status(uuid,public.payment_tx_status,text,jsonb) TO authenticated, service_role;

-- Accès WhatsApp : le numéro n'est exposé publiquement que si l'abonnement est actif
CREATE OR REPLACE VIEW public.public_shops
WITH (security_barrier = true) AS
SELECT
  p.id, p.user_id, p.business_name, p.phone,
  CASE WHEN p.payment_status IN ('paid','offered') AND (p.plan_expires_at IS NULL OR p.plan_expires_at > now())
       THEN p.whatsapp_number ELSE NULL END AS whatsapp_number,
  p.description, p.logo_url, p.slug, p.category, p.created_at, p.updated_at,
  p.is_premium, p.premium_until, p.visibility_boost_until,
  p.tiktok_url, p.instagram_url, p.facebook_url, p.facebook_marketplace_url,
  p.messenger_url, p.telegram_url,
  p.tiktok_username, p.tiktok_live_url, p.tiktok_is_live, p.tiktok_live_started_at,
  (p.payment_status IN ('paid','offered') AND (p.plan_expires_at IS NULL OR p.plan_expires_at > now())) AS subscription_active
FROM public.profiles p;
ALTER VIEW public.public_shops SET (security_invoker = false);
GRANT SELECT ON public.public_shops TO anon, authenticated;