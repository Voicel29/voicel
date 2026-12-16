import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const STOP_KEYWORDS = new Set([
  "STOP",
  "STOPALL",
  "UNSUBSCRIBE",
  "CANCEL",
  "END",
  "QUIT",
]);

const START_KEYWORDS = new Set(["START", "YES", "UNSTOP"]);

function normalizeE164(raw: string): string | null {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
}

function formatUsDisplay(e164: string): string {
  const digits = (e164 || "").replace(/\D/g, "");
  const ten =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length === 10) {
    return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
  }
  return e164;
}

function emptyTwimlResponse(): NextResponse {
  return new NextResponse(
    `<?xml version="1.0" encoding="UTF-8"?>\n<Response></Response>`,
    {
      status: 200,
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
        "Cache-Control": "no-store",
      },
    }
  );
}

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function verifyTwilioSignature(params: {
  authToken: string;
  signatureHeader: string | null;
  fullUrl: string;
  formEntries: Record<string, string>;
}): boolean {
  const { authToken, signatureHeader, fullUrl, formEntries } = params;
  if (!authToken || !signatureHeader) return true;

  const sortedKeys = Object.keys(formEntries).sort();
  let payload = fullUrl;
  for (const key of sortedKeys) {
    payload += key + (formEntries[key] ?? "");
  }

  const expected = crypto
    .createHmac("sha1", authToken)
    .update(Buffer.from(payload, "utf-8"))
    .digest("base64");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signatureHeader),
      Buffer.from(expected)
    );
  } catch {
    return false;
  }
}

async function parseIncomingParams(
  req: NextRequest
): Promise<Record<string, string>> {
  const contentType = req.headers.get("content-type") || "";
  const out: Record<string, string> = {};

  if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    const form = await req.formData().catch(() => null);
    if (form) {
      form.forEach((value, key) => {
        if (typeof value === "string") out[key] = value;
      });
    }
    return out;
  }

  const json = await req.json().catch(() => null);
  if (json && typeof json === "object") {
    for (const [k, v] of Object.entries(json)) {
      if (v !== undefined && v !== null) out[k] = String(v);
    }
  }
  return out;
}

// ----------------------------------------------------------------------------
// GET /api/webhooks/twilio/sms — Diagnostic health check
// ----------------------------------------------------------------------------
export async function GET() {
  return NextResponse.json({
    ok: true,
    webhook: "/api/webhooks/twilio/sms",
    features: ["inbound_reply_sync", "stop_opt_out_guard", "delivery_status"],
  });
}

