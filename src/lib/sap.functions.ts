import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  generateNycQuestions,
  generateQuiz,
  gradeQuiz,
  transcribeAndScoreScript,
} from "./ai.server";

/* ---------- profile/me ---------- */
export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    return {
      userId,
      profile,
      roles: (roles ?? []).map((r) => r.role),
      isAdmin: (roles ?? []).some((r) => r.role === "admin"),
      isApproved: profile?.status === "approved",
    };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      full_name: z.string().min(1).max(120).optional(),
      phone: z.string().max(30).optional(),
      working_hours_start: z.number().min(0).max(23).optional(),
      working_hours_end: z.number().min(0).max(23).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("profiles").update(data).eq("id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- days + progress ---------- */
export const listDaysWithProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: days }, { data: progress }] = await Promise.all([
      supabase.from("days").select("*").order("day_number"),
      supabase.from("day_progress").select("*").eq("user_id", userId),
    ]);
    const byDay = new Map((progress ?? []).map((p) => [p.day_id, p]));
    const list = (days ?? []).map((d, idx) => {
      const prev = (days ?? [])[idx - 1];
      const prevDone = !prev || byDay.get(prev.id)?.status === "completed";
      const own = byDay.get(d.id);
      const status = own?.status ?? (prevDone ? "unlocked" : "locked");
      return { ...d, progress: own ?? null, computed_status: status };
    });
    return { days: list };
  });

export const getDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ day_number: z.number().int() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: day, error } = await supabase
      .from("days")
      .select("*")
      .eq("day_number", data.day_number)
      .maybeSingle();
    if (error || !day) throw new Error("Day not found");

    // gate: previous day must be completed
    if (day.day_number > 1) {
      const { data: prev } = await supabase
        .from("days")
        .select("id")
        .eq("day_number", day.day_number - 1)
        .maybeSingle();
      if (prev) {
        const { data: prevProg } = await supabase
          .from("day_progress")
          .select("status")
          .eq("user_id", userId)
          .eq("day_id", prev.id)
          .maybeSingle();
        if (prevProg?.status !== "completed") {
          throw new Error(`Day ${day.day_number - 1} must be completed first.`);
        }
      }
    }

    // upsert in_progress
    const { data: existing } = await supabase
      .from("day_progress")
      .select("*")
      .eq("user_id", userId)
      .eq("day_id", day.id)
      .maybeSingle();
    if (!existing) {
      await supabase
        .from("day_progress")
        .insert({ user_id: userId, day_id: day.id, status: "unlocked" });
    }
    return { day, progress: existing };
  });

export const completeDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ day_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("day_progress")
      .upsert(
        {
          user_id: userId,
          day_id: data.day_id,
          status: "completed",
          completed_at: new Date().toISOString(),
        },
        { onConflict: "user_id,day_id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- quizzes ---------- */
const QuizKind = z.enum(["kb", "sip", "lgs", "topic", "ppm", "objection"]);

function quizSize(kind: string) {
  switch (kind) {
    case "kb":
      return 30;
    case "sip":
    case "lgs":
      return 10;
    case "topic":
      return 10;
    case "ppm":
      return 20;
    case "objection":
      return 8;
    default:
      return 10;
  }
}

function quizContext(kind: string) {
  switch (kind) {
    case "kb":
      return "JMAC Sales knowledge base covering SIP (Sales Implementation Program) and LGS (Lead Generation Services). Test understanding of who we are, what we sell, ideal customers, our methodology, and follow-up discipline.";
    case "sip":
      return "Sales Implementation Program (https://4monthssip.jiteshmanwani.com/) — a 4-month program where JMAC sets up the client's sales team, scripts, processes, CRM, and reporting so conversions and profit improve. Test understanding of deliverables, timeline, ideal client profile, pricing logic.";
    case "lgs":
      return "Lead Generation Services (https://marketing3mo.lovable.app) — JMAC runs performance marketing to deliver qualified leads to the client. Test understanding of channels used, lead quality SLAs, what client must do on their end.";
    case "topic":
      return "SIP recordings on three topics: (1) First impression on a call — first 10 seconds matter most. (2) Who is the best customer — profile + qualifiers. (3) How to take follow-ups — cadence, channels, what to say.";
    case "ppm":
      return "Profit Pro Max (https://ppm.profitpromax.in/) — a high-ticket workshop. Test understanding of the pitch script, the value proposition, and how to handle gatekeepers and qualify attendees.";
    case "objection":
      return "Generate realistic prospect objections about SIP, LGS, and PPM. Sample objections: 'too expensive', 'we tried marketing agencies before, no results', 'send me an email', 'I need to discuss with my partner', 'not the right time', 'how do I know this will work for my industry'. The trainee must respond persuasively, grounded in real product facts.";
    default:
      return "";
  }
}

export const startQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ kind: QuizKind, day_id: z.string().uuid().nullable().optional() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // reuse the latest in_progress attempt for this kind if exists
    const { data: existing } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", userId)
      .eq("kind", data.kind)
      .eq("status", "in_progress")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) return { attempt: existing };

    const questions = await generateQuiz({
      kind: data.kind,
      numQuestions: quizSize(data.kind),
      context: quizContext(data.kind),
    });
    const { data: inserted, error } = await supabase
      .from("quiz_attempts")
      .insert({
        user_id: userId,
        day_id: data.day_id ?? null,
        kind: data.kind,
        questions,
        status: "in_progress",
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { attempt: inserted };
  });

export const submitQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      attempt_id: z.string().uuid(),
      answers: z.array(z.object({ id: z.string(), a: z.string() })),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: attempt, error: e1 } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("id", data.attempt_id)
      .eq("user_id", userId)
      .single();
    if (e1 || !attempt) throw new Error("Attempt not found");

    const grade = await gradeQuiz({
      kind: attempt.kind,
      questions: attempt.questions as { id: string; q: string }[],
      answers: data.answers,
      context: quizContext(attempt.kind),
    });

    const { error: e2 } = await supabase
      .from("quiz_attempts")
      .update({
        answers: data.answers,
        ai_score: Math.round(grade.overallScore),
        ai_feedback: grade.perAnswer,
        ai_summary: grade.summary,
        status: "graded",
        graded_at: new Date().toISOString(),
      })
      .eq("id", attempt.id);
    if (e2) throw new Error(e2.message);
    return { score: grade.overallScore, summary: grade.summary, perAnswer: grade.perAnswer };
  });

