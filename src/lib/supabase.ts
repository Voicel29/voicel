import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { LineType, Prospect, ProspectStatus } from "@/lib/types";

let browserClient: SupabaseClient | null = null;

export function getBrowserSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  if (!browserClient) {
    browserClient = createClient(url, anonKey);
  }

  return browserClient;
}

export function getServerSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getSupabaseAdmin(): SupabaseClient | null {
  return getServerSupabaseAdmin();
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  if (trimmed.toLowerCase().startsWith("bearer ")) {
    const token = trimmed.slice(7).trim();
    return token || null;
  }
  return null;
}

export function normalizeToE164(rawPhone: string): string | null {
  const cleaned = String(rawPhone || "").trim();
  const digits = cleaned.replace(/\D/g, "");

  if (digits.length === 10) {
    return `+1${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }
  if (cleaned.startsWith("+") && digits.length >= 8 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

export function formatUsPhone(rawPhone: string): string {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  const ten =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  if (ten.length === 10) {
    return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
  }
  return String(rawPhone || "").trim();
}

export function extractAreaCode(rawPhone: string): string {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  const ten =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return ten.length >= 3 ? ten.slice(0, 3) : "";
}

export function fillOutreachTemplate(
  template: string,
  prospect: Prospect | null,
  repName: string,
  companyName: string
): string {
  const firstName = prospect?.name
    ? prospect.name.trim().split(/\s+/)[0]
    : "there";
  const business = prospect?.company || "your team";
  const rating = prospect?.rating || "5.0";

  return template
    .replace(/\{\{name\}\}/gi, firstName)
    .replace(/\{\{business\}\}/gi, business)
    .replace(/\{\{company\}\}/gi, companyName || "Voicel")
    .replace(/\{\{rep\}\}/gi, repName || "Arnold")
    .replace(/\{\{rating\}\}/gi, rating);
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  const text = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentCell.trim());
        currentCell = "";
      } else if (ch === "\n") {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = "";
      } else {
        currentCell += ch;
      }
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

function findColumnIndex(headers: string[], aliases: string[]): number {
  for (const alias of aliases) {
    const exactIdx = headers.findIndex((h) => h === alias);
    if (exactIdx !== -1) return exactIdx;
  }
  for (const alias of aliases) {
    const partialIdx = headers.findIndex((h) => h.includes(alias));
    if (partialIdx !== -1) return partialIdx;
  }
  return -1;
}

function parseLineTypeValue(raw: string): LineType {
  const val = raw.toLowerCase().trim();
  if (val.includes("mobile") || val.includes("cell")) return "mobile";
  if (val.includes("landline")) return "landline";
  if (val.includes("voip")) return "voip";
  if (val.includes("toll")) return "toll_free";
  if (val.includes("invalid") || val.includes("bad")) return "invalid";
  return "unverified";
}

export function parseCsvToProspects(
  csvText: string,
  listName = "CSV Import",
  defaultOwner = "arnold lemuz"
): Prospect[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) =>
    h.toLowerCase().replace(/[_-]+/g, " ").trim()
  );

  const nameIdx = findColumnIndex(headers, [
    "name",
    "full name",
    "contact",
    "owner",
    "first name",
  ]);
  const companyIdx = findColumnIndex(headers, [
    "company",
    "business",
    "business name",
    "organization",
    "title",
  ]);
  const phoneIdx = findColumnIndex(headers, [
    "phone",
    "phone number",
    "mobile",
    "telephone",
    "tel",
  ]);
  const emailIdx = findColumnIndex(headers, ["email", "e mail"]);
  const websiteIdx = findColumnIndex(headers, [
    "website",
    "domain",
    "url",
    "site",
  ]);
  const addressIdx = findColumnIndex(headers, [
    "address",
    "street",
    "location",
    "city",
  ]);
  const ratingIdx = findColumnIndex(headers, ["rating", "stars", "score"]);
  const reviewsIdx = findColumnIndex(headers, [
    "reviews",
    "review count",
    "total reviews",
  ]);
  const notesIdx = findColumnIndex(headers, ["notes", "description", "comment"]);
  const lineTypeIdx = findColumnIndex(headers, ["line type", "linetype"]);

  const imported: Prospect[] = [];
  const nowStamp = Date.now();

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const rawPhone = phoneIdx !== -1 ? row[phoneIdx] || "" : "";
    const rawName = nameIdx !== -1 ? row[nameIdx] || "" : "";
    const rawCompany = companyIdx !== -1 ? row[companyIdx] || "" : "";

    if (!rawPhone && !rawName && !rawCompany) continue;

    const lineType =
      lineTypeIdx !== -1
        ? parseLineTypeValue(row[lineTypeIdx] || "")
        : "unverified";

    const status: ProspectStatus =
      lineType === "invalid" ? "Bad number" : "New";

    imported.push({
      id: `lead-${nowStamp}-${r}`,
      name: rawName || "(no name)",
      company: rawCompany || "Local Business",
      phone: formatUsPhone(rawPhone),
      email: emailIdx !== -1 ? row[emailIdx] || "" : "",
      website:
        websiteIdx !== -1
          ? (row[websiteIdx] || "").replace(/^https?:\/\//i, "").replace(/\/$/, "")
          : "",
      address: addressIdx !== -1 ? row[addressIdx] || "" : "",
      rating: ratingIdx !== -1 && row[ratingIdx] ? row[ratingIdx] : "4.8",
      reviewCount:
        reviewsIdx !== -1 && row[reviewsIdx]
          ? Number(row[reviewsIdx].replace(/\D/g, "")) || 0
          : 0,
      openingHours: [
        "Mon–Fri: 8:00 AM – 6:00 PM",
        "Sat: 9:00 AM – 2:00 PM",
        "Sun: Closed",
      ],
      status,
      campaign: "Not added",
      listName,
      nextStep: "Initial outreach",
      owner: defaultOwner,
      lastCallAt: "-",
      lastCallOutcome: "No dials yet",
      dials: 0,
      notes: notesIdx !== -1 ? row[notesIdx] || "" : "",
      tags: ["csv-import"],
      lineType,
      smsEligible: lineType === "mobile",
      carrier: "",
    });
  }

  return imported;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportProspectsToCsv(prospects: Prospect[]): string {
  const headers = [
    "Name",
    "Company",
    "Phone",
    "Line Type",
    "SMS Eligible",
    "Carrier",
    "Status",
    "Campaign",
    "List",
    "Email",
    "Website",
    "Address",
    "Rating",
    "Reviews",
    "Dials",
    "Last Call",
    "Notes",
  ];

  const lines = [headers.join(",")];

  for (const p of prospects) {
    lines.push(
      [
        escapeCsvCell(p.name),
        escapeCsvCell(p.company),
        escapeCsvCell(p.phone),
        escapeCsvCell(p.lineType),
        escapeCsvCell(p.smsEligible ? "Yes" : "No"),
        escapeCsvCell(p.carrier),
        escapeCsvCell(p.status),
        escapeCsvCell(p.campaign),
        escapeCsvCell(p.listName),
        escapeCsvCell(p.email),
        escapeCsvCell(p.website),
        escapeCsvCell(p.address),
        escapeCsvCell(p.rating),
        escapeCsvCell(p.reviewCount),
        escapeCsvCell(p.dials),
        escapeCsvCell(p.lastCallOutcome),
        escapeCsvCell(p.notes),
      ].join(",")
    );
  }

  return lines.join("\n");
}

export const SAMPLE_PROSPECTS_CSV = [
  "Name,Company,Phone,Email,Website,Address,Rating,Reviews,Notes",
  'Carlos Mendez,Alamo City Cash Homes,(210) 555-0148,carlos@alamocashhomes.com,alamocashhomes.com,"112 E Pecan St, San Antonio, TX 78205",4.9,87,Buys 4-6 off-market properties monthly',
  'Sarah Jenkins,Lone Star Premier Roofing,(512) 555-0192,sarah@lonestarroofs.com,lonestarroofs.com,"600 Congress Ave, Austin, TX 78701",4.8,142,Storm restoration & commercial roofing',
  'Devon Brooks,Bayou Metro Acquisitions,(713) 555-0164,devon@bayoumetro.com,bayoumetro.com,"1200 Smith St, Houston, TX 77002",4.7,53,Looking for inbound seller leads',
].join("\n");