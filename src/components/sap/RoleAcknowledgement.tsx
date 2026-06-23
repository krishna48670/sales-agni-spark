import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Users } from "lucide-react";

import { acknowledgeRoles, getMyRoleAcknowledgement } from "@/lib/sap.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export function RoleAcknowledgement() {
  const fetchAck = useServerFn(getMyRoleAcknowledgement);
  const submit = useServerFn(acknowledgeRoles);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["role-acknowledgement"],
    queryFn: () => fetchAck(),
  });

  const existing = data?.acknowledgement ?? null;
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  if (isLoading) {
    return (
      <Card className="p-5">
        <p className="text-sm text-muted-foreground">Loading…</p>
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
              Four Sales Roles — acknowledged
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {new Date(existing.acknowledged_at).toLocaleString()}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checked || busy) return;
    setBusy(true);
    try {
      await submit();
      toast.success("Acknowledged. Now take the Sales Roles quiz below.");
      await qc.invalidateQueries({ queryKey: ["role-acknowledgement"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-primary/40 bg-primary/5 p-5">
      <div className="flex items-start gap-3">
        <Users className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex-1">
          <p className="text-xs uppercase tracking-wider text-primary">
            Mandatory · Four Sales Roles
          </p>
          <h3 className="display mt-1 text-lg">Confirm you know your role</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Read the "Four Sales Roles" section above, confirm your role with
            your reporting manager, then tick this box. Day 1 won't complete
            without this <em>and</em> a passing score on the Sales Roles quiz below.
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-5 space-y-3">
        <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border bg-background/50 p-3 text-sm hover:border-primary/60">
          <Checkbox
            checked={checked}
            onCheckedChange={(v) => setChecked(v === true)}
            className="mt-0.5"
          />
          <span>
            I understand the four sales roles (Appointment Setter, Closer,
            Customer Relationship Manager, Sales Coordinator) and I know which
            role I have been hired for.
          </span>
        </label>
        <Button type="submit" disabled={!checked || busy} className="w-full sm:w-auto">
          {busy ? "Saving…" : "Acknowledge"}
        </Button>
      </form>
    </Card>
  );
}
