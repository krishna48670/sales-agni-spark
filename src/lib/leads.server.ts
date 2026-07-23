// Server-only helpers for lead distribution: email send + Google Sheets parsing.

import { createClient } from "@supabase/supabase-js";

const LEAD_FROM = "sales-agni-spark <noreply@notify.sap.jiteshmanwani.com>";
const LEAD_SENDER_DOMAIN = "notify.sap.jiteshmanwani.com";

export async function enqueueLeadEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
}): Promise<{ messageId: string }> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Supabase env not configured for lead email enqueue");
  }
  const supabase = createClient(supabaseUrl, serviceKey);
  const messageId = opts.idempotencyKey;

  await supabase.from("email_send_log").insert({
    message_id: messageId,
    template_name: "lead-assignment",
    recipient_email: opts.to,
    status: "pending",
  });

  const { error } = await supabase.rpc("enqueue_email", {
    queue_name: "transactional_emails",
    payload: {
      message_id: messageId,
      to: opts.to,
      from: LEAD_FROM,
      sender_domain: LEAD_SENDER_DOMAIN,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      purpose: "transactional",
      label: "lead-assignment",
      queued_at: new Date().toISOString(),
    },
  });

  if (error) {
    await supabase.from("email_send_log").insert({
      message_id: messageId,
      template_name: "lead-assignment",
      recipient_email: opts.to,
      status: "failed",
      error_message: error.message,
    });
    throw new Error(`Enqueue lead email failed: ${error.message}`);
  }

  return { messageId };
}


const GMAIL_GATEWAY = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const SHEETS_GATEWAY = "https://connector-gateway.lovable.dev/google_sheets/v4";

function gatewayHeaders(connectionKey: string) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  if (!lovableKey) throw new Error("LOVABLE_API_KEY is not configured");
  if (!connectionKey) throw new Error("Connector API key is not configured");
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": connectionKey,
    "Content-Type": "application/json",
  };
}

function base64Url(input: string): string {
  // Node Buffer is available in the Worker runtime.
  return Buffer.from(input, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function sendGmail(opts: {
  to: string;
  subject: string;
  htmlBody: string;
  textBody: string;
}): Promise<{ messageId: string }> {
  const key = process.env.GOOGLE_MAIL_API_KEY;
  if (!key) throw new Error("GOOGLE_MAIL_API_KEY is not configured");

  // Multipart/alternative RFC 2822 message.
  const boundary = `b_${Math.random().toString(36).slice(2)}`;
  const rfc822 = [
    `To: ${opts.to}`,
    `Subject: ${opts.subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    opts.textBody,
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    opts.htmlBody,
    "",
    `--${boundary}--`,
  ].join("\r\n");

  const raw = base64Url(rfc822);

  const res = await fetch(`${GMAIL_GATEWAY}/users/me/messages/send`, {
    method: "POST",
    headers: gatewayHeaders(key),
    body: JSON.stringify({ raw }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gmail send failed (${res.status}): ${body}`);
  }
  const json = (await res.json()) as { id?: string };
  return { messageId: json.id ?? "" };
}

// Pulls spreadsheetId from any Google Sheets URL.
export function extractSheetId(url: string): string | null {
  const m = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : null;
}

export async function fetchGoogleSheetRows(spreadsheetId: string): Promise<{
  headers: string[];
  rows: Record<string, string>[];
  sheetTitle: string;
}> {
  const key = process.env.GOOGLE_SHEETS_API_KEY;
  if (!key) throw new Error("GOOGLE_SHEETS_API_KEY is not configured");

  // Get first sheet title.
  const metaRes = await fetch(
    `${SHEETS_GATEWAY}/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    { headers: gatewayHeaders(key) },
  );
  if (!metaRes.ok) {
    const body = await metaRes.text();
    throw new Error(`Sheet metadata failed (${metaRes.status}): ${body}`);
  }
  const meta = (await metaRes.json()) as {
    sheets?: { properties?: { title?: string } }[];
  };
  const sheetTitle = meta.sheets?.[0]?.properties?.title;
  if (!sheetTitle) throw new Error("Spreadsheet has no sheets");

  // Quote sheet name if it has spaces.
  const range = `'${sheetTitle.replace(/'/g, "''")}'!A1:Z10000`;
  const valsRes = await fetch(
    `${SHEETS_GATEWAY}/spreadsheets/${spreadsheetId}/values/${range}`,
    { headers: gatewayHeaders(key) },
  );
  if (!valsRes.ok) {
    const body = await valsRes.text();
    throw new Error(`Sheet values failed (${valsRes.status}): ${body}`);
  }
  const vals = (await valsRes.json()) as { values?: string[][] };
  const matrix = vals.values ?? [];
  if (matrix.length === 0) return { headers: [], rows: [], sheetTitle };

  const headers = matrix[0].map((h) => String(h).trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (row?.[idx] ?? "").toString().trim();
    });
    if (Object.values(obj).some((v) => v !== "")) rows.push(obj);
  }
  return { headers, rows, sheetTitle };
}

// Loose header → canonical field mapping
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

