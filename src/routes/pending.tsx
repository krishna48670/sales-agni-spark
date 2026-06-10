import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { bootstrapAdmin, updateProfile } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Flame } from "lucide-react";

export const Route = createFileRoute("/pending")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login" });
  },
  component: Pending,
});

function Pending() {
  const { data: me, refetch } = useMe();
  const navigate = useNavigate();
  const claim = useServerFn(bootstrapAdmin);
  const update = useServerFn(updateProfile);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!me) return;
    setFullName(me.profile?.full_name ?? "");
    setPhone(me.profile?.phone ?? "");
    setEmail(me.profile?.email ?? me.email ?? "");
  }, [me]);

  useEffect(() => {
    if (me?.isApproved && !me.needsOnboarding) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [me, navigate]);

  const saveOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      toast.error("Please fill name, WhatsApp number, and email");
      return;
    }
    setSaving(true);
    try {
      await update({ data: { full_name: fullName.trim(), phone: phone.trim(), email: email.trim() } });
      toast.success("Details saved. Waiting for admin approval.");
      await refetch();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const claimAdmin = async () => {
    const res = await claim({});
    if (res.ok) {
      toast.success("You are now the first admin.");
      await refetch();
    } else {
      toast.error("An admin already exists. Ask them to approve your account.");
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  };

  const needsOnboarding = me?.needsOnboarding ?? true;

  return (
    <div className="fire-bg flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card/80 p-8 shadow-xl">
        <Flame className="mx-auto size-8 text-primary" />

        {needsOnboarding ? (
          <>
            <h1 className="display mt-4 text-center text-2xl">A few quick details</h1>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              We need your name, an active WhatsApp number, and email so the admin can approve you.
            </p>
            <form onSubmit={saveOnboarding} className="mt-6 space-y-3">
              <div>
                <Label>Full name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div>
                <Label>WhatsApp number (active)</Label>
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="e.g. +91 98xxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <Button type="submit" disabled={saving} className="w-full bg-primary text-primary-foreground">
                {saving ? "Saving…" : "Submit for approval"}
              </Button>
            </form>
          </>
        ) : (
          <>
            <h1 className="display mt-4 text-center text-2xl">Waiting for approval</h1>
            <p className="mt-2 text-center text-sm text-muted-foreground">
              Thanks {me?.profile?.full_name?.split(" ")[0] ?? ""}! Your details are submitted. An admin will approve
              your account shortly. Ping your reporting manager if it's urgent.
            </p>
            <div className="mt-3 rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <div><span className="text-foreground">Name:</span> {me?.profile?.full_name}</div>
              <div><span className="text-foreground">WhatsApp:</span> {me?.profile?.phone}</div>
              <div><span className="text-foreground">Email:</span> {me?.profile?.email}</div>
            </div>
            <Button onClick={() => refetch()} variant="outline" className="mt-5 w-full">Refresh status</Button>
          </>
        )}

        <div className="mt-6 flex flex-col gap-1 border-t border-border pt-4">
          <Button onClick={claimAdmin} variant="ghost" className="text-xs text-muted-foreground">
            I'm the first admin — claim admin
          </Button>
          <Button onClick={signOut} variant="ghost" size="sm">Sign out</Button>
        </div>
      </div>
    </div>
  );
}
