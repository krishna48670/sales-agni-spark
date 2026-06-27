## Remove the 4-minute lead-call clock + rework grading

### Part 1 — Remove the 4-minute system everywhere

The "log call within 4 min" mechanic is currently woven through UI copy, lead logging, leaderboard, admin views, and the final scorecard. I'll strip it out without dropping the DB columns (so historical rows stay intact — they just stop being used or shown).

**UI copy / displays**
- `src/routes/index.tsx` — remove "4-minute clock" line and the "4-minute lead clock" feature card; replace with a neutral "Random lead drops" line.
- `src/routes/_authenticated.leads.tsx` — remove the "Call within 4 minutes…" banner, the "Within 4 min %" and "Avg response" stat tiles, the `fast`/`within` math, the success/warning toast comparing to 240s, and the per-row green/red `delta_seconds` badge. Keep the simple "Log call" action that just timestamps `called_at` (no judgment), or replace with a plain "Mark called" toggle. History table keeps showing whether it was called or not — no timing colour.
- `src/routes/_authenticated.admin.trainee.$id.tsx` — drop the gold/destructive `delta_seconds <= 240` colouring; show just "called" / "not called".
- `src/routes/_authenticated.admin.leaderboard.tsx` — change subtitle from "ranked by within-4-min responses" to "ranked by leads called" and rank by `called` count only. (Or, if you'd rather kill the leaderboard route entirely, say so and I'll remove it + the admin tab.)

**Server logic**
- `src/lib/leads.functions.ts` (`logAssignmentCall`) — keep writing `called_at`, stop computing/returning `within_4_min`; still write `delta_seconds` quietly OR stop writing it (your call — default: stop).
- `src/lib/sap.functions.ts` — same in the parallel `logCall`/leaderboard/admin aggregations: stop computing `within4` / `pct_within` / `fastRate`, stop returning those fields.

**DB**
- No migration needed. `lead_assignments.called_at`, `delta_seconds`, and `lead_drops.delta_seconds` stay as nullable columns for historical data; new rows just leave `delta_seconds` null.

### Part 2 — Current grading basis (so you can change it)

Final score lives in `computeScorecard` (`src/lib/sap.functions.ts` ~L1217). It's 100 points split 50/50 across two pillars:

**Action Taker — 50 pts**
| Component | Max | Current formula |
|---|---|---|
| Follow-up discipline | 25 | `callRate × 17 + fastRate × 8` — **`fastRate` is the <4-min %, which is why scores are low** |
| Effort & volume | 15 | uploads (capped at 10) × 8 + lead drops handled (capped at 30) × 7 |
| Task completion | 10 | `completedDays / totalDaysInProgram × 10` |

**Coachability — 50 pts**
| Component | Max | Current formula |
|---|---|---|
| Quiz performance | 20 | avg `ai_score` across quizzes scaled to 20 |
| Practice quality | 15 | avg `ai_score` across uploads (script/call recordings) scaled to 15 |
| Daily reflection (PAD) | 10 | PADs filed / total days × 10 |
| Self-awareness | 5 | 5 pts iff final self-review submitted |

Verdict bands from total:
- ≥75 (and both pillars ≥30) → **trainable**
- ≥60 (action ≥25) → **promising**
- ≥40 → **needs_more_time**
- else → **not_a_fit**

### Default fix I'll apply to grading when 4-min is removed

In Follow-up discipline I'll drop the `fastRate × 8` term and make the 25 pts come from `callRate` alone (`callRate × 25`). Nothing else in the scorecard touches the 4-min clock, so that single change restores fairness.

### Questions before I build

1. **Leaderboard:** keep it (ranked by leads called) or remove the route + admin tab entirely?
2. **`delta_seconds` going forward:** stop writing it (default) or keep storing it silently for future use?
3. **Grading tweak right now:** apply the default fix above (Follow-up = `callRate × 25`), or do you want to redesign the rubric in this same change? If redesign — tell me which buckets/weights you want and I'll fold it in.
