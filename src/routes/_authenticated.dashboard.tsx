import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { Lock, CheckCircle2, Flame, ArrowRight, AlertTriangle, Clock } from "lucide-react";

import { listDaysWithProgress, getMyBehavioralAgreement } from "@/lib/sap.functions";
import { useMe } from "@/hooks/use-me";
import { Card } from "@/components/ui/card";
import { computeDeadline } from "@/lib/deadline";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Your 15-day trial · SAP" }] }),
  component: Dashboard,
});

function Dashboard() {
  const list = useServerFn(listDaysWithProgress);
  const { data, isLoading } = useQuery({ queryKey: ["days"], queryFn: () => list() });
  const { data: me } = useMe();
  const fetchAgreement = useServerFn(getMyBehavioralAgreement);
  const { data: agreementData } = useQuery({
    queryKey: ["behavioral-agreement"],
    queryFn: () => fetchAgreement(),
  });

  const day2 = (data?.days ?? []).find((d: any) => d.day_number === 2);
  const day2Done = day2?.computed_status === "completed";
  const leadSheetUrl = (me?.profile as { lead_sheet_url?: string | null } | null)?.lead_sheet_url;
  const missingLeadSheet = day2Done && !leadSheetUrl;

  const completed = (data?.days ?? []).filter((d: any) => d.computed_status === "completed").length;
  const reachedDay15 = (data?.days ?? []).some(
    (d: any) => d.day_number === 15 && d.computed_status !== "locked",
  );
  const missingAgreement = reachedDay15 && !agreementData?.agreement;

  const profile = me?.profile as { program_started_at?: string | null; program_deadline_days?: number | null } | null;
  const dl = computeDeadline(profile?.program_started_at, profile?.program_deadline_days);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-primary">Your journey</p>
        <h1 className="display mt-1 text-3xl md:text-4xl">15 days, your pace</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          All 15 days are open — jump into any day. AI gives you thoughtful feedback on each task,
          and lead drops arrive during your working hours.
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <div className="h-2 w-48 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${(completed / 15) * 100}%` }} />
          </div>
          <span className="text-muted-foreground">{completed}/15 complete</span>
        </div>
      </header>

      <DeadlineBanner dl={dl} />

      {missingLeadSheet && (
        <Card className="flex items-start gap-3 border-destructive/50 bg-destructive/5 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-destructive">New Day 2 task — action required</p>
            <p className="mt-1 text-xs text-muted-foreground">
              We've added a mandatory <strong>Lead Tracking Sheet</strong> (Google Sheet, viewer link)
              to Day 2. You completed Day 2 earlier, but the sheet link is still missing. Submit it now
              so admin can monitor your leads.
            </p>
            <Link
              to="/day/$day"
              params={{ day: "2" }}
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-destructive hover:underline"
            >
              Open Day 2 and submit the link <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </Card>
      )}

      {missingAgreement && (
        <Card className="flex items-start gap-3 border-primary/50 bg-primary/5 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-primary">Day 15 — Office Politics agreement pending</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Watch both Office Politics videos on Day 15 and sign the Behavioral Conduct
              agreement. Day 15 won't complete without it.
            </p>
            <Link
              to="/day/$day"
              params={{ day: "15" }}
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Open Day 15 and sign <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </Card>
      )}

      {isLoading && <p className="text-sm text-muted-foreground">Loading days…</p>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.days ?? []).map((d: any, i: number) => {
          const locked = d.computed_status === "locked";
          const done = d.computed_status === "completed";
          return (
            <motion.div key={d.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card className={`group relative overflow-hidden p-5 transition ${locked ? "opacity-50" : "hover:border-primary hover:glow-ember"}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Day {d.day_number}</p>
                    <h3 className="display mt-1 text-lg leading-tight">{d.title}</h3>
                  </div>
                  {locked ? <Lock className="size-4 text-muted-foreground" />
                    : done ? <CheckCircle2 className="size-5 text-gold" />
                    : <Flame className="size-4 text-primary" />}
                </div>
                {d.subtitle && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{d.subtitle}</p>}
                {!locked && (
                  <Link to="/day/$day" params={{ day: String(d.day_number) }}
                    className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    {done ? "Review" : "Open"} <ArrowRight className="size-3.5" />
                  </Link>
                )}
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function DeadlineBanner({ dl }: { dl: ReturnType<typeof computeDeadline> }) {
  if (!dl.started) {
    return (
      <Card className="flex items-start gap-3 border-border bg-muted/30 p-4">
        <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div className="flex-1">
          <p className="text-sm font-semibold">Your {dl.deadlineDays}-day clock hasn't started</p>
          <p className="mt-1 text-xs text-muted-foreground">
            It starts the moment you open Day 1. You'll have {dl.deadlineDays} calendar days to finish the 15-day program.
          </p>
        </div>
      </Card>
    );
  }
  if (dl.overdue) {
    return (
      <Card className="flex items-start gap-3 border-destructive/50 bg-destructive/5 p-4">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-destructive">
            Overdue by {dl.overdueBy} day{dl.overdueBy === 1 ? "" : "s"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Your {dl.deadlineDays}-day window closed. Please wrap up remaining tasks — talk to your admin if you need an extension.
          </p>
        </div>
      </Card>
    );
  }
  const capped = Math.min(Math.max(dl.dayNumber, 1), dl.deadlineDays);
  const pct = Math.min(100, (capped / dl.deadlineDays) * 100);
  const urgent = dl.daysLeft <= 3;
  return (
    <Card className={`flex items-start gap-3 p-4 ${urgent ? "border-primary/50 bg-primary/5" : "border-border"}`}>
      <Clock className={`mt-0.5 size-5 shrink-0 ${urgent ? "text-primary" : "text-muted-foreground"}`} />
      <div className="flex-1">
        <p className="text-sm font-semibold">
          Day {capped} of {dl.deadlineDays} · {dl.daysLeft} day{dl.daysLeft === 1 ? "" : "s"} left to finish
        </p>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full transition-all ${urgent ? "bg-primary" : "bg-foreground/60"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {dl.deadline && (
          <p className="mt-1 text-xs text-muted-foreground">
            Deadline: {dl.deadline.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
          </p>
        )}
      </div>
    </Card>
  );
}
