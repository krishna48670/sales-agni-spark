
-- Allow admin CRUD on leads_pool
CREATE POLICY "admins manage leads_pool insert" ON public.leads_pool FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admins manage leads_pool update" ON public.leads_pool FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "admins manage leads_pool delete" ON public.leads_pool FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

GRANT INSERT, UPDATE, DELETE ON public.leads_pool TO authenticated;

-- lead_assignments table
CREATE TABLE public.lead_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads_pool(id) ON DELETE CASCADE,
  assigned_user_id uuid NOT NULL,
  scheduled_send_at timestamptz NOT NULL,
  sent_at timestamptz,
  status text NOT NULL DEFAULT 'scheduled',
  error text,
  gmail_message_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_assignments_due ON public.lead_assignments (status, scheduled_send_at);
CREATE INDEX idx_lead_assignments_user ON public.lead_assignments (assigned_user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lead_assignments TO authenticated;
GRANT ALL ON public.lead_assignments TO service_role;

ALTER TABLE public.lead_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins manage all assignments" ON public.lead_assignments FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "users view own assignments" ON public.lead_assignments FOR SELECT TO authenticated
  USING (auth.uid() = assigned_user_id);

-- Single-row rotation cursor
CREATE TABLE public.lead_rotation_state (
  id int PRIMARY KEY DEFAULT 1,
  cursor int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lead_rotation_singleton CHECK (id = 1)
);

INSERT INTO public.lead_rotation_state (id, cursor) VALUES (1, 0);

GRANT SELECT, UPDATE ON public.lead_rotation_state TO authenticated;
GRANT ALL ON public.lead_rotation_state TO service_role;

ALTER TABLE public.lead_rotation_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage rotation" ON public.lead_rotation_state FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Schedule cron dispatcher every 5 minutes
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.schedule(
  'dispatch-lead-emails',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://project--341ceb7d-3609-4e8b-8a01-7a5958e18aa7.lovable.app/api/public/hooks/dispatch-lead-emails',
    headers := '{"Content-Type": "application/json", "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5b25uZXFiamxhYmtxcWN5a2t5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAyMDg0MzMsImV4cCI6MjA5NTc4NDQzM30.EKP_koJNByLOr20wK114vbAIC_0xL8ams2EYtkdADKc"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
