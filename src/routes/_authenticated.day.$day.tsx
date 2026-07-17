import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const ensureHttps = (url: string) => {
  const u = (url ?? "").trim();
  if (!u) return u;
  if (/^(https?:|mailto:|tel:|\/)/i.test(u)) return u;
  return `https://${u.replace(/^\/+/, "")}`;
};
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, ExternalLink, PlayCircle } from "lucide-react";

import { getDay, completeDay, ensureProgramStarted } from "@/lib/sap.functions";
import { useMe } from "@/hooks/use-me";
import { computeDeadline } from "@/lib/deadline";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { QuizRunner } from "@/components/sap/QuizRunner";
import { NycPanel } from "@/components/sap/NycPanel";
import { UploadDropzone } from "@/components/sap/UploadDropzone";
import { SelfReviewForm } from "@/components/sap/SelfReviewForm";
import { LeadSheetForm } from "@/components/sap/LeadSheetForm";
import { BehavioralAgreement } from "@/components/sap/BehavioralAgreement";
import { RoleAcknowledgement } from "@/components/sap/RoleAcknowledgement";

const OFFICE_POLITICS_VIDEO_IDS = [
  "1DJ9hcwxdYH4nkL-oM7QBa0LhpLsUvQsi",
  "1Uxw6vB6H8kU5GGqDtIaJ9NjJmfHpU1Ti",
];


const QUIZ_LABELS: Record<string, string> = {
  kb: "Knowledge Base",
  sip: "Sales Implementation Program",
  lgs: "Lead Generation Services",
  ppm: "Profit Pro Max Script",
  focused: "FOCUSED — Off-Call SOP",
  topic: "Topic",
  objection: "Objection Handling",
  objection_sip: "Objection Handling — Sales Implementation Program",
  objection_lgs: "Objection Handling — Lead Generation Services",
  objection_ppm: "Objection Handling — Profit Pro Max",
  roles: "Four Sales Roles",
  office_politics: "Office Politics & Workplace",
};
const quizKindLabel = (k: string) => QUIZ_LABELS[k] ?? k;

export const Route = createFileRoute("/_authenticated/day/$day")({
  component: DayPage,
});

