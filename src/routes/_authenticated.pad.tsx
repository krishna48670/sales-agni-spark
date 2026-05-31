import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { upsertPad, todayPad } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/pad")({
  head: () => ({ meta: [{ title: "PAD · SAP" }] }),
  component: PadPage,
});

function PadPage() {
  const get = useServerFn(todayPad);
  const save = useServerFn(upsertPad);
  const { data, refetch } = useQuery({ queryKey: ["pad-today"], queryFn: () => get() });
  const [planned, setPlanned] = useState("");
  const [actual, setActual] = useState("");
  const [deficit, setDeficit] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data?.pad) {
      setPlanned(data.pad.planned ?? "");
      setActual(data.pad.actual ?? "");
      setDeficit(data.pad.deficit ?? "");
    }
  }, [data?.pad]);

  const submit = async () => {
    if (!data) return;
    setBusy(true);
    try {
      await save({ data: { report_date: data.date, planned, actual, deficit } });
      toast.success("PAD saved.");
      await refetch();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-primary">Daily Report</p>
        <h1 className="display mt-1 text-3xl">PAD · {data?.date}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Planned, Actual, Deficit. One per day. Honest.</p>
      </header>
      <Card className="space-y-4 p-5">
        <div>
          <Label>Planned</Label>
          <Textarea rows={4} value={planned} onChange={(e) => setPlanned(e.target.value)} placeholder="What did you plan to do today?" />
        </div>
        <div>
          <Label>Actual</Label>
          <Textarea rows={4} value={actual} onChange={(e) => setActual(e.target.value)} placeholder="What actually happened?" />
        </div>
        <div>
          <Label>Deficit</Label>
          <Textarea rows={3} value={deficit} onChange={(e) => setDeficit(e.target.value)} placeholder="What's the gap? Why? What's the fix tomorrow?" />
        </div>
        <Button onClick={submit} disabled={busy} className="bg-primary text-primary-foreground">Save PAD</Button>
      </Card>
    </div>
  );
}