/* ---------- NYC research ---------- */
export const listProspects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: prospects }, { data: responses }] = await Promise.all([
      supabase.from("prospect_profiles").select("*").order("display_order"),
      supabase.from("nyc_responses").select("*").eq("user_id", userId),
    ]);
    const byId = new Map((responses ?? []).map((r) => [r.prospect_id, r]));
    return {
      prospects: (prospects ?? []).map((p) => ({ ...p, response: byId.get(p.id) ?? null })),
    };
  });

export const startNyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ prospect_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("nyc_responses")
      .select("*")
      .eq("user_id", userId)
      .eq("prospect_id", data.prospect_id)
      .maybeSingle();
    if (existing && (existing.questions as unknown[]).length) return { response: existing };

    const { data: prospect } = await supabase
      .from("prospect_profiles")
      .select("*")
      .eq("id", data.prospect_id)
      .single();
    if (!prospect) throw new Error("Prospect not found");

    const questions = await generateNycQuestions(prospect);
    const { data: row, error } = await supabase
      .from("nyc_responses")
      .upsert(
        { user_id: userId, prospect_id: data.prospect_id, questions, answers: [] },
        { onConflict: "user_id,prospect_id" },
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { response: row };
  });

export const submitNyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      response_id: z.string().uuid(),
      answers: z.array(z.object({ id: z.string(), a: z.string() })),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error: e1 } = await supabase
      .from("nyc_responses")
      .select("*, prospect:prospect_profiles(*)")
      .eq("id", data.response_id)
      .eq("user_id", userId)
      .single();
    if (e1 || !row) throw new Error("Response not found");

    const prospect = row.prospect as {
      company_name: string;
      business: string;
      customers: string;
    };
    const grade = await gradeQuiz({
      kind: "nyc",
      questions: row.questions as { id: string; q: string }[],
      answers: data.answers,
      context: `Prospect: ${prospect.company_name}. Business: ${prospect.business}. Their customers: ${prospect.customers}. Grade depth of research and whether the trainee found a concrete need that SIP can solve.`,
    });

    const { error: e2 } = await supabase
      .from("nyc_responses")
      .update({
        answers: data.answers,
        ai_score: Math.round(grade.overallScore),
        ai_feedback: grade.perAnswer,
      })
      .eq("id", row.id);
    if (e2) throw new Error(e2.message);
    return { score: grade.overallScore, summary: grade.summary };
  });

/* ---------- 10-sec script scoring ---------- */
const TEN_SEC_SCRIPT = `Hi, is this {lead name}? (pause)
This is {your name} from {company name}.
"Main aapse poochna chahta tha, kya aap interested honge aisi implementation support mein jahan hum aapki company mein sales team aur sales systems ko set up karne mein help karein, taaki sales conversions aur profit dono improve ho sakein?"`;

