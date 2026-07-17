import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  generateQuiz,
  gradeQuiz,
  gradeNycQuestions,
  gradeObjectionRubric,
  transcribeAndScoreScript,
} from "./ai.server";
import { BANKS, RUBRIC_BANKS, type BankItem, type RubricItem } from "./quiz-bank";

/* ---------- profile/me ---------- */
export const getMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId, claims } = context;
    const email = (claims as any)?.email ?? "";

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    const { data: rolesRows } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    const roles = (rolesRows ?? []).map((r) => r.role);

    return {
      userId,
      email,
      profile: profile ?? null,
      roles,
      isAdmin: roles.includes("admin"),
      isApproved: profile?.status === "approved",
      needsOnboarding: !profile || !profile.full_name || !profile.phone,
    };
  });



export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      full_name: z.string().min(1).max(120).optional(),
      phone: z.string().max(30).optional(),
      email: z.string().email().max(255).optional(),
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

/* ---------- program deadline (20-day soft clock) ---------- */
export const ensureProgramStarted = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { data: p } = await supabaseAdmin
      .from("profiles")
      .select("program_started_at")
      .eq("id", userId)
      .maybeSingle();
    if (p?.program_started_at) return { ok: true, started_at: p.program_started_at };
    const now = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ program_started_at: now })
      .eq("id", userId)
      .is("program_started_at", null);
    if (error) throw new Error(error.message);
    return { ok: true, started_at: now };
  });

export const markWelcomeSeen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ welcome_seen_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSetTraineeDeadlineDays = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      user_id: z.string().uuid(),
      days: z.number().int().min(15).max(120),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ program_deadline_days: data.days })
      .eq("id", data.user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- days + progress ---------- */
export const listDaysWithProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { data: days, error } = await supabaseAdmin.from("days").select("*").order("day_number");
    if (error) throw new Error(error.message);

    const { data: progressRows } = await supabaseAdmin
      .from("day_progress")
      .select("day_id, status, completed_at")
      .eq("user_id", userId);
    const progressByDay = new Map((progressRows ?? []).map((p) => [p.day_id, p]));

    const sorted = (days ?? []).slice().sort((a, b) => a.day_number - b.day_number);
    let prevCompleted = true; // Day 1 always unlocked
    const list = sorted.map((d) => {
      const progress = progressByDay.get(d.id) ?? null;
      const isCompleted = progress?.status === "completed";
      const status = isCompleted ? "completed" : prevCompleted ? "unlocked" : "locked";
      prevCompleted = isCompleted;
      return { ...d, progress, computed_status: status };
    });
    return { days: list };
  });

export const getDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ day_number: z.number().int() }))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: day, error } = await supabaseAdmin
      .from("days")
      .select("*")
      .eq("day_number", data.day_number)
      .maybeSingle();
    if (error || !day) throw new Error("Day not found");

    if (day.day_number > 1) {
      const { data: prevDay } = await supabaseAdmin
        .from("days")
        .select("id")
        .eq("day_number", day.day_number - 1)
        .maybeSingle();
      if (prevDay) {
        const { data: prevProgress } = await supabaseAdmin
          .from("day_progress")
          .select("status")
          .eq("user_id", userId)
          .eq("day_id", prevDay.id)
          .maybeSingle();
        if (prevProgress?.status !== "completed") {
          throw new Error(`Complete Day ${day.day_number - 1} first.`);
        }
      }
    }

    const { data: progress } = await supabaseAdmin
      .from("day_progress")
      .select("*")
      .eq("user_id", userId)
      .eq("day_id", day.id)
      .maybeSingle();

    return { day, progress: progress ?? null };
  });

