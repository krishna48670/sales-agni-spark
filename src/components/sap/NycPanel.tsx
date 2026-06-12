import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus, X } from "lucide-react";

import { listProspects, startNyc, submitNyc } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { QuizRulesCard, useFocusGuard, FocusBanner } from "./QuizRules";

const MIN_QUESTIONS = 5;

export function NycPanel() {
  const list = useServerFn(listProspects);
  const start = useServerFn(startNyc);
  const submit = useServerFn(submitNyc);
  const { data, refetch } = useQuery({ queryKey: ["prospects"], queryFn: () => list() });
  const [active, setActive] = useState<{ prospect: any; response: any } | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const violations = useFocusGuard(!!active);

  const open = async (p: any) => {
    setBusy(true);
    try {
      let resp = p.response;
      if (!resp) {
        const r = await start({ data: { prospect_id: p.id } });
        resp = r.response;
      }
      setActive({ prospect: p, response: resp });
      const existing = (resp.questions ?? []) as { q: string }[];
      setQuestions(existing.length ? existing.map((x) => x.q) : Array(MIN_QUESTIONS).fill(""));
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const updateQ = (i: number, v: string) =>
    setQuestions((qs) => qs.map((q, idx) => (idx === i ? v : q)));
  const addQ = () => setQuestions((qs) => [...qs, ""]);
  const removeQ = (i: number) =>
    setQuestions((qs) => (qs.length <= MIN_QUESTIONS ? qs : qs.filter((_, idx) => idx !== i)));

  const send = async () => {
    if (!active) return;
    const cleaned = questions.map((q) => q.trim()).filter(Boolean);
    if (cleaned.length < MIN_QUESTIONS) return toast.error(`Write at least ${MIN_QUESTIONS} questions.`);
    setBusy(true);
    try {
      const res = await submit({
        data: {
          response_id: active.response.id,
          questions: cleaned.map((q) => ({ q })),
        },
      });
      toast.success(`Graded: ${Math.round(res.score)}/100 — ${res.summary}`);
      await refetch();
      setActive(null);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  if (active) {
    const p = active.prospect;
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setActive(null)}>← Back to prospects</Button>
        <QuizRulesCard />
        <FocusBanner violations={violations} />
        <Card className="p-5">
          <h3 className="display text-xl">{p.company_name}</h3>
          <p className="text-sm text-muted-foreground">{p.business} · serves {p.customers} · contact: {p.contact_name}</p>
        </Card>
        <Card className="border-primary/30 bg-primary/5 p-5">
          <p className="text-sm font-medium">Your task</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Design the discovery questions <em>you</em> would ask <strong>{p.contact_name}</strong> on a call to uncover their sales gaps and position the Sales Implementation Program.
            Use the <a href="https://chatgpt.com/g/g-69421a8cbde08191831a8af797856c85-need-discovery-coach" target="_blank" rel="noreferrer" className="text-primary underline">Need Discovery Coach (Genie)</a> custom GPT to research and refine — then submit your final questions here.
            Minimum {MIN_QUESTIONS}. AI grades the quality.
          </p>
        </Card>
        {questions.map((q, i) => (
          <Card key={i} className="p-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Question {i + 1}</p>
              {questions.length > MIN_QUESTIONS && (
                <button onClick={() => removeQ(i)} className="text-muted-foreground hover:text-destructive">
                  <X className="size-4" />
                </button>
              )}
            </div>
            <Textarea
              rows={2}
              placeholder="Type the discovery question you would ask this prospect…"
              value={q}
              onChange={(e) => updateQ(i, e.target.value)}
            />
          </Card>
        ))}
        <Button variant="outline" size="sm" onClick={addQ}>
          <Plus className="mr-1 size-4" /> Add question
        </Button>
        <div>
          <Button onClick={send} disabled={busy} className="bg-primary text-primary-foreground">
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />} Submit questions for grading
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(data?.prospects ?? []).map((p: any) => (
        <Card key={p.id} className="cursor-pointer p-4 transition hover:border-primary" onClick={() => open(p)}>
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-semibold">{p.company_name}</h4>
              <p className="text-xs text-muted-foreground">{p.business}</p>
            </div>
            {p.response?.ai_score != null && (
              <span className="rounded bg-primary/15 px-2 py-0.5 text-xs text-primary">{p.response.ai_score}/100</span>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Serves: {p.customers}</p>
        </Card>
      ))}
      {busy && <p className="text-sm text-muted-foreground">Loading…</p>}
    </div>
  );
}
