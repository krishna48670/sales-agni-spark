import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, ShieldAlert } from "lucide-react";

import {
  submitBehavioralAgreement,
  getMyBehavioralAgreement,
} from "@/lib/sap.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

export const OFFICE_POLITICS_POINTS = [
  "I will not engage in gossip or backbiting about colleagues or management.",
  "I will respect the hierarchy and chain of command.",
  "I will not form or join cliques, factions, or 'groupism' at work.",
  "I will not discuss salary, incentives, or personal grievances with peers.",
  "I will raise issues directly with my manager, never behind their back.",
  "I will not spread rumors or forward unverified information.",
  "I will keep client, lead, and internal data confidential.",
  "I will take ownership of mistakes instead of blaming teammates.",
  "I will support team decisions in public even when I disagreed in private.",
  "I understand that violating these points is grounds for removal from the program / team.",
];

export function BehavioralAgreement() {
  const fetchAgreement = useServerFn(getMyBehavioralAgreement);
  const submit = useServerFn(submitBehavioralAgreement);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["behavioral-agreement"],
    queryFn: () => fetchAgreement(),
  });

  const existing = data?.agreement ?? null;

  const [checked, setChecked] = useState<boolean[]>(() =>
    OFFICE_POLITICS_POINTS.map(() => false),
  );
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

  if (isLoading) {
    return (
      <Card className="p-5">
        <p className="text-sm text-muted-foreground">Loading agreement…</p>
      </Card>
    );
  }

  if (existing) {
    return (
      <Card className="border-gold/40 bg-gold/5 p-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-gold" />
          <div>
            <p className="text-xs uppercase tracking-wider text-gold">
              Office Politics Agreement signed
            </p>
            <p className="mt-1 text-sm font-semibold">
              Signed by {existing.full_name}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {new Date(existing.signed_at).toLocaleString()} · All{" "}
              {Array.isArray(existing.points_agreed)
                ? (existing.points_agreed as string[]).length
                : OFFICE_POLITICS_POINTS.length}{" "}
              conduct points acknowledged.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const allTicked = checked.every(Boolean);
  const canSubmit = allTicked && fullName.trim().length >= 2 && !busy;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      await submit({
        data: {
          points: OFFICE_POLITICS_POINTS,
          fullName: fullName.trim(),
        },
      });
      toast.success("Agreement signed. Day 15 can now be marked complete.");
      await qc.invalidateQueries({ queryKey: ["behavioral-agreement"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Could not save agreement");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-primary/40 bg-primary/5 p-5">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex-1">
          <p className="text-xs uppercase tracking-wider text-primary">
            Mandatory · Behavioral Conduct
          </p>
          <h3 className="display mt-1 text-lg">Office Politics — Agreement</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Watch both videos above, then tick every point and sign with your
            full name. Day 15 will not complete without this.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-5 space-y-3">
        {OFFICE_POLITICS_POINTS.map((point, idx) => (
          <label
            key={idx}
            className="flex cursor-pointer items-start gap-3 rounded-md border border-border bg-background/50 p-3 text-sm hover:border-primary/60"
          >
            <Checkbox
              checked={checked[idx]}
              onCheckedChange={(v) =>
                setChecked((prev) => {
                  const next = prev.slice();
                  next[idx] = v === true;
                  return next;
                })
              }
              className="mt-0.5"
            />
            <span>{point}</span>
          </label>
        ))}

        <div className="pt-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Typed signature (your full name)
          </label>
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Mahendra Kumar"
            maxLength={120}
            className="mt-1"
          />
        </div>

        <Button type="submit" disabled={!canSubmit} className="w-full sm:w-auto">
          {busy ? "Saving…" : "Sign agreement"}
        </Button>
        {!allTicked && (
          <p className="text-xs text-muted-foreground">
            Tick all {OFFICE_POLITICS_POINTS.length} points to enable the button.
          </p>
        )}
      </form>
    </Card>
  );
}
