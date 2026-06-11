import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  extractSheetId,
  fetchGoogleSheetRows,
  normalizeLeadRow,
  sendGmail,
} from "./leads.server";

/* ---------- IST business-hours scheduling helpers ---------- */
// IST is UTC+5:30; we work entirely in IST minutes-of-day and an IST date cursor.
const IST_OFFSET_MIN = 330;
const WORK_START_HOUR = 10; // inclusive (10:00 IST)
const WORK_END_HOUR = 19;   // exclusive (last slot 18:59 IST, so window ends 7 PM)


function istNow(): Date {
  // A Date object whose UTC fields equal "now in IST" — useful for day/weekday math.
  return new Date(Date.now() + IST_OFFSET_MIN * 60_000);
}
function istWeekday(d: Date): number {
  return d.getUTCDay(); // 0 Sun … 6 Sat
}
function nextIstBusinessDay(d: Date): Date {
  const next = new Date(d);
  do {
    next.setUTCDate(next.getUTCDate() + 1);
  } while (istWeekday(next) === 0);
  return next;
}
// Convert "IST date + minutes-of-day" → real ISO timestamp.
function istToUtcIso(istDate: Date, minutesOfDay: number): string {
  const utcMs = Date.UTC(
    istDate.getUTCFullYear(),
    istDate.getUTCMonth(),
    istDate.getUTCDate(),
    0, 0, 0,
  ) + (minutesOfDay - IST_OFFSET_MIN) * 60_000;
  return new Date(utcMs).toISOString();
}
function dailyCapForDay(currentDay: number): number {
  if (currentDay >= 11) return 20;
  if (currentDay >= 2 && currentDay <= 10) return 5 + Math.floor(Math.random() * 6); // 5..10
  return 0; // Day 1 / no progress → skipped
}

/** Generate `count` scheduled ISO timestamps for a trainee, respecting Mon–Sat 11–18 IST and the daily cap. */
function generateSlotsForTrainee(count: number, currentDay: number): string[] {
  const slots: string[] = [];
  if (count <= 0) return slots;

  const now = istNow();
  let cursor = new Date(now);
  // Start tomorrow if today is Sunday or already past 18:00 IST.
  if (istWeekday(cursor) === 0) cursor = nextIstBusinessDay(cursor);

  while (slots.length < count) {
    const isToday = cursor.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);
    const minStart = WORK_START_HOUR * 60;
    const maxEnd = WORK_END_HOUR * 60;
    const todayMin = isToday ? Math.max(minStart, now.getUTCHours() * 60 + now.getUTCMinutes() + 1) : minStart;
    if (todayMin >= maxEnd) {
      cursor = nextIstBusinessDay(cursor);
      continue;
    }
    const cap = dailyCapForDay(currentDay);
    if (cap === 0) break;
    const todaySlots = Math.min(cap, count - slots.length);
    const picks: number[] = [];
    for (let i = 0; i < todaySlots; i++) {
      const minutes = todayMin + Math.floor(Math.random() * (maxEnd - todayMin));
      picks.push(minutes);
    }
    picks.sort((a, b) => a - b);
    for (const m of picks) slots.push(istToUtcIso(cursor, m));
    cursor = nextIstBusinessDay(cursor);
  }
  return slots;
}

async function trainingDayForUser(userId: string): Promise<number> {
  // Current "training day" = highest completed day_number + 1, capped at 15. 0 if none.
  const { data } = await supabaseAdmin
    .from("day_progress")
    .select("day_id, status, days:day_id ( day_number )")
    .eq("user_id", userId)
    .eq("status", "completed");
  let max = 0;
  for (const row of (data ?? []) as any[]) {
    const n = row.days?.day_number ?? 0;
    if (n > max) max = n;
  }
  return Math.min(max + 1, 15);
}

const LeadRowSchema = z.object({
  lead_name: z.string().min(1).max(200),
  phone: z.string().min(1).max(60),
  business: z.string().max(200).optional().default(""),
  source: z.string().max(60).optional().default("Upload"),
  notes: z.string().max(1000).optional().default(""),
  lead_date: z.string().max(60).optional().default(""),
  lead_time: z.string().max(60).optional().default(""),
  lead_email: z.string().max(200).optional().default(""),
  turnover: z.string().max(120).optional().default(""),
  lead_submitted_at: z.string().datetime().nullable().optional().default(null),
});

const ImportInput = z.object({
  rows: z.array(LeadRowSchema).min(1).max(50000),
});