export const scoreScriptTranscript = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ upload_id: z.string().uuid(), transcript: z.string().min(5) }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const result = await transcribeAndScoreScript({
      transcript: data.transcript,
      targetScript: TEN_SEC_SCRIPT,
    });
    const { error } = await supabase
      .from("uploads")
      .update({
        transcript: data.transcript,
        ai_score: Math.round(result.score),
        ai_feedback: result.feedback,
      })
      .eq("id", data.upload_id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return result;
  });

export const recordUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      kind: z.enum(["script_10sec", "call_recording", "proof_screenshot", "presentation"]),
      file_path: z.string().min(1),
      day_id: z.string().uuid().nullable().optional(),
      notes: z.string().max(2000).optional(),
      related_lead_drop_id: z.string().uuid().nullable().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("uploads")
      .insert({
        user_id: userId,
        kind: data.kind,
        file_path: data.file_path,
        day_id: data.day_id ?? null,
        notes: data.notes ?? null,
        related_lead_drop_id: data.related_lead_drop_id ?? null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { upload: row };
  });

/* ---------- leads game ---------- */
export const requestNextLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    // check working hours
    const { data: profile } = await supabase
      .from("profiles")
      .select("working_hours_start, working_hours_end")
      .eq("id", userId)
      .single();
    const hour = new Date().getHours();
    const start = profile?.working_hours_start ?? 10;
    const end = profile?.working_hours_end ?? 19;
    if (hour < start || hour >= end) {
      return { ok: false, reason: "outside_hours" as const };
    }

    // any active uncalled lead?
    const { data: active } = await supabase
      .from("lead_drops")
      .select("*")
      .eq("user_id", userId)
      .is("called_at", null)
      .order("dropped_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (active) return { ok: true, drop: active };

    // pick a random lead
    const { data: leads } = await supabase
      .from("leads_pool")
      .select("*")
      .eq("active", true)
      .limit(200);
    if (!leads || leads.length === 0) {
      return { ok: false, reason: "no_leads" as const };
    }
    const lead = leads[Math.floor(Math.random() * leads.length)];
    const proof_required = Math.random() < 0.3;
    const { data: drop, error } = await supabase
      .from("lead_drops")
      .insert({
        user_id: userId,
        lead_id: lead.id,
        lead_snapshot: lead,
        proof_required,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { ok: true as const, drop };
  });

export const logLeadCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      drop_id: z.string().uuid(),
      outcome: z.string().min(1).max(60),
      notes: z.string().max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: drop, error: e1 } = await supabase
      .from("lead_drops")
      .select("*")
      .eq("id", data.drop_id)
      .eq("user_id", userId)
      .single();
    if (e1 || !drop) throw new Error("Drop not found");
    const now = new Date();
    const delta = Math.round((now.getTime() - new Date(drop.dropped_at).getTime()) / 1000);
    const { error: e2 } = await supabase
      .from("lead_drops")
      .update({
        called_at: now.toISOString(),
        delta_seconds: delta,
        outcome: data.outcome,
        notes: data.notes,
      })
      .eq("id", drop.id);
    if (e2) throw new Error(e2.message);
    return { delta_seconds: delta, within_4_min: delta <= 240 };
  });

export const listMyDrops = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("lead_drops")
      .select("*")
      .eq("user_id", userId)
      .order("dropped_at", { ascending: false })
      .limit(50);
    const drops = data ?? [];
    const called = drops.filter((d) => d.delta_seconds !== null);
    const within4 = called.filter((d) => (d.delta_seconds ?? 9999) <= 240).length;
    return {
      drops,
      stats: {
        total: drops.length,
        called: called.length,
        within_4_min: within4,
        pct_within: called.length ? Math.round((within4 / called.length) * 100) : 0,
        avg_delta:
          called.length
            ? Math.round(called.reduce((s, d) => s + (d.delta_seconds ?? 0), 0) / called.length)
            : 0,
      },
    };
  });

/* ---------- PAD report ---------- */
export const upsertPad = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      report_date: z.string(),
      planned: z.string().max(2000),
      actual: z.string().max(2000),
      deficit: z.string().max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("pad_reports")
      .upsert({ user_id: userId, ...data }, { onConflict: "user_id,report_date" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const todayPad = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const today = new Date().toISOString().slice(0, 10);
    const { data } = await supabase
      .from("pad_reports")
      .select("*")
      .eq("user_id", userId)
      .eq("report_date", today)
      .maybeSingle();
    return { pad: data, date: today };
  });

