import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { adminAddLead, adminListLeads } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { LeadUploadCsv } from "@/components/sap/LeadUploadCsv";
import { LeadUploadGoogleSheet } from "@/components/sap/LeadUploadGoogleSheet";
import { LeadAssignmentsTable } from "@/components/sap/LeadAssignmentsTable";

export const Route = createFileRoute("/_authenticated/admin/leads")({
  component: AdminLeads,
});

function AdminLeads() {
  const qc = useQueryClient();
  const list = useServerFn(adminListLeads);
  const add = useServerFn(adminAddLead);
  const { data, refetch } = useQuery({ queryKey: ["admin-leads"], queryFn: () => list() });
  const [form, setForm] = useState({ lead_name: "", phone: "", business: "", source: "Website", notes: "" });

  const refreshAll = () => {
    refetch();
    qc.invalidateQueries({ queryKey: ["lead-assignments"] });
  };

  const submit = async () => {
    try {
      await add({ data: form });
      toast.success("Lead added (no auto-assignment — use upload to assign + email)");
      setForm({ lead_name: "", phone: "", business: "", source: "Website", notes: "" });
      refetch();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="display text-2xl">Leads Pool</h2>
        <p className="text-sm text-muted-foreground">
          Upload leads via CSV or Google Sheet. Each lead is round-robin assigned to an approved trainee,
          and emailed from Jitesh's Gmail at a random time within the next 24 hours.
        </p>
      </div>

      <Tabs defaultValue="upload">
        <TabsList>
          <TabsTrigger value="upload">Upload</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <TabsTrigger value="pool">Pool</TabsTrigger>
          <TabsTrigger value="add">Add single</TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-4 pt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <LeadUploadCsv onImported={refreshAll} />
            <LeadUploadGoogleSheet onImported={refreshAll} />
          </div>
        </TabsContent>

        <TabsContent value="assignments" className="pt-4">
          <LeadAssignmentsTable />
        </TabsContent>

        <TabsContent value="pool" className="pt-4">
          <div className="space-y-2">
            {(data?.leads ?? []).length === 0 ? (
              <Card className="p-5 text-sm text-muted-foreground">No leads in the pool yet.</Card>
            ) : (
              (data?.leads ?? []).map((l: any) => (
                <Card key={l.id} className="flex justify-between p-3 text-sm">
                  <div>
                    <p className="font-medium">{l.lead_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {l.phone}{l.lead_email ? ` · ${l.lead_email}` : ""} · {l.business || "—"}{l.turnover ? ` · ${l.turnover}` : ""} · {l.source}
                    </p>
                    {(l.lead_date || l.lead_time) && <p className="text-xs text-muted-foreground">{l.lead_date}{l.lead_time ? ` ${l.lead_time}` : ""}</p>}
                  </div>
                  <span className={`text-xs ${l.active ? "text-gold" : "text-muted-foreground"}`}>
                    {l.active ? "active" : "inactive"}
                  </span>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="add" className="pt-4">
          <Card className="max-w-md space-y-3 p-5">
            <h3 className="display text-lg">Add a single lead</h3>
            <p className="text-xs text-muted-foreground">
              Adds to the pool only. Use the Upload tab to also auto-assign and email trainees.
            </p>
            {(["lead_name", "phone", "business", "source", "notes"] as const).map((k) => (
              <div key={k}>
                <Label className="capitalize">{k.replace("_", " ")}</Label>
                <Input value={(form as any)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </div>
            ))}
            <Button onClick={submit} className="bg-primary text-primary-foreground">Add</Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
