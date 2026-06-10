## Problem

Two related bugs, same root cause:

1. Completed days don't show a checkmark (Day 1 still looks "open" after marking complete, on phone and desktop).
2. All days appear unlocked — Day 2/3 are open before Day 1 is done.

Why: `listDaysWithProgress` in `src/lib/sap.functions.ts` is still in "testing mode" — it ignores the `day_progress` table entirely and hard-codes every day to `computed_status: "unlocked"`. `getDay` does the same. So the UI has no way to know what's done or what should be locked.

(The phone-vs-desktop difference is just a cache thing — the bug exists everywhere, but desktop may have been refreshed more recently.)

## Fix

### 1. `listDaysWithProgress` — read real progress, compute status one-by-one
- Add `requireSupabaseAuth` middleware so we know the user.
- Fetch `day_progress` rows for `auth.uid()` alongside the days.
- For each day in order, set:
  - `completed` if a `day_progress` row exists with `status = 'completed'`
  - `unlocked` if it's Day 1, OR the previous day is completed
  - `locked` otherwise
- Attach the progress row so the dashboard can show completion date later if needed.

### 2. `getDay` — enforce gating server-side
- Add `requireSupabaseAuth`.
- After fetching the day, check that it's Day 1 OR the previous day is completed for this user. If not, throw `"Complete Day N-1 first."` so a user can't bypass by typing `/day/3` in the URL bar.

### 3. `completeDay` — invalidate the dashboard cache
No code change in the server fn itself, but in `src/routes/_authenticated.day.$day.tsx` after `complete(...)` succeeds, also call `queryClient.invalidateQueries({ queryKey: ["days"] })` so the dashboard reflects the new completion + the next-day unlock immediately when the user navigates back. (Right now only the current day query is refetched.)

### 4. Dashboard — no logic change needed
The existing `Dashboard` already renders `locked` / `completed` / `unlocked` correctly via `computed_status`. Once the server returns real statuses, the lock icon and the gold checkmark will appear automatically.

## What does NOT change

- Approval flow, lead distribution, quiz/upload/NYC features — untouched.
- The 15-day content itself — untouched.
- Admin pages — untouched.

## Technical notes

- `day_progress` already has `(user_id, day_id, status, completed_at)` and a unique `(user_id, day_id)` constraint (used by the upsert in `completeDay`), so no migration is needed.
- Status is computed in JS after one `days` query + one `day_progress` query — O(15), trivial cost.
- Admin users get the same gating on the dashboard. If you want admins to see every day unlocked for testing, say so and I'll add an `isAdmin` bypass.

## Open question

Should the very first unlocked-but-not-started day get a subtle "Start here" hint on the dashboard card, or keep the current minimal look?
