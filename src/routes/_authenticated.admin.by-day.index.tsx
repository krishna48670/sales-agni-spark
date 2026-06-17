import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListDaysSummary } from "@/lib/sap.functions";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/admin/by-day/")({
  component: ByDayLayout,
});

function ByDayLayout() {
  const matches = useMatches();
  const isChild = matches.some((m) => m.routeId === "/_authenticated/admin/by-day/$day");
  if (isChild) return <Outlet />;
  return <ByDayGrid />;
}

function ByDayGrid() {
  const list = useServerFn(adminListDaysSummary);
  const { data, isLoading } = useQuery({ queryKey: ["admin-by-day"], queryFn: () => list() });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const days = (data as any)?.days ?? [];
  const totalTrainees = (data as any)?.totalTrainees ?? 0;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="display text-xl">Submissions by day</h2>
        <p className="text-xs text-muted-foreground">
          Pick any day to see every approved trainee's submission for that task ({totalTrainees} active trainee{totalTrainees === 1 ? "" : "s"}).
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {days.map((d: any) => (
          <Link
            key={d.id}
            to="/admin/by-day/$day"
            params={{ day: String(d.day_number) }}
            className="block"
          >
            <Card className="h-full p-4 transition hover:border-primary/60 hover:bg-primary/5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-wider text-primary">Day {d.day_number}</span>
                <span className="text-xs text-muted-foreground">
                  {d.totals.completed}/{d.totals.totalTrainees} done
                </span>
              </div>
              <p className="mt-1 font-semibold leading-tight">{d.title}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                {d.quiz_kind && <Tag>Quiz: {d.quiz_kind}</Tag>}
                {d.requires_upload && <Tag>Upload</Tag>}
                {d.requires_nyc && <Tag>NYC</Tag>}
                {d.requires_presentation && <Tag>Presentation</Tag>}
                {d.requires_self_review && <Tag>Self-review</Tag>}
                {!d.quiz_kind && !d.requires_upload && !d.requires_nyc && !d.requires_presentation && !d.requires_self_review && (
                  <Tag muted>No deliverable</Tag>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <Stat label="Uploads" value={d.totals.uploads} />
                <Stat label="Quizzes" value={d.totals.quizzes} />
                <Stat label="PADs" value={d.totals.pads} />
              </div>
            </Card>
          </Link>
        ))}
      </div>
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

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-border/60 bg-background/40 p-2">
      <p className="display text-lg leading-none">{value}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}
