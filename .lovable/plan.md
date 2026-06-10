## Goal

Separate trainees into two groups so lead distribution targets only real, active salespeople — not demo/test accounts (e.g. Jitesh's own account).

## What changes

### 1. Database
Add a boolean column `receives_leads` on `public.profiles` (default `false`, safer — admin opts each person in).
- Backfill: set `receives_leads = false` for the owner account (`jiteshmanwani@gmail.com`) and any existing approved trainees stay `false` until admin flips them on. (Alternative: default `true` and only Jitesh false. I'll go with **default false** so no one is accidentally spammed — admin explicitly enables each real trainee.)

### 2. Lead distribution logic (`src/lib/leads.functions.ts → importLeads`)
Change the trainee query from:
```
status = 'approved'
```
to:
```
status = 'approved' AND receives_leads = true
```
If no eligible trainees → clear error: "No trainees are marked as lead recipients. Enable 'Receives leads' on at least one trainee."

### 3. Admin Trainees page (`/_authenticated/admin/`)
Visually split the list into two sections:
- **Active lead recipients** — approved trainees with `receives_leads = true`
- **Other accounts (demo / not receiving leads)** — everyone else (approved but toggled off, plus pending/rejected, plus admin/owner accounts)

Each approved trainee row gets a new toggle/switch: **"Receives leads"**. Flipping it calls a new server fn `adminSetReceivesLeads({ user_id, value })` and refetches the list.

A small badge on demo accounts: `DEMO` (gray) so it's instantly clear who is test-only.

### 4. New server function
`adminSetReceivesLeads` in `src/lib/sap.functions.ts`, admin-gated, updates `profiles.receives_leads`.

## What does NOT change
- Login, approval flow, onboarding form — untouched.
- Existing assignments already created — untouched (this only affects future imports).
- Leads page UI, CSV/Sheet upload flow — unchanged; only the pool of eligible recipients narrows.

## Technical notes
- Migration: `ALTER TABLE public.profiles ADD COLUMN receives_leads boolean NOT NULL DEFAULT false;`
- RLS on `profiles` already restricts writes; the new server fn uses `supabaseAdmin` after verifying `has_role(uid, 'admin')`, matching the pattern of `adminSetStatus`.
- Round-robin cursor in `lead_rotation_state` keeps working — it just rotates over the smaller, filtered list.

## Open question
Default value for `receives_leads`: **false** (safer, admin opts people in) or **true** (every approved trainee gets leads unless toggled off)? My plan above uses **false**. Tell me if you'd rather have **true**.