export const setLeadSheetUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      url: z
        .string()
        .trim()
        .url()
        .max(500)
        .refine(
          (u) => /^https:\/\/(docs\.google\.com\/spreadsheets|drive\.google\.com)\//i.test(u),
          { message: "Must be a Google Sheets / Google Drive link (https://docs.google.com/spreadsheets/...)" },
        ),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("profiles").update({ lead_sheet_url: data.url }).eq("id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const submitBehavioralAgreement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      points: z.array(z.string().min(1).max(500)).min(10).max(20),
      fullName: z.string().trim().min(2).max(120),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("behavioral_agreements").upsert(
      {
        user_id: userId,
        day: 15,
        points_agreed: data.points,
        full_name: data.fullName,
        signed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,day" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getMyBehavioralAgreement = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("behavioral_agreements")
      .select("*")
      .eq("user_id", userId)
      .eq("day", 15)
      .maybeSingle();
    return { agreement: data ?? null };
  });

/* ---------- Day 1 — four sales roles acknowledgement ---------- */
export const acknowledgeRoles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("role_acknowledgements")
      .upsert({ user_id: userId, acknowledged_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getMyRoleAcknowledgement = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("role_acknowledgements")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    return { acknowledgement: data ?? null };
  });

export const completeDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ day_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Day-specific completion gates
    const { data: dayRow } = await supabaseAdmin
      .from("days")
      .select("day_number")
      .eq("id", data.day_id)
      .maybeSingle();
    if (dayRow?.day_number === 1) {
      const { data: ack } = await supabaseAdmin
        .from("role_acknowledgements")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();
      if (!ack) {
        throw new Error("Tick the 'I understand the four sales roles' acknowledgement above before marking Day 1 complete.");
      }
      const { data: attempts } = await supabaseAdmin
        .from("quiz_attempts")
        .select("ai_score")
        .eq("user_id", userId)
        .eq("day_id", data.day_id)
        .eq("kind", "roles")
        .order("created_at", { ascending: false })
        .limit(1);
      const best = attempts?.[0]?.ai_score ?? null;
      if (best === null || best < 75) {
        throw new Error("Score at least 75% on the Sales Roles quiz before marking Day 1 complete.");
      }
    }
    if (dayRow?.day_number === 2) {
      const { data: prof } = await supabaseAdmin
        .from("profiles")
        .select("lead_sheet_url")
        .eq("id", userId)
        .maybeSingle();
      if (!prof?.lead_sheet_url) {
        throw new Error("Submit your Lead Tracking Sheet URL above before marking Day 2 complete.");
      }
    }
    if (dayRow?.day_number === 15) {
      const { data: agreement } = await supabaseAdmin
        .from("behavioral_agreements")
        .select("id")
        .eq("user_id", userId)
        .eq("day", 15)
        .maybeSingle();
      if (!agreement) {
        throw new Error("Sign the Office Politics Behavioral Conduct agreement above before marking Day 15 complete.");
      }
    }


    const { error } = await supabase.from("day_progress").upsert(
      {
        user_id: userId,
        day_id: data.day_id,
        status: "completed",
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,day_id" },
    );
    if (error) throw new Error(error.message);

    // Rebalance future unsent assignments whenever this trainee is (or just became)
    // eligible AND currently holds zero future assignments. This covers:
    //  - Day 1 just completed (newly eligible)
    //  - Later day completed but the Day-1 hook missed (e.g. receives_leads was
    //    toggled on after Day 1, or the rebalance errored silently).
    try {
      const { count: futureMine } = await supabaseAdmin
        .from("lead_assignments")
        .select("id", { count: "exact", head: true })
        .eq("assigned_user_id", userId)
        .eq("status", "scheduled")
        .is("sent_at", null)
        .gt("scheduled_send_at", new Date().toISOString());
      const { data: prof } = await supabaseAdmin
        .from("profiles")
        .select("receives_leads, status")
        .eq("id", userId)
        .maybeSingle();
      if ((futureMine ?? 0) === 0 && prof?.receives_leads && prof?.status === "approved") {
        const { rebalanceFutureAssignments } = await import("./leads.functions");
        await rebalanceFutureAssignments();
      }
    } catch (err) {
      console.error("auto-rebalance after day complete failed", err);
    }

    return { ok: true };
  });

/* ---------- quizzes ---------- */
const QuizKind = z.enum([
  "kb",
  "sip",
  "lgs",
  "topic",
  "ppm",
  "focused",
  "objection",
  "objection_sip",
  "objection_lgs",
  "objection_ppm",
  "roles",
  "office_politics",
]);

function quizSize(kind: string) {
  switch (kind) {
    case "kb":
      return 30;
    case "sip":
      return 15;
    case "lgs":
      return 15;
    case "topic":
      return 10;
    case "ppm":
      return 15;
    case "focused":
      return 10;
    case "objection":
    case "objection_sip":
    case "objection_lgs":
    case "objection_ppm":
      return 10;
    default:
      return 10;
  }
}

const PRODUCT_FACTS_SIP =
  "Sales Implementation Program (SIP) — 4-month implementation program that builds the sales team and systems. Jitesh personally takes both weekly online calls (90 min each) plus a monthly full-day offline session. Systems installed: Hiring Funnel, SIM-based CRM (~₹15k/10 users, third-party), Sales Call Analyzer, Client Portal, private WhatsApp group with the client team + JMAC team + Jitesh. 30-day money-back guarantee. 12 businesses per batch. Promise: double profits in 12 months. Costs disclosed separately: SIM CRM, Meta ad spend for hiring ~₹5–7k/candidate, extra offline attendees ~₹2k. Proof: Rajni Singh ₹0→₹30L/month, Sayali ₹45L/month, Vicky 50% jump, Shiv Offset 40% growth. For ₹1Cr+ business owners. Contact: 7000079000.";

const PRODUCT_FACTS_LGS =
  "Lead Generation Services (LGS) — 4-month service. Two models: (1) Ad-Based — 100% done-for-you ad funnels (strategy → lead magnet → landing page → creatives → ad management → follow-up automation → tracking). (2) Outreach-Based — a dedicated JMAC resource doing LinkedIn Sales Navigator prospecting for B2B (Dream 100 list, daily prospecting, multi-touch sequences, ~2–3 meetings/week). Ad spend is NOT included; client pays the platform directly. Quality engineered via Lead Sheet Pro scoring/filtering, auto-qualifying questions, nurturing. Follow-up: WhatsApp flows, email sequences, 14–21 day cadence, voice-note scripts, hot-lead extraction. 30-day money-back guarantee. 20 businesses per batch. Goal: 2X leads/pipeline in 12 months. For ₹1Cr+ business owners. Contact: 7000079000.";

const PRODUCT_FACTS_PPM =
  "Profit Pro Max (PPM) — 1-day live workshop (full-day implementation, 9 AM–6 PM). Delhi, Eros Hotel, 7 June 2026. Standard ₹4,999 / VIP ₹9,999 — both 1+1 (bring one person). VIP adds premium seating, priority entry, Inner Circle Lunch with JM, stage opportunity, photo with JM, exclusive networking. Includes meals + Profit Pro Max Workbook + lifetime access to recordings. 100% money-back guarantee. Teaches the 5K Model (ideal customer, irresistible offer, where to promote, where to sell, follow-up). Built for ₹1Cr+ owners scaling to ₹5–10Cr. Front-end event that can lead into SIP. Jitesh's credentials: MBA, 13+ years, 500+ owners trained (30,000+ across brand), ₹100Cr+ in client revenue, 50+ industries, trusted by ITC, Tata International, TBZ. Contact: 7000079000.";

