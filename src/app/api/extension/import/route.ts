import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { escapeTelegramHtml, notifyUserTelegram } from "@/lib/telegram";
import { resolveCellAccess } from "@/lib/cellAccess";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 1000;
const MAX_PAGINATED_ROWS = 50_000;

export interface IncomingSocials {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  whatsapp?: string;
  x?: string;
  linkedin?: string;
  youtube?: string;
}

export interface IncomingLead {
  title?: string;
  company?: string;
  name?: string;
  contactName?: string;
  phone?: string;
  phones?: string[];
  email?: string;
  emails?: string[];
  website?: string;
  address?: string;
  street?: string;
  category?: string;
  rating?: number | string;
  reviewsCount?: number | string;
  openingHours?: string | string[];
  bio?: string;
  followers?: string | number;
  handle?: string;
  profileUrl?: string;
  sourcePlatform?: string;
  socials?: IncomingSocials;
  socialsRaw?: string | string[];
  notes?: string;
}

interface ImportRequestBody {
  workspaceId?: string;
  listName?: string;
  sourcePlatform?: string;
  mergeExisting?: boolean;
  dropNoPhone?: boolean;
  leads?: IncomingLead[];
}

interface CarrierHit {
  lineType: string;
  carrier: string;
}

interface PreparedLead {
  id: string;
  workspaceId: string;
  name: string;
  company: string;
  category: string;
  phone: string;
  phoneE164: string;
  phoneDigitsKey: string;
  email: string;
  website: string;
  address: string;
  street: string;
  ratingNumber: number | null;
  ratingLabel: string;
  reviewCount: number;
  openingHoursList: string[];
  lineType: string;
  smsEligible: boolean;
  carrier: string;
  listName: string;
  channelLists: string[];
  socials: Required<IncomingSocials>;
  leadScore: number;
  sourcePlatform: string;
  noteSummary: string;
  createdAt: string;
}

type DbRow = Record<string, unknown>;
type FrontendProspect = ReturnType<typeof toFrontendProspect>;

const PLATFORM_LABELS: Record<string, string> = {
  google_maps: "Google Maps Extractor",
  instagram: "Instagram Keyword Extractor",
  tiktok: "TikTok Keyword Extractor",
  facebook: "Facebook Pages Extractor",
  google_xray: "Voicel Turbo X-Ray",
  csv_upload: "CSV Lead Import",
};

const JUNK_EMAIL_PATTERNS = [
  /@sentry\./i,
  /@wixpress\./i,
  /@squarespace\./i,
  /@godaddy\./i,
  /@example\./i,
  /@domain\./i,
  /@email\.com$/i,
  /@yoursite\./i,
  /\.(png|jpe?g|gif|webp|svg|css|js|woff2?)$/i,
  /^noreply@/i,
  /^no-reply@/i,
];

const SOCIAL_JUNK_SEGMENTS = [
  "/sharer",
  "/share",
  "/intent/",
  "/p/",
  "/reel/",
  "/reels/",
  "/explore/",
  "/hashtag/",
  "/watch",
  "/embed",
  "/plugins/",
  "/tr?",
  "/dialog/",
];

function buildCorsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, x-voicel-token, x-voicel-workspace",
    "Access-Control-Max-Age": "86400",
  };
}

function extractBearerToken(req: NextRequest): string {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return (req.headers.get("x-voicel-token") || "").trim();
}

function unwrapRedirectUrl(rawUrl: string): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";

  try {
    if (trimmed.startsWith("/url?")) {
      const parsedRel = new URL(trimmed, "https://www.google.com");
      const q =
        parsedRel.searchParams.get("q") || parsedRel.searchParams.get("url");
      if (q) return decodeURIComponent(q).trim();
    }

    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.startsWith("//")
        ? `https:${trimmed}`
        : `https://${trimmed}`;
    const parsed = new URL(withProto);
    const host = parsed.hostname.toLowerCase();

    if (
      host.includes("l.instagram.com") ||
      host.includes("l.facebook.com") ||
      host.includes("lm.facebook.com")
    ) {
      const target = parsed.searchParams.get("u");
      if (target) return decodeURIComponent(target).trim();
    }

    if (host.includes("google.") && parsed.pathname === "/url") {
      const target =
        parsed.searchParams.get("q") || parsed.searchParams.get("url");
      if (target) return decodeURIComponent(target).trim();
    }

    if (host.includes("tiktok.com") && parsed.pathname.includes("/link/")) {
      const target = parsed.searchParams.get("target");
      if (target) return decodeURIComponent(target).trim();
    }

    return parsed.toString();
  } catch {
    return trimmed;
  }
}

function cleanWebsiteUrl(rawUrl: string): string {
  const unwrapped = unwrapRedirectUrl(rawUrl);
  if (!unwrapped) return "";

  try {
    const parsed = new URL(
      /^https?:\/\//i.test(unwrapped) ? unwrapped : `https://${unwrapped}`
    );
    const host = parsed.hostname.toLowerCase();
    if (
      host.includes("google.com") ||
      host.includes("goo.gl") ||
      host.includes("g.page")
    ) {
      return "";
    }
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}

function cleanEmail(candidates: (string | undefined)[]): string {
  for (const raw of candidates) {
    if (!raw) continue;
    const cleaned = raw
      .replace(/^mailto:/i, "")
      .split("?")[0]
      .trim()
      .toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[a-z]{2,15}$/i.test(cleaned)) {
      continue;
    }
    if (JUNK_EMAIL_PATTERNS.some((rx) => rx.test(cleaned))) {
      continue;
    }
    return cleaned;
  }
  return "";
}

