
-- 1. Add 'roles' to quiz_kind enum
ALTER TYPE public.quiz_kind ADD VALUE IF NOT EXISTS 'roles';

-- 2. New table to record the Day 1 four-roles acknowledgement
CREATE TABLE IF NOT EXISTS public.role_acknowledgements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  acknowledged_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.role_acknowledgements TO authenticated;
GRANT ALL ON public.role_acknowledgements TO service_role;

ALTER TABLE public.role_acknowledgements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trainee can view own role acknowledgement"
  ON public.role_acknowledgements FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Trainee can insert own role acknowledgement"
  ON public.role_acknowledgements FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all role acknowledgements"
  ON public.role_acknowledgements FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
