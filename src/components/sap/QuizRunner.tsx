import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import {
  startQuiz,
  submitQuiz,
  gradeObjectionOne,
  finalizeObjectionAttempt,
} from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { QuizRulesCard, useFocusGuard, FocusBanner } from "./QuizRules";

type Q = { id: string; q: string; options?: Record<string, string> };
type Feedback = { id: string; score: number; feedback: string };
type Attempt = {
  id: string;
  kind: string;
  questions: Q[];
  status: string;
  ai_score: number | null;
  ai_summary: string | null;
  ai_feedback: Feedback[] | null;
};

const OBJECTION_KINDS = new Set([
  "objection",
  "objection_sip",
  "objection_lgs",
  "objection_ppm",
]);

export function QuizRunner({
  kind,
  dayId,
  disableFocusGuard = false,
  rulesMode = "strict",
}: {
  kind: string;
  dayId?: string | null;
  disableFocusGuard?: boolean;
  rulesMode?: "strict" | "open";
}) {
  const start = useServerFn(startQuiz);
  const submit = useServerFn(submitQuiz);
  const gradeOne = useServerFn(gradeObjectionOne);
  const finalize = useServerFn(finalizeObjectionAttempt);

  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [grading, setGrading] = useState(false);

  // Sequential-mode state (used for objection_* kinds).
  const sequential = OBJECTION_KINDS.has(kind);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [perAnswerResults, setPerAnswerResults] = useState<Feedback[]>([]);
  const [finalizing, setFinalizing] = useState(false);

  const violations = useFocusGuard(!disableFocusGuard && !!attempt && attempt.status !== "graded");

  const begin = async () => {
    setLoading(true);
    try {
      const res = await start({ data: { kind: kind as any, day_id: dayId ?? null } });
      const a = res.attempt as unknown as Attempt;
      setAttempt(a);
      if (sequential) {
        const existing = Array.isArray(a.ai_feedback) ? a.ai_feedback : [];
        setPerAnswerResults(existing);
        setCurrentIndex(Math.min(existing.length, a.questions.length - 1));
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!attempt) return;
    const missing = attempt.questions.filter((q) => !(answers[q.id]?.trim()));
    if (missing.length) return toast.error(`Answer all ${attempt.questions.length} questions.`);
    setGrading(true);
    try {
      const payload = attempt.questions.map((q) => ({ id: q.id, a: answers[q.id] }));
      const res = await submit({ data: { attempt_id: attempt.id, answers: payload } });
      setAttempt({
        ...attempt,
        status: "graded",
        ai_score: res.score,
        ai_summary: res.summary,
        ai_feedback: res.perAnswer,
      });
      toast.success(`Graded: ${Math.round(res.score)}/100`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setGrading(false);
    }
  };

  const handleGradeOne = async () => {
    if (!attempt) return;
    const q = attempt.questions[currentIndex];
    if (!q) return;
    const ans = (answers[q.id] ?? "").trim();
    if (!ans) return toast.error("Type your response first.");
    setGrading(true);
    try {
      const res = await gradeOne({
        data: { attempt_id: attempt.id, question_id: q.id, answer: ans },
      });
      const entry: Feedback = { id: q.id, score: res.score, feedback: res.feedback };
      setPerAnswerResults((prev) => {
        const next = prev.filter((p) => p.id !== q.id);
        next.push(entry);
        return next;
      });
      toast.success(`Objection ${currentIndex + 1}: ${Math.round(res.score)}/100`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setGrading(false);
    }
  };

  const handleFinalize = async () => {
    if (!attempt) return;
    setFinalizing(true);
    try {
      const res = await finalize({ data: { attempt_id: attempt.id } });
      setAttempt({
        ...attempt,
        status: "graded",
        ai_score: res.score,
        ai_summary: res.summary,
        ai_feedback: res.perAnswer,
      });
      toast.success(`Final score: ${Math.round(res.score)}/100`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setFinalizing(false);
    }
  };

  if (!attempt) {
    return (
      <div className="space-y-4">
        <QuizRulesCard mode={rulesMode} />
        <Card className="p-6 text-center">
          <p className="text-sm text-muted-foreground">
            {sequential
              ? "You'll get one objection at a time. Answer it, get scored, then move to the next."
              : "Ready when you are. AI will generate fresh questions."}
          </p>
          <Button onClick={begin} disabled={loading} className="mt-4 bg-primary text-primary-foreground">
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />} Start quiz
          </Button>
        </Card>
      </div>
    );
  }

  const graded = attempt.status === "graded";

  /* -------- Sequential mode (objection kinds) -------- */
  if (sequential && !graded) {
    const total = attempt.questions.length;
    const done = perAnswerResults.length;
    const currentQ = attempt.questions[currentIndex];
    const currentFeedback = perAnswerResults.find((p) => p.id === currentQ?.id) ?? null;
    const isLast = currentIndex >= total - 1;
    const allAnswered = done >= total;

    return (
      <div className="space-y-4">
        {!disableFocusGuard && <FocusBanner violations={violations} />}
        <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <span>Objection {currentIndex + 1} of {total}</span>
          <span>{done}/{total} graded</span>
        </div>

        {/* Previously graded objections (locked, visible for scrollback) */}
        {perAnswerResults
          .map((fb) => {
            const idx = attempt.questions.findIndex((q) => q.id === fb.id);
            if (idx === -1 || idx === currentIndex) return null;
            const q = attempt.questions[idx];
            const savedAnswer = answers[q.id] ?? "";
            return (
              <Card key={q.id} className="p-5 opacity-90">
                <p className="text-xs text-muted-foreground">Objection {idx + 1}</p>
                <p className="mt-1 font-medium">{q.q}</p>
                {savedAnswer && (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{savedAnswer}</p>
                )}
                <div className="mt-3 rounded-md border border-border bg-muted/40 p-3 text-sm">
                  <span
                    className={`font-semibold ${
                      fb.score >= 70 ? "text-gold" : fb.score >= 40 ? "text-primary" : "text-destructive"
                    }`}
                  >
                    {fb.score}/100
                  </span>
                  <span className="ml-2 text-muted-foreground">{fb.feedback}</span>
                </div>
              </Card>
            );
          })
          .filter(Boolean)}

        {/* Current question */}
        {currentQ && (
          <Card className="p-5">
            <p className="text-xs text-muted-foreground">Objection {currentIndex + 1}</p>
            <p className="mt-1 font-medium">{currentQ.q}</p>
            <Textarea
              className="mt-3"
              rows={4}
              disabled={!!currentFeedback || grading}
              value={answers[currentQ.id] ?? ""}
              onChange={(e) => setAnswers({ ...answers, [currentQ.id]: e.target.value })}
              placeholder="Type your response the way you'd say it on a call…"
            />
            {currentFeedback && (
              <div className="mt-3 rounded-md border border-border bg-muted/40 p-3 text-sm">
                <span
                  className={`font-semibold ${
                    currentFeedback.score >= 70
                      ? "text-gold"
                      : currentFeedback.score >= 40
                        ? "text-primary"
                        : "text-destructive"
                  }`}
                >
                  {currentFeedback.score}/100
                </span>
                <span className="ml-2 text-muted-foreground">{currentFeedback.feedback}</span>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {!currentFeedback && (
                <Button
                  onClick={handleGradeOne}
                  disabled={grading}
                  className="bg-primary text-primary-foreground"
                >
                  {grading && <Loader2 className="mr-2 size-4 animate-spin" />} Submit answer
                </Button>
              )}
              {currentFeedback && !isLast && (
                <Button onClick={() => setCurrentIndex((i) => Math.min(i + 1, total - 1))}>
                  Next objection →
                </Button>
              )}
              {currentFeedback && isLast && (
                <Button
                  onClick={handleFinalize}
                  disabled={finalizing || !allAnswered}
                  className="bg-primary text-primary-foreground"
                >
                  {finalizing && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Finish &amp; see total score
                </Button>
              )}
            </div>
          </Card>
        )}
      </div>
    );
  }

  /* -------- Default (all-at-once) mode + graded view for both modes -------- */
  return (
    <div className="space-y-4">
      {!graded && !disableFocusGuard && !sequential && <FocusBanner violations={violations} />}
      {graded && attempt.ai_score !== null && (
        <Card className="border-primary/40 bg-primary/10 p-5">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Score</p>
              <p className="display text-4xl text-primary">
                {attempt.ai_score}
                <span className="text-base text-muted-foreground">/100</span>
              </p>
            </div>
          </div>
          {attempt.ai_summary && <p className="mt-3 text-sm">{attempt.ai_summary}</p>}
        </Card>
      )}
      {attempt.questions.map((q, i) => {
        const fb = attempt.ai_feedback?.find((f) => f.id === q.id);
        const isMcq = !!q.options;
        const current = answers[q.id] ?? "";
        return (
          <Card key={q.id} className="p-5">
            <p className="text-xs text-muted-foreground">Q{i + 1}</p>
            <p className="mt-1 font-medium">{q.q}</p>
            {isMcq ? (
              <div className="mt-3 space-y-2">
                {(["A", "B", "C", "D"] as const).map((letter) => {
                  const text = q.options?.[letter];
                  if (!text) return null;
                  const selected = current === letter;
                  return (
                    <label
                      key={letter}
                      className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition ${
                        selected
                          ? "border-primary bg-primary/10"
                          : "border-border hover:bg-muted/40"
                      } ${graded ? "cursor-default" : ""}`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={letter}
                        checked={selected}
                        disabled={graded}
                        onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                        className="mt-1"
                      />
                      <span>
                        <strong className="mr-1">{letter})</strong>
                        {text}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <Textarea
                className="mt-3"
                rows={3}
                disabled={graded}
                value={current}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
              />
            )}
            {fb && (
              <div className="mt-3 rounded-md border border-border bg-muted/40 p-3 text-sm">
                <span
                  className={`font-semibold ${
                    fb.score >= 70 ? "text-gold" : fb.score >= 40 ? "text-primary" : "text-destructive"
                  }`}
                >
                  {fb.score}/100
                </span>
                <span className="ml-2 text-muted-foreground">{fb.feedback}</span>
              </div>
            )}
          </Card>
        );
      })}
      {!graded && !sequential && (
        <Button onClick={handleSubmit} disabled={grading} className="bg-primary text-primary-foreground">
          {grading && <Loader2 className="mr-2 size-4 animate-spin" />} Submit quiz
        </Button>
      )}
    </div>
  );
}
