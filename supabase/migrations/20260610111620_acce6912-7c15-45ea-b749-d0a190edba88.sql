ALTER TABLE public.lead_assignments
  ADD COLUMN IF NOT EXISTS call_connected boolean,
  ADD COLUMN IF NOT EXISTS outcome_notes text,
  ADD COLUMN IF NOT EXISTS outcome_updated_at timestamptz;

DROP POLICY IF EXISTS "Trainees update own assignment outcomes" ON public.lead_assignments;
CREATE POLICY "Trainees update own assignment outcomes"
  ON public.lead_assignments
  FOR UPDATE
  TO authenticated
  USING (assigned_user_id = auth.uid())
  WITH CHECK (assigned_user_id = auth.uid());