## Goal

Use **your own curated questions and answers** for Day 5/6/7 quizzes instead of AI-generated ones. The format stays the same (short-answer, AI-graded), but the question pool comes from your Google Doc.

- Day 5 — Sales Knowledge Base: 30 questions
- Day 6 — Sales Implementation Program (SIP): 15 questions
- Day 7 — Lead Generation Services (LGS): 15 questions

Other quizzes (topic, PPM, objection) keep their current AI-generated flow — unchanged.

## Steps

1. **Link the Google Docs connector** so I can read your doc. You'll get a one-click connect prompt.
2. **Read all three tabs** of the doc (`t.9i4lput100dy`, `t.4ihos61gq5qc`, `t.rwbszyabju97`) and extract the Q&A pairs.
3. **Create `src/lib/quiz-bank.ts`** — a static file holding all three banks with this shape per item:
   ```
   { id, q, referenceAnswer }
   ```
   Easy to edit later when you tweak wording.
4. **Update `startQuiz`** (`src/lib/sap.functions.ts`):
   - For `kb`, `sip`, `lgs` → load from the bank instead of calling `generateQuiz`. Shuffle order each attempt so trainees can't memorise positions.
   - Bump `quizSize`: SIP 10→15, LGS 10→15. KB stays 30.
   - Strip `referenceAnswer` before saving to the DB (trainees only see `{id, q}`).
5. **Improve grading** (`src/lib/ai.server.ts`):
   - When a quiz attempt has reference answers (we'll pass them through the new server function), the AI grader gets them as the marking key — tighter, more consistent scores than "grade against vague context".
6. **Re-seed Day 5/6/7** in the `days` table so the quizzes appear correctly linked. (Already linked — just verify.)

## Technical notes

- Curated bank is a plain TS file, not a DB table — fastest to maintain, no migration needed, and edits show up instantly.
- AI grading still runs (you wanted AI to catch lazy / copy-paste answers), but with the reference key it becomes a real marking scheme rather than free-form judgment.
- Anti-cheat focus guard, scorecard, and existing UI all stay as-is.

## One question for you

Each bank has more questions than a trainee sees per attempt — except KB where the count matches (30/30).

For SIP (15 available) and LGS (15 available): should every trainee answer **all 15** every attempt, or do you want me to keep a larger bank in the doc and pick a random subset? Going off your message, all 15 every time seems intended — confirm and I'll proceed that way.

After you approve, I'll link Google Docs and pull the questions.
