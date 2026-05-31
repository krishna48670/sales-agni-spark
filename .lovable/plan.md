## Leads Pool: Upload + Auto-Distribute via Email

### Admin UI (`/admin/leads`)
New "Upload Leads" panel with two tabs:
1. **CSV upload** — drag/drop a .csv file. Expected columns: `lead_name`, `phone`, `business`, `source`, `notes` (flexible header matching, case-insensitive). Preview first 5 rows before import.
2. **Google Sheets link** — paste a Google Sheets URL. Parses the sheet via the connected Google Sheets connector (already linked) and reads the first tab.

Both flows show parsed preview → "Import N leads" button → inserts into `leads_pool`.

Also adds:
- Existing leads table with pagination, search, active/inactive toggle, delete.
- "Assignments" tab showing each lead → assigned trainee, scheduled send time, status (scheduled / sent / failed).

### Distribution model
- **Round-robin** across all `approved` trainees (ordered by `created_at`).
- On import, each new lead gets:
  - `assigned_user_id` — next trainee in rotation (rotation state stored per-import or via global counter table).
  - `scheduled_send_at` — `now() + random(0..24h)` (random minute granularity).
  - `status` = `scheduled`.

### Email delivery
- Gmail connector (`google_mail`) used to send from `jiteshmanwani@gmail.com` (the connected account).
- Server route `/api/public/hooks/dispatch-lead-emails` runs every 5 minutes via `pg_cron`. Picks all `scheduled` assignments with `scheduled_send_at <= now()`, sends each via Gmail API, marks `sent` (or `failed` with error).
- Email content: trainee gets lead details (name, phone, business, source, notes) + assignment note: "A new lead has been assigned to you. Please call within 24 hours and log the outcome in your Sales Implementation Program dashboard."
- Subject: `New Lead Assigned: {lead_name}`.

### Database changes (migration)
1. New table `lead_assignments`:
   - `lead_id` → `leads_pool.id`
   - `assigned_user_id` → `profiles.id`
   - `scheduled_send_at timestamptz`
   - `sent_at timestamptz nullable`
   - `status text` ('scheduled' | 'sent' | 'failed')
   - `error text nullable`
   - RLS: admins all; trainees see their own.
2. New table `lead_import_state` (single row) to track round-robin cursor.
3. Enable INSERT/UPDATE/DELETE for admins on `leads_pool` (currently locked).
4. Schedule pg_cron job calling the dispatch route every 5 min.

### Server functions (`src/lib/leads.functions.ts`)
- `parseGoogleSheet({ url })` — admin-only, fetches sheet via Google Sheets gateway, returns rows.
- `importLeads({ rows })` — admin-only, inserts into `leads_pool`, creates `lead_assignments` with round-robin user + random send time.
- `listAssignments({ filters })` — admin view.

### Server route (`src/routes/api/public/hooks/dispatch-lead-emails.ts`)
- Auth: `apikey` header = Supabase anon key.
- Picks due assignments, sends via Gmail gateway (`google_mail/users/me/messages/send` with base64url RFC2822), updates status.

### Files to create/edit
- `supabase/migrations/...sql` — tables, grants, RLS, pg_cron.
- `src/lib/leads.functions.ts` — server functions.
- `src/lib/leads.server.ts` — helpers (sheet parsing, email composing).
- `src/routes/api/public/hooks/dispatch-lead-emails.ts` — cron dispatcher.
- `src/routes/_authenticated.admin.leads.tsx` — extend with upload + assignments tabs.
- `src/components/admin/LeadUploadCsv.tsx`, `LeadUploadGoogleSheet.tsx`, `LeadAssignmentsTable.tsx`.

### Notes / assumptions
- The Gmail connector is connected to `jiteshmanwani@gmail.com` (builder account), so all emails go from that address — matches your request.
- Google Sheets URL must be accessible to the connected Google account (already connected by you).
- Random window = uniform random within next 24h per lead (per your choice).
- No per-product (SIP/LGS/PPM) tagging on leads in v1 — can add later.
