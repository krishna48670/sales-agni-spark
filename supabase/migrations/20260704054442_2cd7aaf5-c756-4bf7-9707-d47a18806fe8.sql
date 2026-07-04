ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS program_started_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS program_deadline_days int NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS welcome_seen_at timestamptz NULL;