function quizContext(kind: string) {
  switch (kind) {
    case "kb":
      return "JMAC Sales knowledge base covering the Sales Implementation Program and the Lead Generation Services. Test understanding of who we are, what we sell, ideal customers, our methodology, and follow-up discipline.";
    case "sip":
      return "Sales Implementation Program (https://4monthssip.jiteshmanwani.com/) — a 4-month program where JMAC sets up the client's sales team, scripts, processes, CRM, and reporting so conversions and profit improve. Test understanding of deliverables, timeline, ideal client profile, pricing logic.";
    case "lgs":
      return "Lead Generation Services (https://4monthlgs.jiteshmanwani.com/) — JMAC runs performance marketing to deliver qualified leads to the client. Test understanding of channels used, lead quality SLAs, what client must do on their end.";
    case "topic":
      return "Sales Implementation Program recordings on three topics: (1) First impression on a call — first 10 seconds matter most. (2) Who is the best customer — profile + qualifiers. (3) How to take follow-ups — cadence, channels, what to say.";
    case "ppm":
      return "Profit Pro Max (https://ppm.profitpromax.in/) — a one-day implementation workshop for business owners. Test understanding of the calling script: opener, discovery questions, bridge to the workshop, handling 'just send details / busy / not interested', fee framing, and closing the registration.";
    case "objection_sip":
      return PRODUCT_FACTS_SIP;
    case "objection_lgs":
      return PRODUCT_FACTS_LGS;
    case "objection_ppm":
      return PRODUCT_FACTS_PPM;
    case "objection":
      return "Generate realistic prospect objections about the Sales Implementation Program, the Lead Generation Services, and Profit Pro Max. The trainee must respond persuasively, grounded in real product facts.";
    default:
      return "";
  }
}

// Fisher–Yates
function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Build the per-attempt question payload sent to the client.
// For curated MCQ banks (kb/sip/lgs) we ALSO embed the answer key on the
// stored row (private to the server) but strip it before returning.
function buildBankQuestions(kind: string): BankItem[] | null {
  const bank = BANKS[kind];
  if (!bank) return null;
  return shuffle(bank);
}

function buildRubricQuestions(kind: string): RubricItem[] | null {
  const bank = RUBRIC_BANKS[kind];
  if (!bank) return null;
  return shuffle(bank);
}

function stripAnswers(items: BankItem[]) {
  return items.map(({ id, q, options }) => ({ id, q, options }));
}

function stripRubric(items: RubricItem[]) {
  return items.map(({ id, q }) => ({ id, q }));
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
    if (existing) {
      // Strip answer key / rubric from any stored bank questions before returning.
      const qs = (existing.questions as unknown as Array<Record<string, unknown>>) ?? [];
      const safe: Array<{ id: string; q: string; options?: Record<string, string> }> = qs.map((q) => {
        const {
          correct: _c,
          explanation: _e,
          must_hit: _mh,
          bonus: _b,
          red_flags: _rf,
          ...rest
        } = q as BankItem & RubricItem & Record<string, unknown>;
        return rest as { id: string; q: string; options?: Record<string, string> };
      });
      return { attempt: { ...existing, questions: safe } };
    }

    const bankQs = buildBankQuestions(data.kind);
    const rubricQs = bankQs ? null : buildRubricQuestions(data.kind);
    const questions = bankQs ?? rubricQs ?? (await generateQuiz({
      kind: data.kind as Exclude<typeof data.kind, "focused" | "roles" | "office_politics">,
      numQuestions: quizSize(data.kind),
      context: quizContext(data.kind),
    }));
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
    const safeQuestions: Array<{ id: string; q: string; options?: Record<string, string> }> = bankQs
      ? stripAnswers(bankQs)
      : rubricQs
        ? stripRubric(rubricQs)
        : ((inserted.questions as unknown) as Array<{ id: string; q: string }>);
    return { attempt: { ...inserted, questions: safeQuestions } };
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

    const storedQs = (attempt.questions as unknown as Array<Record<string, unknown>>) ?? [];
    const isBank = storedQs.some((q) => "correct" in q && "options" in q);
    const isRubric = !isBank && storedQs.some((q) => "must_hit" in q);

    let overallScore: number;
    let perAnswer: Array<{
      id: string;
      score: number;
      feedback: string;
      missed_must_hits?: string[];
      hit_bonuses?: string[];
      red_flags_triggered?: string[];
      coaching?: string;
    }>;
    let summary: string;

    if (isBank) {
      // Deterministic MCQ grading from the stored answer key.
      const byId = new Map(
        storedQs.map((q) => [String(q.id), q as unknown as BankItem]),
      );
      let correctCount = 0;
      perAnswer = data.answers.map((a) => {
        const item = byId.get(a.id);
        if (!item) return { id: a.id, score: 0, feedback: "Question not found." };
        const picked = (a.a || "").trim().toUpperCase().charAt(0);
        const isCorrect = picked === item.correct;
        if (isCorrect) correctCount += 1;
        const chosenText = (item.options as Record<string, string>)[picked] ?? "(no answer)";
        const correctText = item.options[item.correct];
        return {
          id: a.id,
          score: isCorrect ? 100 : 0,
          feedback: isCorrect
            ? `Correct. ${item.explanation}`
            : `Incorrect. You chose ${picked || "—"}) ${chosenText}. Correct answer: ${item.correct}) ${correctText}. ${item.explanation}`,
        };
      });
      overallScore = data.answers.length
        ? Math.round((correctCount / data.answers.length) * 100)
        : 0;
      summary = `${correctCount} / ${data.answers.length} correct.`;
    } else if (isRubric) {
      const items = storedQs as unknown as RubricItem[];
      const grade = await gradeObjectionRubric({
        kind: attempt.kind,
        items,
        answers: data.answers,
        productFacts: quizContext(attempt.kind),
      });
      overallScore = grade.overallScore;
      perAnswer = grade.perAnswer;
      summary = grade.summary;
    } else {
      const grade = await gradeQuiz({
        kind: attempt.kind,
        questions: storedQs as unknown as { id: string; q: string }[],
        answers: data.answers,
        context: quizContext(attempt.kind),
      });
      overallScore = grade.overallScore;
      perAnswer = grade.perAnswer;
      summary = grade.summary;
    }

    const { error: e2 } = await supabase
      .from("quiz_attempts")
      .update({
        answers: data.answers,
        ai_score: Math.round(overallScore),
        ai_feedback: perAnswer,
        ai_summary: summary,
        status: "graded",
        graded_at: new Date().toISOString(),
      })
      .eq("id", attempt.id);
    if (e2) throw new Error(e2.message);
    return { score: overallScore, summary, perAnswer };
  });

