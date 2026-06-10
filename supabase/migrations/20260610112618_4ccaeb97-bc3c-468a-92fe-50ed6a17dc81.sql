ALTER TABLE public.lead_assignments
  ADD COLUMN IF NOT EXISTS called_at timestamptz,
  ADD COLUMN IF NOT EXISTS delta_seconds integer;