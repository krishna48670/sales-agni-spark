# Send lead emails via Lovable Emails

Right now `src/routes/api/public/hooks/dispatch-lead-emails.ts` sends each assigned lead through the Google Mail connector (`sendGmail`) using the user's Gmail account. Switch it over to the project's Lovable Email infrastructure so leads go out from `noreply@notify.sap.jiteshmanwani.com` (same sender/domain already used by the auth emails) and get retries, suppression checks, and logging for free.

## Changes

1. **`src/lib/leads.server.ts`**
   - Keep `composeLeadEmail`, `extractSheetId`, `fetchGoogleSheetRows`, `normalizeLeadRow` (Sheets/CSV still need Gmail-connector-independent parsing — Sheets stays as-is).
   - Add a new helper `enqueueLeadEmail({ to, subject, html, text, idempotencyKey })` that:
     - Creates a Supabase admin client (URL + `SUPABASE_SERVICE_ROLE_KEY`).
     - Inserts a `pending` row in `email_send_log` with `template_name: 'lead-assignment'`, `recipient_email`, and `message_id` (use the provided idempotency key so retries dedupe).
     - Calls `supabase.rpc('enqueue_email', { queue_name: 'transactional_emails', payload: { message_id, to, from: 'sales-agni-spark <noreply@notify.sap.jiteshmanwani.com>', sender_domain: 'notify.sap.jiteshmanwani.com', subject, html, text, purpose: 'transactional', label: 'lead-assignment', queued_at } })`.
     - Returns `{ messageId }`; throws on enqueue error.
   - `sendGmail` stays exported (nothing else uses it today, but leave it to avoid unrelated churn).

2. **`src/routes/api/public/hooks/dispatch-lead-emails.ts`**
   - Replace the `sendGmail(...)` call with `enqueueLeadEmail(...)`, passing `idempotencyKey: `lead-assign-${a.id}``.
   - On success, mark the assignment `status: 'sent'`, `sent_at: now`, and store the returned message id in `gmail_message_id` (keeps existing column; no schema change).
   - Error handling stays the same (mark `failed` with truncated error). Because the queue processor handles retries/suppression asynchronously, "sent" here means "queued for send" — acceptable and matches how the auth webhook works.

## Out of scope

- No changes to scheduling, caps, or which trainees receive leads.
- No schema migration or rename of `gmail_message_id`.
- Google Sheets ingestion still uses the Sheets connector — unrelated to email delivery.
