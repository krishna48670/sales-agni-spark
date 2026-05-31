import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { bootstrapAdmin } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Flame } from "lucide-react";

export const Route = createFileRoute("/pending")({
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login" });
  },
  component: Pending,
});

function Pending() {
  const { data: me, refetch } = useMe();
  const navigate = useNavigate();
  const claim = useServerFn(bootstrapAdmin);

  useEffect(() => {
    if (me?.isApproved) navigate({ to: "/dashboard", replace: true });
  }, [me, navigate]);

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

  return (
    <div className="fire-bg flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md rounded-2xl border border-border bg-card/80 p-8 text-center shadow-xl">
        <Flame className="mx-auto size-8 text-primary" />
        <h1 className="display mt-4 text-2xl">Waiting for approval</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account is created. An admin needs to approve you before you can enter the trial.
          Ping your reporting manager.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => refetch()} variant="outline">Refresh status</Button>
          <Button onClick={claimAdmin} variant="ghost" className="text-xs text-muted-foreground">
            I'm the first admin — claim admin
          </Button>
          <Button onClick={signOut} variant="ghost" size="sm">Sign out</Button>
        </div>
      </div>
    </div>
  );
}
