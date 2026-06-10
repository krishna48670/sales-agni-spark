## Goal

Make lead distribution sane (business hours only, ramping volume per trainee), give every trainee a personal **LRMS** page to track outcomes, and notify them when leads are assigned.

---

## 1. Lead scheduling — IST business hours, Mon–Sat

Replace the current "random within next 24h" logic in `importLeads` (`src/lib/leads.functions.ts`) with a slot picker:

- Allowed window: **11:00–18:00 IST, Monday–Saturday** (skip Sundays).
- Per-trainee volume cap per day:
  - Trainee currently on **Day 2–7**: **5–10 leads/day** (random in range)
  - Trainee on **Day 8+**: **20 leads/day**
  - Trainee on Day 1 or no progress yet: **0** (skipped — they're still in onboarding)
- Algorithm per trainee: walk forward day-by-day starting today (IST), determine that day's cap, fill remaining slots with random times inside 11–18 IST; once full, move to next eligible day.
- Trainee's "current day" comes from the latest completed `day_progress` row (+1) capped at 15.

Round-robin still picks recipients in order; the slot picker just computes `scheduled_send_at` per assignment.

## 2. LRMS (Lead Relationship Management System)

### Schema — new migration

Add columns to `lead_assignments` so trainees can log outcomes inline (avoids a second table):
- `call_connected boolean null` (Yes/No, null = not yet contacted)
- `outcome_notes text null`
- `outcome_updated_at timestamptz null`

RLS: trainee can `SELECT` + `UPDATE` only their own assignments (for these fields). Admin can read all.

### Trainee page — `/lrms`

New route `src/routes/_authenticated.lrms.tsx`. Shows the signed-in trainee's assignments, newest scheduled first:

| Day & Time (scheduled) | Name | Email | Phone | Call connected? | Notes |

- Call connected = Yes/No toggle (saves immediately)
- Notes = inline textarea, debounced save
- Top of page: short instructions card ("Call within 24h of the scheduled time. Mark Yes/No after each call. Use notes for outcome — interested, callback, junk, etc.")

### Admin page — `/admin/lrms`

New route `src/routes/_authenticated.admin.lrms.tsx`. A trainee dropdown (defaults to "All"); same table as trainee view but read-only and with a "Trainee" column when "All" is selected. Reuses `listAssignments` plus a new server fn `adminListLrms({ traineeId? })`.

### Server functions (in `src/lib/leads.functions.ts`)

- `listMyLeads()` — `requireSupabaseAuth`, returns assignments where `assigned_user_id = userId`, joined with `leads_pool`.
- `updateLeadOutcome({ assignmentId, callConnected, notes })` — `requireSupabaseAuth`, scoped to the user's own assignment.
- `adminListLrms({ traineeId? })` — admin-only listing.

## 3. Link from Day 2 page

In `src/routes/_authenticated.day.$day.tsx`, when `day_number === 2`, add a card/button: **"Open LRMS → track your leads"** linking to `/lrms` with one-line context.

## 4. Email notification on lead assignment

Currently leads only email at `scheduled_send_at` via the cron route. Add a **pool-notification email** sent immediately on import (one summary email per trainee per import batch): "You have N new leads in your LRMS pool. They will be released between 11 AM–6 PM IST over the coming days. Open LRMS →".

Implemented inside `importLeads` after assignments are inserted — group by trainee, send one Gmail using existing `sendGmail` helper. Failures here are logged but don't fail the import.

Individual per-lead emails at `scheduled_send_at` continue exactly as today.

---

## What does NOT change

- Day-unlock logic, quiz, NYC, uploads — untouched.
- The active-trainees / demo-accounts split — untouched.
- CSV / Google Sheet upload UI — untouched.
- Existing `dispatch-lead-emails` cron route — untouched.

## Open questions

1. **Day-2 trainee just starting** — should they get the full 5–10 immediately on import, or ramp up (e.g. 3 on day 1 of receiving, then 5–10)? My plan = full 5–10 from the first eligible business day.
2. **Sundays** — fully skipped, or allow if it's the only way to fit the cap? Plan = fully skipped.
3. **Pool-notification email** — one-per-import-batch (my plan), or also a daily digest at 10:55 AM IST listing that day's drops? Daily digest needs a cron job; happy to add if you want.
