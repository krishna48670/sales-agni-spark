import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { importLeads } from "@/lib/leads.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const FIELD_ALIASES: Record<string, string[]> = {
  lead_name: ["lead_name", "name", "full name", "full_name", "lead name", "contact", "contact name"],
  phone: ["phone", "phone number", "mobile", "contact number", "phone_no", "phoneno"],
  business: ["business", "company", "business name", "company name", "org", "organization"],
  source: ["source", "lead source", "channel"],
  notes: ["notes", "remarks", "comments", "description"],
};

type NormLead = { lead_name: string; phone: string; business: string; source: string; notes: string };

function normalize(row: Record<string, string>): NormLead | null {
  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) lower[k.toLowerCase().trim()] = (v ?? "").trim();
  const pick = (f: string) => {
    for (const a of FIELD_ALIASES[f]) if (lower[a]) return lower[a];
    return "";
  };
  const lead_name = pick("lead_name");
  const phone = pick("phone");
  if (!lead_name || !phone) return null;
  return {
    lead_name,
    phone,
    business: pick("business"),
    source: pick("source") || "CSV Upload",
    notes: pick("notes"),
  };
}

// Minimal RFC 4180 CSV parser (handles quoted commas + escaped quotes).
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { cur.push(field); field = ""; }
      else if (ch === "\n") { cur.push(field); rows.push(cur); cur = []; field = ""; }
      else if (ch === "\r") { /* skip */ }
      else field += ch;
    }
  }
  if (field.length > 0 || cur.length > 0) { cur.push(field); rows.push(cur); }
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1)
    .filter((r) => r.some((c) => c.trim() !== ""))
    .map((r) => {
      const o: Record<string, string> = {};
      headers.forEach((h, idx) => (o[h] = (r[idx] ?? "").trim()));
      return o;
    });
}

export function LeadUploadCsv({ onImported }: { onImported: () => void }) {
  const importFn = useServerFn(importLeads);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [normalized, setNormalized] = useState<NormLead[]>([]);
  const [skipped, setSkipped] = useState<number>(0);
  const [fileName, setFileName] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const onFile = async (f: File) => {
    setFileName(f.name);
    const text = await f.text();
    const rows = parseCsv(text);
    setRawRows(rows);
    const norm: NormLead[] = [];
    let skip = 0;
    for (const r of rows) {
      const n = normalize(r);
      if (n) norm.push(n);
      else skip++;
    }
    setNormalized(norm);
    setSkipped(skip);
  };

  const doImport = async () => {
    if (normalized.length === 0) return;
    setBusy(true);
    try {
      const res = await importFn({ data: { rows: normalized } });
      toast.success(`Imported ${res.imported} leads, assigned across ${res.trainees} trainees`);
      setRawRows([]); setNormalized([]); setSkipped(0); setFileName("");
      onImported();
    } catch (e: any) {
      toast.error(e.message ?? "Import failed");
    } finally { setBusy(false); }
  };

  return (
    <Card className="space-y-3 p-5">
      <h3 className="display text-lg">Upload CSV</h3>
      <p className="text-xs text-muted-foreground">
        Expected columns (case-insensitive): <strong>name</strong>, <strong>phone</strong>, business, source, notes. Rows missing name or phone are skipped.
      </p>
      <Label className="block">
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
          className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-primary-foreground"
        />
      </Label>
      {fileName && (
        <div className="rounded-md border bg-muted/30 p-3 text-sm">
          <p className="font-medium">{fileName}</p>
          <p className="text-xs text-muted-foreground">
            {rawRows.length} rows · {normalized.length} valid · {skipped} skipped
          </p>
          {normalized.length > 0 && (
            <div className="mt-2 max-h-48 overflow-auto rounded border bg-background text-xs">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr><th className="p-2 text-left">Name</th><th className="p-2 text-left">Phone</th><th className="p-2 text-left">Business</th></tr>
                </thead>
                <tbody>
                  {normalized.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-t"><td className="p-2">{r.lead_name}</td><td className="p-2">{r.phone}</td><td className="p-2">{r.business || "—"}</td></tr>
                  ))}
                </tbody>
              </table>
              {normalized.length > 5 && <p className="p-2 text-muted-foreground">…and {normalized.length - 5} more</p>}
            </div>
          )}
          <Button
            disabled={busy || normalized.length === 0}
            onClick={doImport}
            className="mt-3 bg-primary text-primary-foreground"
          >
            {busy ? "Importing…" : `Import ${normalized.length} leads`}
          </Button>
        </div>
      )}
    </Card>
  );
}