/* ---------- self review ---------- */
export const getSelfReview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("self_reviews")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    return { review: data };
  });

export const saveSelfReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      learnings: z.string().max(4000),
      top_strengths: z.string().max(2000),
      top_weaknesses: z.string().max(2000),
      best_call_recording: z.string().max(1000),
      best_lead_handled: z.string().max(1000),
      missed_opportunity: z.string().max(2000),
      next_30_days_plan: z.string().max(4000),
      submit: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { submit, ...rest } = data;
    const payload = {
      user_id: userId,
      ...rest,
      ...(submit ? { submitted_at: new Date().toISOString() } : {}),
    };
    const { error } = await supabase
      .from("self_reviews")
      .upsert(payload, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- admin ---------- */
async function assertAdmin(userId: string) {
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden: admin only");
}

export const adminListTrainees = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { data: profiles } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    const { data: progress } = await supabaseAdmin
      .from("day_progress")
      .select("user_id, status");
    const counts = new Map<string, number>();
    (progress ?? []).forEach((p) => {
      if (p.status === "completed") counts.set(p.user_id, (counts.get(p.user_id) ?? 0) + 1);
    });
    return {
      trainees: (profiles ?? []).map((p) => ({
        ...p,
        completed_days: counts.get(p.id) ?? 0,
      })),
    };
  });

export const adminSetStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      user_id: z.string().uuid(),
      status: z.enum(["pending", "approved", "rejected"]),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ status: data.status })
      .eq("id", data.user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminGrantAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: data.user_id, role: "admin" }, { onConflict: "user_id,role" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminAddLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      lead_name: z.string().min(1).max(120),
      phone: z.string().min(1).max(40),
      business: z.string().max(200).optional(),
      source: z.string().max(60).optional(),
      notes: z.string().max(500).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin.from("leads_pool").insert(data);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminListLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { data } = await supabaseAdmin
      .from("leads_pool")
      .select("*")
      .order("created_at", { ascending: false });
    return { leads: data ?? [] };
  });

export const adminGetTraineeDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const [{ data: profile }, { data: progress }, { data: quizzes }, { data: drops }, { data: review }, { data: uploads }] =
      await Promise.all([
        supabaseAdmin.from("profiles").select("*").eq("id", data.user_id).maybeSingle(),
        supabaseAdmin
          .from("day_progress")
          .select("*, day:days(day_number, title)")
          .eq("user_id", data.user_id),
        supabaseAdmin
          .from("quiz_attempts")
          .select("*")
          .eq("user_id", data.user_id)
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("lead_drops")
          .select("*")
          .eq("user_id", data.user_id)
          .order("dropped_at", { ascending: false })
          .limit(100),
        supabaseAdmin.from("self_reviews").select("*").eq("user_id", data.user_id).maybeSingle(),
        supabaseAdmin
          .from("uploads")
          .select("*")
          .eq("user_id", data.user_id)
          .order("created_at", { ascending: false }),
      ]);
    return { profile, progress, quizzes, drops, review, uploads };
  });

/* ---------- bootstrap first admin (if no admins yet, current user becomes one) ---------- */
export const bootstrapAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { data: anyAdmin } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin")
      .limit(1)
      .maybeSingle();
    if (anyAdmin) return { ok: false, reason: "admin_exists" as const };
    await supabaseAdmin.from("user_roles").upsert(
      { user_id: userId, role: "admin" },
      { onConflict: "user_id,role" },
    );
    await supabaseAdmin
      .from("profiles")
      .update({ status: "approved" })
      .eq("id", userId);
    return { ok: true as const };
  });

/* ---------- leaderboard (lead game) ---------- */
export const adminLeaderboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    const { data: drops } = await supabaseAdmin
      .from("lead_drops")
      .select("user_id, delta_seconds, called_at")
      .gte("dropped_at", since.toISOString());
    const { data: profiles } = await supabaseAdmin.from("profiles").select("id, full_name, email");
    const byUser = new Map<string, { called: number; within: number; total: number }>();
    (drops ?? []).forEach((d) => {
      const cur = byUser.get(d.user_id) ?? { called: 0, within: 0, total: 0 };
      cur.total += 1;
      if (d.called_at) cur.called += 1;
      if ((d.delta_seconds ?? 9999) <= 240) cur.within += 1;
      byUser.set(d.user_id, cur);
    });
    const rows = (profiles ?? []).map((p) => ({
      ...p,
      ...(byUser.get(p.id) ?? { called: 0, within: 0, total: 0 }),
    }));
    rows.sort((a, b) => b.within - a.within || b.called - a.called);
    return { rows };
  });
