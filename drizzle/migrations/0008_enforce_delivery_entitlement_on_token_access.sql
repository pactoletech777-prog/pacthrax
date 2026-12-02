CREATE OR REPLACE FUNCTION public.driver_get_profile(_token text)
RETURNS TABLE(id uuid,name text,status public.driver_status,zone text,total_deliveries integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public
AS $$ SELECT d.id,d.name,d.status,d.zone,d.total_deliveries FROM public.drivers d WHERE d.access_token=_token AND d.is_active AND public.seller_has_pro_entitlement(d.seller_id) LIMIT 1; $$;
CREATE OR REPLACE FUNCTION public.get_driver_id_by_token(_token text)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public
AS $$ SELECT d.id FROM public.drivers d WHERE d.access_token=_token AND d.is_active AND public.seller_has_pro_entitlement(d.seller_id) LIMIT 1; $$;
CREATE OR REPLACE FUNCTION public.driver_list_orders(_token text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public
AS $$
DECLARE _driver uuid; _result jsonb;
BEGIN
  IF _token IS NULL OR length(_token)<16 THEN RETURN '[]'::jsonb; END IF;
  SELECT d.id INTO _driver FROM public.drivers d WHERE d.access_token=_token AND d.is_active AND public.seller_has_pro_entitlement(d.seller_id) LIMIT 1;
  IF _driver IS NULL THEN RETURN '[]'::jsonb; END IF;
  SELECT coalesce(jsonb_agg(row_to_json(t) ORDER BY t.created_at DESC),'[]'::jsonb) INTO _result FROM (
    SELECT o.id,o.status,o.customer_name,o.customer_phone,o.delivery_address,o.delivery_notes,o.delivery_fee,o.created_at,o.delivered_at,o.driver_id,
      jsonb_build_object('name',p.name,'price',p.price,'image_url',p.image_url) AS products
    FROM public.orders o JOIN public.products p ON p.id=o.product_id WHERE o.driver_id=_driver
  ) t;
  RETURN _result;
END $$;
CREATE OR REPLACE FUNCTION public.driver_update_order_status(_token text,_order_id uuid,_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE _driver uuid;
BEGIN
  IF _status NOT IN ('delivering','delivered') THEN RAISE EXCEPTION 'Statut invalide'; END IF;
  SELECT d.id INTO _driver FROM public.drivers d WHERE d.access_token=_token AND d.is_active AND public.seller_has_pro_entitlement(d.seller_id) LIMIT 1;
  IF _driver IS NULL THEN RAISE EXCEPTION 'Lien invalide'; END IF;
  UPDATE public.orders SET status=_status,delivered_at=CASE WHEN _status='delivered' THEN now() ELSE delivered_at END WHERE id=_order_id AND driver_id=_driver;
END $$;