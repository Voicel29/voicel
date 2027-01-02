import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { resolveCellAccess } from "@/lib/cellAccess";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 1000;
const MAX_PAGINATED_ROWS = 50_000;
const DELETE_CHUNK_SIZE = 50;
const UPSERT_CHUNK_SIZE = 200;
const PATCH_PARALLEL_CHUNK_SIZE = 25;
const SIGNED_URL_PARALLEL_CHUNK_SIZE = 25;

const ALLOWED_LINE_TYPES = new Set([
  "unverified",
  "mobile",
  "landline",
  "voip",
  "toll_free",
  "invalid",
  "unknown",
]);

const DEFAULT_OPENING_HOURS = [
  "Mon–Fri: 8:00 AM – 6:00 PM",
  "Sat: 9:00 AM – 2:00 PM",
  "Sun: Closed",
];

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return { url, anonKey, serviceKey };
}

async function resolveAuthenticatedClient(req: NextRequest): Promise<{
  db: SupabaseClient | null;
  userId: string | null;
  userEmail: string | null;
  error?: string;
}> {
  const { url, anonKey, serviceKey } = getSupabaseEnv();
  if (!url || (!anonKey && !serviceKey)) {
    return {
      db: null,
      userId: null,
      userEmail: null,
      error: "Supabase environment variables are not configured.",
    };
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      db: null,
      userId: null,
      userEmail: null,
      error: "Missing Bearer token.",
    };
  }

  const verifyClient = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: authError,
  } = await verifyClient.auth.getUser(token);

  if (authError || !user) {
    return {
      db: null,
      userId: null,
      userEmail: null,
      error: authError?.message || "Invalid or expired session.",
    };
  }

  const db = serviceKey
    ? verifyClient
    : createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

  return { db, userId: user.id, userEmail: user.email ?? null };
}

