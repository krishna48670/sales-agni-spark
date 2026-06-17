import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import {
  adminListTrainees,
  adminSetStatus,
  adminGrantAdmin,
  adminSetReceivesLeads,
  adminDeleteUser,
} from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminTrainees,
});

function TraineeRow({
  t,
  onAct,
}: {
  t: any;
  onAct: (fn: () => Promise<any>, msg: string) => Promise<void>;
}) {
  const setStatus = useServerFn(adminSetStatus);
  const grant = useServerFn(adminGrantAdmin);
  const setReceives = useServerFn(adminSetReceivesLeads);
  const delUser = useServerFn(adminDeleteUser);


  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Link to="/admin/trainee/$id" params={{ id: t.id }} className="font-semibold hover:text-primary">
            {t.full_name || t.email}
          </Link>
          {!t.receives_leads && t.status === "approved" && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              Demo
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {t.email} · {t.completed_days}/15 days
          {t.phone ? ` · ${t.phone}` : ""}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded px-2 py-0.5 text-xs ${
            t.status === "approved"
              ? "bg-gold/20 text-gold"
              : t.status === "rejected"
                ? "bg-destructive/20 text-destructive"
                : "bg-muted text-muted-foreground"
          }`}
        >
          {t.status}
        </span>
        {t.status === "approved" && (
          <label className="flex items-center gap-2 rounded border border-border px-2 py-1 text-xs">
            <Switch
              checked={!!t.receives_leads}
              onCheckedChange={(v) =>
                onAct(
                  () => setReceives({ data: { user_id: t.id, value: v } }),
                  v ? "Will receive leads" : "Stopped lead distribution",
                )
              }
            />
            <span>Receives leads</span>
          </label>
        )}
        {t.status !== "approved" && (
          <Button size="sm" onClick={() => onAct(() => setStatus({ data: { user_id: t.id, status: "approved" } }), "Approved")}>
            Approve
          </Button>
        )}
        {t.status !== "rejected" && (
          <Button size="sm" variant="outline" onClick={() => onAct(() => setStatus({ data: { user_id: t.id, status: "rejected" } }), "Rejected")}>
            Reject
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => onAct(() => grant({ data: { user_id: t.id } }), "Granted admin")}>
          Make admin
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="destructive">Delete</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {t.full_name || t.email}?</AlertDialogTitle>
              <AlertDialogDescription>
                Permanently removes the user, their profile, role and lead assignments. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => onAct(() => delUser({ data: { user_id: t.id } }), "User deleted")}
              >
                Delete user
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Card>
  );
}


function AdminTrainees() {
  const list = useServerFn(adminListTrainees);
  const { data, refetch } = useQuery({ queryKey: ["admin-trainees"], queryFn: () => list() });

  const act = async (fn: () => Promise<any>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
      await refetch();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const all = data?.trainees ?? [];
  const active = all.filter((t: any) => t.status === "approved" && t.receives_leads);
  const others = all.filter((t: any) => !(t.status === "approved" && t.receives_leads));

  return (
    <div className="space-y-8">
      <p className="text-xs text-muted-foreground">
        Click any trainee's name to open their full dashboard — every quiz, upload, PAD report and lead drop.
        Switch to <strong>By day</strong> to flip the lens and see every trainee's submission for a single task.
      </p>
      <section className="space-y-3">
        <header>
          <h2 className="display text-xl">Active lead recipients</h2>
          <p className="text-xs text-muted-foreground">
            Approved trainees flagged to receive distributed leads. Lead uploads round-robin only across this group.
          </p>
        </header>
        {active.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">
            No one is set to receive leads yet. Approve a trainee below and toggle <strong>Receives leads</strong> on.
          </Card>
        ) : (
          <div className="space-y-3">
            {active.map((t: any) => (
              <TraineeRow key={t.id} t={t} onAct={act} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <header>
          <h2 className="display text-xl">Other accounts</h2>
          <p className="text-xs text-muted-foreground">
            Demo/test accounts, pending approvals, rejected accounts, and approved trainees with lead distribution paused.
          </p>
        </header>
        {others.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground">No other accounts.</Card>
        ) : (
          <div className="space-y-3">
            {others.map((t: any) => (
              <TraineeRow key={t.id} t={t} onAct={act} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
