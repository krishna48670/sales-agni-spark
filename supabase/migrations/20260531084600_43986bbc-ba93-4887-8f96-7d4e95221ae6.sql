
-- ============== ENUMS ==============
CREATE TYPE public.app_role AS ENUM ('admin', 'trainee');
CREATE TYPE public.account_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.day_status AS ENUM ('locked', 'unlocked', 'completed');
CREATE TYPE public.quiz_kind AS ENUM ('kb', 'sip', 'lgs', 'topic', 'ppm', 'objection', 'nyc');
CREATE TYPE public.upload_kind AS ENUM ('script_10sec', 'call_recording', 'proof_screenshot', 'presentation');

-- ============== PROFILES ==============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  status public.account_status NOT NULL DEFAULT 'pending',
  working_hours_start INT NOT NULL DEFAULT 10,
  working_hours_end INT NOT NULL DEFAULT 19,
  reporting_manager_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============== USER ROLES ==============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_approved(_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND status = 'approved')
$$;

-- Auto-create profile + trainee role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'trainee');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Profile RLS
CREATE POLICY "users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "admins view all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update all profiles" ON public.profiles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- user_roles RLS
CREATE POLICY "users view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== DAYS ==============
CREATE TABLE public.days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_number INT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  content_md TEXT NOT NULL DEFAULT '',
  resource_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  quiz_kind public.quiz_kind,
  requires_upload BOOLEAN NOT NULL DEFAULT false,
  requires_nyc BOOLEAN NOT NULL DEFAULT false,
  requires_self_review BOOLEAN NOT NULL DEFAULT false,
  requires_presentation BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.days TO authenticated;
GRANT ALL ON public.days TO service_role;
ALTER TABLE public.days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all authenticated view days" ON public.days FOR SELECT TO authenticated USING (true);

-- ============== DAY PROGRESS ==============
CREATE TABLE public.day_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  day_id UUID REFERENCES public.days(id) ON DELETE CASCADE NOT NULL,
  status public.day_status NOT NULL DEFAULT 'unlocked',
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  UNIQUE (user_id, day_id)
);
GRANT SELECT, INSERT, UPDATE ON public.day_progress TO authenticated;
GRANT ALL ON public.day_progress TO service_role;
ALTER TABLE public.day_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own progress" ON public.day_progress FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view all progress" ON public.day_progress FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== QUIZ ATTEMPTS ==============
CREATE TABLE public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  day_id UUID REFERENCES public.days(id) ON DELETE SET NULL,
  kind public.quiz_kind NOT NULL,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_score INT,
  ai_feedback JSONB,
  ai_summary TEXT,
  status TEXT NOT NULL DEFAULT 'in_progress',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  graded_at TIMESTAMPTZ
);
GRANT SELECT, INSERT, UPDATE ON public.quiz_attempts TO authenticated;
GRANT ALL ON public.quiz_attempts TO service_role;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own attempts" ON public.quiz_attempts FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view all attempts" ON public.quiz_attempts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== PROSPECT PROFILES (NYC research) ==============
CREATE TABLE public.prospect_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  business TEXT NOT NULL,
  customers TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.prospect_profiles TO authenticated;
GRANT ALL ON public.prospect_profiles TO service_role;
ALTER TABLE public.prospect_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all view prospect profiles" ON public.prospect_profiles FOR SELECT TO authenticated USING (true);

CREATE TABLE public.nyc_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  prospect_id UUID REFERENCES public.prospect_profiles(id) ON DELETE CASCADE NOT NULL,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_score INT,
  ai_feedback JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, prospect_id)
);
GRANT SELECT, INSERT, UPDATE ON public.nyc_responses TO authenticated;
GRANT ALL ON public.nyc_responses TO service_role;
ALTER TABLE public.nyc_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own nyc" ON public.nyc_responses FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view nyc" ON public.nyc_responses FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== UPLOADS (audio + screenshots + ppt) ==============
CREATE TABLE public.uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  day_id UUID REFERENCES public.days(id) ON DELETE SET NULL,
  kind public.upload_kind NOT NULL,
  file_path TEXT NOT NULL,
  file_url TEXT,
  transcript TEXT,
  ai_score INT,
  ai_feedback TEXT,
  notes TEXT,
  related_lead_drop_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.uploads TO authenticated;
GRANT ALL ON public.uploads TO service_role;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own uploads" ON public.uploads FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view uploads" ON public.uploads FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== LEADS POOL ==============
CREATE TABLE public.leads_pool (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  business TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'Website',
  notes TEXT DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.leads_pool TO authenticated;
GRANT ALL ON public.leads_pool TO service_role;
ALTER TABLE public.leads_pool ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all view leads pool" ON public.leads_pool FOR SELECT TO authenticated USING (true);

-- ============== LEAD DROPS (game events) ==============
CREATE TABLE public.lead_drops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  lead_id UUID REFERENCES public.leads_pool(id) ON DELETE SET NULL,
  lead_snapshot JSONB NOT NULL,
  dropped_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  called_at TIMESTAMPTZ,
  delta_seconds INT,
  outcome TEXT,
  notes TEXT,
  proof_required BOOLEAN NOT NULL DEFAULT false,
  proof_upload_id UUID REFERENCES public.uploads(id) ON DELETE SET NULL,
  ai_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.lead_drops TO authenticated;
GRANT ALL ON public.lead_drops TO service_role;
ALTER TABLE public.lead_drops ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own drops" ON public.lead_drops FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view drops" ON public.lead_drops FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== PAD REPORTS ==============
CREATE TABLE public.pad_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  planned TEXT NOT NULL DEFAULT '',
  actual TEXT NOT NULL DEFAULT '',
  deficit TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, report_date)
);
GRANT SELECT, INSERT, UPDATE ON public.pad_reports TO authenticated;
GRANT ALL ON public.pad_reports TO service_role;
ALTER TABLE public.pad_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own pad" ON public.pad_reports FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view pad" ON public.pad_reports FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== SELF REVIEWS ==============
CREATE TABLE public.self_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  learnings TEXT NOT NULL DEFAULT '',
  top_strengths TEXT NOT NULL DEFAULT '',
  top_weaknesses TEXT NOT NULL DEFAULT '',
  best_call_recording TEXT NOT NULL DEFAULT '',
  best_lead_handled TEXT NOT NULL DEFAULT '',
  missed_opportunity TEXT NOT NULL DEFAULT '',
  next_30_days_plan TEXT NOT NULL DEFAULT '',
  ai_score INT,
  ai_feedback TEXT,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.self_reviews TO authenticated;
GRANT ALL ON public.self_reviews TO service_role;
ALTER TABLE public.self_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own review" ON public.self_reviews FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins view reviews" ON public.self_reviews FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============== STORAGE BUCKETS ==============
INSERT INTO storage.buckets (id, name, public) VALUES ('sap-uploads', 'sap-uploads', false)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "users upload own files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'sap-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "users read own files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'sap-uploads' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "admins read all sap files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'sap-uploads' AND public.has_role(auth.uid(), 'admin'));
