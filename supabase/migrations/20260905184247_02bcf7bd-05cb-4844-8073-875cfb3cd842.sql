
DROP FUNCTION IF EXISTS public.submit_shop_payment(text, text, text, integer);
DROP FUNCTION IF EXISTS public.validate_shop_payment(uuid, text, text);
DROP FUNCTION IF EXISTS public.generate_activation_codes(integer, text, integer);

REVOKE ALL ON FUNCTION public.submit_shop_payment(text, text, text, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_shop_payment(text, text, text, integer, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.validate_shop_payment(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_shop_payment(uuid, text, text, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.generate_activation_codes(integer, text, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_activation_codes(integer, text, integer, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.redeem_activation_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated, service_role;
