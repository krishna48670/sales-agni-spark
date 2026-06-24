import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { startQuiz, submitQuiz } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { QuizRulesCard, useFocusGuard, FocusBanner } from "./QuizRules";

type Q = { id: string; q: string; options?: Record<string, string> };
type Attempt = {
  id: string;
  kind: string;
  questions: Q[];
  status: string;
  ai_score: number | null;
  ai_summary: string | null;
  ai_feedback: { id: string; score: number; feedback: string }[] | null;
};

export function QuizRunner({ kind, dayId, disableFocusGuard = false }: { kind: string; dayId?: string | null; disableFocusGuard?: boolean }) {
  const start = useServerFn(startQuiz);
  const submit = useServerFn(submitQuiz);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [grading, setGrading] = useState(false);
  const violations = useFocusGuard(!disableFocusGuard && !!attempt && attempt.status !== "graded");

  const begin = async () => {
    setLoading(true);
    try {
      const res = await start({ data: { kind: kind as any, day_id: dayId ?? null } });
      setAttempt(res.attempt as unknown as Attempt);
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  const handleSubmit = async () => {
    if (!attempt) return;
    const missing = attempt.questions.filter((q) => !(answers[q.id]?.trim()));
    if (missing.length) return toast.error(`Answer all ${attempt.questions.length} questions.`);
    setGrading(true);
    try {
      const payload = attempt.questions.map((q) => ({ id: q.id, a: answers[q.id] }));
      const res = await submit({ data: { attempt_id: attempt.id, answers: payload } });
      setAttempt({ ...attempt, status: "graded", ai_score: res.score, ai_summary: res.summary, ai_feedback: res.perAnswer });
      toast.success(`Graded: ${Math.round(res.score)}/100`);
    } catch (e: any) { toast.error(e.message); }
    finally { setGrading(false); }
  };

  if (!attempt) {
    return (
      <div className="space-y-4">
        <QuizRulesCard />
        <Card className="p-6 text-center">
          <p className="text-sm text-muted-foreground">Ready when you are. AI will generate fresh questions.</p>
          <Button onClick={begin} disabled={loading} className="mt-4 bg-primary text-primary-foreground">
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />} Start quiz
          </Button>
        </Card>
      </div>
    );
  }

  const graded = attempt.status === "graded";

  return (
    <div className="space-y-4">
      {!graded && !disableFocusGuard && <FocusBanner violations={violations} />}
      {graded && attempt.ai_score !== null && (
        <Card className="border-primary/40 bg-primary/10 p-5">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Score</p>
              <p className="display text-4xl text-primary">{attempt.ai_score}<span className="text-base text-muted-foreground">/100</span></p>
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
                      <span><strong className="mr-1">{letter})</strong>{text}</span>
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
                <span className={`font-semibold ${fb.score >= 70 ? "text-gold" : fb.score >= 40 ? "text-primary" : "text-destructive"}`}>
                  {fb.score}/100
                </span>
                <span className="ml-2 text-muted-foreground">{fb.feedback}</span>
              </div>
            )}
          </Card>
        );
      })}
      {!graded && (
        <Button onClick={handleSubmit} disabled={grading} className="bg-primary text-primary-foreground">
          {grading && <Loader2 className="mr-2 size-4 animate-spin" />} Submit quiz
        </Button>
      )}
    </div>
  );
}
