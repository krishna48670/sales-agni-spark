import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Phone, Clock, Target } from "lucide-react";

import { listMyDrops, logLeadCall, requestNextLead } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/leads")({
  head: () => ({ meta: [{ title: "Lead drops · SAP" }] }),
  component: LeadsPage,
});

function LeadsPage() {
  const list = useServerFn(listMyDrops);
  const log = useServerFn(logLeadCall);
  const req = useServerFn(requestNextLead);
  const qc = useQueryClient();
  const { data, refetch } = useQuery({ queryKey: ["my-drops"], queryFn: () => list() });
  const active = (data?.drops ?? []).find((d: any) => !d.called_at);
  const [outcome, setOutcome] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!active) return;
    if (!outcome.trim()) return toast.error("Outcome required");
    setBusy(true);
    try {
      const r = await log({ data: { drop_id: active.id, outcome, notes } });
      toast[r.within_4_min ? "success" : "warning"](
        r.within_4_min ? `Logged within ${r.delta_seconds}s ✔` : `Logged at ${r.delta_seconds}s — over 4 min`,
      );
      setOutcome(""); setNotes("");
      await refetch();
      qc.invalidateQueries({ queryKey: ["active-lead-drop"] });
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const fetchOne = async () => {
    setBusy(true);
    try {
      const r = await req({});
      if (!r.ok) toast.info(r.reason === "outside_hours" ? "Outside working hours" : "No leads available");
      qc.invalidateQueries({ queryKey: ["active-lead-drop"] });
      await refetch();
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-primary">Lead game</p>
          <h1 className="display mt-1 text-3xl">Pick up the phone.</h1>
        </div>
        {!active && <Button onClick={fetchOne} disabled={busy} variant="outline">Request a lead now</Button>}
      </header>

      {data && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat icon={Phone} label="Total drops" value={data.stats.total} />
          <Stat icon={Target} label="Called" value={data.stats.called} />
          <Stat icon={Clock} label="Within 4 min" value={`${data.stats.pct_within}%`} />
          <Stat icon={Clock} label="Avg delta" value={`${data.stats.avg_delta}s`} />
        </div>
      )}

      {active && (
        <Card className="border-primary p-5">
          <p className="text-xs uppercase tracking-wider text-primary">Active lead</p>
          <h3 className="display mt-1 text-xl">{(active.lead_snapshot as any).lead_name}</h3>
          <p className="text-sm text-muted-foreground">
            {(active.lead_snapshot as any).phone} · {(active.lead_snapshot as any).business}
          </p>
          {active.proof_required && (
            <p className="mt-2 text-xs text-gold">Proof required — upload a screenshot after.</p>
          )}
          <div className="mt-4 space-y-3">
            <div>
              <Label>Outcome</Label>
              <Input placeholder="connected / no-answer / not-interested / interested / callback" value={outcome} onChange={(e) => setOutcome(e.target.value)} />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <Button onClick={submit} disabled={busy} className="bg-primary text-primary-foreground">Log call</Button>
          </div>
        </Card>
      )}

      <section>
        <h2 className="display mb-3 text-lg">History</h2>
        <div className="space-y-2">
          {(data?.drops ?? []).filter((d: any) => d.called_at).map((d: any) => (
            <Card key={d.id} className="flex items-center justify-between p-3 text-sm">
              <div>
                <span className="font-medium">{(d.lead_snapshot as any).lead_name}</span>
                <span className="ml-2 text-muted-foreground">{d.outcome}</span>
              </div>
              <span className={`${(d.delta_seconds ?? 9999) <= 240 ? "text-gold" : "text-destructive"}`}>
                {d.delta_seconds}s
              </span>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: any }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="size-4" />{label}</div>
      <div className="display mt-1 text-2xl">{value}</div>
    </Card>
  );
}