/* ---------- one-at-a-time objection grading ---------- */
const OBJECTION_KINDS = new Set(["objection_sip", "objection_lgs", "objection_ppm", "objection"]);

export const gradeObjectionOne = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      attempt_id: z.string().uuid(),
      question_id: z.string(),
      answer: z.string(),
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
    if (attempt.status !== "in_progress") throw new Error("Attempt already graded");
    if (!OBJECTION_KINDS.has(attempt.kind)) throw new Error("Not an objection attempt");

    const storedQs = (attempt.questions as unknown as RubricItem[]) ?? [];
    const item = storedQs.find((q) => String(q.id) === data.question_id);
    if (!item) throw new Error("Question not found");

    // Prevent duplicate scoring of the same question.
    const existingFeedback = Array.isArray(attempt.ai_feedback)
      ? (attempt.ai_feedback as Array<{ id: string; score: number; feedback: string }>)
      : [];
    if (existingFeedback.some((f) => f.id === data.question_id)) {
      const f = existingFeedback.find((x) => x.id === data.question_id)!;
      return { score: f.score, feedback: f.feedback };
    }

    const grade = await gradeObjectionRubric({
      kind: attempt.kind,
      items: [item],
      answers: [{ id: data.question_id, a: data.answer }],
      productFacts: quizContext(attempt.kind),
    });
    const one = grade.perAnswer[0];

    const existingAnswers = Array.isArray(attempt.answers)
      ? (attempt.answers as Array<{ id: string; a: string }>)
      : [];
    const nextAnswers = [
      ...existingAnswers.filter((a) => a.id !== data.question_id),
      { id: data.question_id, a: data.answer },
    ];
    const nextFeedback = [...existingFeedback, one];

    const { error: e2 } = await supabase
      .from("quiz_attempts")
      .update({ answers: nextAnswers, ai_feedback: nextFeedback })
      .eq("id", attempt.id);
    if (e2) throw new Error(e2.message);

    return { score: one.score, feedback: one.feedback };
  });