/* ---------- Parse Google Sheet ---------- */
export const parseGoogleSheet = createServerFn({ method: "POST" })
  .inputValidator(z.object({ url: z.string().url() }))
  .handler(async ({ data }) => {
    const id = extractSheetId(data.url);
    if (!id) throw new Error("Could not find spreadsheet ID in URL");
    const { headers, rows, sheetTitle } = await fetchGoogleSheetRows(id);

    const normalized: Array<{
      lead_name: string; phone: string; business: string; source: string; notes: string; lead_date: string; lead_time: string; lead_email: string; turnover: string; lead_submitted_at: string | null;
    }> = [];
    const skipped: { row: number; reason: string }[] = [];
    const withKeys: Array<{ n: ReturnType<typeof normalizeLeadRow>; originalIndex: number }> = [];
    rows.forEach((r, i) => {
      const n = normalizeLeadRow(r);
      if (!n) skipped.push({ row: i + 2, reason: "Missing name or mobile number" });
      else withKeys.push({ n, originalIndex: i });
    });

    // Sort newest-first: by parsed date desc, fallback to original row order desc (later rows first).
    withKeys.sort((a, b) => {
      const ak = a.n?._sortKey ?? 0;
      const bk = b.n?._sortKey ?? 0;
      if (bk !== ak) return bk - ak;
      return b.originalIndex - a.originalIndex;
    });

    for (const { n } of withKeys) {
      if (!n) continue;
      const { _sortKey, ...rest } = n;
      normalized.push(rest);
    }

    return {
      sheetTitle,
      headers,
      previewRows: rows.slice(0, 5),
      normalized,
      skipped,
      total: normalized.length,
    };
  });

