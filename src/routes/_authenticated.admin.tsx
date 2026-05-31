import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { data: me } = useMe();
  if (!me?.isAdmin) return <p className="text-sm text-destructive">Admin only.</p>;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-primary">Admin</p>
        <h1 className="display mt-1 text-3xl">Command center</h1>
        <nav className="mt-4 flex gap-3 border-b border-border text-sm">
          {[
            { to: "/admin", label: "Trainees" },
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
