# Spread Objection Handling Across 3 Days

Objection handling is one skill, but the rubric is heavy and product-specific. Splitting it gives trainees room to focus on one product at a time.

## New day schedule

```
Day 12 — Objection Handling: Sales Implementation Program (10 scenarios)
Day 13 — Objection Handling: Lead Generation Services   (10 scenarios)
Day 14 — Objection Handling: Profit Pro Max             (10 scenarios)
Day 15 — Catch-Up + Daily Discipline   (was Day 13)
Day 16 — Self Review — Brutal Honesty  (was Day 14)
Day 17 — Presentation Day              (was Day 15)
```

The course grows from 15 days to 17 days. Everything after Day 12 shifts by +2.

## New quiz kinds

Add three product-scoped objection kinds so each day has its own bank and rubric:

- `objection_sip` — 10 SIP objections (S1–S10)
- `objection_lgs` — 10 LGS objections (L1–L10)
- `objection_ppm` — 10 Profit Pro Max objections (P1–P10)

The old generic `objection` kind is retired from the curriculum (kept in the enum so historical attempts still resolve).

## Question bank + grading

Each scenario is stored verbatim from your spec with three rubric fields:

- `must_hit` — points the answer MUST cover
- `bonus` — points that earn extra credit
- `red_flags` — phrases/positions that lose points

The trainee types a free-form response per objection (no MCQs — this is a sales skill, not a knowledge check).

Grading uses the existing Lovable AI gateway, but with an **objection-specific rubric prompt** that:

1. For each answer, scores **0–100** based on:
   - % of `must_hit` items covered (weight ~70)
   - `bonus` items covered (weight ~20)
   - `red_flags` present subtract heavily (weight ~−25 each)
2. Returns per-answer feedback: which must-hits were missed, which red flags triggered, one line of coaching.
3. Final score = average across the 10 scenarios. Pass bar = 70.

Grading runs as a single batched AI call per submission (one call, 10 scenarios), so cost stays low and feedback is consistent.

## Quiz rules (unchanged)

The existing tab-switch / no-internet / no-AI quiz rules screen already applies to all quizzes — these three days inherit it automatically. Trainees see the QuizRules gate before they can start.

## Admin scorecard

The 15-day overall scorecard you asked for earlier picks up the three new objection-handling scores automatically (it pulls from `quiz_attempts` by day). Objection handling carries extra weight in the "hard worker / follow-through" composite since it tests resilience, not memory.

---

## Technical details

### Database
- Migration: insert Days 12, 13, 14 with `quiz_kind = 'objection_sip' | 'objection_lgs' | 'objection_ppm'`; renumber existing Days 13/14/15 to 15/16/17.
- Extend the `quiz_kind` enum with the three new values (keep `objection` for back-compat).

### `src/lib/quiz-bank.ts`
- Add `OBJECTION_SIP_BANK`, `OBJECTION_LGS_BANK`, `OBJECTION_PPM_BANK` — each item: `{ id, q, must_hit[], bonus[], red_flags[] }`. No `options` / `correct`, so the existing `isBank` MCQ path is skipped.

### `src/lib/sap.functions.ts`
- Extend `QuizKind` zod enum with the three new kinds.
- `quizSize` → 10 for each.
- `quizContext` → product-specific facts block (prices, dates, models, guarantees) from your spec, so grading is grounded.
- `startQuiz` loads the rubric bank (questions only, stripping `must_hit/bonus/red_flags` before sending to client) and stores the full rubric server-side on the attempt row.
- `submitQuiz` detects rubric-style banks and routes to a new `gradeObjectionRubric()` instead of MCQ grading or the generic `gradeQuiz()`.

### `src/lib/ai.server.ts`
- Add `gradeObjectionRubric({ kind, items, answers, productFacts })` — one Gemini/GPT call with a strict rubric prompt that returns `{ overallScore, perAnswer: [{ id, score, missed_must_hits, hit_bonuses, red_flags_triggered, coaching }], summary }`.

### `src/components/sap/QuizRunner.tsx`
- For rubric-style questions: render a textarea (already does this for non-MCQ). On the results screen, show the structured feedback (missed must-hits, red flags, coaching) under each answer.

### `src/routes/_authenticated.day.$day.tsx`
- `QUIZ_LABELS` gets: `objection_sip → "Objection Handling — Sales Implementation Program"`, `objection_lgs → "Objection Handling — Lead Generation Services"`, `objection_ppm → "Objection Handling — Profit Pro Max"`.

### Files touched
- migration (new)
- `src/lib/quiz-bank.ts`
- `src/lib/sap.functions.ts`
- `src/lib/ai.server.ts`
- `src/components/sap/QuizRunner.tsx`
- `src/routes/_authenticated.day.$day.tsx`
- `src/routes/index.tsx` (copy refresh — mentions the 3 objection days)
