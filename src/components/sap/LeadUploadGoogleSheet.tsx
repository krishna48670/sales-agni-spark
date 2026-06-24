import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { importLeads, parseGoogleSheet } from "@/lib/leads.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LeadUploadGoogleSheet({ onImported }: { onImported: () => void }) {
  const parseFn = useServerFn(parseGoogleSheet);
  const importFn = useServerFn(importLeads);
  const [url, setUrl] = useState("");
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof parseFn>> | null>(null);

  const doParse = async () => {
    if (!url) return;
    setParsing(true);
    setPreview(null);
    try {
      const res = await parseFn({ data: { url } });
      setPreview(res);
      if (res.total === 0) toast.warning("Sheet parsed but no valid lead rows found");
      else toast.success(`Parsed ${res.total} valid leads from "${res.sheetTitle}"`);
    } catch (e: any) {
      toast.error(e.message ?? "Failed to parse sheet");
    } finally { setParsing(false); }
  };

  const doImport = async () => {
    if (!preview || preview.normalized.length === 0) return;
    setImporting(true);
    try {
      const res = await importFn({ data: { rows: preview.normalized as any } });
      toast.success(`Imported ${res.imported} leads, assigned across ${res.trainees} trainees${res.skippedDuplicates ? ` · ${res.skippedDuplicates} duplicates skipped` : ""}`);
      setPreview(null); setUrl("");
      onImported();
    } catch (e: any) {
      toast.error(e.message ?? "Import failed");
    } finally { setImporting(false); }
  };

  return (
    <Card className="space-y-3 p-5">
      <h3 className="display text-lg">Import from Google Sheet</h3>
      <p className="text-xs text-muted-foreground">
        Paste a Google Sheets URL. The sheet must be accessible to the connected Google account. First tab is used.
        Expected columns: <strong>date, time, name, email, mobile number, industry, turnover</strong>. Newest leads are imported first.
      </p>
      <div className="space-y-2">
        <Label>Google Sheet URL</Label>
        <Input
          placeholder="https://docs.google.com/spreadsheets/d/…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </div>
      <Button onClick={doParse} disabled={parsing || !url} variant="outline">
        {parsing ? "Reading sheet…" : "Read sheet"}
      </Button>

      {preview && (
        <div className="space-y-2 rounded-md border bg-muted/30 p-3 text-sm">
          <p className="text-xs text-muted-foreground">
            Sheet: <span className="font-medium text-foreground">{preview.sheetTitle}</span> ·
            {" "}{preview.total} valid · {preview.skipped.length} skipped
          </p>
          {preview.normalized.length > 0 && (
            <div className="max-h-48 overflow-auto rounded border bg-background text-xs">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr><th className="p-2 text-left">Date/Time</th><th className="p-2 text-left">Name</th><th className="p-2 text-left">Email</th><th className="p-2 text-left">Phone</th><th className="p-2 text-left">Industry</th><th className="p-2 text-left">Turnover</th></tr>
                </thead>
                <tbody>
                  {preview.normalized.slice(0, 5).map((r: any, i: number) => (
                    <tr key={i} className="border-t"><td className="p-2">{r.lead_date || "—"}{r.lead_time ? ` ${r.lead_time}` : ""}</td><td className="p-2">{r.lead_name}</td><td className="p-2">{r.lead_email || "—"}</td><td className="p-2">{r.phone}</td><td className="p-2">{r.business || "—"}</td><td className="p-2">{r.turnover || "—"}</td></tr>
                  ))}
                </tbody>
              </table>
              {preview.normalized.length > 5 && <p className="p-2 text-muted-foreground">…and {preview.normalized.length - 5} more</p>}
            </div>
          )}
          <Button
            onClick={doImport}
            disabled={importing || preview.normalized.length === 0}
            className="bg-primary text-primary-foreground"
          >
            {importing ? "Importing…" : `Import ${preview.normalized.length} leads`}
          </Button>
        </div>
      )}
    </Card>
  );
}
