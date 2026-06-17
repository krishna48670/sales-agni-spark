## Goal
Give admin two complementary lenses on trainee submissions:
1. **Per-trainee dashboard** (already exists at `/admin/trainee/$id` — just make it more discoverable).
2. **Per-task / per-day view** (NEW) — pick a day, see every trainee's submission for that day side-by-side.

## What I'll build

### 1. New admin tab: "By day"
- Add **"By day"** to the admin top nav in `src/routes/_authenticated.admin.tsx` (between Progress and Leads pool).
- Add a one-line hint on the Trainees tab clarifying that each trainee name opens their full dashboard.

### 2. `/admin/by-day` — day grid
- 15 day cards. Each card shows:
  - Day number + title
  - Task badges (quiz / upload / NYC / self-review / PAD required)
  - Aggregate across approved trainees: `X/N completed`, `U uploads`, `Q quiz attempts`, `P PADs filed`, `M missing deliverable`
- Click a card → `/admin/by-day/$day`.

### 3. `/admin/by-day/$day` — day detail
- Header: Day N — title, requirements summary.
- One row per approved trainee with their submissions for **this day only**:
  - Status (not started / in progress / completed) + missing-deliverable warning (same rule used in trainee detail)
  - Uploads (filename, AI score, View button → reuses `adminGetUploadUrl` for signed URL)
  - Quiz attempts (kind, status, AI score)
  - PAD report (filed yes/no)
  - NYC response (if Day 11)
  - Self-review snippet (if Day 14/15)
  - Behavioral agreement (if Day 15: signed by + timestamp)
  - Trainee name links to `/admin/trainee/$id`

## Server functions (`src/lib/sap.functions.ts`)
- `adminListDaysSummary()` — returns all 15 days with aggregate counts. Admin-gated.
- `adminGetDayDetail({ day_number })` — returns day record + per-trainee array (profile, progress, uploads, quizzes, pad, nyc, selfReview, behavioralAgreement). Admin-gated.

## Files
- New: `src/routes/_authenticated.admin.by-day.tsx` (grid)
- New: `src/routes/_authenticated.admin.by-day.$day.tsx` (detail)
- Edit: `src/routes/_authenticated.admin.tsx` (nav link)
- Edit: `src/routes/_authenticated.admin.index.tsx` (small hint)
- Edit: `src/lib/sap.functions.ts` (two new server fns)

## Out of scope
- No DB changes / no new tables.
- Read-only views (no editing trainee submissions from admin).
- No CSV export (can add later if you want it).