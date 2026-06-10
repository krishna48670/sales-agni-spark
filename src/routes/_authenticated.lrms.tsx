import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Info } from "lucide-react";

import { listMyLeads, updateLeadOutcome } from "@/lib/leads.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/lrms")({
  head: () => ({ meta: [{ title: "LRMS · Sales Agni Spark" }] }),
  component: LrmsPage,
});

function fmt(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function LrmsPage() {
  const list = useServerFn(listMyLeads);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["my-lrms"],
    queryFn: () => list(),
  });

  return (
    <div className="space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Dashboard
      </Link>
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-primary">LRMS</p>
        <h1 className="display mt-1 text-3xl md:text-4xl">Your leads</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Leads released to you between <strong>11 AM – 6 PM IST, Mon–Sat</strong>. Call within 24 hours of the scheduled drop.
        </p>
      </header>

      <Card className="flex gap-3 border-primary/30 bg-primary/5 p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-medium">How to use LRMS</p>
          <ul className="ml-4 list-disc text-muted-foreground">
            <li>After each call, mark <strong>Call connected: Yes</strong> or <strong>No</strong>.</li>
            <li>Use <strong>Notes</strong> for the AOI (Area of Interest) and outcome — e.g. interested, callback at 4 PM, junk, not relevant.</li>
            <li>Edits save automatically. Leads stay in your history forever.</li>
          </ul>
        </div>
      </Card>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (data?.assignments ?? []).length === 0 ? (
        <Card className="p-5 text-sm text-muted-foreground">
          No leads assigned yet. New leads will appear here as they are released.
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted/60">
                <tr>
                  <th className="p-3 text-left">Day & Time (IST)</th>
                  <th className="p-3 text-left">Name</th>
                  <th className="p-3 text-left">Email</th>
                  <th className="p-3 text-left">Phone</th>
                  <th className="p-3 text-left">Call connected?</th>
                  <th className="p-3 text-left">Notes (AOI / outcome)</th>
                </tr>
              </thead>
              <tbody>
                {(data?.assignments ?? []).map((a: any) => (
                  <LrmsRow key={a.id} row={a} onSaved={refetch} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function LrmsRow({ row, onSaved }: { row: any; onSaved: () => void }) {
  const update = useServerFn(updateLeadOutcome);
  const [connected, setConnected] = useState<boolean | null>(row.call_connected ?? null);
  const [notes, setNotes] = useState<string>(row.outcome_notes ?? "");
  const [saving, setSaving] = useState(false);
  const initialNotes = useMemo(() => row.outcome_notes ?? "", [row.outcome_notes]);

  const save = async (next: { connected?: boolean | null; notes?: string }) => {
    setSaving(true);
    try {
      await update({
        data: {
          assignment_id: row.id,
          call_connected: next.connected !== undefined ? next.connected : connected,
          outcome_notes: (next.notes !== undefined ? next.notes : notes) || null,
        },
      });
      onSaved();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Debounced notes save
  useEffect(() => {
    if (notes === initialNotes) return;
    const id = setTimeout(() => save({ notes }), 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes]);

  const lead = row.lead ?? {};
  return (
    <tr className="border-t align-top">
      <td className="p-3 text-xs">{fmt(row.scheduled_send_at)}</td>
      <td className="p-3">
        <div className="font-medium">{lead.lead_name ?? "—"}</div>
        {lead.business && <div className="text-xs text-muted-foreground">{lead.business}</div>}
      </td>
      <td className="p-3 text-xs">{lead.lead_email || "—"}</td>
      <td className="p-3 text-xs">{lead.phone || "—"}</td>
      <td className="p-3">
        <div className="flex gap-1">
          <Button
            size="sm"
            variant={connected === true ? "default" : "outline"}
            className={connected === true ? "bg-primary text-primary-foreground" : ""}
            onClick={() => { setConnected(true); save({ connected: true }); }}
            disabled={saving}
          >Yes</Button>
          <Button
            size="sm"
            variant={connected === false ? "default" : "outline"}
            className={connected === false ? "bg-destructive text-destructive-foreground" : ""}
            onClick={() => { setConnected(false); save({ connected: false }); }}
            disabled={saving}
          >No</Button>
        </div>
      </td>
      <td className="p-3">
        <Textarea
          rows={2}
          placeholder="AOI, outcome, callback time…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="min-w-[220px] text-xs"
        />
      </td>
    </tr>
  );
}
