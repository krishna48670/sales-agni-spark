CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  email_lower text := lower(COALESCE(NEW.email, ''));
  is_admin_email boolean := email_lower IN ('jiteshmanwani@gmail.com', 'priyanshi@jiteshmanwani.com');
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    CASE WHEN is_admin_email THEN 'approved'::account_status ELSE 'pending'::account_status END
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'trainee');
  IF is_admin_email THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;