CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _role text := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
                         (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'));
BEGIN
  -- Inside SECURITY DEFINER, current_user is the owner: rely on the API caller role instead.
  IF _role IS NULL OR _role NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  -- Legitimate RPCs (submit/redeem) set this flag locally.
  IF current_setting('app.allow_privileged', true) = 'on' THEN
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