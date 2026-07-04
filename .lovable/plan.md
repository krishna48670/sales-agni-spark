## Add a 20-day deadline to the 15-day program

Trainees get **20 calendar days** from the moment they first open Day 1 to finish everything. Deadline is soft — after Day 20 the app shows "Overdue" but they can still submit. Admin can grant extra days per trainee.

### Schema (one migration)

Add to `public.profiles`:
- `program_started_at timestamptz NULL` — set the first time the trainee opens any Day page.
- `program_deadline_days int NOT NULL DEFAULT 20` — per-trainee override so admin can extend.
- `welcome_seen_at timestamptz NULL` — so the "you have 20 days" popup shows exactly once.

No new tables. Existing trainees stay `program_started_at = NULL` until they next open a Day; if you'd rather backdate them, I'll seed from their earliest `day_progress.updated_at` in the same migration — say the word.

### Server (`src/lib/sap.functions.ts`)

- New `ensureProgramStarted()` server fn — idempotent, stamps `program_started_at = now()` if null. Called from `_authenticated.day.$day.tsx` on mount.
- New `markWelcomeSeen()` server fn — stamps `welcome_seen_at`.
- New `setTraineeDeadlineDays({ user_id, days })` admin server fn — validates admin, updates `program_deadline_days` (min 15, max 60).
- Extend `getMe` (or the profile projection `useMe` reads) to include `program_started_at`, `program_deadline_days`, `welcome_seen_at`.
- Extend admin trainee list/detail queries to include the same fields + a computed `days_remaining` / `is_overdue`.

### Shared helper (`src/lib/deadline.ts`)

Pure client util:
```
computeDeadline(started_at, deadline_days) → { deadline: Date, dayNumber: number, daysLeft: number, overdue: boolean }
```
`dayNumber` = calendar days since start + 1 (capped display: "Day X of 20").

### UI

**1. Welcome modal** (`src/components/sap/WelcomeDeadlineModal.tsx`, mounted in `_authenticated/route.tsx` layout)
- Shows once when `me.isApproved && !welcome_seen_at`.
- Copy: "You have **20 days** to complete this 15-day program. The extra 5 days cover holidays and buffer. Your clock starts the moment you open Day 1."
- Single "Got it, let's start" button → calls `markWelcomeSeen()`.

**2. Trainee dashboard banner** (`src/routes/_authenticated.dashboard.tsx`)
- New card above the day grid, only if `program_started_at` is set:
  - On track: "Day X of 20 · N days left to finish" + progress bar (days elapsed / 20).
  - Overdue: destructive variant "Overdue by N days — please wrap up remaining tasks."
- If not started yet: neutral "Your 20-day clock starts when you open Day 1."

**3. Day page header** (`src/routes/_authenticated.day.$day.tsx`)
- Small pill next to the day title: `Day X/20 · N left` (or `Overdue +N`).
- On mount, fire `ensureProgramStarted()` once (only if `program_started_at` is null).

**4. Admin trainee list** (`src/routes/_authenticated.admin.progress.tsx` and/or `admin.by-day.index.tsx`)
- New column: **Deadline** — shows `Day X/20`, or `Overdue +N` in destructive text, or `—` if not started.

**5. Admin trainee detail** (`src/routes/_authenticated.admin.trainee.$id.tsx`)
- New block near the header: "Deadline: DD MMM · N days left" + input `Extend by [n] days` button (calls `setTraineeDeadlineDays` with `current + n`).

### Notes
- No hard lock — nothing in the submit/upload/quiz paths gates on overdue. Only display.
- Timezone: compute in IST (already the app-wide convention) using date-only math so "Day X" is stable regardless of hour.
- Nothing else changes: grading, lead drops, quizzes, agreements all stay as-is.

### Open items (default if you don't reply)
- Backfill existing trainees' `program_started_at` from their earliest activity? **Default: no** — clock starts on their next Day open.
- Extension increment in admin UI? **Default: free-form number input, +1 to +30**.
