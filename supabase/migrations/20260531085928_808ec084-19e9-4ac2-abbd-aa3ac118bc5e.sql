CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  is_owner boolean := lower(COALESCE(NEW.email, '')) = 'jiteshmanwani@gmail.com';
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    CASE WHEN is_owner THEN 'approved'::account_status ELSE 'pending'::account_status END
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'trainee');
  IF is_owner THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;

-- Also promote the user now if they already exist in auth.users
DO $$
DECLARE
  uid uuid;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE lower(email) = 'jiteshmanwani@gmail.com' LIMIT 1;
  IF uid IS NOT NULL THEN
    UPDATE public.profiles SET status = 'approved' WHERE id = uid;
    INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;