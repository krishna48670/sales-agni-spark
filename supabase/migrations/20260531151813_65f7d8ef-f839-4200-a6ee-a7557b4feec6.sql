
ALTER TABLE public.quiz_attempts DROP CONSTRAINT IF EXISTS quiz_attempts_user_id_fkey;
ALTER TABLE public.day_progress DROP CONSTRAINT IF EXISTS day_progress_user_id_fkey;
ALTER TABLE public.nyc_responses DROP CONSTRAINT IF EXISTS nyc_responses_user_id_fkey;
ALTER TABLE public.pad_reports DROP CONSTRAINT IF EXISTS pad_reports_user_id_fkey;
ALTER TABLE public.self_reviews DROP CONSTRAINT IF EXISTS self_reviews_user_id_fkey;
ALTER TABLE public.uploads DROP CONSTRAINT IF EXISTS uploads_user_id_fkey;
ALTER TABLE public.lead_drops DROP CONSTRAINT IF EXISTS lead_drops_user_id_fkey;
