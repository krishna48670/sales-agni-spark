
-- 1. Restrict leads_pool SELECT
DROP POLICY IF EXISTS "all view leads pool" ON public.leads_pool;

CREATE POLICY "admins view all leads pool"
ON public.leads_pool FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "users view assigned leads"
ON public.leads_pool FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lead_assignments la
    WHERE la.lead_id = leads_pool.id AND la.assigned_user_id = auth.uid()
  )
);

-- 2. Admin-only writes on user_roles
CREATE POLICY "admins insert user_roles"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins update user_roles"
ON public.user_roles FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins delete user_roles"
ON public.user_roles FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 3. Storage UPDATE/DELETE policies for sap-uploads
CREATE POLICY "users update own sap files"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'sap-uploads' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'sap-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "users delete own sap files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'sap-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "admins update all sap files"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'sap-uploads' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'sap-uploads' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins delete all sap files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'sap-uploads' AND public.has_role(auth.uid(), 'admin'));

-- 4. Move pg_net out of public (drop + recreate in extensions schema)
CREATE SCHEMA IF NOT EXISTS extensions;
DROP EXTENSION IF EXISTS pg_net;
CREATE EXTENSION pg_net WITH SCHEMA extensions;

-- 5. Revoke execute on the new-user trigger function
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
