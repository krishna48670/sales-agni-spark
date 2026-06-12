# Admin: All Trainees Progress Overview

Add a single page that shows every trainee's full training activity at a glance, plus a Day 1–15 status grid per trainee.

## New route

`src/routes/_authenticated.admin.progress.tsx` → `/admin/progress`

Add a "Progress" tab to the admin nav in `src/routes/_authenticated.admin.tsx` (next to Trainees / Leads pool / Leaderboard).

## What the page shows

Single sortable/filterable table, one row per trainee:

- Name + email (clickable → existing `/admin/trainee/$id` detail)
- Status (approved/pending/rejected) + Receives leads flag
- Current day (highest unlocked day)
- Days completed: `X / 15` with a thin progress bar
- 15-day grid: 15 small cells, color-coded
  - green = completed
  - amber = in progress (started, not completed)
  - gray = locked/pending
  - tooltip shows day title + completed-at timestamp
- Quizzes: taken count · avg score
- Leads: assigned · sent · pending · failed
- On-time call rate (drops with `delta_seconds <= 240` / total called)
- PAD reports filed: `X / 15`
- Self-review submitted: yes/no
- Last activity timestamp (max of progress.completed_at, quiz, drop, upload, pad)

Filters above the table:
- Search by name/email
- Status (all / approved / pending / rejected)
- Receives-leads toggle
- Sort by: current day, days completed, last activity, on-time %

Summary KPI strip at top: total trainees, active recipients, total leads sent today, avg days completed.

## Backend

New server function `adminListTraineesProgress` in `src/lib/sap.functions.ts`:

- `requireSupabaseAuth` + admin role check (mirror existing `adminListTrainees`)
- Single round-trip per table using `supabaseAdmin`:
  - `profiles` (all trainees)
  - `days` (for day titles)
  - `day_progress` (all rows)
  - `quiz_attempts` (id, user_id, ai_score)
  - `lead_assignments` (assigned_user_id, status, scheduled_send_at, sent_at)
  - `lead_drops` (user_id, delta_seconds, outcome)
  - `pad_reports` (user_id, day_id)
  - `self_reviews` (user_id)
  - `uploads` (user_id, created_at) — for last activity
- Aggregate in memory, return one DTO per trainee:
  ```ts
  {
    id, full_name, email, phone, status, receives_leads,
    currentDay, completedDays,
    dayGrid: Array<{ day: number, title: string, status: "done"|"in_progress"|"pending", completed_at: string|null }>,
    quizzes: { count, avgScore },
    leads: { assigned, sent, pending, failed, onTimePct },
    pads: { filed, total: 15 },
    selfReviewSubmitted: boolean,
    lastActivityAt: string|null,
  }
  ```

## Frontend details

- Use existing `Card`, `Select`, `Input` components — no new UI deps.
- Cells in the 15-day grid: 18×18 px rounded squares, `title` attr for tooltip.
- Table virtualizes only if needed (initial: plain table, fine for ~50 rows).
- Reuses `useServerFn` + `useQuery` pattern from `LeadAssignmentsTable.tsx`.

## Files

- New: `src/routes/_authenticated.admin.progress.tsx`
- Edit: `src/routes/_authenticated.admin.tsx` (add Progress nav link)
- Edit: `src/lib/sap.functions.ts` (add `adminListTraineesProgress`)

No DB migrations, no schema changes.
