ALTER TABLE public.leads_pool
  ADD COLUMN IF NOT EXISTS lead_date text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS lead_time text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS lead_email text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS turnover text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS lead_submitted_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_leads_pool_submitted_at ON public.leads_pool (lead_submitted_at DESC NULLS LAST);