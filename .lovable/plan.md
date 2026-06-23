## What's being added

Three new pieces of training content, placed on the days where they're most useful.

---

### 1. T-Book (testimonial / nurturing library)

Link: `https://tbook.jiteshmanwani.com/`

Add as a resource on three days, each with cadence guidance and the B2B-vs-B2C audience-fit warning:

- **Day 3 — Sales Implementation Program**: "Send 1 nurturing piece / week" (longer sales cycle)
- **Day 8 — FOCUSED / First 10 Seconds**: full T-Book explainer (nurturing vs follow-up distinction, when to open T-Book, how to pick relevant content for the prospect)
- **Day 11 — Profit Pro Max**: "Send 1 nurturing piece every 3 days" (shorter sales cycle)

Implementation: `resource_links` row on Days 3 and 11; full markdown section on Day 8 (since FOCUSED's "S = Share Nurturing Content" maps directly to T-Book).

---

### 2. Four Sales Roles — Day 1 (Orientation)

New content section on Day 1 explaining the four roles:

1. **Appointment Setter** — sets appointments for the closer (most trainees here, ~80–90%)
2. **Closer** — meets the prospect, closes the deal, takes payment
3. **Customer Relationship Manager (CRM)** — takes over post-sale, onboards, serves the client
4. **Sales Coordinator** — internal role, coordinates Setter ↔ Closer ↔ CRM (not client-facing)

Plus a note: "You're most likely an appointment setter — confirm with your manager if unsure."

**Acknowledgement + mini-quiz gate**: Day 1 will only mark complete once the trainee:
- Ticks "I understand the four sales roles and know which one I'm in"
- Passes a 4-question quiz (one Q per role — which role does X?)

---

### 3. FOCUSED Off-Call SOP — Day 8 (full explainer with examples)

Day 8 already carries the `focused` quiz; right now the framework isn't taught on-page. Add a full explainer above the 10-sec script section:

Each letter gets a heading, 1-paragraph explanation, a real example, and the bullet checklist:

- **F — Follow Up**: pending / hot / proposal-sent / payment-pending / no-response leads
- **O — Organize LRMS/CRMS**: notes, status, next follow-up date, objections, buying reasons
- **C — Call Review**: good calls + own calls, mistakes, improvements
- **U — Understand the Next Lead**: research prospect, business, prepare questions + likely objections
- **S — Share Nurturing Content**: testimonials, case studies, educational, value-add → links to T-Book here
- **E — Educate Yourself**: product, industry, sales training, objection handling, scripts
- **D — Develop Belief**: success stories, client wins, case studies → strengthen belief in product/company/self

Memory line at the bottom: `FOCUSED = Follow Up → Organize CRM → Call Review → Understand Next Lead → Share Content → Educate Yourself → Develop Belief`

---

## Technical plan

**DB migration** (`supabase/migrations/<timestamp>_focused_tbook_roles.sql`):
- `UPDATE days` to extend `content_md` for Day 1 (4 roles), Day 8 (FOCUSED explainer + T-Book section), Day 3 and Day 11 (T-Book cadence note)
- `UPDATE days` to append T-Book to `resource_links` JSONB on Days 3, 8, 11
- Extend Day 1 with a small quiz_kind value or handle via a new flag — see below

**Day 1 acknowledgement + 4-question role quiz**:
- Add `quiz_kind = 'roles'` to Day 1 (`UPDATE days SET quiz_kind = 'roles' WHERE day_number = 1`)
- Add the 4 role questions to `src/lib/quiz-bank.ts` under a new `roles` bank
- Update `QUIZ_LABELS` in `src/routes/_authenticated.day.$day.tsx` with `roles: "Sales Roles"`
- Acknowledgement checkbox: reuse the lightweight pattern from `BehavioralAgreement` but trimmed — single tick + name not needed; store in a new tiny table OR piggy-back on a `day_progress` field. Simplest: add an `acknowledgements` JSONB to `day_progress` (or new `role_acknowledgements` table). Plan defaults to a new `role_acknowledgements` table (user_id, acknowledged_at) with RLS + GRANTs.
- `completeDay` server fn: when `day_number = 1`, require both the acknowledgement row AND a passing `roles` quiz attempt.

**Files touched**:
- New migration (content + Day 1 quiz_kind + new `role_acknowledgements` table with grants/RLS)
- `src/lib/quiz-bank.ts` — add `roles` question set (4 Qs)
- `src/lib/sap.functions.ts` — extend `completeDay` Day-1 gate; add `acknowledgeRoles` + `getMyRoleAcknowledgement` server fns
- `src/components/sap/RoleAcknowledgement.tsx` — new component (checkbox + save)
- `src/routes/_authenticated.day.$day.tsx` — render `<RoleAcknowledgement />` on Day 1, add `roles` to `QUIZ_LABELS`

## Out of scope

- No changes to admin views
- No new uploads or PAD requirements
- T-Book is treated as a static external link only (no embed, no tracking)
