## Plan

### What to do
Update the `resource_links` JSON for Day 1 in the `days` table so the "Intro 45-min Class" link points to `https://dc.jiteshmanwani.com/` instead of the current `https://example.com/intro-video`.

### How
Run a migration that updates the `resource_links` column on the `days` row where `day_number = 1`, changing only the URL for the link labeled "Intro 45-min Class".

No code or UI changes are needed — the link is rendered dynamically from the database on `/day/1`.

### Acceptance
- [ ] Day 1 "Intro 45-min Class" resource link opens `https://dc.jiteshmanwani.com/`.
- [ ] Build still passes.