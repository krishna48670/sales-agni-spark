CREATE TABLE public.behavioral_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day int NOT NULL DEFAULT 15,
  points_agreed jsonb NOT NULL,
  full_name text NOT NULL,
  signed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, day)
);

GRANT SELECT, INSERT ON public.behavioral_agreements TO authenticated;
GRANT ALL ON public.behavioral_agreements TO service_role;

ALTER TABLE public.behavioral_agreements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own agreement"
  ON public.behavioral_agreements FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own agreement"
  ON public.behavioral_agreements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all agreements"
  ON public.behavioral_agreements FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));