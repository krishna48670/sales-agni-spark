import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { adminListTrainees, adminSetStatus, adminGrantAdmin } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminTrainees,
});

function AdminTrainees() {
  const list = useServerFn(adminListTrainees);
  const setStatus = useServerFn(adminSetStatus);
  const grant = useServerFn(adminGrantAdmin);
  const { data, refetch } = useQuery({ queryKey: ["admin-trainees"], queryFn: () => list() });

  const act = async (fn: () => Promise<any>, msg: string) => {
    try { await fn(); toast.success(msg); await refetch(); }
    catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-3">
      {(data?.trainees ?? []).map((t: any) => (
        <Card key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <Link to="/admin/trainee/$id" params={{ id: t.id }} className="font-semibold hover:text-primary">
              {t.full_name || t.email}
            </Link>
            <p className="text-xs text-muted-foreground">{t.email} · {t.completed_days}/15 days</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded px-2 py-0.5 text-xs ${
              t.status === "approved" ? "bg-gold/20 text-gold" :
              t.status === "rejected" ? "bg-destructive/20 text-destructive" :
              "bg-muted text-muted-foreground"}`}>{t.status}</span>
            {t.status !== "approved" && (
              <Button size="sm" onClick={() => act(() => setStatus({ data: { user_id: t.id, status: "approved" } }), "Approved")}>Approve</Button>
            )}
            {t.status !== "rejected" && (
              <Button size="sm" variant="outline" onClick={() => act(() => setStatus({ data: { user_id: t.id, status: "rejected" } }), "Rejected")}>Reject</Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => act(() => grant({ data: { user_id: t.id } }), "Granted admin")}>Make admin</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