export const finalizeObjectionAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ attempt_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: attempt, error: e1 } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("id", data.attempt_id)
      .eq("user_id", userId)
      .single();
    if (e1 || !attempt) throw new Error("Attempt not found");
    if (!OBJECTION_KINDS.has(attempt.kind)) throw new Error("Not an objection attempt");

    const storedQs = (attempt.questions as unknown as RubricItem[]) ?? [];
    const perAnswer = Array.isArray(attempt.ai_feedback)
      ? (attempt.ai_feedback as Array<{ id: string; score: number; feedback: string }>)
      : [];
    if (perAnswer.length < storedQs.length) {
      throw new Error(`Answer all ${storedQs.length} objections before finishing.`);
    }
    const overallScore = perAnswer.length
      ? Math.round(perAnswer.reduce((s, p) => s + (p.score || 0), 0) / perAnswer.length)
      : 0;
    const passed = perAnswer.filter((p) => p.score >= 70).length;
    const summary = `Overall ${overallScore}/100 across ${perAnswer.length} objections — ${passed} at or above the 70 pass bar. Review the coaching notes and re-run any objection where you scored under 70.`;

    if (attempt.status !== "graded") {
      const { error: e2 } = await supabase
        .from("quiz_attempts")
        .update({
          ai_score: overallScore,
          ai_summary: summary,
          status: "graded",
          graded_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);
      if (e2) throw new Error(e2.message);
    }
    return { score: overallScore, summary, perAnswer };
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
    if (existing) return { response: existing };

    const { data: row, error } = await supabase
      .from("nyc_responses")
      .upsert(
        { user_id: userId, prospect_id: data.prospect_id, questions: [], answers: [] },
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
      questions: z.array(z.object({ q: z.string().min(3) })).min(5),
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
      contact_name: string;
      business: string;
      customers: string;
    };
    const questions = data.questions.map((x, i) => ({ id: `q${i + 1}`, q: x.q.trim() }));
    const grade = await gradeNycQuestions({ prospect, questions });

    const { error: e2 } = await supabase
      .from("nyc_responses")
      .update({
        questions,
        answers: [],
        ai_score: Math.round(grade.overallScore),
        ai_feedback: grade.perQuestion,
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
    const { error: e2 } = await supabase
      .from("lead_drops")
      .update({
        called_at: now.toISOString(),
        outcome: data.outcome,
        notes: data.notes,
      })
      .eq("id", drop.id);
    if (e2) throw new Error(e2.message);
    return { ok: true };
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
    const called = drops.filter((d) => d.called_at);
    return {
      drops,
      stats: {
        total: drops.length,
        called: called.length,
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
    const { data: progress } = await supabaseAdmin.from("day_progress").select("user_id, status");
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

export const adminSetReceivesLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid(), value: z.boolean() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ receives_leads: data.value })
      .eq("id", data.user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    if (data.user_id === context.userId) throw new Error("You cannot delete your own account.");
    // Clean up child rows that don't cascade from auth.users
    await supabaseAdmin.from("lead_assignments").delete().eq("assigned_user_id", data.user_id);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.user_id);
    await supabaseAdmin.from("profiles").delete().eq("id", data.user_id);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id);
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
      .order("lead_submitted_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    return { leads: data ?? [] };
  });

export const adminGetTraineeDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const [
      { data: profile },
      { data: progress },
      { data: quizzes },
      { data: drops },
      { data: review },
      { data: uploads },
      { data: pads },
    ] = await Promise.all([
      supabaseAdmin.from("profiles").select("*").eq("id", data.user_id).maybeSingle(),
      supabaseAdmin
        .from("day_progress")
        .select("*, day:days(day_number, title, quiz_kind, requires_nyc, requires_upload, requires_presentation, requires_self_review)")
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
        .limit(500),
      supabaseAdmin.from("self_reviews").select("*").eq("user_id", data.user_id).maybeSingle(),
      supabaseAdmin
        .from("uploads")
        .select("*")
        .eq("user_id", data.user_id)
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("pad_reports")
        .select("id, report_date")
        .eq("user_id", data.user_id),
    ]);

    const { data: behavioralAgreement } = await supabaseAdmin
      .from("behavioral_agreements")
      .select("*")
      .eq("user_id", data.user_id)
      .eq("day", 15)
      .maybeSingle();

    const scorecard = computeScorecard({
      progress: progress ?? [],
      quizzes: quizzes ?? [],
      drops: drops ?? [],
      uploads: uploads ?? [],
      pads: pads ?? [],
      review,
      totalDaysInProgram: 15,
    });

    return { profile, progress, quizzes, drops, review, uploads, pads, scorecard, behavioralAgreement };
  });


export const adminGetUploadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ file_path: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { data: signed, error } = await supabaseAdmin.storage
      .from("sap-uploads")
      .createSignedUrl(data.file_path, 60 * 10);
    if (error || !signed) throw new Error(error?.message ?? "Could not sign URL");
    return { url: signed.signedUrl };
   });


/* ---------- admin: by-day views ---------- */
export const adminListDaysSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const [
      { data: days },
      { data: approved },
      { data: progress },
      { data: uploads },
      { data: quizzes },
      { data: pads },
    ] = await Promise.all([
      supabaseAdmin.from("days").select("id, day_number, title, quiz_kind, requires_nyc, requires_upload, requires_presentation, requires_self_review").order("day_number"),
      supabaseAdmin.from("profiles").select("id").eq("status", "approved"),
      supabaseAdmin.from("day_progress").select("user_id, day_id, status, completed_at"),
      supabaseAdmin.from("uploads").select("user_id, day_id"),
      supabaseAdmin.from("quiz_attempts").select("user_id, day_id"),
      supabaseAdmin.from("pad_reports").select("user_id, report_date"),
    ]);

    const approvedIds = new Set((approved ?? []).map((p) => p.id));
    const totalTrainees = approvedIds.size;

    const summary = (days ?? []).map((d) => {
      const dayProgress = (progress ?? []).filter((p) => p.day_id === d.id && approvedIds.has(p.user_id));
      const completed = dayProgress.filter((p) => p.status === "completed").length;
      const uploadCount = (uploads ?? []).filter((u) => u.day_id === d.id && approvedIds.has(u.user_id)).length;
      const quizCount = (quizzes ?? []).filter((q) => q.day_id === d.id && approvedIds.has(q.user_id)).length;
      // PAD: count PADs filed on the same date a trainee completed this day
      let padCount = 0;
      dayProgress.forEach((p) => {
        if (!p.completed_at) return;
        const date = new Date(p.completed_at).toISOString().slice(0, 10);
        if ((pads ?? []).some((pd) => pd.user_id === p.user_id && pd.report_date === date)) padCount += 1;
      });
      return {
        ...d,
        totals: { totalTrainees, completed, uploads: uploadCount, quizzes: quizCount, pads: padCount },
      };
    });

    return { days: summary, totalTrainees };
  });

