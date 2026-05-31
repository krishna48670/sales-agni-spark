import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { adminAddLead, adminListLeads } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/admin/leads")({
  component: AdminLeads,
});

function AdminLeads() {
  const list = useServerFn(adminListLeads);
  const add = useServerFn(adminAddLead);
  const { data, refetch } = useQuery({ queryKey: ["admin-leads"], queryFn: () => list() });
  const [form, setForm] = useState({ lead_name: "", phone: "", business: "", source: "Website", notes: "" });

  const submit = async () => {
    try {
      await add({ data: form });
      toast.success("Lead added");
      setForm({ lead_name: "", phone: "", business: "", source: "Website", notes: "" });
      await refetch();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
      <Card className="space-y-3 p-5 h-fit">
        <h3 className="display text-lg">Add lead</h3>
        {(["lead_name", "phone", "business", "source", "notes"] as const).map((k) => (
          <div key={k}>
            <Label className="capitalize">{k.replace("_", " ")}</Label>
            <Input value={(form as any)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </div>
        ))}
        <Button onClick={submit} className="bg-primary text-primary-foreground">Add</Button>
      </Card>

      <div className="space-y-2">
        {(data?.leads ?? []).map((l: any) => (
          <Card key={l.id} className="flex justify-between p-3 text-sm">
            <div>
              <p className="font-medium">{l.lead_name}</p>
              <p className="text-xs text-muted-foreground">{l.phone} · {l.business}</p>
            </div>
            <span className={`text-xs ${l.active ? "text-gold" : "text-muted-foreground"}`}>{l.active ? "active" : "inactive"}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
