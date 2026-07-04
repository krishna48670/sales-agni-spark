import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, Download } from "lucide-react";

import { adminGetTraineeDetail, adminGetUploadUrl, adminAnalyzeLeadSheet, adminSetTraineeDeadlineDays } from "@/lib/sap.functions";
import { computeDeadline } from "@/lib/deadline";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2 } from "lucide-react";


export const Route = createFileRoute("/_authenticated/admin/trainee/$id")({
  component: TraineeDetail,
});

function TraineeDetail() {
  const { id } = useParams({ from: "/_authenticated/admin/trainee/$id" });
  const get = useServerFn(adminGetTraineeDetail);
  const { data } = useQuery({ queryKey: ["admin-trainee", id], queryFn: () => get({ data: { user_id: id } }) });

  if (!data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const { profile, progress, quizzes, drops, review, uploads, pads, scorecard, behavioralAgreement } = data as any;

  return (
    <div className="space-y-6">
      <Link to="/admin" className="text-sm text-muted-foreground hover:text-foreground">← All trainees</Link>
      <Card className="p-5">
        <h2 className="display text-2xl">{profile?.full_name}</h2>
        <p className="text-sm text-muted-foreground">{profile?.email} · {profile?.phone}</p>
        <p className="mt-2 text-xs">Status: {profile?.status}</p>
        <p className="mt-2 text-xs">
          Lead Sheet:{" "}
          {profile?.lead_sheet_url ? (
            <a
              href={profile.lead_sheet_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Open trainee's Google Sheet ↗
            </a>
          ) : (
            <span className="text-destructive">not submitted</span>
          )}
        </p>
        {profile?.lead_sheet_url && <SheetAnalysisPanel userId={id} />}

        <p className="mt-2 text-xs">
          Office Politics Agreement:{" "}
          {behavioralAgreement ? (
            <span className="text-gold">
              ✓ Signed by {behavioralAgreement.full_name} on{" "}
              {new Date(behavioralAgreement.signed_at).toLocaleString()}
            </span>
          ) : (
            <span className="text-destructive">❌ Not signed</span>
          )}
        </p>
      </Card>

      <DeadlineCard userId={id} profile={profile} />

      {scorecard && <Scorecard sc={scorecard} />}

      <DayProgressSection
        progress={progress ?? []}
        quizzes={quizzes ?? []}
        uploads={uploads ?? []}
        pads={pads ?? []}
      />

      <Section title={`Lead drops (${(drops ?? []).length})`}>
        {(drops ?? []).slice(0, 30).map((d: any) => (
          <Card key={d.id} className="flex justify-between p-3 text-sm">
            <span>{(d.lead_snapshot as any).lead_name} — {d.outcome ?? "uncalled"}</span>
            <span className={d.called_at ? "text-gold" : "text-muted-foreground"}>
              {d.called_at ? "Called" : "Not called"}
            </span>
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

function DayProgressSection({
  progress,
  quizzes,
  uploads,
  pads,
}: {
  progress: any[];
  quizzes: any[];
  uploads: any[];
  pads: any[];
}) {
  const sorted = [...progress].sort(
    (a, b) => (a.day?.day_number ?? 0) - (b.day?.day_number ?? 0),
  );
  return (
    <section>
      <h3 className="display mb-2 text-lg">Day progress ({sorted.length})</h3>
      <p className="mb-3 text-xs text-muted-foreground">
        Expand any day to see actual evidence — uploads, quiz attempts, and PAD reports — not just the "completed" click.
      </p>
      <div className="space-y-2">
        {sorted.map((p) => (
          <DayRow
            key={p.id}
            progress={p}
            quizzes={quizzes.filter((q) => q.day_id === p.day_id)}
            uploads={uploads.filter((u) => u.day_id === p.day_id)}
            pad={padForDay(pads, p)}
          />
        ))}
      </div>
    </section>
  );
}

function padForDay(pads: any[], p: any) {
  if (!p.completed_at) return null;
  const day = new Date(p.completed_at).toISOString().slice(0, 10);
  return pads.find((pad) => pad.report_date === day) ?? null;
}

function DayRow({
  progress,
  quizzes,
  uploads,
  pad,
}: {
  progress: any;
  quizzes: any[];
  uploads: any[];
  pad: any;
}) {
  const [open, setOpen] = useState(false);
  const day = progress.day ?? {};
  const dayNum = day.day_number ?? 0;
  const padRequired = dayNum >= 2; // Leads start dropping after Day 1 → PAD reflection required daily
  const requiresDeliverable =
    !!day.quiz_kind ||
    !!day.requires_nyc ||
    !!day.requires_upload ||
    !!day.requires_presentation ||
    !!day.requires_self_review ||
    padRequired;
  const hasEvidence = quizzes.length > 0 || uploads.length > 0 || !!pad;
  const completed = progress.status === "completed";
  const padMissing = padRequired && !pad;
  const flagged = completed && requiresDeliverable && (!hasEvidence || padMissing);

  return (
    <Card className={`p-3 text-sm ${flagged ? "border-destructive/50 bg-destructive/5" : ""}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex items-center gap-2">
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          <span className="font-medium">Day {day.day_number}</span>
          <span className="text-muted-foreground">— {day.title}</span>
        </span>
        <span className="flex items-center gap-3 text-xs">
          {requiresDeliverable ? (
            <>
              <Badge label={`${uploads.length} upload${uploads.length === 1 ? "" : "s"}`} muted={uploads.length === 0} />
              <Badge label={`${quizzes.length} quiz${quizzes.length === 1 ? "" : "zes"}`} muted={quizzes.length === 0} />
              <Badge label={pad ? "PAD ✓" : "no PAD"} muted={!pad} />
            </>
          ) : (
            <Badge label="no task" muted />
          )}
          <span className={completed ? "text-gold" : "text-muted-foreground"}>{progress.status}</span>
        </span>
      </button>

      {flagged && (
        <p className="mt-2 text-xs text-destructive">
          ⚠️ Marked completed but missing deliverable{padMissing ? " — no PAD report filed (required from Day 2 onwards once leads start dropping)" : " (no upload, no quiz, no PAD)"}.
        </p>
      )}

      {open && (
        <div className="mt-3 space-y-3 border-t pt-3">
          {uploads.length > 0 && (
            <div>
              <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Uploads</p>
              {uploads.map((u) => <UploadCard key={u.id} u={u} />)}
            </div>
          )}
          {quizzes.length > 0 && (
            <div>
              <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Quiz attempts</p>
              {quizzes.map((q) => (
                <div key={q.id} className="flex justify-between border-l-2 border-border pl-3 py-1">
                  <span>{q.kind?.toUpperCase()} · {q.status}</span>
                  <span className={(q.ai_score ?? 0) >= 70 ? "text-gold" : "text-destructive"}>
                    {q.ai_score ?? "—"}/100
                  </span>
                </div>
              ))}
            </div>
          )}
          {pad && (
            <div>
              <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">PAD report</p>
              <p className="text-xs text-muted-foreground">Filed on {pad.report_date}</p>
            </div>
          )}
          {!hasEvidence && (
            <p className="text-xs text-muted-foreground">
              {requiresDeliverable ? "No evidence on file for this day." : "This day has no task or quiz — nothing to submit."}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

function Badge({ label, muted }: { label: string; muted?: boolean }) {
  return (
    <span className={`rounded px-2 py-0.5 ${muted ? "bg-muted text-muted-foreground" : "bg-primary/15 text-primary"}`}>
      {label}
    </span>
  );
}

function UploadCard({ u }: { u: any }) {
  const sign = useServerFn(adminGetUploadUrl);
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const { url } = await sign({ data: { file_path: u.file_path } });
      window.open(url, "_blank");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mb-2 rounded border border-border/60 p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{u.kind}</span>
        <div className="flex items-center gap-2">
          <span className={(u.ai_score ?? 0) >= 70 ? "text-gold" : "text-muted-foreground"}>
            {u.ai_score != null ? `${u.ai_score}/100` : "ungraded"}
          </span>
          <Button size="sm" variant="outline" onClick={download} disabled={busy}>
            <Download className="mr-1 size-3" /> View
          </Button>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground break-all">{u.file_path}</p>
      {u.notes && <p className="mt-1 text-xs">Notes: {u.notes}</p>}
      {u.transcript && (
        <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">
          Transcript: {u.transcript}
        </p>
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

function DeadlineCard({ userId, profile }: { userId: string; profile: any }) {
  const set = useServerFn(adminSetTraineeDeadlineDays);
  const qc = useQueryClient();
  const current = profile?.program_deadline_days ?? 20;
  const [days, setDays] = useState<number>(current);
  const [saving, setSaving] = useState(false);
  const dl = computeDeadline(profile?.program_started_at, current);

  const save = async () => {
    if (!Number.isFinite(days) || days < 15 || days > 120) {
      toast.error("Deadline must be between 15 and 120 days.");
      return;
    }
    setSaving(true);
    try {
      await set({ data: { user_id: userId, days } });
      toast.success(`Deadline set to ${days} days.`);
      await qc.invalidateQueries({ queryKey: ["admin-trainee", userId] });
      await qc.invalidateQueries({ queryKey: ["admin-progress"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to update deadline");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Program deadline</p>
          {!dl.started ? (
            <p className="mt-1 text-sm text-muted-foreground">
              Not started yet — clock begins when they open Day 1.
            </p>
          ) : dl.overdue ? (
            <p className="display mt-1 text-2xl text-destructive">
              Overdue by {dl.overdueBy} day{dl.overdueBy === 1 ? "" : "s"}
            </p>
          ) : (
            <p className="display mt-1 text-2xl">
              Day {Math.min(dl.dayNumber, dl.deadlineDays)}/{dl.deadlineDays} · {dl.daysLeft} left
            </p>
          )}
          {dl.deadline && (
            <p className="mt-1 text-xs text-muted-foreground">
              Ends {dl.deadline.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
            </p>
          )}
        </div>
        <div className="flex items-end gap-2">
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-muted-foreground">Total days (15–120)</label>
            <Input
              type="number"
              min={15}
              max={120}
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value, 10))}
              className="w-24"
            />
          </div>
          <Button size="sm" onClick={save} disabled={saving || days === current}>
            {saving ? "Saving…" : "Update"}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Trainees get 20 days by default (15-day program + 5 buffer). Bump this up to grant an extension.
      </p>
    </Card>
  );
}

function SheetAnalysisPanel({ userId }: { userId: string }) {
  const analyze = useServerFn(adminAnalyzeLeadSheet);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await analyze({ data: { user_id: userId } });
      setResult(r);
    } catch (e: any) {
      setError(e?.message ?? "Failed to analyze sheet");
      toast.error(e?.message ?? "Failed to analyze sheet");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 rounded-lg border border-border/60 bg-background/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          AI reads the sheet and returns quantity + quality of work.
        </p>
        <Button size="sm" variant="outline" onClick={run} disabled={busy}>
          {busy ? <Loader2 className="mr-1 size-3 animate-spin" /> : <Sparkles className="mr-1 size-3" />}
          {result ? "Re-analyze" : "Analyze Sheet"}
        </Button>
      </div>

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      {result && (
        <div className="mt-3 space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Total leads" value={result.counts.total} />
            <Stat label="Calls made" value={result.counts.called} />
            <Stat label="Interested" value={result.counts.interested} tone="gold" />
            <Stat label="Not interested" value={result.counts.notInterested} />
            <Stat label="Follow-up" value={result.counts.followUp} />
            <Stat label="Unclear" value={result.counts.unclear} />
            <Stat label="Missing phone" value={result.counts.missingPhone} tone={result.counts.missingPhone > 0 ? "warn" : undefined} />
            <Stat label="Missing email" value={result.counts.missingEmail} tone={result.counts.missingEmail > 0 ? "warn" : undefined} />
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Quality of notes</p>
            <p className="mt-1 text-sm">{result.ai.qualitySummary}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Follow-up discipline</p>
            <p className="mt-1 text-sm">{result.ai.followUpDiscipline}</p>
          </div>

          {result.ai.topLeads?.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Top leads to re-engage</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {result.ai.topLeads.map((l: any, i: number) => (
                  <li key={i}><strong>{l.name}</strong> — {l.reason}</li>
                ))}
              </ul>
            </div>
          )}

          {result.ai.redFlags?.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider text-destructive">Red flags</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-destructive">
                {result.ai.redFlags.map((f: string, i: number) => <li key={i}>{f}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "gold" | "warn" }) {
  const color = tone === "gold" ? "text-gold" : tone === "warn" ? "text-destructive" : "";
  return (
    <div className="rounded border border-border/40 bg-background/60 p-2">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`display text-lg ${color}`}>{value}</p>
    </div>
  );
}


function Scorecard({ sc }: { sc: any }) {
  const b = sc.breakdown;
  const p = sc.pillars;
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

  const actionRows = [
    { label: "Follow-up discipline", note: `${b.followUp.called}/${b.followUp.totalDrops} leads called · ${b.followUp.fastRate}% under 4min`, ...b.followUp },
    { label: "Effort & volume", note: `${b.effort.uploads} uploads · ${b.effort.drops} leads handled`, ...b.effort },
    { label: "Task completion", note: `${b.taskCompletion.completedDays}/${b.taskCompletion.totalDays} days finished`, ...b.taskCompletion },
  ];
  const coachRows = [
    { label: "Quiz performance", note: `${b.knowledge.quizzesTaken} quizzes · avg ${b.knowledge.avgQuiz}/100`, ...b.knowledge },
    { label: "Practice quality (AI graded)", note: `${b.practiceQuality.uploadsGraded} graded uploads · avg ${b.practiceQuality.avgUpload}/100`, ...b.practiceQuality },
    { label: "Daily reflection (PAD)", note: `${b.reflection.padsFiled}/${b.reflection.totalDays} PAD reports filed`, ...b.reflection },
    { label: "Self-awareness", note: b.selfReview.submitted ? "Final self-review submitted" : "Not submitted", ...b.selfReview },
  ];

  return (
    <Card className="space-y-5 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Final Scorecard (15-day)</p>
          <p className="display text-5xl">{sc.total}<span className="text-base text-muted-foreground">/100</span></p>
          <p className="mt-1 text-xs text-muted-foreground">50% Action Taker · 50% Coachability</p>
        </div>
        <span className={`rounded border px-3 py-1 text-xs font-semibold tracking-wide ${verdictColor}`}>{verdictLabel}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <PillarHeader label="Action Taker" sub="Do they act?" score={p.actionTaker.score} max={p.actionTaker.max} tone="primary" />
        <PillarHeader label="Coachability" sub="Do they learn?" score={p.coachability.score} max={p.coachability.max} tone="gold" />
      </div>

      <PillarBlock title="Action Taker breakdown" rows={actionRows} />
      <PillarBlock title="Coachability breakdown" rows={coachRows} />
    </Card>
  );
}

function PillarHeader({ label, sub, score, max, tone }: { label: string; sub: string; score: number; max: number; tone: "primary" | "gold" }) {
  const barColor = tone === "gold" ? "bg-gold" : "bg-primary";
  const textColor = tone === "gold" ? "text-gold" : "text-primary";
  return (
    <div className="rounded-lg border border-border/60 bg-background/40 p-4">
      <div className="flex items-baseline justify-between">
        <div>
          <p className={`text-xs uppercase tracking-wider ${textColor}`}>{label}</p>
          <p className="text-[11px] text-muted-foreground">{sub}</p>
        </div>
        <p className="display text-2xl">{score}<span className="text-xs text-muted-foreground">/{max}</span></p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded bg-muted">
        <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, (score / max) * 100)}%` }} />
      </div>
    </div>
  );
}

function PillarBlock({ title, rows }: { title: string; rows: any[] }) {
  return (
    <div>
      <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">{title}</p>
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
    </div>
  );
}
