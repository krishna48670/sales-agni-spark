# SAP UI Build Plan

Backend (DB, auth, server functions, AI helpers) is in place. This plan covers the full UI layer.

## 1. Root shell & auth gates
- `src/routes/__root.tsx`: providers (QueryClient, Toaster), global nav, `<Outlet />`.
- `src/routes/index.tsx`: landing → redirect to `/login` or `/dashboard` based on session.
- `src/routes/login.tsx`: Google + email/password sign-in & sign-up tabs. New emails land in `pending` status.
- `src/routes/pending.tsx`: "Waiting for admin approval" screen.
- `src/routes/_authenticated.tsx`: layout that checks session + approved status; routes admin vs trainee.

## 2. Trainee experience (`/_authenticated/...`)
- `dashboard.tsx`: 15-day roadmap grid. Each day shows lock/unlock/done state. Sequential unlock based on `day_progress`. Sticky lead-drop banner + PAD reminder.
- `day.$dayNumber.tsx`: day detail with content_md, resource links, and the right widget(s):
  - Quiz widget (KB/SIP/LGS/topic/PPM/objection) — generates via AI, multi-question form, submit → AI grade, shows score + feedback.
  - NYC research widget (Day with `requires_nyc`): pick a prospect from the 14, get AI discovery questions, submit answers, AI grades.
  - Upload widget (`requires_upload`): file upload to `sap-uploads` bucket → server fn transcribes + scores (10-sec script, call recordings, PPT).
  - Self-review form (`requires_self_review`).
  - Presentation upload (`requires_presentation`) + interview question prep list.
  - "Mark day complete" gated by all requirements done.
- `pad.tsx`: daily Planned/Actual/Deficit log (one per date).
- `leads.tsx`: lead drop history + outcome log. Active drop shows 4-min countdown, "I called" + outcome notes + optional proof upload.
- Global `LeadDropBanner` component polling for active drops via server fn; browser Notification API for push.

## 3. Admin experience (`/_authenticated/admin/...`)
- `admin/index.tsx`: trainee list, approve/reject pending accounts, set working hours & reporting manager.
- `admin/trainee.$id.tsx`: per-trainee deep dive — day progress, all quiz attempts + AI scores, NYC responses, uploads, PAD reports, lead drops, self-review, final interview answers.
- `admin/leads.tsx`: manage `leads_pool` (add/edit/deactivate fake leads).
- `admin/leaderboard.tsx`: daily lead-drop response leaderboard.

## 4. Components & utilities
- `components/QuizRunner.tsx`, `NycResearchPanel.tsx`, `UploadDropzone.tsx`, `LeadDropBanner.tsx`, `DayCard.tsx`, `ScoreBadge.tsx`, `MarkdownView.tsx`.
- `hooks/useSession.ts`, `useApprovedProfile.ts`, `useActiveLeadDrop.ts`.
- `lib/sap.client.ts`: thin wrappers around `useServerFn` + react-query keys.

## 5. Design system
- Bold, conviction-led aesthetic: dark "trial by fire" theme — deep charcoal background, ember/orange primary accent (sales heat / agni), gold for "passed", muted red for "deficit/failed".
- Typography: **Archivo Black** display + **Inter Tight** body (distinct from generic AI defaults).
- Motion: framer-motion for day-unlock reveal, lead-drop banner slide-in with pulse, score reveal counter.
- Tokens defined in `src/styles.css` (oklch).

## 6. Server function additions (small)
- `getMyDashboard`, `getDayDetail(dayNumber)`, `submitDayCompletion`, `pollActiveLeadDrop`, `respondLeadDrop`, admin list/approve/inspect functions — fill any gaps in existing `sap.functions.ts`.

## 7. Polish
- Toast feedback (sonner), loading skeletons, empty states, error boundaries on every route.
- SEO: distinct `head()` per public route (login/landing).
- README with admin bootstrap instructions (manually insert first admin role via SQL).

## Build order
1. Design tokens + root layout + auth pages + pending screen.
2. Trainee dashboard + day detail shell (no widgets).
3. Quiz widget end-to-end.
4. NYC research widget.
5. Upload widget + PAD page.
6. Lead-drop banner + leads page.
7. Self-review + presentation + final submission.
8. Admin dashboard + trainee deep-dive + leads pool + leaderboard.
9. Polish, animations, empty states.

## Open question
First admin bootstrap: do you want me to seed your email as the first admin in a migration (give me the email), or should I add a one-time "claim admin" link gated by a secret code?