/* ---------- Import leads (round-robin assign + random schedule) ---------- */
export const importLeads = createServerFn({ method: "POST" })
  .inputValidator(ImportInput)
  .handler(async ({ data }) => {
    // Approved trainees who are flagged to receive leads (excludes demo/test accounts).
    const { data: traineesRaw, error: tErr } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email")
      .eq("status", "approved")
      .eq("receives_leads", true)
      .order("created_at", { ascending: true });
    if (tErr) throw new Error(tErr.message);

    const excludedEmails = new Set([
      "jitesh@jiteshmanwani.com",
      "jiteshmanwanioffice@gmail.com",
      "jiteshmanwani@gmail.com",
    ]);
    const trainees = (traineesRaw ?? []).filter((t) => !excludedEmails.has(t.email?.toLowerCase()?.trim()));

    if (trainees.length === 0) {
      throw new Error("No trainees are marked as lead recipients. Enable 'Receives leads' on at least one trainee in Admin → Trainees.");
    }


    // Insert leads in batches to avoid payload/row limits.
    const BATCH = 500;
    const insertedLeads: Array<{ id: string; lead_name: string; phone: string; business: string | null; source: string | null; notes: string | null; lead_date: string | null; lead_time: string | null; lead_email: string | null; turnover: string | null; lead_submitted_at: string | null }> = [];
    for (let i = 0; i < data.rows.length; i += BATCH) {
      const chunk = data.rows.slice(i, i + BATCH).map((r) => ({ ...r, active: true }));
      const { data: ins, error: lErr } = await supabaseAdmin
        .from("leads_pool")
        .insert(chunk)
        .select("id, lead_name, phone, business, source, notes, lead_date, lead_time, lead_email, turnover, lead_submitted_at");
      if (lErr) throw new Error(lErr.message);
      if (ins) insertedLeads.push(...(ins as typeof insertedLeads));
    }

    // Read & advance rotation cursor.
    const { data: state } = await supabaseAdmin
      .from("lead_rotation_state")
      .select("cursor")
      .eq("id", 1)
      .maybeSingle();
    let cursor = state?.cursor ?? 0;

    // Pre-compute current training day + per-trainee slot generator state.
    const trainingDays = new Map<string, number>();
    for (const t of trainees) {
      trainingDays.set(t.id, await trainingDayForUser(t.id));
    }
    const pendingByTrainee = new Map<string, string[]>(); // trainee.id -> queued slot ISOs
    function nextSlotFor(traineeId: string): string {
      const q = pendingByTrainee.get(traineeId) ?? [];
      if (q.length === 0) {
        const day = trainingDays.get(traineeId) ?? 0;
        // Generate a batch of slots (cap-respecting); refill 30 at a time.
        const fresh = generateSlotsForTrainee(30, Math.max(day, 2));
        q.push(...fresh);
      }
      const slot = q.shift()!;
      pendingByTrainee.set(traineeId, q);
      return slot;
    }

    const newCountByTrainee = new Map<string, number>();
    const assignments = insertedLeads.map((lead) => {
      // Skip trainees who shouldn't receive leads yet (Day 1 or no progress).
      let trainee = trainees[cursor % trainees.length];
      let attempts = 0;
      while ((trainingDays.get(trainee.id) ?? 0) < 2 && attempts < trainees.length) {
        cursor = (cursor + 1) % trainees.length;
        trainee = trainees[cursor % trainees.length];
        attempts++;
      }
      cursor = (cursor + 1) % Math.max(trainees.length, 1);
      const sendAt = nextSlotFor(trainee.id);
      newCountByTrainee.set(trainee.id, (newCountByTrainee.get(trainee.id) ?? 0) + 1);
      return {
        lead_id: lead.id,
        assigned_user_id: trainee.id,
        scheduled_send_at: sendAt,
        status: "scheduled",
      };
    });

    for (let i = 0; i < assignments.length; i += BATCH) {
      const { error: aErr } = await supabaseAdmin
        .from("lead_assignments")
        .insert(assignments.slice(i, i + BATCH));
      if (aErr) throw new Error(aErr.message);
    }

    await supabaseAdmin
      .from("lead_rotation_state")
      .update({ cursor, updated_at: new Date().toISOString() })
      .eq("id", 1);

    // Pool-notification emails: one summary per trainee per import (best-effort).
    let notified = 0;
    for (const t of trainees) {
      const n = newCountByTrainee.get(t.id) ?? 0;
      if (n === 0 || !t.email) continue;
      try {
        const subject = `${n} new lead${n === 1 ? "" : "s"} added to your LRMS pool`;
        const text = `Hi ${t.full_name || "there"},

${n} new lead${n === 1 ? " has" : "s have"} been added to your LRMS pool. They'll be released to you between 10 AM and 7 PM IST, Monday to Saturday.

Open your LRMS to track outcomes:
https://sales-agni-spark.lovable.app/lrms

— Sales Agni Spark Team`;
        const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#222;line-height:1.5">
          <h2 style="margin:0 0 12px">${n} new lead${n === 1 ? "" : "s"} in your LRMS</h2>
          <p>Hi ${t.full_name || "there"},</p>
          <p><strong>${n}</strong> new lead${n === 1 ? " has" : "s have"} been added to your LRMS pool. They will be released to you between <strong>10 AM and 7 PM IST</strong>, Monday to Saturday.</p>
          <p><a href="https://sales-agni-spark.lovable.app/lrms" style="display:inline-block;padding:10px 16px;background:#111;color:#fff;border-radius:6px;text-decoration:none">Open LRMS →</a></p>
          <p style="color:#666;font-size:13px">— Sales Agni Spark Team</p>
        </div>`;
        await sendGmail({ to: t.email, subject, htmlBody: html, textBody: text });
        notified++;
      } catch (err) {
        console.error("Pool notification failed", t.email, err);
      }
    }

    return {
      ok: true,
      imported: insertedLeads.length,
      assigned: assignments.length,
      trainees: trainees.length,
      notified,
    };
  });

/* ---------- Rebalance future scheduled assignments across all eligible trainees ----------
 * Pulls every future-scheduled, unsent assignment and re-distributes them round-robin
 * across all approved trainees with `receives_leads=true` who have completed Day 1
 * (training day >= 2). Uniqueness is enforced by the lead_assignments_lead_id_unique
 * constraint, so the same lead can never land on two trainees. Times are regenerated
 * Mon-Sat 10AM-7PM IST and respect the daily cap (5-10 per day through Day 10, then 20).
 */
export const rebalanceFutureAssignments = createServerFn({ method: "POST" })
  .handler(async () => {
    const excludedEmails = new Set([
      "jitesh@jiteshmanwani.com",
      "jiteshmanwanioffice@gmail.com",
      "jiteshmanwani@gmail.com",
    ]);

    const { data: traineesRaw } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email")
      .eq("status", "approved")
      .eq("receives_leads", true)
      .order("created_at", { ascending: true });

    const eligibles: { id: string; day: number }[] = [];
    for (const t of traineesRaw ?? []) {
      if (excludedEmails.has(t.email?.toLowerCase()?.trim() ?? "")) continue;
      const day = await trainingDayForUser(t.id);
      if (day >= 2) eligibles.push({ id: t.id, day });
    }
    if (eligibles.length === 0) {
      return { ok: false, reason: "No eligible trainees (need Day 1 completed)." };
    }

    const nowIso = new Date().toISOString();
    const { data: future } = await supabaseAdmin
      .from("lead_assignments")
      .select("id, lead_id")
      .eq("status", "scheduled")
      .is("sent_at", null)
      .gt("scheduled_send_at", nowIso)
      .order("scheduled_send_at", { ascending: true });

    if (!future || future.length === 0) {
      return { ok: true, rebalanced: 0, trainees: eligibles.length };
    }

    // Per-trainee slot generators (cap-aware).
    const queues = new Map<string, string[]>();
    function nextSlot(traineeId: string, day: number): string {
      const q = queues.get(traineeId) ?? [];
      if (q.length === 0) q.push(...generateSlotsForTrainee(30, Math.max(day, 2)));
      const s = q.shift()!;
      queues.set(traineeId, q);
      return s;
    }

    let cursor = 0;
    const updates: { id: string; assigned_user_id: string; scheduled_send_at: string }[] = [];
    for (const row of future) {
      const t = eligibles[cursor % eligibles.length];
      cursor++;
      updates.push({
        id: row.id,
        assigned_user_id: t.id,
        scheduled_send_at: nextSlot(t.id, t.day),
      });
    }

    // Apply updates in batches (per-row UPDATE — no upsert because we keep the row id).
    for (const u of updates) {
      await supabaseAdmin
        .from("lead_assignments")
        .update({ assigned_user_id: u.assigned_user_id, scheduled_send_at: u.scheduled_send_at })
        .eq("id", u.id);
    }

    return { ok: true, rebalanced: updates.length, trainees: eligibles.length };
  });

/* ---------- LRMS: trainee's own assignments ---------- */
export const listMyLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: assignments } = await supabaseAdmin
      .from("lead_assignments")
      .select("*")
      .eq("assigned_user_id", context.userId)
      .order("scheduled_send_at", { ascending: false })
      .limit(1000);
    if (!assignments || assignments.length === 0) return { assignments: [] };
    const leadIds = [...new Set(assignments.map((a) => a.lead_id))];
    const { data: leads } = await supabaseAdmin
      .from("leads_pool")
      .select("id, lead_name, phone, business, lead_email, turnover, lead_date, lead_time")
      .in("id", leadIds);
    const leadMap = new Map((leads ?? []).map((l) => [l.id, l]));
    return {
      assignments: assignments.map((a) => ({ ...a, lead: leadMap.get(a.lead_id) ?? null })),
    };
  });

/* ---------- LRMS: trainee updates outcome on their own assignment ---------- */
export const updateLeadOutcome = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      assignment_id: z.string().uuid(),
      call_connected: z.boolean().nullable(),
      outcome_notes: z.string().max(2000).nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await supabaseAdmin
      .from("lead_assignments")
      .update({
        call_connected: data.call_connected,
        outcome_notes: data.outcome_notes,
        outcome_updated_at: new Date().toISOString(),
      })
      .eq("id", data.assignment_id)
      .eq("assigned_user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Log call on assignment with auto-calculated delta ---------- */
export const logAssignmentCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      assignment_id: z.string().uuid(),
      call_connected: z.boolean(),
      outcome_notes: z.string().max(2000).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error: readErr } = await supabaseAdmin
      .from("lead_assignments")
      .select("id, assigned_user_id, sent_at, scheduled_send_at, called_at")
      .eq("id", data.assignment_id)
      .single();
    if (readErr || !row) throw new Error("Assignment not found");
    if (row.assigned_user_id !== context.userId) throw new Error("Not your lead");
    if (row.called_at) throw new Error("Already logged");

    const calledAt = new Date();
    const baseline = new Date(row.sent_at ?? row.scheduled_send_at);
    const delta = Math.max(0, Math.round((calledAt.getTime() - baseline.getTime()) / 1000));

    const { error } = await supabaseAdmin
      .from("lead_assignments")
      .update({
        called_at: calledAt.toISOString(),
        delta_seconds: delta,
        call_connected: data.call_connected,
        outcome_notes: data.outcome_notes ?? "",
        outcome_updated_at: calledAt.toISOString(),
      })
      .eq("id", data.assignment_id);
    if (error) throw new Error(error.message);
    return { ok: true, delta_seconds: delta, within_4_min: delta <= 240 };
  });



/* ---------- List assignments (admin view) ---------- */
export const listAssignments = createServerFn({ method: "GET" }).handler(async () => {
  const { data: assignments } = await supabaseAdmin
    .from("lead_assignments")
    .select("*")
    .order("scheduled_send_at", { ascending: true })
    .limit(500);

  if (!assignments || assignments.length === 0) return { assignments: [] };

  const leadIds = [...new Set(assignments.map((a) => a.lead_id))];
  const userIds = [...new Set(assignments.map((a) => a.assigned_user_id))];

  const [{ data: leads }, { data: profiles }] = await Promise.all([
    supabaseAdmin.from("leads_pool").select("id, lead_name, phone, business, lead_email, turnover, lead_date, lead_time").in("id", leadIds),
    supabaseAdmin.from("profiles").select("id, full_name, email").in("id", userIds),
  ]);

  const leadMap = new Map((leads ?? []).map((l) => [l.id, l]));
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return {
    assignments: assignments.map((a) => ({
      ...a,
      lead: leadMap.get(a.lead_id) ?? null,
      trainee: profileMap.get(a.assigned_user_id) ?? null,
    })),
  };
});

export const listImportedLeads = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await supabaseAdmin
    .from("leads_pool")
    .select("*")
    .order("lead_submitted_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(500);
  return { leads: data ?? [] };
});
