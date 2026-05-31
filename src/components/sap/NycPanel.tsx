import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { listProspects, startNyc, submitNyc } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { QuizRulesCard, useFocusGuard, FocusBanner } from "./QuizRules";

export function NycPanel() {
  const list = useServerFn(listProspects);
  const start = useServerFn(startNyc);
  const submit = useServerFn(submitNyc);
  const { data, refetch } = useQuery({ queryKey: ["prospects"], queryFn: () => list() });
  const [active, setActive] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const violations = useFocusGuard(!!active);

  const open = async (p: any) => {
    setBusy(true);
    try {
      let resp = p.response;
      if (!resp || !resp.questions?.length) {
        const r = await start({ data: { prospect_id: p.id } });
        resp = r.response;
      }
      setActive({ prospect: p, response: resp });
      const a: Record<string, string> = {};
      (resp.answers ?? []).forEach((x: any) => (a[x.id] = x.a));
      setAnswers(a);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const send = async () => {
    if (!active) return;
    const qs = active.response.questions as { id: string; q: string }[];
    if (qs.some((q) => !answers[q.id]?.trim())) return toast.error("Answer all questions.");
    setBusy(true);
    try {
      const res = await submit({
        data: {
          response_id: active.response.id,
          answers: qs.map((q) => ({ id: q.id, a: answers[q.id] })),
        },
      });
      toast.success(`Graded: ${Math.round(res.score)}/100`);
      await refetch();
      setActive(null);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  if (active) {
    const p = active.prospect;
    const qs = active.response.questions as { id: string; q: string }[];
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setActive(null)}>← Back to prospects</Button>
        <QuizRulesCard />
        <FocusBanner violations={violations} />
        <Card className="p-5">
          <h3 className="display text-xl">{p.company_name}</h3>
          <p className="text-sm text-muted-foreground">{p.business} · serves {p.customers} · contact: {p.contact_name}</p>
        </Card>
        {qs.map((q, i) => (
          <Card key={q.id} className="p-5">
            <p className="text-xs text-muted-foreground">Discovery Q{i + 1}</p>
            <p className="mt-1 font-medium">{q.q}</p>
            <Textarea className="mt-3" rows={3} value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
          </Card>
        ))}
        <Button onClick={send} disabled={busy} className="bg-primary text-primary-foreground">
          {busy && <Loader2 className="mr-2 size-4 animate-spin" />} Submit research
        </Button>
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
      {busy && <p className="text-sm text-muted-foreground">Generating discovery questions…</p>}
    </div>
  );
}