function DayPage() {
  const { day } = useParams({ from: "/_authenticated/day/$day" });
  const fetchDay = useServerFn(getDay);
  const complete = useServerFn(completeDay);
  const ensureStart = useServerFn(ensureProgramStarted);
  const queryClient = useQueryClient();
  const { data: me, refetch: refetchMe } = useMe();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["day", day],
    queryFn: () => fetchDay({ data: { day_number: parseInt(day, 10) } }),
    retry: false,
  });

  const profile = me?.profile as { program_started_at?: string | null; program_deadline_days?: number | null } | null;
  const dl = computeDeadline(profile?.program_started_at, profile?.program_deadline_days);

  const started = !!profile?.program_started_at;
  const startFired = useRef(false);
  useEffect(() => {
    if (!me || started || startFired.current) return;
    startFired.current = true;
    ensureStart().then(() => refetchMe()).catch(() => { startFired.current = false; });
  }, [me, started, ensureStart, refetchMe]);

  const markDone = async () => {
    if (!data) return;
    try {
      await complete({ data: { day_id: data.day.id } });
      toast.success("Day marked complete. Next day unlocked.");
      await queryClient.invalidateQueries({ queryKey: ["days"] });
      await refetch();
    } catch (e: any) { toast.error(e.message); }
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!data) return <p className="text-sm text-destructive">Could not load this day.</p>;
  const d = data.day;
  const links = (d.resource_links as { label: string; url: string }[]) ?? [];

  return (
    <div className="space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All days
      </Link>
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs uppercase tracking-[0.25em] text-primary">Day {d.day_number}</p>
          {dl.started && (
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                dl.overdue
                  ? "border-destructive/50 bg-destructive/10 text-destructive"
                  : dl.daysLeft <= 3
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-muted text-muted-foreground"
              }`}
            >
              {dl.overdue
                ? `Overdue +${dl.overdueBy}d`
                : `Day ${Math.min(dl.dayNumber, dl.deadlineDays)}/${dl.deadlineDays} · ${dl.daysLeft}d left`}
            </span>
          )}
        </div>
        <h1 className="display mt-1 text-3xl md:text-4xl">{d.title}</h1>
        {d.subtitle && <p className="mt-2 text-muted-foreground">{d.subtitle}</p>}
      </header>


      {d.description && (
        <Card className="p-6 md:p-10">
          <div className="prose max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children, ...props }) => (
                  <a
                    href={ensureHttps(href ?? "")}
                    target="_blank"
                    rel="noopener noreferrer"
                    {...props}
                  >
                    {children}
                  </a>
                ),
              }}
            >{d.description + (d.content_md ? "\n\n" + d.content_md : "")}</ReactMarkdown>
          </div>
        </Card>
      )}

      {links.length > 0 && (
        <Card className="p-5">
          <p className="mb-2 text-sm font-semibold">Resources</p>
          <ul className="space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.url}>
                <a href={ensureHttps(l.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                  {l.label} <ExternalLink className="size-3" />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {(d.day_number === 1 || d.day_number === 2) && (
        <Card className="overflow-hidden border-primary/40 bg-primary/5">
          <div className="flex items-start gap-4 p-5">
            <div className="rounded-full bg-primary/15 p-3 text-primary">
              <PlayCircle className="size-6" />
            </div>
            <div className="flex-1">
              <p className="text-xs uppercase tracking-wider text-primary">Watch first</p>
              <p className="mt-1 font-semibold">How to use the Knowledge Base (NotebookLM)</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Quick walkthrough by Jitesh — what the knowledge base is and how to query it inside NotebookLM.
              </p>
              <a
                href="https://zoom.us/clips/share/lYUB8JxsQwWQK6EwsBB_eA"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                <PlayCircle className="size-4" /> Play video <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        </Card>
      )}

      {(() => {
        const blob = `${d.title ?? ""} ${d.subtitle ?? ""} ${d.description ?? ""} ${d.content_md ?? ""}`;
        const mentionsGpt = /\b(gpt|genie|genies)\b/i.test(blob);
        if (!mentionsGpt) return null;
        return (
          <Card className="overflow-hidden border-primary/40 bg-primary/5">
            <div className="space-y-4 p-5">
              <div className="flex items-start gap-4">
                <div className="rounded-full bg-primary/15 p-3 text-primary">
                  <PlayCircle className="size-6" />
                </div>
                <div className="flex-1">
                  <p className="text-xs uppercase tracking-wider text-primary">Watch first — Tutorial</p>
                  <p className="mt-1 font-semibold">How to use the custom GPTs (Genies)</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Walkthrough by Jitesh — how to open a custom GPT, prompt it correctly, and use the output in this day's task.
                  </p>
                </div>
              </div>
              <div className="relative w-full overflow-hidden rounded-lg bg-black" style={{ paddingTop: "56.25%" }}>
                <iframe
                  src="https://player.vimeo.com/video/1197910966?title=0&byline=0&portrait=0"
                  title="How to use custom GPTs"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
              <a
                href="https://vimeo.com/1197910966"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
              >
                Open on Vimeo <ExternalLink className="size-3" />
              </a>
            </div>
          </Card>
        );
      })()}



      {d.day_number === 1 && (
        <section>
          <h2 className="display mb-3 text-xl">Acknowledge your sales role</h2>
          <RoleAcknowledgement />
        </section>
      )}

      {d.day_number === 2 && (
        <section>
          <h2 className="display mb-3 text-xl">Lead Tracking Sheet</h2>
          <LeadSheetForm />
        </section>
      )}

      {d.day_number === 15 && (
        <section className="space-y-4">
          <div>
            <h2 className="display text-xl">Office Politics — Behavioral Conduct</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Watch both sessions below (≈30 min total), then sign the agreement.
              This is mandatory — Day 15 will not complete without it.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {OFFICE_POLITICS_VIDEO_IDS.map((id, i) => (
              <div key={id} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Session {i + 1}
                </p>
                <div className="relative w-full overflow-hidden rounded-lg bg-black" style={{ paddingTop: "56.25%" }}>
                  <iframe
                    src={`https://drive.google.com/file/d/${id}/preview`}
                    title={`Office Politics — Session ${i + 1}`}
                    allow="autoplay"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full border-0"
                  />
                </div>
              </div>
            ))}
          </div>
          <BehavioralAgreement />
          <div className="pt-2">
            <h3 className="display mb-3 text-xl">Quiz · Office Politics &amp; Workplace</h3>
            <QuizRunner kind="office_politics" dayId={d.id} />
          </div>
        </section>
      )}

      {d.quiz_kind && (
        <section>
          <h2 className="display mb-3 text-xl">Quiz · {quizKindLabel(d.quiz_kind)}</h2>
          <QuizRunner
            kind={d.quiz_kind}
            dayId={d.id}
            disableFocusGuard={d.day_number === 10}
            rulesMode={d.day_number === 10 ? "open" : "strict"}
          />
        </section>
      )}

      {d.requires_nyc && (
        <section>
          <h2 className="display mb-3 text-xl">NYC — Know Your Customer</h2>
          <NycPanel />
        </section>
      )}

      {d.requires_upload && (
        <section>
          <h2 className="display mb-3 text-xl">Upload</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <UploadDropzone kind="script_10sec" dayId={d.id} label="10-sec script (audio)" accept="audio/*" withTranscript />
            <UploadDropzone kind="call_recording" dayId={d.id} label="Call recording" accept="audio/*" />
          </div>
        </section>
      )}

      {d.requires_presentation && (
        <section>
          <h2 className="display mb-3 text-xl">Final presentation</h2>
          <UploadDropzone kind="presentation" dayId={d.id} label="Upload your PPT/PDF" accept=".pdf,.ppt,.pptx" />
        </section>
      )}

      {d.requires_self_review && (
        <section>
          <h2 className="display mb-3 text-xl">Self review</h2>
          <SelfReviewForm />
        </section>
      )}

      <div className="border-t border-border pt-6">
        {data.progress?.status === "completed" ? (
          <Button disabled className="bg-green-600 text-white opacity-80 cursor-default">
            <CheckCircle2 className="mr-2 size-4" /> Day {d.day_number} completed
          </Button>
        ) : (
          <Button onClick={markDone} className="bg-primary text-primary-foreground">
            <CheckCircle2 className="mr-2 size-4" /> Mark Day {d.day_number} complete
          </Button>
        )}
      </div>
    </div>
  );
}