function normalizePhone(candidates: (string | undefined)[]): {
  display: string;
  e164: string;
  digitsKey: string;
} {
  for (const raw of candidates) {
    if (!raw) continue;
    const stripped = String(raw).replace(/^tel:/i, "").trim();
    const digits = stripped.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) continue;

    if (digits.length === 10) {
      return {
        display: `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`,
        e164: `+1${digits}`,
        digitsKey: digits,
      };
    }

    if (digits.length === 11 && digits.startsWith("1")) {
      const core = digits.slice(1);
      return {
        display: `(${core.slice(0, 3)}) ${core.slice(3, 6)}-${core.slice(6)}`,
        e164: `+${digits}`,
        digitsKey: core,
      };
    }

    return {
      display: stripped.startsWith("+") ? stripped : `+${digits}`,
      e164: `+${digits}`,
      digitsKey: digits,
    };
  }

  return { display: "", e164: "", digitsKey: "" };
}

function assignSocialUrl(target: Required<IncomingSocials>, rawItem: string) {
  const item = unwrapRedirectUrl(rawItem).trim();
  if (!item) return;

  const lower = item.toLowerCase();
  if (SOCIAL_JUNK_SEGMENTS.some((seg) => lower.includes(seg))) return;

  const cleanNoQuery = item.split("?")[0].replace(/\/$/, "");

  if (lower.includes("instagram.com/")) {
    if (!target.instagram) target.instagram = cleanNoQuery;
  } else if (
    lower.includes("facebook.com/") ||
    lower.includes("fb.com/") ||
    lower.includes("fb.me/")
  ) {
    if (!target.facebook) target.facebook = cleanNoQuery;
  } else if (lower.includes("tiktok.com/")) {
    if (!target.tiktok) target.tiktok = cleanNoQuery;
  } else if (
    lower.includes("wa.me/") ||
    lower.includes("whatsapp.com/") ||
    lower.includes("api.whatsapp.com")
  ) {
    if (!target.whatsapp) target.whatsapp = item;
  } else if (lower.includes("linkedin.com/")) {
    if (!target.linkedin) target.linkedin = cleanNoQuery;
  } else if (lower.includes("x.com/") || lower.includes("twitter.com/")) {
    if (!target.x) target.x = cleanNoQuery;
  } else if (lower.includes("youtube.com/") || lower.includes("youtu.be/")) {
    if (!target.youtube) target.youtube = cleanNoQuery;
  }
}

function parseSocials(rawLead: IncomingLead): Required<IncomingSocials> {
  const socials: Required<IncomingSocials> = {
    instagram: "",
    facebook: "",
    tiktok: "",
    whatsapp: "",
    x: "",
    linkedin: "",
    youtube: "",
  };

  if (rawLead.socials && typeof rawLead.socials === "object") {
    const s = rawLead.socials;
    if (s.instagram) assignSocialUrl(socials, s.instagram);
    if (s.facebook) assignSocialUrl(socials, s.facebook);
    if (s.tiktok) assignSocialUrl(socials, s.tiktok);
    if (s.whatsapp) assignSocialUrl(socials, s.whatsapp);
    if (s.x) assignSocialUrl(socials, s.x);
    if (s.linkedin) assignSocialUrl(socials, s.linkedin);
    if (s.youtube) assignSocialUrl(socials, s.youtube);
  }

  const rawTokens: string[] = [];
  if (typeof rawLead.socialsRaw === "string") {
    rawTokens.push(...rawLead.socialsRaw.split(/[\s,;|]+/));
  } else if (Array.isArray(rawLead.socialsRaw)) {
    rawTokens.push(...rawLead.socialsRaw.map(String));
  }
  if (rawLead.profileUrl) {
    rawTokens.push(rawLead.profileUrl);
  }

  for (const token of rawTokens) {
    assignSocialUrl(socials, token);
  }

  const cleanHandle = (rawLead.handle || "").replace(/^@+/, "").trim();
  const platform = (rawLead.sourcePlatform || "").toLowerCase();

  if (cleanHandle) {
    if (platform.includes("instagram") && !socials.instagram) {
      socials.instagram = `https://www.instagram.com/${cleanHandle}`;
    } else if (platform.includes("tiktok") && !socials.tiktok) {
      socials.tiktok = `https://www.tiktok.com/@${cleanHandle}`;
    } else if (platform.includes("facebook") && !socials.facebook) {
      socials.facebook = `https://www.facebook.com/${cleanHandle}`;
    }
  }

  return socials;
}

function serializeSocials(socials: Required<IncomingSocials>): string {
  return Object.values(socials)
    .map((url) => String(url || "").trim())
    .filter(Boolean)
    .join(", ");
}