export const adminGetDayDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ day_number: z.number().int().min(1).max(15) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);

    const { data: day } = await supabaseAdmin
      .from("days")
      .select("*")
      .eq("day_number", data.day_number)
      .maybeSingle();
    if (!day) throw new Error("Day not found");

    const { data: approved } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, phone")
      .eq("status", "approved")
      .order("full_name");
    const approvedIds = (approved ?? []).map((p) => p.id);

    const [
      { data: progress },
      { data: uploads },
      { data: quizzes },
      { data: pads },
      { data: nyc },
      { data: reviews },
      { data: agreements },
    ] = await Promise.all([
      supabaseAdmin.from("day_progress").select("*").eq("day_id", day.id).in("user_id", approvedIds.length ? approvedIds : ["00000000-0000-0000-0000-000000000000"]),
      supabaseAdmin.from("uploads").select("*").eq("day_id", day.id),
      supabaseAdmin.from("quiz_attempts").select("*").eq("day_id", day.id),
      supabaseAdmin.from("pad_reports").select("*"),
      day.requires_nyc ? supabaseAdmin.from("nyc_responses").select("*") : Promise.resolve({ data: [] as any[] }),
      day.requires_self_review ? supabaseAdmin.from("self_reviews").select("*") : Promise.resolve({ data: [] as any[] }),
      day.day_number === 15 ? supabaseAdmin.from("behavioral_agreements").select("*").eq("day", 15) : Promise.resolve({ data: [] as any[] }),
    ]);

    const rows = (approved ?? []).map((p) => {
      const prog = (progress ?? []).find((x) => x.user_id === p.id) ?? null;
      const userUploads = (uploads ?? []).filter((u) => u.user_id === p.id);
      const userQuizzes = (quizzes ?? []).filter((q) => q.user_id === p.id);
      let pad = null;
      if (prog?.completed_at) {
        const date = new Date(prog.completed_at).toISOString().slice(0, 10);
        pad = (pads ?? []).find((pd) => pd.user_id === p.id && pd.report_date === date) ?? null;
      }
      const nycResp = (nyc ?? []).find((n: any) => n.user_id === p.id) ?? null;
      const selfReview = (reviews ?? []).find((r: any) => r.user_id === p.id) ?? null;
      const agreement = (agreements ?? []).find((a: any) => a.user_id === p.id) ?? null;
      return { profile: p, progress: prog, uploads: userUploads, quizzes: userQuizzes, pad, nyc: nycResp, selfReview, agreement };
    });

    return { day, rows };
  });





/* ---------- final scorecard ----------
   Two pillars, 50/50: ACTION TAKER (do they act?) + COACHABILITY (do they learn?). */
type ScorecardInput = {
  progress: { status: string; completed_at: string | null }[];
  quizzes: { ai_score: number | null; status: string }[];
  drops: { called_at: string | null; delta_seconds: number | null; outcome: string | null }[];
  uploads: { ai_score: number | null }[];
  pads: { report_date: string }[];
  review: { submitted_at: string | null } | null;
  totalDaysInProgram: number;
};

function computeScorecard(i: ScorecardInput) {
  /* ===== ACTION TAKER (50) — does the person actually DO the work? ===== */

  // A1. Follow-up discipline (25) — % of leads called (no timing penalty)
  const totalDrops = i.drops.length;
  const called = i.drops.filter((d) => d.called_at).length;
  const callRate = totalDrops ? called / totalDrops : 0;
  const followUp = Math.round(callRate * 25);

  // A2. Effort & volume (15) — uploads + lead volume handled
  const uploadScore = Math.min(1, i.uploads.length / 10);
  const volumeScore = Math.min(1, totalDrops / 30);
  const effort = Math.round(uploadScore * 8 + volumeScore * 7);

  // A3. Task completion (10) — did they actually finish the daily tasks?
  const completedDays = i.progress.filter((p) => p.status === "completed").length;
  const dayRate = Math.min(1, completedDays / i.totalDaysInProgram);
  const taskCompletion = Math.round(dayRate * 10);

  const actionTaker = followUp + effort + taskCompletion; // /50

  /* ===== COACHABILITY (50) — can the person learn & improve? ===== */

  // C1. Quiz performance (20) — picks up new knowledge
  const graded = i.quizzes.filter((q) => q.ai_score != null);
  const avgQuiz = graded.length
    ? graded.reduce((s, q) => s + (q.ai_score ?? 0), 0) / graded.length
    : 0;
  const knowledge = Math.round((avgQuiz / 100) * 20);

  // C2. Practice quality (15) — AI scores on uploaded recordings/scripts
  const gradedUploads = i.uploads.filter((u) => u.ai_score != null);
  const avgUpload = gradedUploads.length
    ? gradedUploads.reduce((s, u) => s + (u.ai_score ?? 0), 0) / gradedUploads.length
    : 0;
  const practiceQuality = Math.round((avgUpload / 100) * 15);

  // C3. Daily reflection (10) — PADs filed (planned/actual/deficit = learning loop)
  const padRate = Math.min(1, i.pads.length / i.totalDaysInProgram);
  const reflection = Math.round(padRate * 10);

  // C4. Self-awareness (5) — submitted final self-review
  const selfReview = i.review?.submitted_at ? 5 : 0;

  const coachability = knowledge + practiceQuality + reflection + selfReview; // /50

  const total = actionTaker + coachability;

  let verdict: "trainable" | "promising" | "needs_more_time" | "not_a_fit";
  if (total >= 75 && actionTaker >= 30 && coachability >= 30) verdict = "trainable";
  else if (total >= 60 && actionTaker >= 25) verdict = "promising";
  else if (total >= 40) verdict = "needs_more_time";
  else verdict = "not_a_fit";

  return {
    total,
    verdict,
    pillars: {
      actionTaker: { score: actionTaker, max: 50 },
      coachability: { score: coachability, max: 50 },
    },
    breakdown: {
      followUp: { score: followUp, max: 25, callRate: Math.round(callRate * 100), called, totalDrops },
      effort: { score: effort, max: 15, uploads: i.uploads.length, drops: totalDrops },
      taskCompletion: { score: taskCompletion, max: 10, completedDays, totalDays: i.totalDaysInProgram },
      knowledge: { score: knowledge, max: 20, avgQuiz: Math.round(avgQuiz), quizzesTaken: graded.length },
      practiceQuality: { score: practiceQuality, max: 15, avgUpload: Math.round(avgUpload), uploadsGraded: gradedUploads.length },
      reflection: { score: reflection, max: 10, padsFiled: i.pads.length, totalDays: i.totalDaysInProgram },
      selfReview: { score: selfReview, max: 5, submitted: !!i.review?.submitted_at },
    },
  };
}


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
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });
    await supabaseAdmin.from("profiles").update({ status: "approved" }).eq("id", userId);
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
      .select("user_id, called_at")
      .gte("dropped_at", since.toISOString());
    const { data: profiles } = await supabaseAdmin.from("profiles").select("id, full_name, email");
    const byUser = new Map<string, { called: number; total: number }>();
    (drops ?? []).forEach((d) => {
      const cur = byUser.get(d.user_id) ?? { called: 0, total: 0 };
      cur.total += 1;
      if (d.called_at) cur.called += 1;
      byUser.set(d.user_id, cur);
    });
    const rows = (profiles ?? []).map((p) => ({
      ...p,
      ...(byUser.get(p.id) ?? { called: 0, total: 0 }),
    }));
    rows.sort((a, b) => b.called - a.called || b.total - a.total);
    return { rows };
  });

