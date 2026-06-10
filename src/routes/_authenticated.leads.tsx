import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Phone, Clock, Target, CheckCircle2, XCircle } from "lucide-react";

import { listMyLeads, logAssignmentCall } from "@/lib/leads.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useMe } from "@/hooks/use-me";
import { LeadAssignmentsTable } from "@/components/sap/LeadAssignmentsTable";

export const Route = createFileRoute("/_authenticated/leads")({
  head: () => ({ meta: [{ title: "My leads · SAP" }] }),
  component: LeadsPageWrapper,
});

function LeadsPageWrapper() {
  const { data: me, isLoading } = useMe();
  if (isLoading) return null;
  if (me?.isAdmin) {
    return (
      <div className="space-y-6">
        <header>
          <p className="text-xs uppercase tracking-[0.25em] text-primary">Admin</p>
          <h1 className="display mt-1 text-3xl">All lead assignments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter by trainee and day (2–15). Totals reflect current filters.
          </p>
        </header>
        <LeadAssignmentsTable />
      </div>
    );
  }
  return <LeadsPage />;
}

const IST = "Asia/Kolkata";
const fmt = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        timeZone: IST,
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

function LeadsPage() {
  const list = useServerFn(listMyLeads);
  const log = useServerFn(logAssignmentCall);
  const { data, refetch, isLoading } = useQuery({
    queryKey: ["my-assignments"],
    queryFn: () => list(),
    refetchInterval: 30_000,
  });

  const rows = data?.assignments ?? [];
  const now = Date.now();
  const assigned = rows.filter(
    (a: any) =>
      !a.called_at &&
      (a.sent_at || new Date(a.scheduled_send_at).getTime() <= now),
  );
  const upcoming = rows.filter(
    (a: any) => !a.sent_at && new Date(a.scheduled_send_at).getTime() > now,
  );
  const history = rows.filter((a: any) => a.called_at);

  const stats = useMemo(() => {
    const called = history.length;
    const within = history.filter((h: any) => (h.delta_seconds ?? 9999) <= 240).length;
    const avg =
      called > 0
        ? Math.round(history.reduce((s: number, h: any) => s + (h.delta_seconds ?? 0), 0) / called)
        : 0;
    return {
      total: rows.length,
      called,
      pct: called ? Math.round((within / called) * 100) : 0,
      avg,
    };
  }, [history, rows.length]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-primary">Lead game</p>
        <h1 className="display mt-1 text-3xl">Your leads — pick up the phone.</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Call within <strong>4 minutes</strong> of release. Time is auto-calculated when you log the call.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat icon={Phone} label="Total assigned" value={stats.total} />
        <Stat icon={Target} label="Called" value={stats.called} />
        <Stat icon={Clock} label="Within 4 min" value={`${stats.pct}%`} />
        <Stat icon={Clock} label="Avg response" value={`${stats.avg}s`} />
      </div>

      <section>
        <h2 className="display mb-3 text-lg">Active ({assigned.length})</h2>
        {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!isLoading && assigned.length === 0 && (
          <Card className="p-5 text-sm text-muted-foreground">
            No active leads right now. New leads are released between 10 AM – 7 PM IST, Mon–Sat.
          </Card>
        )}
        <div className="space-y-3">
          {assigned.map((a: any) => (
            <ActiveLeadCard key={a.id} a={a} onLogged={refetch} log={log} />
          ))}
        </div>
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="display mb-3 text-lg">Scheduled ({upcoming.length})</h2>
          <div className="space-y-2">
            {upcoming.slice(0, 10).map((a: any) => (
              <Card key={a.id} className="flex items-center justify-between p-3 text-sm">
                <div>
                  <span className="font-medium">{a.lead?.lead_name ?? "Lead"}</span>
                  <span className="ml-2 text-muted-foreground">{a.lead?.business}</span>
                </div>
                <span className="text-xs text-muted-foreground">{fmt(a.scheduled_send_at)}</span>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="display mb-3 text-lg">History ({history.length})</h2>
        <div className="space-y-2">
          {history.map((a: any) => {
            const fast = (a.delta_seconds ?? 9999) <= 240;
            return (
              <Card key={a.id} className="p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-medium">{a.lead?.lead_name ?? "Lead"}</span>
                    <span className="ml-2 text-muted-foreground">{a.lead?.phone}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className={a.call_connected ? "text-gold" : "text-muted-foreground"}>
                      {a.call_connected ? (
                        <CheckCircle2 className="inline size-3" />
                      ) : (
                        <XCircle className="inline size-3" />
                      )}{" "}
                      {a.call_connected ? "Connected" : "No-answer"}
                    </span>
                    <span className={fast ? "text-gold" : "text-destructive"}>
                      {a.delta_seconds}s
                    </span>
                    <span className="text-muted-foreground">{fmt(a.called_at)}</span>
                  </div>
                </div>
                {a.outcome_notes && (
                  <p className="mt-1 text-xs text-muted-foreground">{a.outcome_notes}</p>
                )}
              </Card>
            );
          })}
          {history.length === 0 && (
            <Card className="p-4 text-sm text-muted-foreground">No calls logged yet.</Card>
          )}
        </div>
      </section>
    </div>
  );
}

function ActiveLeadCard({
  a,
  log,
  onLogged,
}: {
  a: any;
  log: (args: any) => Promise<any>;
  onLogged: () => void;
}) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const releasedAt = a.sent_at ?? a.scheduled_send_at;

  const submit = async (connected: boolean) => {
    setBusy(true);
    try {
      const r = await log({
        data: { assignment_id: a.id, call_connected: connected, outcome_notes: notes },
      });
      toast[r.within_4_min ? "success" : "warning"](
        r.within_4_min
          ? `Logged within ${r.delta_seconds}s ✔`
          : `Logged at ${r.delta_seconds}s — over 4 min`,
      );
      onLogged();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-primary p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-primary">Active</p>
          <h3 className="display mt-0.5 text-lg">{a.lead?.lead_name ?? "Lead"}</h3>
          <p className="text-sm text-muted-foreground">
            {a.lead?.phone} {a.lead?.business ? `· ${a.lead.business}` : ""}
          </p>
          {a.lead?.lead_email && (
            <p className="text-xs text-muted-foreground">{a.lead.lead_email}</p>
          )}
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <p>Released</p>
          <p className="font-medium text-foreground">{fmt(releasedAt)}</p>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Label className="text-xs">Notes / Area of Interest</Label>
        <Textarea
          rows={2}
          placeholder="AOI, objections, callback time…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="flex gap-2">
          <Button
            onClick={() => submit(true)}
            disabled={busy}
            className="bg-primary text-primary-foreground"
          >
            Call connected
          </Button>
          <Button onClick={() => submit(false)} disabled={busy} variant="outline">
            No answer
          </Button>
        </div>
      </div>
    </Card>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: any }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="size-4" />
        {label}
      </div>
      <div className="display mt-1 text-2xl">{value}</div>
    </Card>
  );
}
