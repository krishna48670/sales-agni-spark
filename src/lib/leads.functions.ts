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
const WORK_START_HOUR = 11; // inclusive
const WORK_END_HOUR = 18;   // exclusive (so slots between 11:00 and 17:59 IST)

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
  if (currentDay >= 8) return 20;
  if (currentDay >= 2) return 5 + Math.floor(Math.random() * 6); // 5..10
  return 0;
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
    const { data: trainees, error: tErr } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email")
      .eq("status", "approved")
      .eq("receives_leads", true)
      .order("created_at", { ascending: true });
    if (tErr) throw new Error(tErr.message);
    if (!trainees || trainees.length === 0) {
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

    const assignments = insertedLeads.map((lead) => {
      const trainee = trainees[cursor % trainees.length];
      cursor = (cursor + 1) % Math.max(trainees.length, 1);
      const offsetMs = Math.floor(Math.random() * 24 * 60 * 60 * 1000);
      const sendAt = new Date(Date.now() + offsetMs).toISOString();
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

    return {
      ok: true,
      imported: insertedLeads.length,
      assigned: assignments.length,
      trainees: trainees.length,
    };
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