export const adminListTraineesProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);

    const [
      { data: profiles },
      { data: days },
      { data: progress },
      { data: quizzes },
      { data: assignments },
      { data: drops },
      { data: pads },
      { data: reviews },
      { data: uploads },
    ] = await Promise.all([
      supabaseAdmin.from("profiles").select("*").order("created_at", { ascending: false }),
      supabaseAdmin.from("days").select("day_number, title").order("day_number"),
      supabaseAdmin.from("day_progress").select("user_id, day_id, status, started_at, completed_at"),
      supabaseAdmin.from("quiz_attempts").select("user_id, ai_score"),
      supabaseAdmin.from("lead_assignments").select("assigned_user_id, status, sent_at"),
      supabaseAdmin.from("lead_drops").select("user_id, called_at"),
      supabaseAdmin.from("pad_reports").select("user_id, report_date"),
      supabaseAdmin.from("self_reviews").select("user_id, submitted_at"),
      supabaseAdmin.from("uploads").select("user_id, created_at"),
    ]);

    // Map day_id -> day_number/title (day_progress.day_id references days.id; fetch the join map)
    const { data: dayRows } = await supabaseAdmin.from("days").select("id, day_number, title");
    const dayById = new Map((dayRows ?? []).map((d) => [d.id, d]));
    const allDays = (days ?? []).slice().sort((a, b) => a.day_number - b.day_number);
    const totalDays = allDays.length || 15;

    const trainees = (profiles ?? []).map((p) => {
      const userProgress = (progress ?? []).filter((x) => x.user_id === p.id);
      const dayMap = new Map<number, { status: string; completed_at: string | null; started_at: string | null }>();
      for (const pr of userProgress) {
        const d = dayById.get(pr.day_id);
        if (!d) continue;
        dayMap.set(d.day_number, { status: pr.status, completed_at: pr.completed_at, started_at: pr.started_at });
      }

      const dayGrid = allDays.map((d) => {
        const entry = dayMap.get(d.day_number);
        let status: "done" | "in_progress" | "pending" = "pending";
        if (entry?.status === "completed") status = "done";
        else if (entry && (entry.started_at || entry.status === "in_progress")) status = "in_progress";
        return { day: d.day_number, title: d.title, status, completed_at: entry?.completed_at ?? null };
      });

      const completedDays = dayGrid.filter((g) => g.status === "done").length;
      // current day = first non-done, capped at totalDays
      const firstPending = dayGrid.find((g) => g.status !== "done");
      const currentDay = firstPending ? firstPending.day : totalDays;

      const userQuizzes = (quizzes ?? []).filter((q) => q.user_id === p.id);
      const quizCount = userQuizzes.length;
      const quizAvg = quizCount
        ? Math.round(userQuizzes.reduce((s, q) => s + (q.ai_score ?? 0), 0) / quizCount)
        : 0;

      const userAssigns = (assignments ?? []).filter((a) => a.assigned_user_id === p.id);
      const leads = {
        assigned: userAssigns.length,
        sent: userAssigns.filter((a) => a.status === "sent").length,
        pending: userAssigns.filter((a) => a.status !== "sent" && a.status !== "failed").length,
        failed: userAssigns.filter((a) => a.status === "failed").length,
      };

      const userDrops = (drops ?? []).filter((d) => d.user_id === p.id);
      const called = userDrops.filter((d) => d.called_at).length;

      const userPads = (pads ?? []).filter((x) => x.user_id === p.id);
      const review = (reviews ?? []).find((r) => r.user_id === p.id);

      const userUploads = (uploads ?? []).filter((u) => u.user_id === p.id);

      const stamps: number[] = [];
      for (const pr of userProgress) if (pr.completed_at) stamps.push(new Date(pr.completed_at).getTime());
      for (const a of userAssigns) if (a.sent_at) stamps.push(new Date(a.sent_at).getTime());
      for (const d of userDrops) if (d.called_at) stamps.push(new Date(d.called_at).getTime());
      for (const u of userUploads) if (u.created_at) stamps.push(new Date(u.created_at).getTime());
      const lastActivityAt = stamps.length ? new Date(Math.max(...stamps)).toISOString() : null;

      return {
        id: p.id,
        full_name: p.full_name,
        email: p.email,
        phone: p.phone,
        status: p.status,
        receives_leads: p.receives_leads,
        program_started_at: (p as any).program_started_at ?? null,
        program_deadline_days: (p as any).program_deadline_days ?? 20,
        currentDay,
        completedDays,
        totalDays,
        dayGrid,
        quizzes: { count: quizCount, avgScore: quizAvg },
        leads: { ...leads, called },
        pads: { filed: userPads.length, total: totalDays },
        selfReviewSubmitted: !!review?.submitted_at,
        lastActivityAt,
      };
    });

    // Today's sent leads (IST date)
    const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const sentToday = (assignments ?? []).filter(
      (a) => a.status === "sent" && a.sent_at && new Date(a.sent_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) === todayIST,
    ).length;

    const kpis = {
      totalTrainees: trainees.length,
      activeRecipients: trainees.filter((t) => t.status === "approved" && t.receives_leads).length,
      sentToday,
      avgCompletedDays: trainees.length
        ? Math.round((trainees.reduce((s, t) => s + t.completedDays, 0) / trainees.length) * 10) / 10
        : 0,
      totalDays,
    };

    return { trainees, kpis };
  });

