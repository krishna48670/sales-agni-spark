import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { listAssignments } from "@/lib/leads.functions";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function fmt(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function statusBadge(status: string) {
  const cls =
    status === "sent" ? "bg-green-100 text-green-800" :
    status === "failed" ? "bg-red-100 text-red-800" :
    "bg-amber-100 text-amber-900";
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${cls}`}>{status}</span>;
}

function dateKeyIST(iso?: string | null) {
  if (!iso) return "";
  // IST date bucket (yyyy-mm-dd)
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function LeadAssignmentsTable() {
  const list = useServerFn(listAssignments);
  const { data, isLoading } = useQuery({ queryKey: ["lead-assignments"], queryFn: () => list(), refetchInterval: 30000 });
  const [traineeFilter, setTraineeFilter] = useState<string>("all");
  const [dayFilter, setDayFilter] = useState<string>("all");

  const items = data?.assignments ?? [];

  // Per-trainee: rank distinct scheduled dates ascending, starting at Day 2.
  const dayByAssignment = useMemo(() => {
    const byTrainee = new Map<string, Map<string, number>>();
    const grouped = new Map<string, string[]>();
    for (const a of items) {
      const tid = a.assigned_user_id ?? "?";
      const dk = dateKeyIST(a.scheduled_send_at);
      if (!dk) continue;
      if (!grouped.has(tid)) grouped.set(tid, []);
      const arr = grouped.get(tid)!;
      if (!arr.includes(dk)) arr.push(dk);
    }
    for (const [tid, dates] of grouped) {
      dates.sort();
      const m = new Map<string, number>();
      dates.forEach((d, i) => m.set(d, Math.min(2 + i, 15)));
      byTrainee.set(tid, m);
    }
    const out = new Map<string, number>();
    for (const a of items) {
      const dk = dateKeyIST(a.scheduled_send_at);
      const tid = a.assigned_user_id ?? "?";
      const day = byTrainee.get(tid)?.get(dk);
      if (day) out.set(a.id, day);
    }
    return out;
  }, [items]);

  const trainees = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of items) {
      if (a.trainee?.full_name || a.trainee?.email) {
        m.set(a.assigned_user_id, a.trainee?.full_name || a.trainee?.email);
      }
    }
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [items]);

  const filtered = items.filter((a: any) => {
    if (traineeFilter !== "all" && a.assigned_user_id !== traineeFilter) return false;
    if (dayFilter !== "all") {
      const d = dayByAssignment.get(a.id);
      if (String(d) !== dayFilter) return false;
    }
    return true;
  });

  const totals = useMemo(() => {
    const t = { total: filtered.length, sent: 0, pending: 0, failed: 0 };
    for (const a of filtered) {
      if (a.status === "sent") t.sent++;
      else if (a.status === "failed") t.failed++;
      else t.pending++;
    }
    return t;
  }, [filtered]);

  if (isLoading) return <Card className="p-5 text-sm text-muted-foreground">Loading assignments…</Card>;
  if (items.length === 0) return <Card className="p-5 text-sm text-muted-foreground">No lead assignments yet. Upload leads to create some.</Card>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px]">
          <label className="mb-1 block text-xs text-muted-foreground">Trainee</label>
          <Select value={traineeFilter} onValueChange={setTraineeFilter}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All trainees</SelectItem>
              {trainees.map(([id, name]) => (
                <SelectItem key={id} value={id}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[160px]">
          <label className="mb-1 block text-xs text-muted-foreground">Day</label>
          <Select value={dayFilter} onValueChange={setDayFilter}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All days</SelectItem>
              {Array.from({ length: 14 }, (_, i) => i + 2).map((d) => (
                <SelectItem key={d} value={String(d)}>Day {d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex flex-wrap gap-2 text-xs">
          <span className="rounded bg-muted px-2 py-1">Total: <b>{totals.total}</b></span>
          <span className="rounded bg-green-100 px-2 py-1 text-green-800">Sent: <b>{totals.sent}</b></span>
          <span className="rounded bg-amber-100 px-2 py-1 text-amber-900">Pending: <b>{totals.pending}</b></span>
          <span className="rounded bg-red-100 px-2 py-1 text-red-800">Failed: <b>{totals.failed}</b></span>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="max-h-[600px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted/60">
              <tr>
                <th className="p-3 text-left">Day</th>
                <th className="p-3 text-left">Lead</th>
                <th className="p-3 text-left">Trainee</th>
                <th className="p-3 text-left">Scheduled</th>
                <th className="p-3 text-left">Sent</th>
                <th className="p-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a: any) => (
                <tr key={a.id} className="border-t">
                  <td className="p-3 text-xs">
                    {dayByAssignment.get(a.id) ? <span className="rounded bg-primary/10 px-2 py-0.5 font-medium text-primary">Day {dayByAssignment.get(a.id)}</span> : "—"}
                  </td>
                  <td className="p-3">
                    <div className="font-medium">{a.lead?.lead_name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">{a.lead?.phone ?? ""}{a.lead?.lead_email ? ` · ${a.lead.lead_email}` : ""}</div>
                    <div className="text-xs text-muted-foreground">{a.lead?.business || "—"}{a.lead?.turnover ? ` · ${a.lead.turnover}` : ""}</div>
                    {(a.lead?.lead_date || a.lead?.lead_time) && <div className="text-xs text-muted-foreground">{a.lead.lead_date}{a.lead.lead_time ? ` ${a.lead.lead_time}` : ""}</div>}
                  </td>
                  <td className="p-3">
                    <div className="font-medium">{a.trainee?.full_name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">{a.trainee?.email ?? ""}</div>
                  </td>
                  <td className="p-3 text-xs">{fmt(a.scheduled_send_at)}</td>
                  <td className="p-3 text-xs">{fmt(a.sent_at)}</td>
                  <td className="p-3">
                    {statusBadge(a.status)}
                    {a.error && <div className="mt-1 text-[10px] text-red-600">{a.error}</div>}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="p-6 text-center text-sm text-muted-foreground">No assignments match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