export type NormalizedLead = {
  lead_name: string;
  phone: string;
  business: string;
  source: string;
  notes: string;
  lead_date: string;
  lead_time: string;
  lead_email: string;
  turnover: string;
  lead_submitted_at: string | null;
  _sortKey: number; // parsed date/time millis (higher = more recent); 0 if unknown
};

function splitDateTime(dateStr: string, timeStr: string): { date: string; time: string } {
  const m = dateStr.match(/^(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?/);
  return { date: m?.[1] ?? dateStr, time: timeStr || m?.[2] || "" };
}

function parseLeadDate(dateStr: string, timeStr: string): number {
  if (!dateStr) return 0;
  // Try DD/MM/YYYY or DD-MM-YYYY, including Google Forms values like "31-05-2026 14:20".
  const m = dateStr.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?/);
  if (m) {
    const dd = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10) - 1;
    let yyyy = parseInt(m[3], 10);
    if (yyyy < 100) yyyy += 2000;
    const t = Date.UTC(yyyy, mm, dd);
    const effectiveTime = timeStr || m[4] || "";
    const timeMs = (() => {
      const tm = effectiveTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
      if (!tm) return 0;
      return (parseInt(tm[1], 10) * 3600 + parseInt(tm[2], 10) * 60 + (tm[3] ? parseInt(tm[3], 10) : 0)) * 1000;
    })();
    return t + timeMs;
  }
  const direct = Date.parse(`${dateStr} ${timeStr}`.trim());
  if (!Number.isNaN(direct)) return direct;
  return 0;
}

export function normalizeLeadRow(row: Record<string, string>): NormalizedLead | null {
  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) lower[normalizeHeaderKey(k)] = v;

  const pick = (field: string): string => {
    for (const alias of FIELD_ALIASES[field] ?? []) {
      const key = normalizeHeaderKey(alias);
      if (lower[key] !== undefined && lower[key] !== "") return lower[key];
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
    source: pick("source") || "Upload",
    notes,
    lead_date,
    lead_time,
    lead_email: email,
    turnover,
    lead_submitted_at: sortKey > 0 ? new Date(sortKey).toISOString() : null,
    _sortKey: sortKey,
  };
}

const DASHBOARD_URL =
  process.env.PUBLIC_APP_URL?.replace(/\/$/, "") ||
  "https://sales-agni-spark.lovable.app";

export function composeLeadEmail(opts: {
  traineeName: string;
  lead: { lead_name: string; phone: string; business: string; source: string; notes: string; lead_email?: string; turnover?: string; lead_date?: string; lead_time?: string };
}): { subject: string; html: string; text: string } {
  const { traineeName, lead } = opts;
  const subject = `New Lead Assigned: ${lead.lead_name}`;
  const dashboardLink = `${DASHBOARD_URL}/leads`;
  const text = `Hi ${traineeName},

A new lead has been assigned to you.

Lead Name: ${lead.lead_name}
Phone: ${lead.phone}
Email: ${lead.lead_email || "—"}
Business: ${lead.business || "—"}
Date/Time: ${lead.lead_date || "—"}${lead.lead_time ? ` ${lead.lead_time}` : ""}
Turnover: ${lead.turnover || "—"}
Source: ${lead.source || "—"}
Notes: ${lead.notes || "—"}

Open your dashboard to call and log the outcome:
${dashboardLink}

Please call this lead within the next 24 hours.

Best,
Sales Agni Spark Team`;

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;color:#222;line-height:1.5">
    <h2 style="color:#111;margin:0 0 12px">New Lead Assigned</h2>
    <p>Hi ${escapeHtml(traineeName)},</p>
    <p>A new lead has been assigned to you. Please call within the next <strong>24 hours</strong> and log the outcome in your dashboard.</p>
    <table style="border-collapse:collapse;margin:16px 0;width:100%">
      <tbody>
        ${row("Lead Name", lead.lead_name)}
        ${row("Phone", lead.phone)}
        ${row("Email", lead.lead_email || "—")}
        ${row("Business", lead.business || "—")}
        ${row("Date/Time", `${lead.lead_date || "—"}${lead.lead_time ? ` ${lead.lead_time}` : ""}`)}
        ${row("Turnover", lead.turnover || "—")}
        ${row("Source", lead.source || "—")}
        ${row("Notes", lead.notes || "—")}
      </tbody>
    </table>
    <p style="margin:24px 0">
      <a href="${escapeHtml(dashboardLink)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600">Open Lead in Dashboard</a>
    </p>
    <p style="color:#666;font-size:13px">Or copy this link: <a href="${escapeHtml(dashboardLink)}" style="color:#666">${escapeHtml(dashboardLink)}</a></p>
    <p style="color:#666;font-size:13px">— Sales Agni Spark Team</p>
  </div>`;

  return { subject, html, text };
}

function row(label: string, value: string) {
  return `<tr>
    <td style="padding:8px 12px;background:#f6f6f6;border:1px solid #e5e5e5;width:140px;font-weight:600">${escapeHtml(label)}</td>
    <td style="padding:8px 12px;border:1px solid #e5e5e5">${escapeHtml(value)}</td>
  </tr>`;
}

function escapeHtml(s: string) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
