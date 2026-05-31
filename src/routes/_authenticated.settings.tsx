import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { useMe } from "@/hooks/use-me";
import { updateProfile } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/settings")({
  component: Settings,
});

function Settings() {
  const { data: me, refetch } = useMe();
  const update = useServerFn(updateProfile);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [start, setStart] = useState(10);
  const [end, setEnd] = useState(19);

  useEffect(() => {
    if (me?.profile) {
      setName(me.profile.full_name ?? "");
      setPhone(me.profile.phone ?? "");
      setStart(me.profile.working_hours_start ?? 10);
      setEnd(me.profile.working_hours_end ?? 19);
    }
  }, [me?.profile]);

  const save = async () => {
    try {
      await update({ data: { full_name: name, phone, working_hours_start: start, working_hours_end: end } });
      toast.success("Saved");
      await refetch();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="display text-3xl">Settings</h1>
      <Card className="space-y-4 p-5">
        <div><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Working hours start</Label><Input type="number" min={0} max={23} value={start} onChange={(e) => setStart(parseInt(e.target.value))} /></div>
          <div><Label>Working hours end</Label><Input type="number" min={0} max={23} value={end} onChange={(e) => setEnd(parseInt(e.target.value))} /></div>
        </div>
        <p className="text-xs text-muted-foreground">Lead drops only happen between these hours.</p>
        <Button onClick={save} className="bg-primary text-primary-foreground">Save</Button>
      </Card>
    </div>
  );
}
