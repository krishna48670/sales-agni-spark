import { createFileRoute } from "@tanstack/react-router";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { composeLeadEmail, enqueueLeadEmail } from "@/lib/leads.server";

export const Route = createFileRoute("/api/public/hooks/dispatch-lead-emails")({
  server: {
    handlers: {
      POST: async () => {
        const now = new Date().toISOString();

        // Pick up to 25 due scheduled assignments per run.
        const { data: due, error } = await supabaseAdmin
          .from("lead_assignments")
          .select("*")
          .eq("status", "scheduled")
          .lte("scheduled_send_at", now)
          .order("scheduled_send_at", { ascending: true })
          .limit(25);

        if (error) {
          return new Response(JSON.stringify({ error: error.message }), { status: 500 });
        }
        if (!due || due.length === 0) {
          return Response.json({ processed: 0 });
        }

        const leadIds = [...new Set(due.map((a) => a.lead_id))];
        const userIds = [...new Set(due.map((a) => a.assigned_user_id))];
        const [{ data: leads }, { data: profiles }] = await Promise.all([
          supabaseAdmin.from("leads_pool").select("*").in("id", leadIds),
          supabaseAdmin.from("profiles").select("id, full_name, email").in("id", userIds),
        ]);
        const leadMap = new Map((leads ?? []).map((l) => [l.id, l]));
        const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

        let sent = 0;
        let failed = 0;

        for (const a of due) {
          const lead = leadMap.get(a.lead_id);
          const trainee = profileMap.get(a.assigned_user_id);

          if (!lead || !trainee || !trainee.email) {
            await supabaseAdmin
              .from("lead_assignments")
              .update({ status: "failed", error: "Missing lead or trainee email" })
              .eq("id", a.id);
            failed++;
            continue;
          }

          try {
            const { subject, html, text } = composeLeadEmail({
              traineeName: trainee.full_name || "there",
              lead: {
                lead_name: lead.lead_name,
                phone: lead.phone,
                business: lead.business ?? "",
                source: lead.source ?? "",
                notes: lead.notes ?? "",
                lead_email: lead.lead_email ?? "",
                turnover: lead.turnover ?? "",
                lead_date: lead.lead_date ?? "",
                lead_time: lead.lead_time ?? "",
              },
            });

            const { messageId } = await enqueueLeadEmail({
              to: trainee.email,
              subject,
              html,
              text,
              idempotencyKey: `lead-assign-${a.id}`,
            });


            await supabaseAdmin
              .from("lead_assignments")
              .update({
                status: "sent",
                sent_at: new Date().toISOString(),
                gmail_message_id: messageId,
                error: null,
              })
              .eq("id", a.id);
            sent++;
          } catch (err: any) {
            await supabaseAdmin
              .from("lead_assignments")
              .update({ status: "failed", error: String(err?.message ?? err).slice(0, 500) })
              .eq("id", a.id);
            failed++;
          }
        }

        return Response.json({ processed: due.length, sent, failed });
      },
    },
  },
});
