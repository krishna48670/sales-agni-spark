import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, ExternalLink, PlayCircle } from "lucide-react";

import { getDay, completeDay } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { QuizRunner } from "@/components/sap/QuizRunner";
import { NycPanel } from "@/components/sap/NycPanel";
import { UploadDropzone } from "@/components/sap/UploadDropzone";
import { SelfReviewForm } from "@/components/sap/SelfReviewForm";

const QUIZ_LABELS: Record<string, string> = {
  kb: "Knowledge Base",
  sip: "Sales Implementation Program",
  lgs: "Lead Generation Services",
  ppm: "Profit Pro Max Script",
  topic: "Topic",
  objection: "Objection Handling",
  objection_sip: "Objection Handling — Sales Implementation Program",
  objection_lgs: "Objection Handling — Lead Generation Services",
  objection_ppm: "Objection Handling — Profit Pro Max",
};
const quizKindLabel = (k: string) => QUIZ_LABELS[k] ?? k;

export const Route = createFileRoute("/_authenticated/day/$day")({
  component: DayPage,
});

function DayPage() {
  const { day } = useParams({ from: "/_authenticated/day/$day" });
  const fetchDay = useServerFn(getDay);
  const complete = useServerFn(completeDay);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["day", day],
    queryFn: () => fetchDay({ data: { day_number: parseInt(day, 10) } }),
    retry: false,
  });

  const markDone = async () => {
    if (!data) return;
    try {
      await complete({ data: { day_id: data.day.id } });
      toast.success("Day marked complete. Next day unlocked.");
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
        <p className="text-xs uppercase tracking-[0.25em] text-primary">Day {d.day_number}</p>
        <h1 className="display mt-1 text-3xl md:text-4xl">{d.title}</h1>
        {d.subtitle && <p className="mt-2 text-muted-foreground">{d.subtitle}</p>}
      </header>

      {d.description && (
        <Card className="p-5">
          <div className="prose prose-invert max-w-none text-sm">
            <ReactMarkdown>{d.description + (d.content_md ? "\n\n" + d.content_md : "")}</ReactMarkdown>
          </div>
        </Card>
      )}

      {links.length > 0 && (
        <Card className="p-5">
          <p className="mb-2 text-sm font-semibold">Resources</p>
          <ul className="space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                  {l.label} <ExternalLink className="size-3" />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {d.quiz_kind && (
        <section>
          <h2 className="display mb-3 text-xl">Quiz · {quizKindLabel(d.quiz_kind)}</h2>
          <QuizRunner kind={d.quiz_kind} dayId={d.id} />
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
        <Button onClick={markDone} className="bg-primary text-primary-foreground">
          <CheckCircle2 className="mr-2 size-4" /> Mark Day {d.day_number} complete
        </Button>
      </div>
    </div>
  );
}