function normalizeE164(raw: string): string | null {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

async function verifyWorkspaceOwnership(
  db: SupabaseClient,
  workspaceId: string,
  userId: string
): Promise<boolean> {
  if (!isUuid(workspaceId)) return false;
  const { data } = await db
    .from("living_cells")
    .select("id")
    .eq("id", workspaceId)
    .eq("owner_id", userId)
    .maybeSingle();
  return Boolean(data?.id);
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseSocialText(
  raw: unknown,
  rawText = ""
): Record<string, string> {
  const result: Record<string, string> = {
    instagram: "",
    facebook: "",
    tiktok: "",
    whatsapp: "",
    linkedin: "",
    x: "",
    youtube: "",
  };

  if (raw && typeof raw === "object") {
    const socials = raw as Record<string, unknown>;
    for (const key of Object.keys(result)) {
      if (typeof socials[key] === "string") result[key] = socials[key] as string;
    }
  }

  const text =
    typeof raw === "string"
      ? raw
      : rawText ||
        (raw && typeof raw === "object"
          ? String((raw as Record<string, unknown>).raw_socials_text || "")
          : "");

  if (!text) return result;

  let pieces: string[] = [];
  if (text.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      pieces = Object.values(parsed)
        .map(String)
        .flatMap((value) => value.split(/[\s,;|]+/));
    } catch {
      pieces = text.split(/[\s,;|]+/);
    }
  } else {
    pieces = text.split(/[\s,;|]+/);
  }

  for (const piece of pieces) {
    const token = piece.trim().replace(/^["']+|["',;]+$/g, "");
    if (!token) continue;
    const lower = token.toLowerCase();
    if (lower.includes("instagram.com") && !result.instagram) {
      result.instagram = token;
    } else if (
      (lower.includes("facebook.com") ||
        lower.includes("fb.com") ||
        lower.includes("m.me/")) &&
      !result.facebook
    ) {
      result.facebook = token;
    } else if (lower.includes("tiktok.com") && !result.tiktok) {
      result.tiktok = token;
    } else if (
      (lower.includes("wa.me/") ||
        lower.includes("whatsapp.com") ||
        lower.startsWith("whatsapp:")) &&
      !result.whatsapp
    ) {
      result.whatsapp = token;
    } else if (lower.includes("linkedin.com") && !result.linkedin) {
      result.linkedin = token;
    } else if (
      (lower.includes("twitter.com") || lower.includes("x.com/")) &&
      !result.x
    ) {
      result.x = token;
    } else if (
      (lower.includes("youtube.com") || lower.includes("youtu.be")) &&
      !result.youtube
    ) {
      result.youtube = token;
    }
  }

  return result;
}

function buildDbPatchFromInput(u: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  if (typeof u.name === "string") patch.name = u.name.trim();
  if (typeof u.company === "string") patch.company = u.company.trim();
  if (typeof u.phone === "string") {
    patch.phone = u.phone;
    patch.phone_e164 = normalizeE164(u.phone);
  }
  if (typeof u.email === "string") patch.email = u.email.trim();
  if (typeof u.website === "string") patch.website = u.website.trim();
  if (typeof u.address === "string") patch.address = u.address.trim();
  if (typeof u.street === "string") patch.street = u.street.trim();
  if (typeof u.rating === "string") patch.rating = u.rating;
  if (typeof u.reviewCount === "number") {
    patch.review_count = u.reviewCount;
  }
  if (Array.isArray(u.openingHours)) {
    patch.opening_hours = u.openingHours;
  }
  if (typeof u.status === "string") patch.status = u.status;
  if (typeof u.campaign === "string") patch.campaign = u.campaign.trim();
  if (typeof u.listName === "string") patch.list_name = u.listName.trim();
  if (Array.isArray(u.channelLists)) {
    patch.channel_lists = u.channelLists;
  }
  if (typeof u.nextStep === "string") patch.next_step = u.nextStep;
  if (typeof u.leadScore === "number") patch.lead_score = u.leadScore;
  if (typeof u.owner === "string") patch.rep_owner = u.owner;
  if (typeof u.lastCallAt === "string") patch.last_call_at = u.lastCallAt;
  if (typeof u.lastCallOutcome === "string") {
    patch.last_call_outcome = u.lastCallOutcome;
  }
  if (typeof u.lastChannelTouched === "string") {
    patch.last_channel_touched = u.lastChannelTouched;
  }
  if (typeof u.dials === "number") patch.dials = u.dials;
  if (typeof u.notes === "string") patch.notes = u.notes;
  if (typeof u.rawSocialsText === "string") {
    patch.raw_socials_text = u.rawSocialsText;
  }
  if (u.socials && typeof u.socials === "object") {
    patch.socials = u.socials;
  } else if (typeof u.socials === "string") {
    patch.socials = parseSocialText(u.socials);
  }
  if (Array.isArray(u.tags)) patch.tags = u.tags;
  if (Array.isArray(u.touchpoints)) patch.touchpoints = u.touchpoints;
  if (u.lineType && ALLOWED_LINE_TYPES.has(String(u.lineType))) {
    patch.line_type = String(u.lineType);
  }
  if (typeof u.smsEligible === "boolean") {
    patch.sms_eligible = u.smsEligible;
  }
  if (typeof u.carrier === "string") patch.carrier = u.carrier;
  if (u.validatedAt) patch.phone_validated_at = u.validatedAt;

  return patch;
}

function mapDbRowToUiProspect(
  row: Record<string, unknown>,
  notes: Array<Record<string, unknown>> = [],
  files: Array<Record<string, unknown>> = []
) {
  const socials = parseSocialText(
    row.socials,
    row.raw_socials_text ? String(row.raw_socials_text) : ""
  );
  const rawHours = row.opening_hours;
  const openingHours =
    Array.isArray(rawHours) && rawHours.length > 0
      ? rawHours.map(String)
      : DEFAULT_OPENING_HOURS;

  const touchpoints = Array.isArray(row.touchpoints)
    ? (row.touchpoints as Array<Record<string, unknown>>)
    : [];

  return {
    id: String(row.id),
    clientRefId: row.client_ref_id ? String(row.client_ref_id) : undefined,
    workspaceId: String(row.workspace_id),
    name: String(row.name || "(no name)"),
    company: String(row.company || "Local Business"),
    phone: String(row.phone || ""),
    email: String(row.email || ""),
    website: String(row.website || ""),
    address: String(row.address || ""),
    street: row.street ? String(row.street) : undefined,
    rating: String(row.rating || "4.8"),
    reviewCount: Number(row.review_count ?? 24),
    openingHours,
    status: String(row.status || "New"),
    campaign: String(row.campaign || "Not added"),
    listName: String(row.list_name || "Main List"),
    channelLists: Array.isArray(row.channel_lists)
      ? (row.channel_lists as string[])
      : [],
    nextStep: String(row.next_step || "Initial outreach"),
    leadScore: typeof row.lead_score === "number" ? row.lead_score : 78,
    owner: String(row.rep_owner || "Arnold"),
    lastCallAt: String(row.last_call_at || "-"),
    lastCallOutcome: String(row.last_call_outcome || "No dials yet"),
    lastChannelTouched: row.last_channel_touched
      ? String(row.last_channel_touched)
      : undefined,
    dials: Number(row.dials ?? 0),
    notes: String(row.notes || ""),
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    lineType: ALLOWED_LINE_TYPES.has(String(row.line_type))
      ? String(row.line_type)
      : "unverified",
    smsEligible: Boolean(row.sms_eligible),
    carrier: String(row.carrier || ""),
    validatedAt: row.phone_validated_at
      ? String(row.phone_validated_at)
      : undefined,
    rawSocialsText: row.raw_socials_text
      ? String(row.raw_socials_text)
      : undefined,
    socials: {
      instagram: socials.instagram || undefined,
      facebook: socials.facebook || undefined,
      tiktok: socials.tiktok || undefined,
      whatsapp: socials.whatsapp || undefined,
      linkedin: socials.linkedin || undefined,
      x: socials.x || undefined,
      youtube: socials.youtube || undefined,
    },
    touchpoints,
    noteHistory: notes.map((n) => ({
      id: String(n.id),
      text: String(n.body || ""),
      channel: String(n.channel || "Note"),
      author: String(n.author || "Arnold"),
      pinned: Boolean(n.pinned),
      createdAt: n.created_at
        ? new Date(String(n.created_at)).toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })
        : "Today",
    })),
    attachments: files.map((f) => {
      const fileName = String(f.file_name || "Attachment");
      const mimeType = String(f.mime_type || "application/octet-stream");
      const extLabel =
        fileName.split(".").pop()?.toUpperCase() ||
        mimeType.split("/").pop()?.toUpperCase() ||
        "FILE";
      return {
        id: String(f.id),
        name: fileName,
        type: mimeType,
        typeLabel: extLabel,
        sizeLabel: formatBytes(Number(f.size_bytes || 0)),
        dataUrl: String(f.public_or_signed_url || ""),
        storagePath: String(f.storage_path || ""),
        uploadedAt: f.created_at
          ? new Date(String(f.created_at)).toLocaleDateString([], {
              month: "short",
              day: "numeric",
            })
          : "Saved",
      };
    }),
  };
}

async function refreshSignedUrlsInParallel(
  db: SupabaseClient,
  fileRows: Array<Record<string, unknown>>
): Promise<Array<Record<string, unknown>>> {
  if (fileRows.length === 0) return [];
  const refreshed: Array<Record<string, unknown>> = [];

  for (const chunk of chunkArray(fileRows, SIGNED_URL_PARALLEL_CHUNK_SIZE)) {
    const resolvedChunk = await Promise.all(
      chunk.map(async (f) => {
        let signedUrl = String(f.public_or_signed_url || "");
        if (f.storage_path) {
          const { data: signed } = await db.storage
            .from("lead-files")
            .createSignedUrl(String(f.storage_path), 60 * 60 * 24 * 7);
          if (signed?.signedUrl) {
            signedUrl = signed.signedUrl;
          }
        }
        return {
          ...f,
          public_or_signed_url: signedUrl,
        };
      })
    );
    refreshed.push(...resolvedChunk);
  }

  return refreshed;
}

// ----------------------------------------------------------------------------
// GET /api/prospects?workspaceId=<uuid>&light=1&prospectId=<uuid>
// - Fast single-lead detail fetch when ?prospectId=<uuid> is passed
// - Fast list mode when ?light=1 is passed (skips child notes/files queries)
// - Parallel signed URL resolution & 1,000-row chunked pagination up to 50k
// ----------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const { db, userId, userEmail, error } =
    await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, unauthenticated: true, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const singleProspectId = req.nextUrl.searchParams.get("prospectId") || "";
  const lightMode = req.nextUrl.searchParams.get("light") === "1";
  const workspaceId = req.nextUrl.searchParams.get("workspaceId") || "";
  const filterByWorkspace = Boolean(workspaceId && isUuid(workspaceId));

  // Fast single-prospect hydration for Lead Drawer notes & signed attachments
  if (singleProspectId && isUuid(singleProspectId)) {
    const [{ data: row, error: rowErr }, { data: notes }, { data: files }] =
      await Promise.all([
        db
          .from("cell_prospects")
          .select("*")
          .eq("id", singleProspectId)
          .eq("owner_id", userId)
          .maybeSingle(),
        db
          .from("cell_prospect_notes")
          .select("*")
          .eq("prospect_id", singleProspectId)
          .eq("owner_id", userId)
          .order("created_at", { ascending: false }),
        db
          .from("cell_prospect_files")
          .select("*")
          .eq("prospect_id", singleProspectId)
          .eq("owner_id", userId)
          .order("created_at", { ascending: false }),
      ]);

    if (rowErr || !row) {
      return NextResponse.json(
        { ok: false, error: rowErr?.message || "Prospect not found." },
        { status: 404 }
      );
    }

    const signedFiles = await refreshSignedUrlsInParallel(
      db,
      (files || []) as Array<Record<string, unknown>>
    );

    return NextResponse.json({
      ok: true,
      prospect: mapDbRowToUiProspect(
        row as Record<string, unknown>,
        (notes || []) as Array<Record<string, unknown>>,
        signedFiles
      ),
    });
  }

  let effectiveOwnerId = userId;
  let memberWorkspaceIds: string[] = [];
  let memberOwnerIds: string[] = [];

  if (filterByWorkspace) {
    const access = await resolveCellAccess(userId, userEmail, workspaceId);
    if (!access.authorized) {
      return NextResponse.json(
        { ok: false, error: "You cannot access this workspace." },
        { status: 403 }
      );
    }
    effectiveOwnerId = access.effectiveOwnerId;
  } else if (userEmail) {
    const { data: ownedCells } = await db
      .from("living_cells")
      .select("id")
      .eq("owner_id", userId)
      .limit(1);
    if (!ownedCells || ownedCells.length === 0) {
      const normalizedEmail = userEmail.trim().toLowerCase();
      const { data: memberships } = await db
        .from("cell_members")
        .select("agency_owner_id, workspace_id")
        .eq("status", "active")
        .or(`member_user_id.eq.${userId},member_email.ilike.${normalizedEmail}`);
      memberWorkspaceIds = (memberships || [])
        .map((row) => String(row.workspace_id || "").trim())
        .filter(Boolean);
      memberOwnerIds = (memberships || [])
        .map((row) => String(row.agency_owner_id || "").trim())
        .filter(Boolean);
    }
  }

  const prospectRows: Array<Record<string, unknown>> = [];
  const buildProspectQuery = (from: number, to: number, exactCount = false) => {
    let query = db
      .from("cell_prospects")
      .select("*", exactCount ? { count: "exact" } : {})
      .eq("owner_id", effectiveOwnerId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to);

    if (filterByWorkspace) {
      query = query.eq("workspace_id", workspaceId);
    } else if (memberWorkspaceIds.length > 0 && memberOwnerIds.length > 0) {
      query = query
        .in("workspace_id", memberWorkspaceIds)
        .in("owner_id", memberOwnerIds);
    }
    return query;
  };

  const first = await buildProspectQuery(0, PAGE_SIZE - 1, true);
  if (first.error) {
    return NextResponse.json(
      { ok: false, error: first.error.message },
      { status: 500 }
    );
  }
  prospectRows.push(...((first.data || []) as Array<Record<string, unknown>>));

  const exactCount = Math.min(
    first.count || prospectRows.length,
    MAX_PAGINATED_ROWS
  );
  if (exactCount > PAGE_SIZE) {
    const offsets: number[] = [];
    for (let from = PAGE_SIZE; from < exactCount; from += PAGE_SIZE) {
      offsets.push(from);
    }
    for (let i = 0; i < offsets.length; i += 6) {
      const batchOffsets = offsets.slice(i, i + 6);
      const pages = await Promise.all(
        batchOffsets.map((from) =>
          buildProspectQuery(
            from,
            Math.min(from + PAGE_SIZE - 1, exactCount - 1)
          )
        )
      );
      for (const page of pages) {
        if (page.error) {
          return NextResponse.json(
            { ok: false, error: page.error.message },
            { status: 500 }
          );
        }
        prospectRows.push(
          ...((page.data || []) as Array<Record<string, unknown>>)
        );
      }
    }
  }

  if (prospectRows.length === 0) {
    return NextResponse.json({ ok: true, prospects: [] });
  }

  if (lightMode) {
    const lightProspects = prospectRows.map((row) =>
      mapDbRowToUiProspect(row, [], [])
    );
    return NextResponse.json({ ok: true, prospects: lightProspects });
  }

  async function fetchAllChildRows(tableName: string) {
    const collected: Array<Record<string, unknown>> = [];
    let offset = 0;
    while (collected.length < MAX_PAGINATED_ROWS) {
      let q = db!
        .from(tableName)
        .select("*")
        .eq("owner_id", effectiveOwnerId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);

      if (filterByWorkspace) {
        q = q.eq("workspace_id", workspaceId);
      }

      const { data } = await q;
      const batch = (data || []) as Array<Record<string, unknown>>;
      collected.push(...batch);
      if (batch.length < PAGE_SIZE) break;
      offset += PAGE_SIZE;
    }
    return collected;
  }

  const [noteRows, fileRows] = await Promise.all([
    fetchAllChildRows("cell_prospect_notes"),
    fetchAllChildRows("cell_prospect_files"),
  ]);

  const refreshedFiles = await refreshSignedUrlsInParallel(db, fileRows);

  const notesByProspect = new Map<string, Array<Record<string, unknown>>>();
  for (const n of noteRows) {
    const pid = String(n.prospect_id);
    const list = notesByProspect.get(pid) || [];
    list.push(n);
    notesByProspect.set(pid, list);
  }

  const filesByProspect = new Map<string, Array<Record<string, unknown>>>();
  for (const f of refreshedFiles) {
    const pid = String(f.prospect_id);
    const list = filesByProspect.get(pid) || [];
    list.push(f);
    filesByProspect.set(pid, list);
  }

  const prospects = prospectRows.map((row) =>
    mapDbRowToUiProspect(
      row,
      notesByProspect.get(String(row.id)) || [],
      filesByProspect.get(String(row.id)) || []
    )
  );

  return NextResponse.json({ ok: true, prospects });
}

