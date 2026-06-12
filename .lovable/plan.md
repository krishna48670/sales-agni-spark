## What changes

All edits are content-only on existing `days` rows + a small label tweak in `_authenticated.day.$day.tsx`. No schema changes.

### Day 2 — add Calling Script + WhatsApp reporting + start tracker sheet

Add a **highlighted callout card** at the top of Day 2 (rendered like the existing "Watch first" card) containing:

- **Reporting rule:** From Day 2 onwards, every call you make must be reported in the **Sales WhatsApp group** — date, lead name, number, outcome.
- **Basic calling script** (4 steps):
  1. Ask the prospect's name to confirm you're speaking to the right person.
  2. Introduce yourself (your name + Jitesh Manwani's team).
  3. Open with the **customer-benefit line** for the 4-month Sales Implementation Program.
  4. Ask: "Can I share a 45-min class video with you? If it makes sense, I'll book a clarity call." — then book the clarity call.
- **Start your own Leads Tracker today** — a Google Sheet you maintain with: lead name, phone, email, what they said, next step. This becomes Day 13's deliverable, but it starts now.

### Day 8 — relabel right-hand upload + add instructions

Currently Day 8 has two uploads side-by-side: "10-sec script (audio)" and "Call recording". Change so it's clear the **right-hand upload = real calls to actual leads**:

- Add a short instruction block above the two uploads explaining: left = your practice 10-sec opener; right = **recording of an actual call you made to a real lead today** (not practice).
- Relabel the right upload from "Call recording" to **"Real call recording — actual lead"** with helper text "Upload one recording of a live call you made to a real lead. Practice takes don't count."
- This needs a tiny edit to `src/routes/_authenticated.day.$day.tsx` to pass a `helperText` prop, OR (simpler) bake the explanation into the Day 8 markdown above the uploads. **Preferred:** bake into markdown — no component changes.

### Day 10 — NYC selection guidance (14 prospects → pick 5)

Add to Day 10 description:

- You see 14 prospects below. **Pick any 5** you want to work on.
- For each of the 5: open the prospect → AI generates discovery questions → **use the custom GPT (Genie)** to research and draft the answers → paste the answers back into the discovery form → submit for AI grading.
- The goal: end the day with 5 prospects where you know exactly which questions to ask to sell them the SIP program.

(The existing NYC video callout already covers "how to use the custom GPTs" — no component change needed; this is just clearer copy in the description.)

### Day 13 — Leads Tracker Google Sheet deliverable

Day 13 in the DB is "Objection Handling — Lead Generation Services" (quiz). Add to its description a clearly-marked section:

- **Deliverable due today: your Leads Tracker Google Sheet.**
- You should have been maintaining this since Day 2.
- Required columns: **Lead Name · Phone · Email · Date Called · What the lead said · Next step / status**.
- Share the sheet link in the Sales WhatsApp group + paste it into your PAD report.

(No new upload slot needed — they share the sheet link via WhatsApp + PAD, matching how the rest of the program tracks soft deliverables.)

## Technical details

- All four edits run as a single `supabase--migration` doing `UPDATE public.days SET description = ... WHERE day_number IN (2, 8, 10, 13);` — concatenating new markdown sections onto existing `description` (or replacing where appropriate).
- The Day 2 callout uses plain markdown inside `description` — it renders through the existing `ReactMarkdown` block in `_authenticated.day.$day.tsx`. The "highlighted callout" feel is achieved with a `> ` blockquote + bold headers (the existing prose styles already render this distinctly). No new React component is added.
- No changes to: routes, RLS, types, server functions, or quiz logic.
- After migration: refresh Day 2/8/10/13 in the preview to verify rendering.

## Out of scope

- No new upload slot for the Leads Tracker Google Sheet (user asked them to maintain it themselves).
- No changes to NYC component, quiz components, or admin views.
- No changes to days 1, 3–7, 9, 11, 12, 14–17.
