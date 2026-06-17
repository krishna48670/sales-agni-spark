import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";

import { adminGetDayDetail, adminGetUploadUrl } from "@/lib/sap.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin/by-day/$day")({
  component: DayDetail,
});

function DayDetail() {
  const { day } = useParams({ from: "/_authenticated/admin/by-day/$day" });
  const dayNumber = parseInt(day, 10);
  const get = useServerFn(adminGetDayDetail);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-by-day", dayNumber],
    queryFn: () => get({ data: { day_number: dayNumber } }),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const d = (data as any)?.day;
  const rows = (data as any)?.rows ?? [];
  if (!d) return <p className="text-sm text-destructive">Day not found.</p>;

  const padRequired = d.day_number >= 2;
  const requiresDeliverable =
    !!d.quiz_kind || !!d.requires_nyc || !!d.requires_upload || !!d.requires_presentation || !!d.requires_self_review || padRequired;

  return (
    <div className="space-y-5">
      <Link to="/admin/by-day" className="text-sm text-muted-foreground hover:text-foreground">← All days</Link>
      <Card className="p-5">
        <p className="text-xs uppercase tracking-wider text-primary">Day {d.day_number}</p>
        <h2 className="display mt-1 text-2xl">{d.title}</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {d.quiz_kind && <Tag>Quiz: {d.quiz_kind}</Tag>}
          {d.requires_upload && <Tag>Upload required</Tag>}
          {d.requires_nyc && <Tag>NYC</Tag>}
          {d.requires_presentation && <Tag>Presentation</Tag>}
          {d.requires_self_review && <Tag>Self-review</Tag>}
          {padRequired && <Tag>PAD report</Tag>}
          {!requiresDeliverable && <Tag muted>No deliverable</Tag>}
        </div>
      </Card>

      <div className="space-y-3">
        {rows.length === 0 && (
          <Card className="p-5 text-sm text-muted-foreground">No approved trainees yet.</Card>
        )}
        {rows.map((r: any) => (
          <TraineeRow key={r.profile.id} row={r} day={d} requiresDeliverable={requiresDeliverable} padRequired={padRequired} />
        ))}
      </div>
    </div>
  );
}

function TraineeRow({
  row,
  day,
  requiresDeliverable,
  padRequired,
}: {
  row: any;
  day: any;
  requiresDeliverable: boolean;
  padRequired: boolean;
}) {
  const { profile, progress, uploads, quizzes, pad, nyc, selfReview, agreement } = row;
  const completed = progress?.status === "completed";
  const hasEvidence = uploads.length > 0 || quizzes.length > 0 || !!pad || !!nyc || !!selfReview || !!agreement;
  const padMissing = padRequired && completed && !pad;
  const flagged = completed && requiresDeliverable && (!hasEvidence || padMissing);

  return (
    <Card className={`p-4 text-sm ${flagged ? "border-destructive/50 bg-destructive/5" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Link
          to="/admin/trainee/$id"
          params={{ id: profile.id }}
          className="font-semibold hover:text-primary"
        >
          {profile.full_name || profile.email}
        </Link>
        <span className={`text-xs ${completed ? "text-gold" : progress ? "text-primary" : "text-muted-foreground"}`}>
          {progress?.status ?? "not started"}
        </span>
      </div>

      {flagged && (
        <p className="mt-2 text-xs text-destructive">
          ⚠️ Marked completed but missing deliverable{padMissing ? " — no PAD report filed" : ""}.
        </p>
      )}

      <div className="mt-3 space-y-2">
        {uploads.length > 0 && (
          <Section label="Uploads">
            {uploads.map((u: any) => <UploadCard key={u.id} u={u} />)}
          </Section>
        )}
        {quizzes.length > 0 && (
          <Section label="Quiz attempts">
            {quizzes.map((q: any) => (
              <div key={q.id} className="flex justify-between border-l-2 border-border pl-3 py-1 text-xs">
                <span>{q.kind?.toUpperCase()} · {q.status}</span>
                <span className={(q.ai_score ?? 0) >= 70 ? "text-gold" : "text-destructive"}>
                  {q.ai_score ?? "—"}/100
                </span>
              </div>
            ))}
          </Section>
        )}
        {pad && (
          <Section label="PAD report">
            <p className="text-xs text-muted-foreground">Filed on {pad.report_date}</p>
          </Section>
        )}
        {nyc && (
          <Section label="NYC response">
            <p className="text-xs text-muted-foreground">
              Submitted {nyc.created_at ? new Date(nyc.created_at).toLocaleString() : ""}
              {nyc.ai_score != null && <span className={`ml-2 ${nyc.ai_score >= 70 ? "text-gold" : "text-destructive"}`}>{nyc.ai_score}/100</span>}
            </p>
          </Section>
        )}
        {selfReview && (
          <Section label="Self-review">
            <p className="text-xs text-muted-foreground line-clamp-2">
              {selfReview.top_strengths || selfReview.learnings || "Submitted"}
            </p>
          </Section>
        )}
        {day.day_number === 15 && (
          <Section label="Office Politics agreement">
            {agreement ? (
              <p className="text-xs text-gold">
                ✓ Signed by {agreement.full_name} on {new Date(agreement.signed_at).toLocaleString()}
              </p>
            ) : (
              <p className="text-xs text-destructive">❌ Not signed</p>
            )}
          </Section>
        )}
        {!hasEvidence && requiresDeliverable && (
          <p className="text-xs text-muted-foreground">No submission yet.</p>
        )}
        {!requiresDeliverable && (
          <p className="text-xs text-muted-foreground">This day has no deliverable.</p>
        )}
      </div>
    </Card>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function Tag({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <span className={`rounded px-2 py-0.5 ${muted ? "bg-muted text-muted-foreground" : "bg-primary/15 text-primary"}`}>
      {children}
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
        <span className="text-xs font-medium">{u.kind}</span>
        <div className="flex items-center gap-2">
          <span className={`text-xs ${(u.ai_score ?? 0) >= 70 ? "text-gold" : "text-muted-foreground"}`}>
            {u.ai_score != null ? `${u.ai_score}/100` : "ungraded"}
          </span>
          <Button size="sm" variant="outline" onClick={download} disabled={busy}>
            <Download className="mr-1 size-3" /> View
          </Button>
        </div>
      </div>
      {u.notes && <p className="mt-1 text-xs">Notes: {u.notes}</p>}
    </div>
  );
}
