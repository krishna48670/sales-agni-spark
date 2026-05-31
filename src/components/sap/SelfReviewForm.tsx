import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { getSelfReview, saveSelfReview } from "@/lib/sap.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const FIELDS = [
  ["learnings", "Top learnings from 15 days"],
  ["top_strengths", "Your top 3 strengths"],
  ["top_weaknesses", "Your top 3 weaknesses"],
  ["best_call_recording", "Link to your best call recording"],
  ["best_lead_handled", "Best lead you handled (name + what you did)"],
  ["missed_opportunity", "Lead you wrongly judged or missed"],
  ["next_30_days_plan", "Your next 30 days plan"],
] as const;

export function SelfReviewForm() {
  const get = useServerFn(getSelfReview);
  const save = useServerFn(saveSelfReview);
  const { data, refetch } = useQuery({ queryKey: ["self-review"], queryFn: () => get() });
  const [state, setState] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data?.review) {
      const s: Record<string, string> = {};
      FIELDS.forEach(([k]) => (s[k] = (data.review as any)[k] ?? ""));
      setState(s);
    }
  }, [data?.review]);

  const submit = async (final: boolean) => {
    setBusy(true);
    try {
      await save({ data: { ...(state as any), submit: final } });
      toast.success(final ? "Submitted." : "Saved draft.");
      await refetch();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Card className="space-y-4 p-5">
      {FIELDS.map(([k, label]) => (
        <div key={k}>
          <Label>{label}</Label>
          <Textarea rows={3} value={state[k] ?? ""} onChange={(e) => setState({ ...state, [k]: e.target.value })} />
        </div>
      ))}
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => submit(false)} disabled={busy}>Save draft</Button>
        <Button onClick={() => submit(true)} disabled={busy} className="bg-primary text-primary-foreground">Submit final</Button>
      </div>
      {data?.review?.submitted_at && (
        <p className="text-xs text-muted-foreground">Submitted {new Date(data.review.submitted_at).toLocaleString()}</p>
      )}
    </Card>
  );
}
