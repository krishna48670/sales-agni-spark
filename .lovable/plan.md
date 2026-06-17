## Goal

Embed two Office Politics videos (from the shared Drive folder) into **Day 15** as a mandatory **Behavioral Conduct** module. Trainee must tick every listed conduct point before Day 15 can be marked complete. Agreement is recorded with timestamp for admin audit.

## Why Day 15

Day 15 is the program's final / commitment day. Office Politics is a lifelong workplace conduct standard, not a tactical skill — placing it at the end makes it a "graduation pledge" they enter the floor with, right alongside the FOCUSED daily checklist already on Day 15.

---

## What gets built

### 1. Day 15 content (DB content_md update)

New top section on the Day 15 page, above the existing FOCUSED checklist:

- **Office Politics — Behavioral Conduct (Mandatory)**
  - Short intro paragraph
  - Two embedded video players (Google Drive `/preview` iframes) from the folder you shared
  - "Agreement" block (rendered by a new component, not raw markdown) with the conduct points listed below
  - Day 15 cannot be marked complete until every point is ticked + a typed full-name acknowledgment is saved

### 2. Conduct points the trainee must tick

Each is a separate checkbox; all required:

1. I will not engage in gossip or backbiting about colleagues or management.
2. I will respect the hierarchy and chain of command.
3. I will not form or join cliques, factions, or "groupism" at work.
4. I will not discuss salary, incentives, or personal grievances with peers.
5. I will raise issues directly with my manager, never behind their back.
6. I will not spread rumors or forward unverified information.
7. I will keep client, lead, and internal data confidential.
8. I will take ownership of mistakes instead of blaming teammates.
9. I will support team decisions in public even when I disagreed in private.
10. I understand that violating these points is grounds for removal from the program / team.

### 3. New table: `behavioral_agreements`

Stores the signed acknowledgment per user.

Columns:
- `id uuid pk`
- `user_id uuid` → references `auth.users(id)`, unique
- `day int` (defaults 15, future-proof if we add more pledges)
- `points_agreed jsonb` (array of the exact point strings ticked)
- `full_name text` (typed signature)
- `signed_at timestamptz default now()`

RLS:
- Trainee: insert + select own row
- Admin: select all (via `has_role`)
- GRANT block for `authenticated` + `service_role` per project rules

### 4. New server functions (in `src/lib/sap.functions.ts`)

- `submitBehavioralAgreement({ points, fullName })` — validates all 10 points present, name non-empty, upserts the row for the current user
- `getMyBehavioralAgreement()` — returns the current user's signed row (or null) so the UI can show "Signed on …" state
- Update `completeDay` guard: when `day === 15`, require a `behavioral_agreements` row for the user; otherwise throw "Sign the Office Politics agreement first."

### 5. New component: `src/components/sap/BehavioralAgreement.tsx`

- Renders the 10 checkboxes + full-name input + Submit button
- Once signed, locks into read-only "✓ Signed by {name} on {date}" state
- Loaded inside Day 15 page above the FOCUSED checklist

### 6. Day 15 page wiring (`src/routes/_authenticated.day.$day.tsx`)

- When `day === 15`, render two Drive video embeds + `<BehavioralAgreement />` above the markdown content
- Dashboard banner (`_authenticated.dashboard.tsx`): if user is on/past Day 15 and hasn't signed, show "Sign the Office Politics conduct agreement to complete Day 15."

### 7. Admin visibility (`_authenticated.admin.trainee.$id.tsx`)

- Show "Office Politics Agreement: ✓ Signed by {name} on {date}" or "❌ Not signed" in the trainee detail card

---

## Video embed approach

The Drive folder you shared is set to "Anyone with the link → Viewer". I'll list the two files via the folder's public listing and embed each as:

```html
<iframe src="https://drive.google.com/file/d/{FILE_ID}/preview" allow="autoplay" />
```

If for some reason the two file IDs can't be enumerated at build time, I'll add a small admin-only input on Day 15 (or a constant in code) where you paste the two file IDs once — I'll confirm with you before falling back to that.

## Out of scope

- No quiz for this module (agreement-based, not knowledge-tested)
- No changes to the existing Day 15 FOCUSED checklist content
- No new role/permission model — uses existing `trainee` / `admin` roles
