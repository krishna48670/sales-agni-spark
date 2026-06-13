import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, CheckCircle2 } from "lucide-react";

import { setLeadSheetUrl } from "@/lib/sap.functions";
import { useMe } from "@/hooks/use-me";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LeadSheetForm() {
  const { data: me } = useMe();
  const existing = (me?.profile as { lead_sheet_url?: string | null } | null)?.lead_sheet_url ?? "";
  const [url, setUrl] = useState(existing);
  const [busy, setBusy] = useState(false);
  const save = useServerFn(setLeadSheetUrl);
  const qc = useQueryClient();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({ data: { url: url.trim() } });
      toast.success("Lead sheet saved. You can now mark Day 2 complete.");
      await qc.invalidateQueries({ queryKey: ["me"] });
    } catch (err: any) {
      toast.error(err.message ?? "Could not save the link");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={`p-5 ${existing ? "border-gold/40 bg-gold/5" : "border-primary/40 bg-primary/5"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-primary">Required deliverable</p>
          <h3 className="display mt-1 text-lg">Submit your Lead Tracking Sheet URL</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Sharing must be set to <strong>Anyone with the link → Viewer</strong>. Day 2 won't complete without this.
          </p>
        </div>
        {existing && <CheckCircle2 className="size-5 shrink-0 text-gold" />}
      </div>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Input
          type="url"
          required
          placeholder="https://docs.google.com/spreadsheets/d/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" disabled={busy || !url.trim()}>
          {busy ? "Saving…" : existing ? "Update link" : "Save link"}
        </Button>
      </form>

      {existing && (
        <a
          href={existing}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          Open my lead sheet <ExternalLink className="size-3" />
        </a>
      )}
    </Card>
  );
}
