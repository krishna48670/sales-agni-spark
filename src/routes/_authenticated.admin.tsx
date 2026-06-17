import { createFileRoute, Link, Navigate, Outlet } from "@tanstack/react-router";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { data: me, isLoading } = useMe();
  if (isLoading) return null;
  if (!me?.isAdmin) return <Navigate to="/dashboard" replace />;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-primary">Admin</p>
        <h1 className="display mt-1 text-3xl">Command center</h1>
        <nav className="mt-4 flex gap-3 border-b border-border text-sm">
          {[
            { to: "/admin", label: "Trainees" },
            { to: "/admin/by-day", label: "By day" },
            { to: "/admin/progress", label: "Progress" },
            { to: "/admin/leads", label: "Leads pool" },
            { to: "/admin/leaderboard", label: "Leaderboard" },
          ].map((t) => (
            <Link key={t.to} to={t.to} activeOptions={{ exact: true }}
              className="-mb-px border-b-2 border-transparent pb-2 text-muted-foreground hover:text-foreground"
              activeProps={{ className: "-mb-px border-b-2 border-primary pb-2 text-primary" }}>
              {t.label}
            </Link>
          ))}
        </nav>
      </header>
      <Outlet />
    </div>
  );
}
