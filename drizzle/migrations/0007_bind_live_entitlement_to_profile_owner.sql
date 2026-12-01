CREATE OR REPLACE FUNCTION public.enforce_live_entitlement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE _owner uuid;
BEGIN
  IF TG_OP='UPDATE' THEN _owner := OLD.user_id; ELSE _owner := NEW.user_id; END IF;
  IF NEW.tiktok_is_live AND NOT public.seller_has_pro_entitlement(_owner) THEN
    RAISE EXCEPTION 'Le badge LIVE nécessite une formule Pro ou Business active' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_live_entitlement() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_live_entitlement() TO service_role;