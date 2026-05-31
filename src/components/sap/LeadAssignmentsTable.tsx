import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { listAssignments } from "@/lib/leads.functions";
import { Card } from "@/components/ui/card";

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

export function LeadAssignmentsTable() {
  const list = useServerFn(listAssignments);
  const { data, isLoading } = useQuery({ queryKey: ["lead-assignments"], queryFn: () => list(), refetchInterval: 30000 });

  if (isLoading) return <Card className="p-5 text-sm text-muted-foreground">Loading assignments…</Card>;
  const items = data?.assignments ?? [];
  if (items.length === 0) return <Card className="p-5 text-sm text-muted-foreground">No lead assignments yet. Upload leads to create some.</Card>;

  return (
    <Card className="overflow-hidden">
      <div className="max-h-[600px] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted/60">
            <tr>
              <th className="p-3 text-left">Lead</th>
              <th className="p-3 text-left">Trainee</th>
              <th className="p-3 text-left">Scheduled</th>
              <th className="p-3 text-left">Sent</th>
              <th className="p-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a: any) => (
              <tr key={a.id} className="border-t">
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
          </tbody>
        </table>
      </div>
    </Card>
  );
}
