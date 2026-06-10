import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { listAssignments } from "@/lib/leads.functions";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/admin/lrms")({
  component: AdminLrms,
});

function fmt(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function AdminLrms() {
  const list = useServerFn(listAssignments);
  const { data, isLoading } = useQuery({ queryKey: ["admin-lrms"], queryFn: () => list() });
  const [traineeId, setTraineeId] = useState<string>("all");

  const all = data?.assignments ?? [];
  const trainees = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const a of all as any[]) {
      if (a.trainee?.id) map.set(a.trainee.id, { id: a.trainee.id, name: a.trainee.full_name || a.trainee.email || a.trainee.id });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [all]);
  const rows = traineeId === "all" ? all : (all as any[]).filter((a) => a.trainee?.id === traineeId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="display text-2xl">LRMS — All trainees</h2>
          <p className="text-sm text-muted-foreground">Read-only view of every trainee's lead outcomes.</p>
        </div>
        <div className="w-64">
          <Select value={traineeId} onValueChange={setTraineeId}>
            <SelectTrigger><SelectValue placeholder="Filter trainee" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All trainees</SelectItem>
              {trainees.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <Card className="p-5 text-sm text-muted-foreground">Loading…</Card>
      ) : rows.length === 0 ? (
        <Card className="p-5 text-sm text-muted-foreground">No leads to show.</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted/60">
                <tr>
                  <th className="p-3 text-left">Day & Time (IST)</th>
                  {traineeId === "all" && <th className="p-3 text-left">Trainee</th>}
                  <th className="p-3 text-left">Name</th>
                  <th className="p-3 text-left">Email</th>
                  <th className="p-3 text-left">Phone</th>
                  <th className="p-3 text-left">Connected?</th>
                  <th className="p-3 text-left">Notes (AOI / outcome)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a: any) => (
                  <tr key={a.id} className="border-t align-top">
                    <td className="p-3 text-xs">{fmt(a.scheduled_send_at)}</td>
                    {traineeId === "all" && (
                      <td className="p-3">
                        <div className="font-medium">{a.trainee?.full_name ?? "—"}</div>
                        <div className="text-xs text-muted-foreground">{a.trainee?.email ?? ""}</div>
                      </td>
                    )}
                    <td className="p-3">
                      <div className="font-medium">{a.lead?.lead_name ?? "—"}</div>
                      {a.lead?.business && <div className="text-xs text-muted-foreground">{a.lead.business}</div>}
                    </td>
                    <td className="p-3 text-xs">{a.lead?.lead_email || "—"}</td>
                    <td className="p-3 text-xs">{a.lead?.phone || "—"}</td>
                    <td className="p-3 text-xs">
                      {a.call_connected === true ? <span className="rounded bg-green-100 px-2 py-0.5 text-green-800">Yes</span>
                        : a.call_connected === false ? <span className="rounded bg-red-100 px-2 py-0.5 text-red-800">No</span>
                        : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="p-3 text-xs whitespace-pre-wrap">{a.outcome_notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