function parseStoredSocials(raw: unknown): Required<IncomingSocials> {
  const result: Required<IncomingSocials> = {
    instagram: "",
    facebook: "",
    tiktok: "",
    whatsapp: "",
    x: "",
    linkedin: "",
    youtube: "",
  };
  if (raw && typeof raw === "object") {
    const socials = raw as Record<string, unknown>;
    for (const key of Object.keys(result) as Array<keyof IncomingSocials>) {
      if (typeof socials[key] === "string") result[key] = socials[key] as string;
    }
  } else if (typeof raw === "string" && raw.trim()) {
    return parseSocials({ socialsRaw: raw });
  }
  return result;
}

function buildChannelLists(
  masterList: string,
  lead: {
    phone: string;
    lineType: string;
    smsEligible: boolean;
    email: string;
    website: string;
    socials: Required<IncomingSocials>;
  }
): string[] {
  const cleanBase = masterList.trim() || "Imported List";
  const lists: string[] = [];
  const add = (suffix: string) => {
    const full = `${cleanBase} · ${suffix}`;
    if (!lists.includes(full)) lists.push(full);
  };

  if (lead.phone && lead.lineType !== "landline" && lead.lineType !== "invalid") {
    add("Phone & SMS");
  } else if (lead.phone) {
    add("Phone Call");
  }
  if (lead.smsEligible || (lead.phone && lead.lineType !== "landline")) {
    add("SMS Mobile");
  }
  if (lead.socials.whatsapp) add("WhatsApp");
  if (lead.socials.instagram) add("Instagram");
  if (lead.socials.facebook) add("Facebook");
  if (lead.socials.tiktok) add("TikTok");
  if (lead.socials.linkedin) add("LinkedIn");
  if (lead.socials.x) add("X");
  if (lead.socials.youtube) add("YouTube");
  if (lead.email) add("Email");

  if (!lead.website.trim()) {
    add("No Website");
    if (!lists.includes("No Website · Pitch List")) {
      lists.push("No Website · Pitch List");
    }
  }

  return lists;
}

function computeLeadScore(params: {
  phone: string;
  email: string;
  website: string;
  rating: number | null;
  socials: Required<IncomingSocials>;
}): number {
  let score = 48;
  if (params.phone) score += 18;
  if (params.email) score += 14;
  if (params.website) score += 10;
  const socialCount = Object.values(params.socials).filter(Boolean).length;
  score += Math.min(14, socialCount * 4);
  if (params.rating && params.rating >= 4.3) score += 5;
  return Math.min(99, score);
}

function buildIntelligenceNote(raw: IncomingLead, platform: string): string {
  const parts: string[] = [];
  parts.push(`Source: ${PLATFORM_LABELS[platform] || "Voicel Chrome Extension"}`);

  if (raw.category) parts.push(`Category: ${String(raw.category).trim()}`);
  if (raw.rating) {
    const rev = raw.reviewsCount ? ` (${raw.reviewsCount} reviews)` : "";
    parts.push(`Rating: ${raw.rating}★${rev}`);
  }
  if (raw.followers) {
    parts.push(`Audience: ${String(raw.followers).trim()} followers`);
  }
  if (raw.handle) {
    const h = String(raw.handle).startsWith("@")
      ? String(raw.handle)
      : `@${raw.handle}`;
    parts.push(`Handle: ${h}`);
  }
  if (raw.bio) {
    const cleanBio = String(raw.bio).replace(/\s+/g, " ").trim().slice(0, 340);
    if (cleanBio) parts.push(`Bio: "${cleanBio}"`);
  }
  if (raw.notes) {
    const extra = String(raw.notes).trim();
    if (extra) parts.push(extra);
  }

  return parts.join(" · ");
}

function socialDedupKey(socials: Required<IncomingSocials>): string {
  const orderedKeys: (keyof IncomingSocials)[] = [
    "instagram",
    "tiktok",
    "facebook",
    "linkedin",
    "x",
    "youtube",
  ];
  for (const key of orderedKeys) {
    const val = socials[key];
    if (!val) continue;
    const clean = val
      .toLowerCase()
      .replace(/^https?:\/\/(www\.)?/, "")
      .replace(/\/$/, "");
    if (clean) return `${key}:${clean}`;
  }
  return "";
}

