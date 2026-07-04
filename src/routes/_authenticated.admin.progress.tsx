import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { adminListTraineesProgress } from "@/lib/sap.functions";
import { computeDeadline } from "@/lib/deadline";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/admin/progress")({
  component: AdminProgress,
});

type Trainee = Awaited<ReturnType<typeof adminListTraineesProgress>>["trainees"][number];

function fmtAgo(iso?: string | null) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function cellClass(status: "done" | "in_progress" | "pending") {
  if (status === "done") return "bg-green-500";
  if (status === "in_progress") return "bg-amber-400";
  return "bg-muted";
}

function AdminProgress() {
  const list = useServerFn(adminListTraineesProgress);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-progress"],
    queryFn: () => list(),
    refetchInterval: 60000,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("currentDay");

  const trainees: Trainee[] = data?.trainees ?? [];
  const kpis = data?.kpis;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = trainees.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (t.full_name ?? "").toLowerCase().includes(q) ||
        (t.email ?? "").toLowerCase().includes(q)
      );
    });
    rows.sort((a, b) => {
      if (sortBy === "completedDays") return b.completedDays - a.completedDays;
      if (sortBy === "lastActivity") {
        const av = a.lastActivityAt ? new Date(a.lastActivityAt).getTime() : 0;
        const bv = b.lastActivityAt ? new Date(b.lastActivityAt).getTime() : 0;
        return bv - av;
      }
      if (sortBy === "onTime") return b.leads.called - a.leads.called;
      // currentDay default
      return b.currentDay - a.currentDay || b.completedDays - a.completedDays;
    });
    return rows;
  }, [trainees, search, statusFilter, sortBy]);

  if (isLoading) return <Card className="p-5 text-sm text-muted-foreground">Loading trainee progress…</Card>;

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Trainees" value={kpis?.totalTrainees ?? 0} />
        <Kpi label="Active recipients" value={kpis?.activeRecipients ?? 0} />
        <Kpi label="Leads sent today" value={kpis?.sentToday ?? 0} />
        <Kpi label="Avg days completed" value={`${kpis?.avgCompletedDays ?? 0} / ${kpis?.totalDays ?? 15}`} />
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-end gap-3 p-3">
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs text-muted-foreground">Search</label>
          <Input placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="min-w-[160px]">
          <label className="mb-1 block text-xs text-muted-foreground">Status</label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[180px]">
          <label className="mb-1 block text-xs text-muted-foreground">Sort by</label>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="currentDay">Current day</SelectItem>
              <SelectItem value="completedDays">Days completed</SelectItem>
              <SelectItem value="lastActivity">Last activity</SelectItem>
              <SelectItem value="onTime">Leads called</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-green-500" /> Done</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-amber-400" /> In progress</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded bg-muted" /> Pending</span>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60">
              <tr className="text-left">
                <th className="p-3">Trainee</th>
                <th className="p-3">Status</th>
                <th className="p-3">Day</th>
                <th className="p-3">Days 1–{kpis?.totalDays ?? 15}</th>
                <th className="p-3">Quizzes</th>
                <th className="p-3">Leads (A/S/P/F)</th>
                <th className="p-3">Called</th>
                <th className="p-3">Deadline</th>
                <th className="p-3">PAD</th>
                <th className="p-3">Self review</th>
                <th className="p-3">Last activity</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="border-t align-top">
                  <td className="p-3">
                    <Link to="/admin/trainee/$id" params={{ id: t.id }} className="font-medium hover:text-primary">
                      {t.full_name || t.email}
                    </Link>
                    <div className="text-xs text-muted-foreground">{t.email}</div>
                  </td>
                  <td className="p-3 text-xs">
                    <span className={`rounded px-2 py-0.5 ${
                      t.status === "approved" ? "bg-gold/20 text-gold" :
                      t.status === "rejected" ? "bg-destructive/20 text-destructive" :
                      "bg-muted text-muted-foreground"
                    }`}>{t.status}</span>
                    {t.status === "approved" && !t.receives_leads && (
                      <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">Demo</div>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="font-semibold">Day {t.currentDay}</div>
                    <div className="text-xs text-muted-foreground">{t.completedDays}/{t.totalDays} done</div>
                    <div className="mt-1 h-1 w-24 overflow-hidden rounded bg-muted">
                      <div className="h-full bg-primary" style={{ width: `${(t.completedDays / t.totalDays) * 100}%` }} />
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {t.dayGrid.map((g) => (
                        <span
                          key={g.day}
                          title={`Day ${g.day} — ${g.title}${g.status === "done" && g.completed_at ? ` · done ${new Date(g.completed_at).toLocaleDateString()}` : ` · ${g.status}`}`}
                          className={`flex h-5 w-5 items-center justify-center rounded text-[9px] font-medium text-white ${cellClass(g.status)}`}
                        >
                          {g.day}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 text-xs">
                    <div>{t.quizzes.count} taken</div>
                    <div className="text-muted-foreground">avg {t.quizzes.avgScore}/100</div>
                  </td>
                  <td className="p-3 text-xs">
                    <div>{t.leads.assigned} / <span className="text-green-700">{t.leads.sent}</span> / <span className="text-amber-700">{t.leads.pending}</span> / <span className="text-red-700">{t.leads.failed}</span></div>
                  </td>
                  <td className="p-3 text-xs">
                    <div className="font-medium">{t.leads.called}</div>
                    <div className="text-muted-foreground">called</div>
                  </td>
                  <td className="p-3 text-xs">
                    {(() => {
                      const dl = computeDeadline((t as any).program_started_at, (t as any).program_deadline_days);
                      if (!dl.started) return <span className="text-muted-foreground">not started</span>;
                      if (dl.overdue) return <span className="text-destructive font-medium">Overdue +{dl.overdueBy}d</span>;
                      return (
                        <>
                          <div className={dl.daysLeft <= 3 ? "text-primary font-medium" : ""}>
                            Day {Math.min(dl.dayNumber, dl.deadlineDays)}/{dl.deadlineDays}
                          </div>
                          <div className="text-muted-foreground">{dl.daysLeft}d left</div>
                        </>
                      );
                    })()}
                  </td>
                  <td className="p-3 text-xs">{t.pads.filed}/{t.pads.total}</td>
                  <td className="p-3 text-xs">{t.selfReviewSubmitted ? <span className="text-gold">✓</span> : "—"}</td>
                  <td className="p-3 text-xs text-muted-foreground">{fmtAgo(t.lastActivityAt)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={11} className="p-6 text-center text-sm text-muted-foreground">No trainees match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: number | string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="display mt-1 text-2xl">{value}</p>
    </Card>
  );
}
