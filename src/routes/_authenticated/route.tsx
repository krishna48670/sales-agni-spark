import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Flame, LayoutGrid, ClipboardList, Phone, UserCog, Shield, LogOut } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { Button } from "@/components/ui/button";
import { LeadDropBanner } from "@/components/sap/LeadDropBanner";
import { WelcomeDeadlineModal } from "@/components/sap/WelcomeDeadlineModal";

const SIGN_IN_ROUTE = "/login" as const;

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: SIGN_IN_ROUTE });
    }
    return { user: data.user };
  },
  component: AuthLayout,
});

function AuthLayout() {
  const { data: me, isLoading } = useMe();
  const navigate = useNavigate();

  useEffect(() => {
    if (!me) return;
    if (!me.isApproved || me.needsOnboarding) {
      navigate({ to: "/pending", replace: true });
    }
  }, [me, navigate]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };

  if (isLoading || !me) {
    return <div className="fire-bg min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  }
  if (!me.isApproved || me.needsOnboarding) {
    return null;
  }

  return (
    <div className="fire-bg min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link to="/dashboard" className="flex items-center gap-2">
            <Flame className="size-5 text-primary" />
            <span className="display text-lg">SAP</span>
          </Link>
          <nav className="hidden items-center gap-1 text-sm md:flex">
            <NavLink to="/dashboard" icon={LayoutGrid}>Days</NavLink>
            <NavLink to="/pad" icon={ClipboardList}>PAD</NavLink>
            <NavLink to="/leads" icon={Phone}>Leads</NavLink>
            <NavLink to="/settings" icon={UserCog}>Settings</NavLink>
            {me.isAdmin && <NavLink to="/admin" icon={Shield}>Admin</NavLink>}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">{me?.profile?.full_name ?? me?.profile?.email ?? ""}</span>
            <Button size="sm" variant="ghost" onClick={signOut}><LogOut className="size-4" /></Button>
          </div>
        </div>
      </header>
      <LeadDropBanner />
      <WelcomeDeadlineModal />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

function NavLink({ to, icon: Icon, children }: { to: string; icon: any; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
      activeProps={{ className: "flex items-center gap-1.5 rounded-md px-3 py-1.5 bg-accent text-foreground" }}
    >
      <Icon className="size-4" />
      {children}
    </Link>
  );
}