// ----------------------------------------------------------------------------
// POST /api/prospects
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const workspaceId = String(body.workspaceId || "").trim();

  if (!(await verifyWorkspaceOwnership(db, workspaceId, userId))) {
    return NextResponse.json(
      { ok: false, error: "Valid workspaceId owned by user is required." },
      { status: 400 }
    );
  }

  if (body.action === "add_note") {
    const prospectId = String(body.prospectId || "").trim();
    const noteText = String(body.text || body.body || "").trim();
    if (!isUuid(prospectId) || !noteText) {
      return NextResponse.json(
        { ok: false, error: "Valid UUID prospectId and note text required." },
        { status: 400 }
      );
    }

    const { data: insertedNote, error: noteErr } = await db
      .from("cell_prospect_notes")
      .insert({
        workspace_id: workspaceId,
        prospect_id: prospectId,
        owner_id: userId,
        author: String(body.author || "Arnold"),
        channel: String(body.channel || "Note"),
        body: noteText,
        pinned: Boolean(body.pinned),
      })
      .select("*")
      .single();

    if (noteErr) {
      return NextResponse.json(
        { ok: false, error: noteErr.message },
        { status: 500 }
      );
    }

    const parentPatch: Record<string, unknown> = { notes: noteText };
    if (Array.isArray(body.touchpoints)) {
      parentPatch.touchpoints = body.touchpoints;
    }

    await db
      .from("cell_prospects")
      .update(parentPatch)
      .eq("id", prospectId)
      .eq("owner_id", userId);

    return NextResponse.json({ ok: true, note: insertedNote });
  }

  const incomingList: Array<Record<string, unknown>> = Array.isArray(
    body.prospects
  )
    ? body.prospects
    : body.prospect
      ? [body.prospect]
      : [body];

  if (incomingList.length === 0) {
    return NextResponse.json(
      { ok: false, error: "No prospect records provided." },
      { status: 400 }
    );
  }

  const rowsToUpsert = incomingList.map((item, idx) => {
    const rawPhone = String(item.phone || "");
    const lineTypeRaw = String(item.lineType || item.line_type || "unverified");
    const lineType = ALLOWED_LINE_TYPES.has(lineTypeRaw)
      ? lineTypeRaw
      : "unverified";
    const socialsObj = parseSocialText(
      item.socials,
      item.rawSocialsText ? String(item.rawSocialsText) : ""
    );
    const rawClientRef = item.clientRefId || item.client_ref_id || item.id;
    const clientRefId =
      rawClientRef && !isUuid(String(rawClientRef))
        ? String(rawClientRef)
        : `ref-${Date.now()}-${idx}`;

    return {
      ...(item.id && isUuid(String(item.id)) ? { id: String(item.id) } : {}),
      workspace_id: workspaceId,
      owner_id: userId,
      client_ref_id: clientRefId,
      name: String(item.name || "(no name)").trim(),
      company: String(item.company || "Local Business").trim(),
      phone: rawPhone,
      phone_e164: normalizeE164(rawPhone),
      line_type: lineType,
      sms_eligible: Boolean(item.smsEligible ?? item.sms_eligible ?? false),
      carrier: String(item.carrier || ""),
      phone_validated_at:
        item.validatedAt || item.phone_validated_at || null,
      email: String(item.email || "").trim(),
      website: String(item.website || "").trim(),
      address: String(item.address || "").trim(),
      street: item.street ? String(item.street).trim() : null,
      rating: String(item.rating || "4.8"),
      review_count: Number(item.reviewCount ?? item.review_count ?? 24),
      opening_hours:
        Array.isArray(item.openingHours) && item.openingHours.length > 0
          ? item.openingHours
          : DEFAULT_OPENING_HOURS,
      raw_socials_text: item.rawSocialsText
        ? String(item.rawSocialsText)
        : null,
      socials: {
        instagram: socialsObj.instagram || "",
        facebook: socialsObj.facebook || "",
        tiktok: socialsObj.tiktok || "",
        whatsapp: socialsObj.whatsapp || "",
        linkedin: socialsObj.linkedin || "",
        x: socialsObj.x || "",
        youtube: socialsObj.youtube || "",
      },
      status: String(item.status || "New"),
      campaign: String(item.campaign || "Not added"),
      list_name: String(item.listName || item.list_name || "Main List"),
      channel_lists: Array.isArray(item.channelLists) ? item.channelLists : [],
      next_step: String(item.nextStep || item.next_step || "Initial outreach"),
      lead_score: Number(item.leadScore ?? item.lead_score ?? 78),
      rep_owner: String(item.owner || item.rep_owner || "Arnold"),
      last_call_at: String(item.lastCallAt || item.last_call_at || "-"),
      last_call_outcome: String(
        item.lastCallOutcome || item.last_call_outcome || "No dials yet"
      ),
      last_channel_touched: item.lastChannelTouched
        ? String(item.lastChannelTouched)
        : null,
      dials: Number(item.dials ?? 0),
      notes: String(item.notes || ""),
      tags: Array.isArray(item.tags) ? item.tags : [],
      touchpoints: Array.isArray(item.touchpoints) ? item.touchpoints : [],
    };
  });

  const savedAll: Array<Record<string, unknown>> = [];
  for (const batch of chunkArray(rowsToUpsert, UPSERT_CHUNK_SIZE)) {
    const { data: savedRows, error: upsertErr } = await db
      .from("cell_prospects")
      .upsert(batch, { onConflict: "workspace_id,client_ref_id" })
      .select("*");

    if (upsertErr) {
      return NextResponse.json(
        { ok: false, error: upsertErr.message },
        { status: 500 }
      );
    }
    if (savedRows) {
      savedAll.push(...savedRows);
    }
  }

  const mapped = savedAll.map((r) => mapDbRowToUiProspect(r));
  return NextResponse.json({
    ok: true,
    count: mapped.length,
    prospects: mapped,
  });
}