/* ---------- Admin: analyze trainee Lead Tracking Sheet ---------- */
export const adminAnalyzeLeadSheet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("lead_sheet_url, full_name")
      .eq("id", data.user_id)
      .maybeSingle();

    const url = profile?.lead_sheet_url ?? "";
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    if (!match) {
      throw new Error("Trainee has not submitted a valid Google Sheets URL.");
    }
    const spreadsheetId = match[1];

    const lovableKey = process.env.LOVABLE_API_KEY;
    const sheetsKey = process.env.GOOGLE_SHEETS_API_KEY;
    if (!lovableKey || !sheetsKey) {
      throw new Error("Sheets connector not configured on server.");
    }

    // Get first sheet name from spreadsheet metadata
    const metaRes = await fetch(
      `https://connector-gateway.lovable.dev/google_sheets/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
      { headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": sheetsKey } },
    );
    if (!metaRes.ok) {
      const body = await metaRes.text();
      if (metaRes.status === 403 || metaRes.status === 404) {
        throw new Error("Can't access this sheet. Ask the trainee to set sharing to 'Anyone with the link → Viewer'.");
      }
      throw new Error(`Sheets metadata failed (${metaRes.status}): ${body.slice(0, 200)}`);
    }
    const meta = (await metaRes.json()) as { sheets?: { properties?: { title?: string } }[] };
    const sheetTitle = meta.sheets?.[0]?.properties?.title ?? "Sheet1";
    const range = `${sheetTitle}!A1:Z2000`;

    const valuesRes = await fetch(
      `https://connector-gateway.lovable.dev/google_sheets/v4/spreadsheets/${spreadsheetId}/values/${range}`,
      { headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": sheetsKey } },
    );
    if (!valuesRes.ok) {
      const body = await valuesRes.text();
      throw new Error(`Sheets read failed (${valuesRes.status}): ${body.slice(0, 200)}`);
    }
    const values = ((await valuesRes.json()) as { values?: string[][] }).values ?? [];
    if (values.length === 0) {
      throw new Error("Sheet is empty.");
    }

    const headers = (values[0] ?? []).map((h) => String(h ?? "").trim());
    const rows = values.slice(1).filter((r) => r.some((c) => String(c ?? "").trim() !== ""));

    const findCol = (...keywords: string[]) =>
      headers.findIndex((h) => {
        const lower = h.toLowerCase();
        return keywords.some((k) => lower.includes(k));
      });

    const colName = findCol("name", "lead", "prospect");
    const colPhone = findCol("phone", "mobile", "contact number");
    const colEmail = findCol("email", "mail");
    const colStatus = findCol("interest", "status", "outcome");
    const colNotes = findCol("remark", "note", "conversation", "comment");

    const isInterested = (v: string) => /^|interest/i.test(v) && /\binterested\b/i.test(v) && !/not\s*interested/i.test(v);
    const isNotInterested = (v: string) => /not\s*interested/i.test(v) || /\bno\b/i.test(v) && /interest/i.test(v);
    const isFollowUp = (v: string) => /follow\s*up|callback|later|maybe/i.test(v);

    let interested = 0, notInterested = 0, followUp = 0, unclear = 0, called = 0, missingPhone = 0, missingEmail = 0;
    for (const r of rows) {
      const status = String(r[colStatus] ?? "").trim();
      const notes = String(r[colNotes] ?? "").trim();
      const phone = String(r[colPhone] ?? "").trim();
      const email = String(r[colEmail] ?? "").trim();
      if (notes.length > 0) called++;
      if (!phone) missingPhone++;
      if (!email) missingEmail++;

      if (isNotInterested(status) || isNotInterested(notes)) notInterested++;
      else if (isInterested(status) || /\binterested\b/i.test(notes)) interested++;
      else if (isFollowUp(status) || isFollowUp(notes)) followUp++;
      else unclear++;
    }

    const counts = { total: rows.length, called, interested, notInterested, followUp, unclear };

    const sampleRows = rows.slice(0, 80).map((r) =>
      [colName, colPhone, colEmail, colStatus, colNotes]
        .filter((i) => i >= 0)
        .map((i) => String(r[i] ?? "").slice(0, 200)),
    );
    const sampleHeaders = [colName, colPhone, colEmail, colStatus, colNotes]
      .filter((i) => i >= 0)
      .map((i) => headers[i]);

    const { analyzeLeadSheet } = await import("./ai.server");
    const ai = await analyzeLeadSheet({
      headers: sampleHeaders,
      sampleRows,
      counts,
    });

    return {
      sheetTitle,
      counts: { ...counts, missingPhone, missingEmail },
      headers,
      ai,
    };
  });
