import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { adminGetTraineeDetail } from "@/lib/sap.functions";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/admin/trainee/$id")({
  component: TraineeDetail,
});

function TraineeDetail() {
  const { id } = useParams({ from: "/_authenticated/admin/trainee/$id" });
  const get = useServerFn(adminGetTraineeDetail);
  const { data } = useQuery({ queryKey: ["admin-trainee", id], queryFn: () => get({ data: { user_id: id } }) });

  if (!data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const { profile, progress, quizzes, drops, review, uploads, scorecard } = data as any;

  return (
    <div className="space-y-6">
      <Link to="/admin" className="text-sm text-muted-foreground hover:text-foreground">← All trainees</Link>
      <Card className="p-5">
        <h2 className="display text-2xl">{profile?.full_name}</h2>
        <p className="text-sm text-muted-foreground">{profile?.email} · {profile?.phone}</p>
        <p className="mt-2 text-xs">Status: {profile?.status}</p>
      </Card>

      {scorecard && <Scorecard sc={scorecard} />}


      <Section title={`Day progress (${(progress ?? []).length})`}>
        {(progress ?? []).map((p: any) => (
          <Card key={p.id} className="flex justify-between p-3 text-sm">
            <span>Day {p.day?.day_number} — {p.day?.title}</span>
            <span className="text-muted-foreground">{p.status}</span>
          </Card>
        ))}
      </Section>

      <Section title={`Quiz attempts (${(quizzes ?? []).length})`}>
        {(quizzes ?? []).map((q: any) => (
          <Card key={q.id} className="p-3 text-sm">
            <div className="flex justify-between">
              <span className="font-medium">{q.kind.toUpperCase()}</span>
              <span className={q.ai_score >= 60 ? "text-gold" : "text-destructive"}>{q.ai_score ?? "—"}/100</span>
            </div>
            {q.ai_summary && <p className="mt-1 text-xs text-muted-foreground">{q.ai_summary}</p>}
          </Card>
        ))}
      </Section>

      <Section title={`Lead drops (${(drops ?? []).length})`}>
        {(drops ?? []).slice(0, 30).map((d: any) => (
          <Card key={d.id} className="flex justify-between p-3 text-sm">
            <span>{(d.lead_snapshot as any).lead_name} — {d.outcome ?? "uncalled"}</span>
            <span className={`${(d.delta_seconds ?? 9999) <= 240 ? "text-gold" : "text-destructive"}`}>{d.delta_seconds ?? "—"}s</span>
          </Card>
        ))}
      </Section>

      <Section title={`Uploads (${(uploads ?? []).length})`}>
        {(uploads ?? []).map((u: any) => (
          <Card key={u.id} className="p-3 text-sm">
            <div className="flex justify-between"><span>{u.kind}</span><span className="text-muted-foreground">{u.ai_score ?? "—"}</span></div>
            <p className="text-xs text-muted-foreground">{u.file_path}</p>
          </Card>
        ))}
      </Section>

      {review && (
        <Section title="Self review">
          <Card className="space-y-2 p-4 text-sm">
            <p><strong>Strengths:</strong> {review.top_strengths}</p>
            <p><strong>Weaknesses:</strong> {review.top_weaknesses}</p>
            <p><strong>Learnings:</strong> {review.learnings}</p>
            <p><strong>Best lead:</strong> {review.best_lead_handled}</p>
            <p><strong>Missed:</strong> {review.missed_opportunity}</p>
            <p><strong>Next 30 days:</strong> {review.next_30_days_plan}</p>
          </Card>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="display mb-2 text-lg">{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Scorecard({ sc }: { sc: any }) {
  const b = sc.breakdown;
  const verdictColor =
    sc.verdict === "trainable" ? "text-gold bg-gold/15 border-gold/40" :
    sc.verdict === "promising" ? "text-primary bg-primary/15 border-primary/40" :
    sc.verdict === "needs_more_time" ? "text-amber-500 bg-amber-500/15 border-amber-500/40" :
    "text-destructive bg-destructive/15 border-destructive/40";
  const verdictLabel: string = ({
    trainable: "TRAINABLE — Hire",
    promising: "PROMISING — Keep watching",
    needs_more_time: "NEEDS MORE TIME",
    not_a_fit: "NOT A FIT",
  } as Record<string, string>)[sc.verdict] ?? String(sc.verdict);

  const rows = [
    { label: "Follow-up discipline", note: `${b.followUp.called}/${b.followUp.totalDrops} leads called · ${b.followUp.fastRate}% under 4min`, ...b.followUp },
    { label: "Consistency", note: `${b.consistency.completedDays}/${b.consistency.totalDays} days · ${b.consistency.padsFiled} PAD reports`, ...b.consistency },
    { label: "Effort & volume", note: `${b.effort.uploads} uploads · ${b.effort.drops} leads handled`, ...b.effort },
    { label: "Knowledge (quizzes)", note: `${b.knowledge.quizzesTaken} quizzes · avg ${b.knowledge.avgQuiz}/100`, ...b.knowledge },
    { label: "Self-awareness", note: b.selfReview.submitted ? "Final self-review submitted" : "Not submitted", ...b.selfReview },
  ];

  return (
    <Card className="space-y-4 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Final Scorecard (15-day)</p>
          <p className="display text-5xl">{sc.total}<span className="text-base text-muted-foreground">/100</span></p>
          <p className="mt-1 text-xs text-muted-foreground">Weighted for effort, follow-up & discipline — not IQ.</p>
        </div>
        <span className={`rounded border px-3 py-1 text-xs font-semibold tracking-wide ${verdictColor}`}>{verdictLabel}</span>
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{r.label}</span>
              <span className="text-muted-foreground">{r.score}/{r.max}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded bg-muted">
              <div className="h-full bg-primary" style={{ width: `${Math.min(100, (r.score / r.max) * 100)}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{r.note}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