// ----------------------------------------------------------------------------
// PATCH /api/prospects
// ----------------------------------------------------------------------------
export async function PATCH(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));

  if (Array.isArray(body.updates)) {
    let updatedCount = 0;
    const rawItems = body.updates as Array<Record<string, unknown>>;

    for (const chunk of chunkArray(rawItems, PATCH_PARALLEL_CHUNK_SIZE)) {
      const results = await Promise.all(
        chunk.map(async (u) => {
          const pid = String(u.id || "").trim();
          if (!pid) return false;
          const patch = buildDbPatchFromInput(u);
          if (Object.keys(patch).length === 0) return false;

          const updateQuery = db
            .from("cell_prospects")
            .update(patch)
            .eq("owner_id", userId);

          const { error: uErr } = isUuid(pid)
            ? await updateQuery.eq("id", pid)
            : await updateQuery.eq("client_ref_id", pid);

          return !uErr;
        })
      );
      updatedCount += results.filter(Boolean).length;
    }

    return NextResponse.json({ ok: true, updatedCount });
  }

  const id = String(body.id || body.prospectId || "").trim();
  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Prospect id is required." },
      { status: 400 }
    );
  }

  const patch = buildDbPatchFromInput(body as Record<string, unknown>);

  const baseQuery = db
    .from("cell_prospects")
    .update(patch)
    .eq("owner_id", userId);

  const { data: updated, error: updateErr } = await (
    isUuid(id)
      ? baseQuery.eq("id", id)
      : baseQuery.eq("client_ref_id", id)
  )
    .select("*")
    .single();

  if (updateErr) {
    return NextResponse.json(
      { ok: false, error: updateErr.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    prospect: mapDbRowToUiProspect(updated),
  });
}

