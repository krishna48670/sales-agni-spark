-- Attach the missing trigger so new signups auto-create profile + role
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Make sure jitesh is approved + admin (idempotent, safe to re-run)
DO $$
DECLARE
  uid uuid;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE lower(email) = 'jiteshmanwani@gmail.com' LIMIT 1;
  IF uid IS NULL THEN RETURN; END IF;

  INSERT INTO public.profiles (id, full_name, email, status)
  VALUES (uid, 'Jitesh Manwani', 'jiteshmanwani@gmail.com', 'approved'::account_status)
  ON CONFLICT (id) DO UPDATE SET status = 'approved'::account_status;

  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = uid AND role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'admin');
  END IF;
END $$;