# SAP — Sales Agni Pariksha

A 15-day evaluation gauntlet for new sales hires. Trainees log in, unlock one "day" at a time by completing the previous one, do drills (calls, quizzes, prospect research, script practice, recordings), and finish with a self-review + presentation + final interview. You and reporting managers see everything in an admin dashboard.

## Roles & access

- **Trainee** — signs up with Google or email/password. Account stays **Pending** until you approve. Until approved, they see a "Waiting for admin approval" screen.
- **Admin (you + reporting managers)** — approves trainees, sees every trainee's progress, scores, uploads, call logs, and AI grades. Can leave comments per submission.
- Roles stored in a separate `user_roles` table (admin vs trainee). No role flags on the profile.

## The 15-day chronological structure

Days unlock sequentially: Day N+1 only opens when Day N is marked complete. Each day shows tasks, what's locked, what's pending review, and AI feedback once available. Trainee can always re-watch / revisit previous days.

**Day-by-day modules** (the order you gave, broken into daily chunks — you'll be able to tweak titles/dates from the admin panel):

1. Welcome + intro 45-min video + KB orientation (NotebookLM link + instructions)
2. Study KB — Sales Implementation Program (SIP)
3. Study KB — Lead Generation Services (LGS)
4. **KB quiz** — 30 AI-generated questions, AI-graded
5. **SIP quiz** — 10 questions, AI-graded
6. **LGS quiz** — 10 questions, AI-graded
7. Watch SIP recordings (first impression, best customer, follow-ups) + topic quiz
8. **First-10-seconds script** — practice + upload best audio take (AI transcribes & scores adherence to your script)
9. **NYC research** — for each of the 14 prospect profiles, AI asks discovery questions, trainee answers, AI grades. "Need Your Customer Carries" round on same 14 profiles.
10. **PPM script memorization** + 20-question AI-graded quiz
11. **Objection handling** — AI presents objections one at a time about SIP / LGS / PPM, trainee types response, AI grades using the linked webpages as ground truth
12. Lead-call game running throughout (days 1–13) + daily PAD report (Planned / Actual / Deficit) + 3 call recordings/day upload + Google Sheet lead-notes link
13. Buffer / catch-up + finalize all pending
14. **Self-review** — written answers to your 7 reflection questions
15. **Presentation day** — upload PPT, see final interview questions list, mark "ready for interview"

(Final list editable by you. The unlock gate is "previous day complete", so a slow trainee can take longer — and you'll see exactly where they slowed.)

## The "Call the lead in 4 minutes" game

Runs in the background from Day 1 to Day 13.

- Trainee sets their working hours (e.g. 10am–7pm).
- A fake lead drops at random times during work hours: name, phone, business, source — drawn from a pool you (admin) maintain.
- Trainee gets browser push + email + a big banner. Timer starts.
- Trainee must click "I called this lead" within 4 minutes and log: outcome, what they said, what the lead said.
- ~30% of the time the app randomly asks for **proof** — call screenshot or WhatsApp screenshot upload. Trainee has X minutes to upload or the log is marked unverified.
- Each lead shows: lead-arrival time, call-logged time, delta, proof status, AI-summarized notes.
- Daily leaderboard: % of leads called within 4 min, avg delta, proof-compliance %.

## What AI does (full scope, per your confirmation)

All powered by Lovable AI Gateway (no extra keys). One server-side AI helper used everywhere.

- **Generates** all quiz questions from KB / SIP page / LGS page / PPM page content + your script.
- **Grades** every quiz answer, every NYC discovery answer, every objection-handling answer, the self-review, and prospect research — with score + per-answer feedback.
- **Transcribes** uploaded call recordings + first-10-sec audio, scores adherence to your exact script, flags tone issues, summarizes the call.
- **Summarizes** each lead-game log so you can scan a trainee's day in 30 seconds.
- **Generates** the welcome / day-start greetings personalized with trainee's name + progress.

## Admin dashboard

- Pending approvals queue.
- All trainees table: name, day-progress, % calls within 4 min, avg quiz score, last-active, status (Active / Stalled / Done).
- Per-trainee deep page: every quiz with AI grade + your override, every call log, every upload (audio + screenshots), self-review, PPT, full timeline.
- Lead pool manager: add/edit/remove the leads the game draws from.
- Day editor: tweak content, links, quiz prompts, unlock rules.
- Comment thread per submission so managers can leave notes.

## Trainee UI shell

- Sidebar: Day 1 … Day 15 (locked / current / done), Lead Game (live counter), My Uploads, My Scores, Help (links to you + reporting manager via WhatsApp deep-link).
- Top bar: streak, calls-this-week %, today's PAD status.
- Mobile-friendly (most calling happens on phone).

## Stack & technical details

**Frontend:** TanStack Start (current template), Tailwind, shadcn, Motion for the day-unlock animations and the lead-arrival alert. Hindi/English mixed copy preserved verbatim from your brief.

**Backend:** Lovable Cloud (Supabase under the hood) for auth, DB, file storage (audio, screenshots, PPT), and `createServerFn` for all AI calls and admin operations. No edge functions.

**Auth:** Google sign-in (via Lovable broker) + email/password fallback. New accounts land in `pending_approval` state — admin approval gate enforced by RLS and route guards (`_authenticated/_approved` layout).

**Database tables (public schema, with grants + RLS):**
- `profiles` (name, email, phone, working_hours, status: pending/approved/rejected)
- `user_roles` (user_id, role: admin | trainee) — separate table, `has_role()` security-definer function
- `days` (admin-editable day definitions: order, title, content_md, video_url, links)
- `day_progress` (user_id, day_id, status, started_at, completed_at)
- `quizzes` + `quiz_questions` + `quiz_attempts` + `quiz_answers` (with ai_score, ai_feedback)
- `prospect_profiles` (the 14 you provided — seeded)
- `nyc_responses` (user_id, profile_id, questions+answers, ai_score)
- `script_uploads` (user_id, type: 10sec | call_recording, audio_url, transcript, adherence_score)
- `leads_pool` (admin-managed)
- `lead_drops` (user_id, lead_id, dropped_at, called_at, delta_seconds, proof_required, proof_url, ai_summary, notes)
- `pad_reports` (user_id, date, planned, actual, deficit_notes)
- `self_reviews` (the 7 answers)
- `final_submissions` (ppt_url, interview_ready)
- `admin_comments` (polymorphic — links to any submission)

**Storage buckets:** `audio` (private), `proofs` (private), `presentations` (private). Admin-elevated reads via `supabaseAdmin` in server fns; trainees only see their own.

**AI:** All calls server-side via `createServerFn` + AI Gateway. Default model `google/gemini-3-flash-preview` for grading/quiz-gen, `openai/gpt-5.4` for higher-stakes grading (self-review, NYC answers). Audio transcription via Gemini multimodal.

**Lead-drop scheduler:** Server-side `setTimeout` doesn't survive Workers. Instead: when trainee marks themselves available, server fn returns the next scheduled drop times for the day; client polls + browser Notification API fires the alert. Cron-style daily reset.

**Notifications:** Browser push + in-app banner + optional email via Lovable AI (or you confirm a transactional email provider).

## What I'm NOT building (unless you say so)

- WhatsApp message sending (you mentioned WA group manually — kept as link, not API). I can add Twilio/WhatsApp later if you want auto-posts to the group.
- Mobile native app — this is a responsive web app that works great on phones.
- Video hosting — we use the YouTube/Drive links you provide.

## Build order

1. Project scaffold: enable Lovable Cloud, auth (Google + email), roles, approval gate, admin dashboard shell.
2. Day system: schema, sequential unlock logic, content editor.
3. Quiz engine: AI generation + AI grading, all 4 quizzes wired.
4. NYC research module with the 14 seeded profiles.
5. Script practice + audio upload + transcription/scoring.
6. Lead-call game (pool manager, drop scheduler, logging, proof flow, leaderboard).
7. Daily PAD report + call recording uploads + Google Sheet link slot.
8. Self-review + presentation upload + final interview question display.
9. Polish, mobile pass, copy pass (your Hindi/English voice).

## Questions to confirm before I start building

1. Should new trainees see the **whole 15-day outline (titles only)** while locked, so they know what's coming, or only the current day?
2. For lead-game **proof requests**, screenshot upload only, or do you also want trainees to paste a call duration?
3. For the **3 daily call recordings** — does the trainee record on phone and upload the audio file, or do you want us to integrate a call-recording service later? (I'll start with file upload.)
4. Reporting-manager assignment — should each trainee be assigned to one specific manager, or do all managers see all trainees?
