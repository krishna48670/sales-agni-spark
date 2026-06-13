
-- Add lead sheet URL to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS lead_sheet_url text;

-- Add 'focused' to quiz_kind enum
ALTER TYPE public.quiz_kind ADD VALUE IF NOT EXISTS 'focused';
