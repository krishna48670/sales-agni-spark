import { generateText } from "ai";
import { z } from "zod";

import { getGateway, DEFAULT_MODEL, REASONING_MODEL } from "./ai-gateway.server";

type QuizSpec = {
  kind: "kb" | "sip" | "lgs" | "topic" | "ppm" | "objection" | "objection_sip" | "objection_lgs" | "objection_ppm" | "nyc";
  numQuestions: number;
  context: string;
};

export async function generateQuiz(spec: QuizSpec) {
  const gateway = getGateway();
  const prompt = `You are creating a sales-training quiz for "Sales Agni Pariksha" (an evaluation of new salespeople at JMAC Sales).

Quiz kind: ${spec.kind}
Number of questions: ${spec.numQuestions}
Source material / context:
${spec.context}

Generate ${spec.numQuestions} open-ended short-answer questions that test real understanding (not memorization). Mix difficulty. Each question should be answerable in 2-5 sentences.

Return ONLY a valid JSON array, no markdown, no backticks, no commentary:
[{"q":"question text"}, ...]`;

  const { text } = await generateText({
    model: gateway(DEFAULT_MODEL),
    prompt,
  });

  return parseJsonArray(text).map((it: { q?: string }, i: number) => ({
    id: `q${i + 1}`,
    q: typeof it.q === "string" ? it.q : String(it),
  }));
}

const GradeSchema = z.object({
  perAnswer: z.array(z.object({ id: z.string(), score: z.number(), feedback: z.string() })),
  overallScore: z.number(),
  summary: z.string(),
});

export async function gradeQuiz(args: {
  kind: string;
  questions: { id: string; q: string }[];
  answers: { id: string; a: string }[];
  context?: string;
}) {
  const gateway = getGateway();
  const prompt = `You are an experienced sales coach grading a "${args.kind}" quiz at JMAC Sales.

${args.context ? `Reference material:\n${args.context}\n` : ""}

Questions and answers:
${args.questions
  .map((q) => {
    const a = args.answers.find((x) => x.id === q.id)?.a ?? "";
    return `Q (${q.id}): ${q.q}\nA: ${a || "(no answer)"}`;
  })
  .join("\n\n")}

Grade each answer 0-100. Be tough but fair — sales requires real understanding. Score 0 for empty/nonsense answers.

Return ONLY valid JSON (no markdown):
{"perAnswer":[{"id":"q1","score":75,"feedback":"..."}, ...],"overallScore":78,"summary":"two-sentence overall feedback"}`;

  const { text } = await generateText({
    model: gateway(REASONING_MODEL),
    prompt,
  });

  const parsed = GradeSchema.parse(parseJson(text));
  return parsed;
}

const RubricGradeSchema = z.object({
  perAnswer: z.array(
    z.object({
      id: z.string(),
      score: z.number(),
      missed_must_hits: z.array(z.string()).default([]),
      hit_bonuses: z.array(z.string()).default([]),
      red_flags_triggered: z.array(z.string()).default([]),
      coaching: z.string().default(""),
    }),
  ),
  overallScore: z.number(),
  summary: z.string(),
});

