import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Flame, Calendar, Clock } from "lucide-react";

import { markWelcomeSeen } from "@/lib/sap.functions";
import { useMe } from "@/hooks/use-me";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function WelcomeDeadlineModal() {
  const { data: me, refetch } = useMe();
  const mark = useServerFn(markWelcomeSeen);
  const [saving, setSaving] = useState(false);

  const p = me?.profile as { welcome_seen_at?: string | null; program_deadline_days?: number | null } | null;
  const shouldShow = !!me && me.isApproved && !me.needsOnboarding && !p?.welcome_seen_at;
  const days = p?.program_deadline_days ?? 20;

  const confirm = async () => {
    setSaving(true);
    try {
      await mark();
      await refetch();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={shouldShow}>
      <DialogContent className="sm:max-w-md" onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/15">
            <Flame className="size-6 text-primary" />
          </div>
          <DialogTitle className="text-center display text-2xl">
            You have {days} days to finish
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            This is a <strong className="text-foreground">15-day program</strong>, but we're giving you
            <strong className="text-foreground"> {days} days</strong> total — {days - 15} extra days as buffer
            for holidays and life stuff.
          </p>
          <div className="rounded-md border border-border bg-muted/40 p-3">
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-xs">
                <strong className="text-foreground">Your clock starts</strong> the moment you open Day 1.
                Not when you signed up.
              </p>
            </div>
            <div className="mt-2 flex items-start gap-2">
              <Calendar className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-xs">
                You'll always see <strong className="text-foreground">"Day X of {days}"</strong> and days
                remaining on your dashboard.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={confirm} disabled={saving} className="w-full bg-primary text-primary-foreground">
            {saving ? "Saving…" : "Got it, let's start"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
