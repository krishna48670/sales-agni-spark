import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Flame, Target, Phone, ClipboardCheck } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SAP — Sales Agni Pariksha" },
      { name: "description", content: "A 15-day trial by fire. Less talkers. More doers." },
    ],
  }),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/dashboard" });
  },
  component: Landing,
});

function Landing() {
  return (
    <div className="fire-bg min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <Flame className="size-6 text-primary" />
          <span className="display text-xl">SAP</span>
        </div>
        <Link to="/login" className="rounded-md border border-border bg-card/60 px-4 py-2 text-sm font-medium hover:bg-accent">Sign in</Link>
      </header>
      <main className="mx-auto max-w-4xl px-6 pb-24 pt-12 text-center">
        <motion.p
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="text-xs uppercase tracking-[0.3em] text-primary"
        >Sales Agni Pariksha · 15 Days</motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="display mt-4 text-5xl leading-[1.05] md:text-7xl"
        >
          Trial by <span className="text-primary">fire.</span><br />
          Built for doers.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}
          className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground md:text-lg"
        >
          Fifteen days. Quizzes graded by AI. Random lead drops with a 4-minute clock.
          Daily PAD reports. No place for talkers — only people who pick up the phone.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="mt-10 flex flex-wrap justify-center gap-3"
        >
          <Link to="/login" className="glow-ember rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-95">
            Enter the trial
          </Link>
        </motion.div>
        <div className="mx-auto mt-20 grid max-w-3xl gap-4 sm:grid-cols-3">
          {[
            { icon: ClipboardCheck, t: "AI-graded quizzes", d: "Knowledge Base, Sales Implementation Program, Lead Generation Services, Profit Pro Max, objections — graded on substance, not vibes." },
            { icon: Phone, t: "4-minute lead clock", d: "Leads drop without warning. Call within 4 minutes or it counts against you." },
            { icon: Target, t: "PAD every day", d: "Plan, Actual, Deficit. Owned by you. Visible to your manager." },
          ].map((f) => (
            <div key={f.t} className="rounded-xl border border-border bg-card/60 p-5 text-left">
              <f.icon className="size-5 text-primary" />
              <div className="mt-3 font-semibold">{f.t}</div>
              <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