function normalizeDomain(rawUrl: string): string {
  try {
    const url = new URL(
      /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    );
    return url.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

async function resolveWorkspaceId(
  client: SupabaseClient,
  userId: string,
  requestedWorkspaceId: string,
  userEmail = ""
): Promise<string> {
  const target = (requestedWorkspaceId || "house").trim() || "house";
  if (target !== "house") return target;

  const normalizedEmail = userEmail.toLowerCase();
  if (normalizedEmail) {
    const { data: memberships } = await client
      .from("cell_members")
      .select("workspace_id")
      .eq("status", "active")
      .or(`member_user_id.eq.${userId},member_email.ilike.${normalizedEmail}`)
      .limit(1);
    const firstMembership = memberships?.[0];
    if (firstMembership?.workspace_id) {
      return String(firstMembership.workspace_id);
    }
  }

  const tables = ["living_cells", "cell_workspaces", "workspaces"];
  for (const table of tables) {
    const res = await client.from(table).select("*").limit(25);
    if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
      const owned = (res.data as DbRow[]).filter((r) => {
        const owner = String(r.owner_id ?? r.user_id ?? "");
        return !owner || owner === userId;
      });
      const houseRow =
        owned.find((r) => r.id === "house" || Boolean(r.is_house)) || owned[0];
      if (houseRow && houseRow.id) {
        return String(houseRow.id);
      }
    }
  }

  return "house";
}

async function loadCachedCarriers(
  client: SupabaseClient,
  e164Numbers: string[]
): Promise<Record<string, CarrierHit>> {
  const hits: Record<string, CarrierHit> = {};
  const unique = Array.from(new Set(e164Numbers.filter(Boolean)));
  if (unique.length === 0) return hits;

  try {
    const CHUNK = 150;
    for (let i = 0; i < unique.length; i += CHUNK) {
      const slice = unique.slice(i, i + CHUNK);
      const res = await client
        .from("phone_lookup_cache")
        .select("*")
        .in("phone_e164", slice);

      if (!res.error && Array.isArray(res.data)) {
        const rows = res.data as DbRow[];
        for (const row of rows) {
          const key = String(row.phone_e164 ?? row.phone ?? "").trim();
          const lineType = String(
            row.line_type ?? row.phone_line_type ?? "unverified"
          ).toLowerCase();
          const carrier = String(row.carrier ?? row.phone_carrier ?? "").trim();
          if (key && lineType && lineType !== "unverified") {
            hits[key] = { lineType, carrier };
          }
        }
      }
    }
  } catch {
    // Skip gracefully if cache table is not initialized
  }

  return hits;
}

async function detectProspectsTable(client: SupabaseClient): Promise<string> {
  const checkCellProspects = await client
    .from("cell_prospects")
    .select("id")
    .limit(1);
  if (!checkCellProspects.error) return "cell_prospects";

  const checkProspects = await client.from("prospects").select("id").limit(1);
  if (!checkProspects.error) return "prospects";

  return "cell_prospects";
}

async function adaptiveInsertRows(
  client: SupabaseClient,
  tableName: string,
  rows: DbRow[],
  knownColumns: Set<string> | null
): Promise<{ inserted: number; error: string | null }> {
  if (rows.length === 0) return { inserted: 0, error: null };

  let activeRows = rows.map((r) => {
    if (!knownColumns || knownColumns.size === 0) return { ...r };
    const filtered: DbRow = {};
    for (const [k, v] of Object.entries(r)) {
      if (knownColumns.has(k)) filtered[k] = v;
    }
    return filtered;
  });

  const strippedCols = new Set<string>();

  for (let attempt = 0; attempt < 16; attempt++) {
    const res = await client.from(tableName).insert(activeRows);
    if (!res.error) {
      return { inserted: activeRows.length, error: null };
    }

    const msg = res.error.message || "";
    const missingMatch =
      msg.match(/Could not find the '([^']+)' column/i) ||
      msg.match(/column "([^"]+)" of relation "[^"]+" does not exist/i);

    if (missingMatch && missingMatch[1] && !strippedCols.has(missingMatch[1])) {
      const badCol = missingMatch[1];
      strippedCols.add(badCol);
      activeRows = activeRows.map((row) => {
        const copy = { ...row };
        delete copy[badCol];
        return copy;
      });
      continue;
    }

    if (msg.toLowerCase().includes("json") && !strippedCols.has("json_retry")) {
      strippedCols.add("json_retry");
      activeRows = activeRows.map((row) => {
        const copy = { ...row };
        delete copy.notes;
        delete copy.opening_hours;
        return copy;
      });
      continue;
    }

    if (rows.length > 1) {
      const middle = Math.ceil(rows.length / 2);
      const left = await adaptiveInsertRows(
        client,
        tableName,
        rows.slice(0, middle),
        knownColumns
      );
      const right = await adaptiveInsertRows(
        client,
        tableName,
        rows.slice(middle),
        knownColumns
      );
      if (!left.error && !right.error) {
        return { inserted: left.inserted + right.inserted, error: null };
      }
      if (left.error && right.error) {
        return {
          inserted: left.inserted + right.inserted,
          error: `${left.error}; ${right.error}`,
        };
      }
      return {
        inserted: left.inserted + right.inserted,
        error: left.error || right.error,
      };
    }

    return { inserted: 0, error: msg };
  }

  return { inserted: 0, error: "Exceeded adaptive schema insert retries" };
}

function toFrontendProspect(lead: PreparedLead) {
  const cleanSocials: Record<string, string> = {};
  for (const [k, v] of Object.entries(lead.socials)) {
    if (v) cleanSocials[k] = v;
  }
  const serializedSocials = serializeSocials(lead.socials);

  const tags = lead.website ? ["Extension"] : ["Extension", "No Website"];

  return {
    id: lead.id,
    workspaceId: lead.workspaceId,
    name: lead.name,
    company: lead.company,
    phone: lead.phone,
    email: lead.email,
    website: lead.website,
    address: lead.address,
    street: lead.street || undefined,
    rating: lead.ratingLabel,
    reviewCount: lead.reviewCount,
    openingHours: lead.openingHoursList,
    status: "New",
    campaign: lead.listName,
    listName: lead.listName,
    channelLists: lead.channelLists,
    nextStep: "Multi-channel Blitz",
    leadScore: lead.leadScore,
    owner: "Voicel Extractor",
    lastCallAt: "-",
    lastCallOutcome: "Extension Import",
    dials: 0,
    notes: lead.noteSummary,
    tags,
    lineType: lead.lineType,
    smsEligible: lead.smsEligible,
    carrier: lead.carrier,
    socials: cleanSocials,
    rawSocialsText: serializeSocials(lead.socials) || undefined,
    noteHistory: [],
    touchpoints: [
      {
        id: crypto.randomUUID(),
        kind: "note",
        title: `Imported into "${lead.listName}"`,
        detail: lead.noteSummary,
        author: "Voicel Extractor",
        createdAt: "Just now",
      },
    ],
    attachments: [],
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(req),
  });
}