export async function gradeObjectionRubric(args: {
  kind: string;
  items: { id: string; q: string; must_hit: string[]; bonus: string[]; red_flags: string[] }[];
  answers: { id: string; a: string }[];
  productFacts: string;
}) {
  const gateway = getGateway();
  const prompt = `You are an experienced sales coach grading objection-handling responses from a new salesperson at JMAC Sales.

PRODUCT FACTS (ground truth — only this is true):
${args.productFacts}

For each objection below, score the trainee's free-form response 0–100 using this rubric:
- Start from how many MUST-HIT points are covered (weight ~70). Each missed must-hit is a meaningful deduction.
- Add credit for BONUS points covered (weight ~20).
- Subtract heavily for any RED FLAGS present (≈ −20 to −30 each).
Score 0 for empty, nonsense, or off-topic answers. Be strict but fair — this is sales, real conversations.

Objections and answers:
${args.items
  .map((it) => {
    const a = args.answers.find((x) => x.id === it.id)?.a ?? "";
    return `--- ${it.id} ---
OBJECTION: ${it.q}
MUST-HIT: ${JSON.stringify(it.must_hit)}
BONUS: ${JSON.stringify(it.bonus)}
RED FLAGS: ${JSON.stringify(it.red_flags)}
TRAINEE ANSWER: ${a || "(no answer)"}`;
  })
  .join("\n\n")}

Return ONLY valid JSON (no markdown, no commentary) with this exact shape:
{"perAnswer":[{"id":"obj-...","score":0-100,"missed_must_hits":["..."],"hit_bonuses":["..."],"red_flags_triggered":["..."],"coaching":"one tight sentence of coaching"}, ...],"overallScore":0-100,"summary":"two-sentence overall coaching summary"}`;

  const { text } = await generateText({
    model: gateway(REASONING_MODEL),
    prompt,
  });
  const parsed = RubricGradeSchema.parse(parseJson(text));
  const perAnswer = parsed.perAnswer.map((p) => {
    const parts: string[] = [];
    if (p.missed_must_hits.length) parts.push(`Missed: ${p.missed_must_hits.join("; ")}.`);
    if (p.red_flags_triggered.length) parts.push(`Red flags: ${p.red_flags_triggered.join("; ")}.`);
    if (p.hit_bonuses.length) parts.push(`Bonus: ${p.hit_bonuses.join("; ")}.`);
    if (p.coaching) parts.push(p.coaching);
    return {
      id: p.id,
      score: p.score,
      feedback: parts.join(" ") || "Reviewed.",
      missed_must_hits: p.missed_must_hits,
      hit_bonuses: p.hit_bonuses,
      red_flags_triggered: p.red_flags_triggered,
      coaching: p.coaching,
    };
  });
  return { perAnswer, overallScore: parsed.overallScore, summary: parsed.summary };
}

export async function generateNycQuestions(prospect: {
  company_name: string;
  contact_name: string;
  business: string;
  customers: string;
}) {
  const gateway = getGateway();
  const prompt = `For a sales trainee at JMAC Sales who will sell the Sales Implementation Program to this prospect:

Company: ${prospect.company_name}
Owner: ${prospect.contact_name}
Business: ${prospect.business}
Their customers: ${prospect.customers}

Generate 5 sharp discovery research questions the trainee should be able to answer about this prospect BEFORE calling them — to find their exact pain that the Sales Implementation Program can solve.

Return ONLY a valid JSON array (no markdown):
[{"q":"question text"}, ...]`;

  const { text } = await generateText({ model: gateway(DEFAULT_MODEL), prompt });
  return parseJsonArray(text).map((it: { q?: string }, i: number) => ({
    id: `q${i + 1}`,
    q: typeof it.q === "string" ? it.q : String(it),
  }));
}

export async function transcribeAndScoreScript(args: { transcript: string; targetScript: string }) {
  const gateway = getGateway();
  const prompt = `Compare this sales call opening (first 10 seconds) against the target script.

TARGET SCRIPT:
${args.targetScript}

WHAT WAS SAID:
${args.transcript}

Grade 0-100 on: (a) script adherence, (b) tone/confidence inferred from word choice, (c) pause discipline (markers like "...").

Return ONLY valid JSON:
{"score":85,"feedback":"two-sentence specific feedback for the trainee"}`;

  const { text } = await generateText({ model: gateway(REASONING_MODEL), prompt });
  const parsed = z.object({ score: z.number(), feedback: z.string() }).parse(parseJson(text));
  return parsed;
}

export async function summarizeText(content: string, instruction: string) {
  const gateway = getGateway();
  const { text } = await generateText({
    model: gateway(DEFAULT_MODEL),
    prompt: `${instruction}\n\n${content}`,
  });
  return text;
}

// --- helpers ---
function stripFences(t: string) {
  return t
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();
}

function parseJson(t: string): unknown {
  const cleaned = stripFences(t);
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("AI did not return valid JSON");
  }
}

function parseJsonArray(t: string): { q?: string }[] {
  const cleaned = stripFences(t);
  try {
    const v = JSON.parse(cleaned);
    if (Array.isArray(v)) return v as { q?: string }[];
  } catch {
    /* fall through */
  }
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (match) {
    const v = JSON.parse(match[0]);
    if (Array.isArray(v)) return v as { q?: string }[];
  }
  throw new Error("AI did not return a JSON array");
}
