## Day 12 / 13 / 14 — one question at a time (objection handling)

Applies to the three objection quizzes: `objection_sip` (Day 12), `objection_lgs` (Day 13), `objection_ppm` (Day 14). All other days (KB, focused, roles, etc.) keep the current all-at-once flow untouched.

### UX
- Show only **one objection at a time** in `QuizRunner` (no MCQ options — free-text only, which is already the case for objection kinds).
- Trainee types the answer → clicks **"Submit answer"** → answer is graded immediately and score + coaching feedback appears in place for that single question.
- After they read the feedback, a **"Next objection"** button reveals question 2 of 10. Previous questions stay visible above (locked, with their score) so they can scroll back.
- After Q10 is submitted, the runner calls a **finalize** step that computes the overall average from the per-question scores already stored on the attempt and shows the final score card (same "Score X/100" card that exists today, plus the two-sentence AI summary).
- Admin view is unchanged — admin still sees only the final `ai_score` on the attempt, which is what they cared about.

### Server (`src/lib/sap.functions.ts`)
- New `gradeObjectionOne` server fn: `{ attempt_id, question_id, answer }` → validates the attempt belongs to the user and is `in_progress` and is one of the three objection kinds, calls `gradeObjectionRubric` with a single-item array, appends the result to `attempt.ai_feedback` (array), stores the answer inside `attempt.answers` (jsonb), and returns `{ score, feedback }`.
- New `finalizeObjectionAttempt` server fn: `{ attempt_id }` → asserts all 10 questions have per-answer entries, computes `overallScore = round(avg(scores))`, generates a short summary (either from stored coaching lines concatenated, or a lightweight AI summarize call), writes `status = 'graded'`, `ai_score`, `ai_summary`, and returns the final payload matching what `submitQuiz` returns today.
- `submitQuiz` stays as-is for the other quiz kinds. No DB migration needed — reuses existing `quiz_attempts` jsonb columns (`ai_feedback`, `answers`).

### Client (`src/components/sap/QuizRunner.tsx`)
- Detect sequential mode when `kind` starts with `objection_`.
- Track `currentIndex`, `perAnswerResults` (populated from server responses), `finalizing`.
- Buttons per state: **Submit answer** (grades one), **Next objection** (index++), **Finish & see total** (after last question → calls `finalizeObjectionAttempt`).
- Focus guard behaviour unchanged for these days (still on).

## Day 10 — remove focus / tab-switch restriction

The `disableFocusGuard` flag is already passed for Day 10, so the blur listener is off. What's still misleading is the on-screen rules card telling them "no tab switching, sit straight, this is your test".

- Extend `QuizRulesCard` (`src/components/sap/QuizRules.tsx`) to accept a `mode: "strict" | "open"` prop (default `strict` = today's copy).
- On Day 10, render `QuizRunner` with a new `rulesMode="open"` prop that swaps the card for a short note: *"For this exercise you're expected to use ChatGPT / a custom GPT — open a new tab, pull the answers, and paste them here. No focus tracking on this quiz."*
- Also update the Day 10 markdown reminder line ("no tab switching, no internet, no AI assistance") if it appears in the Day 10 body — via a small data migration updating `days.body_md` for `day_number = 10`.

## Out of scope
- No changes to grading rubric weights, quiz bank content, admin dashboards, deadline system, or any non-objection quiz.
