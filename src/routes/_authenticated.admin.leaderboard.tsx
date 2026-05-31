import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { adminLeaderboard } from "@/lib/sap.functions";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/admin/leaderboard")({
  component: Leaderboard,
});

function Leaderboard() {
  const get = useServerFn(adminLeaderboard);
  const { data } = useQuery({ queryKey: ["leaderboard"], queryFn: () => get() });
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Today's lead drops, ranked by within-4-min responses.</p>
      {(data?.rows ?? []).map((r: any, i: number) => (
        <Card key={r.id} className="flex items-center justify-between p-3 text-sm">
          <div className="flex items-center gap-3">
            <span className={`display text-lg ${i === 0 ? "text-gold" : "text-muted-foreground"}`}>#{i + 1}</span>
            <div>
              <p className="font-medium">{r.full_name || r.email}</p>
              <p className="text-xs text-muted-foreground">{r.called}/{r.total} called</p>
            </div>
          </div>
          <span className="display text-xl text-primary">{r.within}</span>
        </Card>
      ))}
    </div>
  );
}
