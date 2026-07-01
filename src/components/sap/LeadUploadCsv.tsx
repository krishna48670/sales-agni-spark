import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { importLeads } from "@/lib/leads.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const FIELD_ALIASES: Record<string, string[]> = {
  lead_name: ["lead_name", "name", "full name", "full_name", "lead name", "contact", "contact name", "customer name", "client name"],
  phone: ["phone", "phone number", "mobile", "mobile number", "mobile no", "mobile no.", "mobile_no", "contact number", "phone_no", "phoneno", "whatsapp", "whatsapp number"],
  business: ["business", "company", "business name", "company name", "org", "organization", "industry", "category", "vertical"],
  source: ["source", "lead source", "channel"],
  notes: ["notes", "remarks", "comments", "description"],
  email: ["email", "email id", "email_id", "emailid", "e-mail", "mail"],
  turnover: ["turnover", "annual turnover", "revenue", "annual revenue", "company turnover"],
  date: ["date", "lead date", "submission date", "submitted on", "created at", "created", "timestamp"],
  time: ["time", "lead time", "submission time"],
};

function normalizeHeaderKey(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, " ").trim();
}

type NormLead = { lead_name: string; phone: string; business: string; source: string; notes: string; lead_date: string; lead_time: string; lead_email: string; turnover: string; lead_submitted_at: string | null };
type NormLeadWithKey = NormLead & { _sortKey: number };

function splitDateTime(dateStr: string, timeStr: string): { date: string; time: string } {
  const m = dateStr.match(/^(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?/);
  return { date: m?.[1] ?? dateStr, time: timeStr || m?.[2] || "" };
}

function parseLeadDate(dateStr: string, timeStr: string): number {
  if (!dateStr) return 0;
  const m = dateStr.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?/);
  if (m) {
    const dd = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10) - 1;
    let yyyy = parseInt(m[3], 10);
    if (yyyy < 100) yyyy += 2000;
    const t = Date.UTC(yyyy, mm, dd);
    const effectiveTime = timeStr || m[4] || "";
    const tm = effectiveTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    const timeMs = tm
      ? (parseInt(tm[1], 10) * 3600 + parseInt(tm[2], 10) * 60 + (tm[3] ? parseInt(tm[3], 10) : 0)) * 1000
      : 0;
    return t + timeMs;
  }
  const direct = Date.parse(`${dateStr} ${timeStr}`.trim());
  if (!Number.isNaN(direct)) return direct;
  return 0;
}

function normalize(row: Record<string, string>): NormLeadWithKey | null {
  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) lower[normalizeHeaderKey(k)] = (v ?? "").trim();
  const pick = (f: string) => {
    for (const a of FIELD_ALIASES[f] ?? []) {
      const key = normalizeHeaderKey(a);
      if (lower[key]) return lower[key];
    }
    return "";
  };
  const lead_name = pick("lead_name");
  const phone = pick("phone");
  if (!lead_name || !phone) return null;
  const email = pick("email");
  const turnover = pick("turnover");
  const rawDate = pick("date");
  const rawTime = pick("time");
  const { date: lead_date, time: lead_time } = splitDateTime(rawDate, rawTime);
  const sortKey = parseLeadDate(rawDate, rawTime);
  const baseNotes = pick("notes");
  const extras: string[] = [];
  if (email) extras.push(`Email: ${email}`);
  if (lead_date) extras.push(`Date: ${lead_date}${lead_time ? ` ${lead_time}` : ""}`);
  if (turnover) extras.push(`Turnover: ${turnover}`);
  const notes = [baseNotes, extras.join(" | ")].filter(Boolean).join(" — ");
  return {
    lead_name,
    phone,
    business: pick("business"),
    source: pick("source") || "CSV Upload",
    notes,
    lead_date,
    lead_time,
    lead_email: email,
    turnover,
    lead_submitted_at: sortKey > 0 ? new Date(sortKey).toISOString() : null,
    _sortKey: sortKey,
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
    const withKey: Array<{ n: NormLeadWithKey; originalIndex: number }> = [];
    let skip = 0;
    rows.forEach((r, idx) => {
      const n = normalize(r);
      if (n) withKey.push({ n, originalIndex: idx });
      else skip++;
    });
    // Newest-first: by parsed date desc, then by original row position desc.
    withKey.sort((a, b) => {
      if (b.n._sortKey !== a.n._sortKey) return b.n._sortKey - a.n._sortKey;
      return b.originalIndex - a.originalIndex;
    });
    const norm: NormLead[] = withKey.map(({ n }) => {
      const { _sortKey, ...rest } = n;
      return rest;
    });
    setNormalized(norm);
    setSkipped(skip);
  };

  const doImport = async () => {
    if (normalized.length === 0) return;
    setBusy(true);
    try {
      const res = await importFn({ data: { rows: normalized } });
      toast.success(`Imported ${res.imported} leads, assigned across ${res.trainees} trainees${res.skippedDuplicates ? ` · ${res.skippedDuplicates} duplicates skipped` : ""}`);
      setRawRows([]); setNormalized([]); setSkipped(0); setFileName("");
      onImported();
    } catch (e: any) {
      toast.error(e.message ?? "Import failed");
    } finally { setBusy(false); }
  };

  const downloadSample = () => {
    const headers = ["date", "time", "name", "email", "mobile", "business", "industry", "turnover", "source", "notes"];
    const rows = [
      ["01/07/2026", "10:30", "Amit Sharma", "amit@acme.in", "9876543210", "Acme Traders", "Manufacturing", "5 Cr", "Website", "Wants LGS demo"],
      ["01/07/2026", "11:15", "Priya Patel", "priya@bluetex.com", "9812345678", "BlueTex Exports", "Textiles", "12 Cr", "Referral", "Follow up next week"],
      ["30/06/2026", "16:45", "Rahul Verma", "rahul@vermaco.in", "9900112233", "Verma & Co", "Retail", "3 Cr", "LinkedIn", ""],
    ];
    const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "sample-leads.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="space-y-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="display text-lg">Upload CSV</h3>
        <Button variant="outline" size="sm" onClick={downloadSample}>Download sample CSV</Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Columns recognised (case-insensitive): <strong>date, time, name, email, mobile, industry, turnover</strong> — plus business, source, notes. Newest rows are imported first. Rows missing name or mobile are skipped.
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
                  <tr><th className="p-2 text-left">Date/Time</th><th className="p-2 text-left">Name</th><th className="p-2 text-left">Email</th><th className="p-2 text-left">Phone</th><th className="p-2 text-left">Industry</th><th className="p-2 text-left">Turnover</th></tr>
                </thead>
                <tbody>
                  {normalized.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-t"><td className="p-2">{r.lead_date || "—"}{r.lead_time ? ` ${r.lead_time}` : ""}</td><td className="p-2">{r.lead_name}</td><td className="p-2">{r.lead_email || "—"}</td><td className="p-2">{r.phone}</td><td className="p-2">{r.business || "—"}</td><td className="p-2">{r.turnover || "—"}</td></tr>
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
