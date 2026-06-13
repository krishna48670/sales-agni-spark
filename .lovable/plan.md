## What I'm adding

Two new requirements to the 15-day training:

1. **Lead Tracking Sheet (Google Sheet)** — trainees create a Google Sheet on their Drive, set sharing to "Anyone with the link → Viewer", and upload the URL into their dashboard. Admin can then open it from the trainee detail page.
2. **FOCUSED — Off-Call SOP** — full content + a short quiz to confirm they internalised it.

## Recommended day placement (with reasoning)

**Lead Sheet → Day 2** ("Knowledge Base Deep Dive")
Leads start dropping from Day 2 onwards (your existing rule). The sheet must exist *before* the first lead lands, otherwise remarks go nowhere. Day 1 is orientation only, so Day 2 is the latest safe slot.

**FOCUSED Off-Call SOP → Day 8** ("First 10 Seconds — Script Practice")
Day 8 is where calling practice begins. FOCUSED is what they do *between* calls, so introducing it the same day calling starts is the natural anchor. Then it gets reinforced on **Day 15 (Buffer Day — Catch-Up + Daily Discipline)** as a daily checklist they tick off.

Alternative if you prefer earlier: Day 2 (alongside the lead sheet) — but Day 2 is already heavy with KB study, and FOCUSED only becomes meaningful once they're actually on calls. Day 8 is stronger.

## What gets built

### 1. Day 2 — Lead Sheet requirement

- Add SOP content to Day 2's `content_md`:
  - Why a lead sheet (one row per lead: name, date, status, objection, next follow-up, remarks)
  - Step-by-step: create Google Sheet → Share → "Anyone with the link" → role **Viewer** (screenshots / text walkthrough)
  - Required columns template they should copy
- New field on `profiles`: `lead_sheet_url` (text, nullable)
- New Day 2 task: "Submit your Lead Sheet URL" — input box + Save button on the Day 2 page, validates it's a `docs.google.com/spreadsheets/...` URL and that link sharing is set (we can only validate the URL shape; the viewer-access SOP is on them).
- `completeDay` for Day 2 blocks completion until `lead_sheet_url` is set.
- Admin: show the lead sheet link on `src/routes/_authenticated.admin.trainee.$id.tsx` (clickable, opens in new tab) and as a column on the admin trainees list.

### 2. Day 8 — FOCUSED Off-Call SOP

- Add full FOCUSED content (F-O-C-U-S-E-D with all sub-bullets you provided) to Day 8's `content_md`, above the 10-sec script section.
- New quiz kind `focused` (8–10 questions on what each letter stands for + what activity belongs in which bucket).
- Wire `quiz_kind = 'focused'` on Day 8 (Day 8 currently has no quiz, only an upload — both can coexist; QuizRunner already renders alongside uploads on other days).
- Add the quiz bank entries in `src/lib/quiz-bank.ts`.

### 3. Day 15 — FOCUSED daily checklist

- Day 15 ("Buffer Day — Catch-Up + Daily Discipline") gets a "FOCUSED daily checklist" callout reminding them this is the off-call rhythm going forward. No new task — just reinforcement copy.

## Technical details

- **Migration**: `ALTER TABLE profiles ADD COLUMN lead_sheet_url text;` (plus a CHECK trigger or app-level validation that it starts with `https://docs.google.com/spreadsheets/`).
- **Server fn**: `setLeadSheetUrl({ url })` in `sap.functions.ts`, with `requireSupabaseAuth`, updates own profile only.
- `**completeDay` guard**: when `day_number = 2`, refuse completion if `lead_sheet_url` is null.
- **Day content**: updated via `supabase--insert` UPDATE on `days.content_md` for day 2, 8, 15 — no migration needed for content.
- **Quiz bank**: extend `quiz-bank.ts` with `focused` set; extend `QUIZ_LABELS` map in `_authenticated.day.$day.tsx` with `focused: "FOCUSED — Off-Call SOP"`.
- **Admin trainee detail**: render `profile.lead_sheet_url` as a link in the header card.

## Open questions before I build

1. Confirm placements: **Day 2 (lead sheet)** and **Day 8 (FOCUSED + quiz)**, with Day 15 reinforcement — OK
2. For the lead sheet, do you want me to also provide a **template sheet** (a public Google Sheet URL with the columns pre-set) that trainees copy? Or just instruct them to build their own?give them template with sr no., lead name,ph no,email id, interest or not interested  & remarks 
3. FOCUSED quiz: 10 questions, 70% pass like other quizzes — OK  
  
  
Also Remember Remember one more thing that whenever trainee a sales training is going through the whole process and skipping something Sometimes it is skipped because I have added it later as an admin I have added it later in the software like for an example this thing the lead thing A few of them have already passed day two most of them and we are adding this in day two so it should pop up in their dashboard that you know this task is left so complete this
  &nbsp;