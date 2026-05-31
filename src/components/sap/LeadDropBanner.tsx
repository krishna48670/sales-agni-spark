import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, X } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { requestNextLead } from "@/lib/sap.functions";

export function LeadDropBanner() {
  const requestLead = useServerFn(requestNextLead);
  const [dismissed, setDismissed] = useState(false);

  const { data } = useQuery({
    queryKey: ["active-lead-drop"],
    queryFn: async () => {
      const res = await requestLead({});
      return res;
    },
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

  const drop = data && "drop" in data ? data.drop : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!drop) return;
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [drop]);

  useEffect(() => {
    if (!drop) return;
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      const snap = drop.lead_snapshot as { lead_name: string; phone: string };
      new Notification("🔥 New lead just dropped", { body: `${snap.lead_name} · ${snap.phone}` });
    }
  }, [drop?.id]);

  if (!drop || dismissed) return null;
  const snap = drop.lead_snapshot as { lead_name: string; phone: string; business?: string };
  const elapsed = Math.floor((now - new Date(drop.dropped_at).getTime()) / 1000);
  const remaining = Math.max(0, 240 - elapsed);
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  const overdue = remaining === 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -40, opacity: 0 }}
        className={`sticky top-[57px] z-20 border-b ${overdue ? "border-destructive bg-destructive/15" : "border-primary/40 bg-primary/15"}`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-6 py-2.5">
          <div className="flex items-center gap-3">
            <Phone className={`size-4 ${overdue ? "text-destructive" : "text-primary animate-pulse"}`} />
            <div className="text-sm">
              <span className="font-semibold">{snap.lead_name}</span>
              <span className="ml-2 text-muted-foreground">{snap.phone}</span>
              {snap.business && <span className="ml-2 text-muted-foreground">· {snap.business}</span>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`font-mono text-sm ${overdue ? "text-destructive" : "text-primary"}`}>
              {overdue ? "OVERDUE" : `${m}:${s.toString().padStart(2, "0")}`}
            </span>
            <Link to="/leads" className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
              I'm calling
            </Link>
            <button onClick={() => setDismissed(true)} className="text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