// ----------------------------------------------------------------------------
// POST /api/webhooks/twilio/sms
// Handles:
//   1) ?event=status -> Outbound SMS delivery callback
//   2) Default       -> Inbound SMS reply from a prospect + STOP/START handling
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const eventType = req.nextUrl.searchParams.get("event") || "";
  const params = await parseIncomingParams(req);

  const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const sigHeader = req.headers.get("x-twilio-signature");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");

  if (
    authToken &&
    sigHeader &&
    host &&
    !host.includes("localhost") &&
    process.env.TWILIO_STRICT_SIGNATURE === "true"
  ) {
    const fullUrl = `${proto}://${host}${req.nextUrl.pathname}${req.nextUrl.search}`;
    const valid = verifyTwilioSignature({
      authToken,
      signatureHeader: sigHeader,
      fullUrl,
      formEntries: params,
    });
    if (!valid) {
      return new NextResponse("Invalid Twilio signature", { status: 403 });
    }
  }

  // Branch 1: Outbound delivery status callback (?event=status)
  if (eventType === "status" || (!params.Body && params.MessageStatus)) {
    return NextResponse.json({
      ok: true,
      sid: params.MessageSid || null,
      status: params.MessageStatus || "received",
    });
  }

  // Branch 2: Inbound SMS reply from prospect
  const fromE164 = normalizeE164(params.From || "");
  const toE164 = normalizeE164(params.To || "");
  const rawBody = String(params.Body || "").trim();
  const normalizedKeyword = rawBody.toUpperCase().replace(/[^A-Z]/g, "");

  const db = getServiceSupabase();
  if (!db || !fromE164 || !rawBody) {
    return emptyTwimlResponse();
  }

  const isOptOut =
    STOP_KEYWORDS.has(normalizedKeyword) ||
    String(params.OptOutType || "").toUpperCase() === "STOP";
  const isOptIn =
    START_KEYWORDS.has(normalizedKeyword) ||
    String(params.OptOutType || "").toUpperCase() === "START";

  // 1. Identify target Living Cell workspace via rented pool line (`To`)
  let workspaceId: string | null = null;
  let ownerId: string | null = null;

  if (toE164) {
    const { data: poolLine } = await db
      .from("cell_pool_numbers")
      .select("workspace_id, owner_id")
      .eq("phone_number", toE164)
      .maybeSingle();

    if (poolLine) {
      workspaceId = String(poolLine.workspace_id);
      ownerId = String(poolLine.owner_id);
    }
  }

  // 2. Locate matching prospect by E.164 phone
  let prospectQuery = db
    .from("cell_prospects")
    .select("id, workspace_id, owner_id, name, status")
    .eq("phone_e164", fromE164)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (workspaceId) {
    prospectQuery = prospectQuery.eq("workspace_id", workspaceId);
  }

  const { data: matchedRows } = await prospectQuery;
  let prospect = matchedRows?.[0] || null;

  if (prospect) {
    workspaceId = String(prospect.workspace_id);
    ownerId = String(prospect.owner_id);
  } else if (workspaceId && ownerId) {
    // Auto-create an inbound SMS prospect card if an unknown mobile texts a rented Cell line
    const { data: createdLead } = await db
      .from("cell_prospects")
      .insert({
        workspace_id: workspaceId,
        owner_id: ownerId,
        client_ref_id: `inbound-sms-${Date.now()}`,
        name: `Inbound SMS ${formatUsDisplay(fromE164)}`,
        company: "Inbound SMS Inquiry",
        phone: formatUsDisplay(fromE164),
        phone_e164: fromE164,
        line_type: "mobile",
        sms_eligible: !isOptOut,
        status: isOptOut ? "Do not call" : "Connected",
        list_name: "Inbound SMS",
        next_step: isOptOut ? "Opted out via STOP" : "Reply to inbound text",
        last_call_at: "Today",
        last_call_outcome: isOptOut ? "SMS STOP Opt-Out" : "SMS Reply Received",
        notes: rawBody,
      })
      .select("id, workspace_id, owner_id, name, status")
      .single();

    prospect = createdLead || null;
  }

  // 3. Update existing prospect status + append reply to Lead Card noteHistory
  if (prospect && workspaceId && ownerId) {
    const nextStatus = isOptOut
      ? "Do not call"
      : isOptIn
        ? "Connected"
        : prospect.status === "Do not call"
          ? "Do not call"
          : "Connected";

    const outcomeLabel = isOptOut
      ? "SMS STOP Opt-Out"
      : isOptIn
        ? "SMS Re-Subscribed"
        : "SMS Reply Received";

    await Promise.all([
      db
        .from("cell_prospects")
        .update({
          status: nextStatus,
          ...(isOptOut ? { sms_eligible: false } : {}),
          ...(isOptIn ? { sms_eligible: true } : {}),
          last_call_at: "Today",
          last_call_outcome: outcomeLabel,
          notes: `[Inbound SMS] ${rawBody}`,
        })
        .eq("id", prospect.id)
        .eq("owner_id", ownerId),
      db.from("cell_prospect_notes").insert({
        workspace_id: workspaceId,
        prospect_id: prospect.id,
        owner_id: ownerId,
        author: String(prospect.name || formatUsDisplay(fromE164)),
        channel: isOptOut ? "SMS OPT-OUT" : "SMS INBOUND",
        body: rawBody,
        pinned: !isOptOut,
      }),
    ]);
  }

  return emptyTwimlResponse();
}