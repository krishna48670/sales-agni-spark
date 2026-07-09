import { useEffect, useState } from "react";
import { AlertTriangle, Eye, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";

/* Pre-quiz rules — show before they start any quiz. */
export function QuizRulesCard({ mode = "strict" }: { mode?: "strict" | "open" } = {}) {
  if (mode === "open") {
    return (
      <Card className="border-primary/40 bg-primary/5 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 text-primary" />
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-foreground">Open-book exercise</p>
            <ul className="list-inside list-disc space-y-1 text-muted-foreground">
              <li>You're expected to use ChatGPT / a custom GPT for this one.</li>
              <li>Open a new tab, pull the answers, then paste them here.</li>
              <li>No focus tracking on this quiz — tab switching is allowed.</li>
              <li>The AI grader still scores your answers — make them prospect-specific.</li>
            </ul>
          </div>
        </div>
      </Card>
    );
  }
  return (
    <Card className="border-amber-500/40 bg-amber-500/5 p-5">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 size-5 text-amber-500" />
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-foreground">Quiz rules — read before you start</p>
          <ul className="list-inside list-disc space-y-1 text-muted-foreground">
            <li>No switching tabs, no minimising, no second screens.</li>
            <li>No Google, no ChatGPT, no AI assistants, no notes.</li>
            <li>Answer in your own words. The AI grader catches copy-paste.</li>
            <li>Tab switches are detected, logged and shown to your admin.</li>
            <li>Sit straight, focus on this screen only. This is your test.</li>
          </ul>
        </div>
      </div>
    </Card>
  );
}

/* Live focus tracker — call this while a quiz is in-progress.
   Returns the number of times the user left the tab/window. */
export function useFocusGuard(active: boolean) {
  const [violations, setViolations] = useState(0);

  useEffect(() => {
    if (!active) return;

    const onBlur = () => {
      setViolations((v) => v + 1);
      toast.error("Focus lost — stay on this tab. This was logged.", { duration: 4000 });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onBlur();
    };
    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      toast.error("Copy is disabled during the quiz.");
    };
    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      toast.error("Paste is disabled. Type your own answer.");
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [active]);

  return violations;
}

export function FocusBanner({ violations }: { violations: number }) {
  if (violations === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <Eye className="size-3.5" />
        Focus mode active — tab switches are being tracked.
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
      <AlertTriangle className="size-3.5" />
      Focus lost {violations} {violations === 1 ? "time" : "times"}. Visible to admin.
    </div>
  );
}