// ----------------------------------------------------------------------------
// DELETE /api/prospects
// ----------------------------------------------------------------------------
export async function DELETE(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));

  const rawTokens = Array.from(
    new Set(
      [
        ...req.nextUrl.searchParams
          .getAll("ids")
          .flatMap((s) => s.split(",")),
        ...req.nextUrl.searchParams.getAll("id"),
        ...(Array.isArray(body.ids) ? body.ids.map(String) : []),
        ...(Array.isArray(body.clientRefIds)
          ? body.clientRefIds.map(String)
          : []),
        ...(body.id ? [String(body.id)] : []),
      ]
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  const deleteAllWorkspaceId =
    body.deleteAllInWorkspace === true && isUuid(String(body.workspaceId || ""))
      ? String(body.workspaceId)
      : "";

  if (rawTokens.length === 0 && !deleteAllWorkspaceId) {
    return NextResponse.json(
      { ok: false, error: "At least one prospect id is required." },
      { status: 400 }
    );
  }

  const resolvedUuidSet = new Set<string>();

  if (deleteAllWorkspaceId) {
    let from = 0;
    while (from < MAX_PAGINATED_ROWS) {
      const { data: wsRows, error: wsErr } = await db
        .from("cell_prospects")
        .select("id")
        .eq("owner_id", userId)
        .eq("workspace_id", deleteAllWorkspaceId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (wsErr) {
        return NextResponse.json(
          { ok: false, error: wsErr.message },
          { status: 500 }
        );
      }
      const batch = wsRows || [];
      for (const r of batch) {
        if (r.id) resolvedUuidSet.add(String(r.id));
      }
      if (batch.length < PAGE_SIZE) break;
      from += PAGE_SIZE;
    }
  } else {
    const uuidInputs = rawTokens.filter(isUuid);
    const refInputs = rawTokens.filter((t) => !isUuid(t));

    for (const chunk of chunkArray(uuidInputs, DELETE_CHUNK_SIZE)) {
      const { data: foundById, error: idErr } = await db
        .from("cell_prospects")
        .select("id")
        .eq("owner_id", userId)
        .in("id", chunk);

      if (idErr) {
        return NextResponse.json(
          { ok: false, error: idErr.message },
          { status: 500 }
        );
      }
      for (const r of foundById || []) {
        if (r.id) resolvedUuidSet.add(String(r.id));
      }
    }

    for (const chunk of chunkArray(refInputs, DELETE_CHUNK_SIZE)) {
      const { data: foundByRef, error: refErr } = await db
        .from("cell_prospects")
        .select("id")
        .eq("owner_id", userId)
        .in("client_ref_id", chunk);

      if (refErr) {
        return NextResponse.json(
          { ok: false, error: refErr.message },
          { status: 500 }
        );
      }
      for (const r of foundByRef || []) {
        if (r.id) resolvedUuidSet.add(String(r.id));
      }
    }
  }

  const targetUuids = Array.from(resolvedUuidSet);
  if (targetUuids.length === 0) {
    return NextResponse.json({
      ok: true,
      deletedCount: 0,
      deletedIds: [],
    });
  }

  for (const chunk of chunkArray(targetUuids, DELETE_CHUNK_SIZE)) {
    const { data: attachedFiles } = await db
      .from("cell_prospect_files")
      .select("storage_path")
      .eq("owner_id", userId)
      .in("prospect_id", chunk);

    const storagePaths = (attachedFiles || [])
      .map((f) => String(f.storage_path || ""))
      .filter(Boolean);

    if (storagePaths.length > 0) {
      await db.storage.from("lead-files").remove(storagePaths);
    }

    await db
      .from("cell_prospect_files")
      .delete()
      .eq("owner_id", userId)
      .in("prospect_id", chunk);

    await db
      .from("cell_prospect_notes")
      .delete()
      .eq("owner_id", userId)
      .in("prospect_id", chunk);

    await db
      .from("cell_call_logs")
      .update({ prospect_id: null })
      .eq("owner_id", userId)
      .in("prospect_id", chunk);

    const { error: delErr } = await db
      .from("cell_prospects")
      .delete()
      .eq("owner_id", userId)
      .in("id", chunk);

    if (delErr) {
      return NextResponse.json(
        { ok: false, error: delErr.message },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    deletedCount: targetUuids.length,
    deletedIds: targetUuids,
  });
}