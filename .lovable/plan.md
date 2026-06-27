# Analyze Trainee Lead Sheet (Admin)

Goal: next to each trainee's submitted Google Sheet link in the admin view, add an **Analyze Sheet** button that runs an AI analysis and returns a quick read on **quantity + quality** of work — without you opening the sheet.

## What you'll see

On the admin trainee detail page (and as a column in the trainees list), beside the existing "Open trainee's Google Sheet ↗" link:

- **[Analyze Sheet]** button → opens a panel with:
  - Total rows / leads logged
  - Calls made (rows with a conversation note)
  - Interested / Not interested / Follow-up later / Unclear
  - Leads with missing phone or email (data hygiene)
  - Last activity date detected
  - 2–3 sentence AI summary on quality of conversation notes (generic vs specific, follow-up discipline)
  - Top 3 leads worth following up (AI pick based on notes)
- Result is cached per sheet for 10 min so re-clicks are instant/free.

## How it works (technical)

1. **Server fn** `analyzeTraineeSheet({ userId })` in `src/lib/sap.functions.ts` (admin-gated via `has_role('admin')`).
2. Reads `profiles.lead_sheet_url`, extracts the spreadsheet ID.
3. Fetches sheet values via the **Google Sheets connector gateway** (`GOOGLE_SHEETS_API_KEY` is already linked) — first sheet, range `A1:Z2000`.
4. Auto-detects header columns (name / phone / email / status / notes / date) by fuzzy header match.
5. Computes deterministic counts in code (total, calls, interested buckets, missing fields, last date) — these are facts, not AI guesses.
6. Sends a compact sample (headers + up to ~80 rows of notes/status) to **Lovable AI Gateway** (`google/gemini-2.5-flash`) for the qualitative summary + top-3 picks, returned as structured JSON.
7. Caches result in a new table `sheet_analyses (user_id, sheet_url, analyzed_at, result_json)` for 10 min reuse.
8. UI: new `<SheetAnalysisPanel />` in `src/components/sap/SheetAnalysisPanel.tsx`, wired into `_authenticated.admin.trainee.$id.tsx`. Optional small "Analyze" button on each row in `_authenticated.admin.index.tsx`.

## Important caveat to confirm

The Google Sheets connector authenticates as **your** Google account (`jiteshmanwani@...`). For the analyzer to read a trainee's sheet, the sheet must be **shared with that account** (or set to "Anyone with link can view"). If a sheet isn't accessible, the button will show: *"Sheet not shared with admin account — ask trainee to share view access."*

Two options — pick one:

- **(A)** Require trainees to set their sheet to "Anyone with link → Viewer" when submitting in Day 2 (add a one-line instruction + a validator hint). Simplest.
- **(B)** Add an instruction telling trainees to share their sheet specifically with the admin Google account.

Default plan assumes **(A)**. Confirm or switch to (B) and I'll adjust the Day 2 copy + error message.

## Files

- New: `src/components/sap/SheetAnalysisPanel.tsx`
- New migration: `sheet_analyses` table + RLS (admin read/write, service_role all) + GRANTs
- Edit: `src/lib/sap.functions.ts` (add `analyzeTraineeSheet`)
- Edit: `src/lib/ai.server.ts` (add `analyzeLeadSheet` helper using existing gateway)
- Edit: `src/routes/_authenticated.admin.trainee.$id.tsx` (mount panel)
- Edit: `src/routes/_authenticated.admin.index.tsx` (optional inline button)