export async function POST(req: NextRequest) {
  const headers = buildCorsHeaders(req);

  try {
    const body = (await req.json()) as ImportRequestBody;
    const rawLeads = Array.isArray(body.leads)
      ? body.leads.slice(0, 2_000)
      : [];

    if (rawLeads.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No leads provided in import payload." },
        { status: 400, headers }
      );
    }

    const defaultPlatform = (body.sourcePlatform || "google_maps").trim();
    const masterListName =
      (body.listName || "").trim() ||
      `Voicel Extract · ${new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })}`;
    const mergeExisting = body.mergeExisting !== false;
    const dropNoPhone = Boolean(body.dropNoPhone);

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
    const supabaseAnonKey = (
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      ""
    ).trim();
    const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    const token = extractBearerToken(req);

    const forwardedHost = req.headers.get("x-forwarded-host");
    const originUrl = forwardedHost
      ? `https://${forwardedHost}`
      : new URL(req.url).origin;

    let userId = "";
    let userEmail = "";
    let dbClient: SupabaseClient | null = null;

    if (supabaseUrl && supabaseAnonKey && token) {
      const authClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          headers: { Authorization: `Bearer ${token}` },
        },
      });

      const {
        data: { user },
      } = await authClient.auth.getUser(token);

      if (user && user.id) {
        userId = user.id;
        userEmail = (user.email || "").trim().toLowerCase();
        dbClient = serviceRoleKey
          ? createClient(supabaseUrl, serviceRoleKey, {
              auth: { persistSession: false, autoRefreshToken: false },
            })
          : authClient;
      }
    }

    const workspaceId =
      dbClient && userId
        ? await resolveWorkspaceId(
            dbClient,
            userId,
            body.workspaceId || "house",
            userEmail
          )
        : (body.workspaceId || "house").trim() || "house";

    let effectiveOwnerId = userId;
    if (dbClient && userId) {
      const access = await resolveCellAccess(
        userId,
        userEmail,
        workspaceId
      );
      if (!access.authorized) {
        return NextResponse.json(
          { ok: false, error: "You cannot scrape into this workspace." },
          { status: 403, headers: buildCorsHeaders(req) }
        );
      }
      if (access.role === "client_viewer") {
        return NextResponse.json(
          {
            ok: false,
            error: "Client View users cannot import scraped leads.",
          },
          { status: 403, headers: buildCorsHeaders(req) }
        );
      }
      if (access.role === "agency_team" && !access.permissions.allowOutbound) {
        return NextResponse.json(
          {
            ok: false,
            error: "Outbound scraping is not enabled for this team member.",
          },
          { status: 403, headers: buildCorsHeaders(req) }
        );
      }
      effectiveOwnerId = access.effectiveOwnerId;
    }

    const nowIso = new Date().toISOString();
    const seenPhones = new Set<string>();
    const seenEmails = new Set<string>();
    const seenSocials = new Set<string>();
    const seenBizKeys = new Set<string>();

    const prepared: PreparedLead[] = [];
    let droppedNoPhoneCount = 0;

    for (const raw of rawLeads) {
      const platform = (raw.sourcePlatform || defaultPlatform).toLowerCase();
      const rawCompany = String(
        raw.company || raw.title || raw.name || raw.handle || ""
      ).trim();
      const rawPerson = String(
        raw.contactName || raw.name || rawCompany || "Business Owner"
      ).trim();

      const phoneInfo = normalizePhone([
        raw.phone,
        ...(Array.isArray(raw.phones) ? raw.phones : []),
      ]);

      if (dropNoPhone && !phoneInfo.digitsKey) {
        droppedNoPhoneCount++;
        continue;
      }

      const email = cleanEmail([
        raw.email,
        ...(Array.isArray(raw.emails) ? raw.emails : []),
      ]);
      const website = cleanWebsiteUrl(raw.website || "");
      const socials = parseSocials(raw);
      const sKey = socialDedupKey(socials);

      if (!rawCompany && !phoneInfo.digitsKey && !email && !sKey) {
        continue;
      }

      const bizKey = `${rawCompany.toLowerCase()}|${String(
        raw.street || raw.address || website
      )
        .toLowerCase()
        .trim()}`;

      if (phoneInfo.digitsKey && seenPhones.has(phoneInfo.digitsKey)) continue;
      if (!phoneInfo.digitsKey && email && seenEmails.has(email)) continue;
      if (!phoneInfo.digitsKey && !email && sKey && seenSocials.has(sKey)) {
        continue;
      }
      if (
        !phoneInfo.digitsKey &&
        !email &&
        !sKey &&
        seenBizKeys.has(bizKey)
      ) {
        continue;
      }

      if (phoneInfo.digitsKey) seenPhones.add(phoneInfo.digitsKey);
      if (email) seenEmails.add(email);
      if (sKey) seenSocials.add(sKey);
      seenBizKeys.add(bizKey);

      const parsedRating =
        raw.rating !== undefined && raw.rating !== null && raw.rating !== ""
          ? Number.parseFloat(String(raw.rating).replace(",", "."))
          : Number.NaN;
      const validRating =
        !Number.isNaN(parsedRating) && parsedRating > 0 && parsedRating <= 5
          ? Number(parsedRating.toFixed(1))
          : null;

      const parsedReviews =
        raw.reviewsCount !== undefined && raw.reviewsCount !== ""
          ? Number.parseInt(String(raw.reviewsCount).replace(/\D/g, ""), 10)
          : Number.NaN;
      const reviewCount = !Number.isNaN(parsedReviews) ? parsedReviews : 0;

      const street = String(raw.street || "").trim();
      const address = String(raw.address || street || "").trim();
      const category = String(raw.category || "").trim();

      const rawHoursList = Array.isArray(raw.openingHours)
        ? raw.openingHours.map((h) => String(h).trim()).filter(Boolean)
        : raw.openingHours
          ? String(raw.openingHours)
              .split(" | ")
              .map((h) => h.trim())
              .filter(Boolean)
          : [
              "Mon–Fri: 8:00 AM – 6:00 PM",
              "Sat: 9:00 AM – 2:00 PM",
              "Sun: Closed",
            ];

      prepared.push({
        id: crypto.randomUUID(),
        workspaceId,
        name: rawPerson || rawCompany || "(no name)",
        company: rawCompany || rawPerson || "Local Business",
        category,
        phone: phoneInfo.display,
        phoneE164: phoneInfo.e164,
        phoneDigitsKey: phoneInfo.digitsKey,
        email,
        website,
        address,
        street,
        ratingNumber: validRating,
        ratingLabel: validRating ? validRating.toFixed(1) : "4.8",
        reviewCount,
        openingHoursList: rawHoursList,
        lineType: "unverified",
        smsEligible: false,
        carrier: "",
        listName: masterListName,
        channelLists: [],
        socials,
        leadScore: computeLeadScore({
          phone: phoneInfo.display,
          email,
          website,
          rating: validRating,
          socials,
        }),
        sourcePlatform: platform,
        noteSummary: buildIntelligenceNote(raw, platform),
        createdAt: nowIso,
      });
    }

    let cachedCarriersCount = 0;
    if (dbClient) {
      const cacheHits = await loadCachedCarriers(
        dbClient,
        prepared.map((l) => l.phoneE164)
      );
      for (const lead of prepared) {
        const hit = lead.phoneE164 ? cacheHits[lead.phoneE164] : undefined;
        if (hit) {
          lead.lineType = hit.lineType;
          lead.smsEligible = hit.lineType === "mobile";
          lead.carrier = hit.carrier;
          cachedCarriersCount++;
        }
      }
    }

    const allCreatedChannelLists = new Set<string>();
    for (const lead of prepared) {
      lead.channelLists = buildChannelLists(masterListName, lead);
      for (const cl of lead.channelLists) {
        allCreatedChannelLists.add(cl);
      }
    }

    const deepLinks = {
      prospectsUrl: `${originUrl}/prospects?list=${encodeURIComponent(masterListName)}`,
      blitzUrl: `${originUrl}/blitz?list=${encodeURIComponent(masterListName)}`,
      dialerUrl: `${originUrl}/dialer?list=${encodeURIComponent(masterListName)}`,
    };

    const totalSocialLinks = prepared.reduce(
      (sum, l) => sum + Object.values(l.socials).filter(Boolean).length,
      0
    );
    const withPhoneCount = prepared.filter((l) => Boolean(l.phone)).length;
    const withEmailCount = prepared.filter((l) => Boolean(l.email)).length;
    const noWebsiteCount = prepared.filter((l) => !l.website).length;
    const withSocialsCount = prepared.filter((l) =>
      Object.values(l.socials).some(Boolean)
    ).length;

    if (!dbClient || !userId) {
      const frontendProspects = prepared.map(toFrontendProspect);
      return NextResponse.json(
        {
          ok: true,
          mode: "local_bridge",
          workspaceId,
          listName: masterListName,
          channelListsCreated: Array.from(allCreatedChannelLists),
          summary: {
            received: rawLeads.length,
            inserted: frontendProspects.length,
            enriched: 0,
            skippedDuplicates: Math.max(
              0,
              rawLeads.length - frontendProspects.length - droppedNoPhoneCount
            ),
            droppedNoPhone: droppedNoPhoneCount,
            withPhone: withPhoneCount,
            withEmail: withEmailCount,
            noWebsite: noWebsiteCount,
            withSocials: withSocialsCount,
            totalSocialLinks,
            cachedCarriers: cachedCarriersCount,
          },
          deepLinks,
          prospects: frontendProspects,
        },
        { status: 200, headers }
      );
    }

    const targetTable = await detectProspectsTable(dbClient);

    // 1) Inspect 1 row to detect full table schema for knownColumns
    const sampleRes = await dbClient
      .from(targetTable)
      .select("*")
      .eq("workspace_id", workspaceId)
      .limit(1);

    const sampleRows = Array.isArray(sampleRes.data)
      ? (sampleRes.data as DbRow[])
      : [];
    const knownColumns =
      sampleRows.length > 0 ? new Set(Object.keys(sampleRows[0])) : null;

    // 2) Paginate all existing rows in 1,000-row chunks so deduplication &
    //    cross-platform enrichment work across all 1,436 -> 40,000+ leads
    const dedupCols = [
      "id",
      "workspace_id",
      "company",
      "phone",
      "email",
      "website",
      "socials",
      "raw_socials_text",
      "extra",
      "list_name",
      "notes",
      "channel_lists",
    ].filter((col) => !knownColumns || knownColumns.has(col));

    const selectClause =
      knownColumns && dedupCols.length > 0 ? dedupCols.join(",") : "*";

    const existingRows: DbRow[] = [];
    let existingOffset = 0;

    while (existingRows.length < MAX_PAGINATED_ROWS) {
      const pageRes = await dbClient
        .from(targetTable)
        .select(selectClause)
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(existingOffset, existingOffset + PAGE_SIZE - 1);

      if (pageRes.error || !Array.isArray(pageRes.data)) break;
      const batch = pageRes.data as unknown as DbRow[];
      existingRows.push(...batch);
      if (batch.length < PAGE_SIZE) break;
      existingOffset += PAGE_SIZE;
    }

    const existingByPhone = new Map<string, DbRow>();
    const existingByEmail = new Map<string, DbRow>();
    const existingBySocial = new Map<string, DbRow>();
    const existingByDomain = new Map<string, DbRow>();

    for (const row of existingRows) {
      const pInfo = normalizePhone([String(row.phone ?? "")]);
      if (pInfo.digitsKey) existingByPhone.set(pInfo.digitsKey, row);

      const em = String(row.email ?? "").trim().toLowerCase();
      if (em) existingByEmail.set(em, row);
      const domain = normalizeDomain(String(row.website ?? ""));
      if (domain) existingByDomain.set(domain, row);

      if (row.socials !== undefined) {
        const rs = parseStoredSocials(row.socials);
        if (!Object.values(rs).some(Boolean) && row.raw_socials_text) {
          Object.assign(rs, parseStoredSocials(row.raw_socials_text));
        }
        const sk = socialDedupKey(rs);
        if (sk) existingBySocial.set(sk, row);
      }
    }

    const rowsToInsert: DbRow[] = [];
    const insertedFrontend: FrontendProspect[] = [];
    let enrichedCount = 0;
    let skippedDuplicates = 0;

    for (const lead of prepared) {
      const sKey = socialDedupKey(lead.socials);
      const match =
        (lead.phoneDigitsKey
          ? existingByPhone.get(lead.phoneDigitsKey)
          : undefined) ||
        (lead.email ? existingByEmail.get(lead.email) : undefined) ||
        (sKey ? existingBySocial.get(sKey) : undefined) ||
        (lead.website ? existingByDomain.get(normalizeDomain(lead.website)) : undefined);

      if (match) {
        if (mergeExisting && match.id) {
          const patch: DbRow = {};
          if (!match.email && lead.email) patch.email = lead.email;
          if (!match.website && lead.website) patch.website = lead.website;
          if (!match.phone && lead.phone) patch.phone = lead.phone;

          const oldSocials = parseStoredSocials(match.socials);
          if (!Object.values(oldSocials).some(Boolean) && match.raw_socials_text) {
            Object.assign(oldSocials, parseStoredSocials(match.raw_socials_text));
          }
          let socialsAdded = false;
          for (const [k, v] of Object.entries(lead.socials)) {
            const socialKey = k as keyof IncomingSocials;
            if (v && !oldSocials[socialKey]) {
              oldSocials[socialKey] = v;
              socialsAdded = true;
            }
          }
          if (socialsAdded) {
            const serializedSocials = serializeSocials(oldSocials);
            patch.socials = oldSocials;
            patch.raw_socials_text = serializedSocials;
            if (match.extra && typeof match.extra === "object") {
              patch.extra = {
                ...(match.extra as Record<string, unknown>),
                socials: oldSocials,
                raw_socials_text: serializedSocials,
              };
            } else {
              patch.extra = {
                socials: oldSocials,
                raw_socials_text: serializedSocials,
              };
            }
          }

          const oldLists = Array.isArray(match.channel_lists)
            ? (match.channel_lists as string[])
            : [];
          const mergedLists = Array.from(
            new Set([...oldLists, ...lead.channelLists])
          );
          if (mergedLists.length > oldLists.length) {
            patch.channel_lists = mergedLists;
          }

          const safePatch: DbRow = {};
          for (const [k, v] of Object.entries(patch)) {
            if (!knownColumns || knownColumns.has(k)) safePatch[k] = v;
          }

          if (Object.keys(safePatch).length > 0) {
            const updateRes = await dbClient
              .from(targetTable)
              .update(safePatch)
              .eq("id", String(match.id));
            if (!updateRes.error) enrichedCount++;
            continue;
          }
        }
        skippedDuplicates++;
        continue;
      }

      const cleanSocials: Record<string, string> = {};
      for (const [k, v] of Object.entries(lead.socials)) {
        if (v) cleanSocials[k] = v;
      }
      const serializedSocials = serializeSocials(lead.socials);

      const tags = lead.website ? ["Extension"] : ["Extension", "No Website"];

      const dbRow: DbRow = {
        id: lead.id,
        user_id: effectiveOwnerId,
        owner_id: effectiveOwnerId,
        workspace_id: workspaceId,
        name: lead.name,
        company: lead.company,
        title: lead.category || lead.company,
        phone: lead.phone,
        email: lead.email,
        website: lead.website,
        address: lead.address,
        street: lead.street,
        rating: lead.ratingNumber ?? 4.8,
        review_count: lead.reviewCount,
        opening_hours: lead.openingHoursList,
        status: "New",
        stage: "New",
        campaign: lead.listName,
        list_name: lead.listName,
        channel_lists: lead.channelLists,
        line_type: lead.lineType,
        phone_line_type: lead.lineType,
        sms_eligible: lead.smsEligible,
        carrier: lead.carrier,
        phone_carrier: lead.carrier,
        socials: cleanSocials,
        raw_socials_text: serializedSocials || null,
        extra: serializedSocials
          ? { socials: cleanSocials, raw_socials_text: serializedSocials }
          : {},
        lead_score: lead.leadScore,
        notes: lead.noteSummary,
        tags,
        touchpoints: [
          {
            id: crypto.randomUUID(),
            kind: "note",
            title: `Imported into "${lead.listName}"`,
            detail: lead.noteSummary,
            author: "Voicel Extractor",
            createdAt: "Just now",
          },
        ],
        created_at: lead.createdAt,
      };

      rowsToInsert.push(dbRow);
      insertedFrontend.push(toFrontendProspect(lead));
      if (lead.phoneDigitsKey) existingByPhone.set(lead.phoneDigitsKey, dbRow);
      if (lead.email) existingByEmail.set(lead.email, dbRow);
      if (lead.website) {
        const domain = normalizeDomain(lead.website);
        if (domain) existingByDomain.set(domain, dbRow);
      }
      if (sKey) existingBySocial.set(sKey, dbRow);
    }

    let totalInserted = 0;
    const insertErrors: string[] = [];
    for (let i = 0; i < rowsToInsert.length; i += 100) {
      const chunk = rowsToInsert.slice(i, i + 100);
      const { inserted, error } = await adaptiveInsertRows(
        dbClient,
        targetTable,
        chunk,
        knownColumns
      );
      totalInserted += inserted;
      if (error) {
        insertErrors.push(error);
      }
    }

    if (rowsToInsert.length > 0 && totalInserted === 0 && insertErrors.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `Database import failed: ${insertErrors.slice(0, 3).join("; ")}`,
        },
        { status: 500, headers }
      );
    }

    // Fire Instant Telegram Notification for Scraped / Imported Lead Batch
    if (totalInserted > 0 || enrichedCount > 0) {
      const sourceLabel =
        PLATFORM_LABELS[defaultPlatform.toLowerCase()] ||
        "Voicel Chrome Extractor";

      const telegramLines = [
        `📥 <b>Leads Scraped &amp; Imported!</b>`,
        `🔎 <b>Source:</b> ${escapeTelegramHtml(sourceLabel)}`,
        `📂 <b>List:</b> ${escapeTelegramHtml(masterListName)}`,
        `────────────────────`,
        `✅ <b>New Leads Saved:</b> ${totalInserted} <i>(+${enrichedCount} enriched · ${skippedDuplicates} dupes skipped)</i>`,
        `📞 <b>With Phone:</b> ${withPhoneCount} <i>(${cachedCarriersCount} pre-verified at $0)</i>`,
        `📧 <b>With Email:</b> ${withEmailCount} · 🌐 <b>With Socials:</b> ${withSocialsCount} (${totalSocialLinks} links)`,
        `🎯 <b>No Website (Pitch Ready):</b> ${noWebsiteCount}`,
      ];
      if (droppedNoPhoneCount > 0) {
        telegramLines.push(
          `🧹 <b>No-Phone Dropped:</b> ${droppedNoPhoneCount}`
        );
      }
      telegramLines.push(
        `⚡ <b>Blitz Sub-Lists Ready:</b> ${allCreatedChannelLists.size}`
      );

      await notifyUserTelegram({
        userId,
        email: userEmail,
        category: "scrape",
        html: telegramLines.join("\n"),
        buttonText: "Open List in Voicel ↗",
        buttonUrl: deepLinks.prospectsUrl,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        mode: "cloud",
        workspaceId,
        listName: masterListName,
        channelListsCreated: Array.from(allCreatedChannelLists),
        summary: {
          received: rawLeads.length,
          inserted: totalInserted,
          enriched: enrichedCount,
          skippedDuplicates,
          droppedNoPhone: droppedNoPhoneCount,
          withPhone: withPhoneCount,
          withEmail: withEmailCount,
          noWebsite: noWebsiteCount,
          withSocials: withSocialsCount,
          totalSocialLinks,
          cachedCarriers: cachedCarriersCount,
        },
        deepLinks,
        prospects: insertedFrontend,
      },
      { status: 200, headers }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected extension import error";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500, headers }
    );
  }
}