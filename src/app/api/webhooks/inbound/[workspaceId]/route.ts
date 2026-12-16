import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Webhook-Secret",
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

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

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function parseAnyWebhookBody(
  req: NextRequest
): Promise<Record<string, unknown>> {
  const contentType = req.headers.get("content-type") || "";

  if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    const form = await req.formData().catch(() => null);
    const out: Record<string, unknown> = {};
    if (form) {
      form.forEach((val, key) => {
        if (typeof val === "string") out[key] = val;
      });
    }
    return out;
  }

  const json = await req.json().catch(() => ({}));
  return json && typeof json === "object"
    ? (json as Record<string, unknown>)
    : {};
}

function normalizeInboundLead(raw: Record<string, unknown>) {
  // Unwrap nested payloads fromWebflow/Zapier/Typeform/Facebook Lead Ads
  const data =
    (raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : null) ||
    (raw.payload && typeof raw.payload === "object"
      ? (raw.payload as Record<string, unknown>)
      : null) ||
    raw;

  // Handle Facebook Lead Ads field_data array if present
  const fbFields: Record<string, string> = {};
  if (Array.isArray(data.field_data)) {
    for (const entry of data.field_data) {
      if (entry && typeof entry === "object") {
        const e = entry as { name?: string; values?: unknown[] };
        if (e.name && Array.isArray(e.values) && e.values[0]) {
          fbFields[e.name.toLowerCase()] = String(e.values[0]);
        }
      }
    }
  }

  const pick = (...keys: string[]): string => {
    for (const k of keys) {
      const direct = data[k] ?? raw[k] ?? fbFields[k.toLowerCase()];
      if (direct !== undefined && direct !== null && String(direct).trim()) {
        return String(direct).trim();
      }
    }
    return "";
  };

  const firstName = pick("first_name", "firstName", "fname");
  const lastName = pick("last_name", "lastName", "lname");
  const fullName =
    pick("name", "full_name", "fullName", "lead_name", "contact_name") ||
    [firstName, lastName].filter(Boolean).join(" ") ||
    "Inbound Inquiry";

  const rawPhone = pick(
    "phone",
    "phone_number",
    "phoneNumber",
    "mobile",
    "cell",
    "tel"
  );
  const email = pick("email", "email_address", "emailAddress");
  const company =
    pick("company", "business", "business_name", "companyName", "organization") ||
    "Inbound Form Lead";
  const source =
    pick("source", "utm_source", "platform", "form_name", "ad_name") ||
    (Array.isArray(data.field_data) ? "Facebook Lead Ad" : "Website Webhook");
  const inquirySummary =
    pick(
      "inquiry",
      "message",
      "notes",
      "comments",
      "service_needed",
      "question"
    ) || `Submitted ${source} inquiry`;

  return {
    leadName: fullName,
    rawPhone,
    phoneE164: normalizeE164(rawPhone),
    email,
    company,
    source,
    inquirySummary,
  };
}

// ----------------------------------------------------------------------------
// OPTIONS — Allows direct browser form POSTs from Webflow / Framer / Landing Pages
// ----------------------------------------------------------------------------
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

// ----------------------------------------------------------------------------
// GET /api/webhooks/inbound/[workspaceId]
// Diagnostic & Meta/Zapier webhook verification handshake
// ----------------------------------------------------------------------------
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await context.params;

  // Support Facebook/Meta hub.challenge verification handshake automatically
  const hubChallenge = req.nextUrl.searchParams.get("hub.challenge");
  if (hubChallenge) {
    return new NextResponse(hubChallenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    {
      ok: true,
      webhook: `/api/webhooks/inbound/${workspaceId}`,
      status: "AI Zoe <15s Speed-to-Lead Receptor Online",
      vapiConfigured: Boolean(
        process.env.VAPI_API_KEY && process.env.VAPI_PHONE_NUMBER_ID
      ),
    },
    { headers: CORS_HEADERS }
  );
}

// ----------------------------------------------------------------------------
// POST /api/webhooks/inbound/[workspaceId]
// Catches live inbound lead -> stores as "Dialing Live" -> fires instant Vapi call
// ----------------------------------------------------------------------------
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await context.params;
  const rawPayload = await parseAnyWebhookBody(req);
  const normalized = normalizeInboundLead(rawPayload);

  if (!normalized.phoneE164) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Inbound payload must include a valid 10+ digit phone number field (phone, phone_number, or mobile).",
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const db = getServiceSupabase();
  if (!db) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "SUPABASE_SERVICE_ROLE_KEY is required on the server to process inbound webhooks.",
      },
      { status: 500, headers: CORS_HEADERS }
    );
  }

  // 1. Resolve target Living Cell (by UUID or slug fallback)
  let cellQuery = db
    .from("living_cells")
    .select("id, owner_id, name, industry, status, nucleus, zoe_config");

  if (isUuid(workspaceId)) {
    cellQuery = cellQuery.eq("id", workspaceId);
  } else {
    cellQuery = cellQuery.eq("slug", workspaceId);
  }

  const { data: cell, error: cellErr } = await cellQuery.maybeSingle();
  if (cellErr || !cell) {
    return NextResponse.json(
      { ok: false, error: `Living Cell "${workspaceId}" not found.` },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const resolvedWorkspaceId = String(cell.id);
  const ownerId = String(cell.owner_id);
  const nucleus = (cell.nucleus as Record<string, unknown> | null) || {};
  const zoeConfig = (cell.zoe_config as Record<string, unknown> | null) || {};

  // 2. Check Usage Wallet balance ($0.24/min guard)
  const { data: wallet } = await db
    .from("cell_wallets")
    .select("balance_usd, per_minute_rate_usd")
    .eq("workspace_id", resolvedWorkspaceId)
    .maybeSingle();

  const currentBalance = Number(wallet?.balance_usd ?? 50);
  const minRate = Number(wallet?.per_minute_rate_usd ?? 0.24);
  const zoeEnabled = zoeConfig.enabled !== false && cell.status !== "paused";
  const hasFunds = currentBalance >= minRate;

  // 3. Upsert lead into cell_prospects so they appear immediately in Prospects & Blitz
  const displayPhone = formatUsDisplay(normalized.phoneE164);
  const { data: existingProspect } = await db
    .from("cell_prospects")
    .select("id")
    .eq("workspace_id", resolvedWorkspaceId)
    .eq("phone_e164", normalized.phoneE164)
    .maybeSingle();

  let prospectId: string | null = existingProspect?.id
    ? String(existingProspect.id)
    : null;

  if (prospectId) {
    await db
      .from("cell_prospects")
      .update({
        status: "Contacted",
        last_call_at: "Just now",
        last_call_outcome: zoeEnabled
          ? "AI Zoe Dialing Live"
          : "Inbound Queued",
        notes: `[${normalized.source}] ${normalized.inquirySummary}`,
      })
      .eq("id", prospectId);
  } else {
    const { data: insertedProspect } = await db
      .from("cell_prospects")
      .insert({
        workspace_id: resolvedWorkspaceId,
        owner_id: ownerId,
        client_ref_id: `zoe-in-${Date.now()}`,
        name: normalized.leadName,
        company: normalized.company,
        phone: displayPhone,
        phone_e164: normalized.phoneE164,
        line_type: "mobile",
        sms_eligible: true,
        email: normalized.email,
        status: "New",
        campaign: "AI Zoe Speed-to-Lead",
        list_name: "Inbound Speed-to-Lead",
        next_step: "AI Zoe Qualification & Booking",
        last_call_at: "Just now",
        last_call_outcome: zoeEnabled
          ? "AI Zoe Dialing Live"
          : "Inbound Queued",
        notes: `[${normalized.source}] ${normalized.inquirySummary}`,
        tags: ["Inbound", normalized.source.slice(0, 24)],
      })
      .select("id")
      .single();

    prospectId = insertedProspect?.id ? String(insertedProspect.id) : null;
  }

  // 4. Insert into cell_zoe_leads with truthful initial status ("Dialing Live" or "Queued")
  const vapiApiKey = (process.env.VAPI_API_KEY || "").trim();
  const vapiPhoneNumberId = (process.env.VAPI_PHONE_NUMBER_ID || "").trim();
  const canDispatchLiveVapi = Boolean(
    zoeEnabled && hasFunds && vapiApiKey && vapiPhoneNumberId
  );

  const initialZoeStatus = !zoeEnabled || !hasFunds
    ? "Queued"
    : "Dialing Live";

  const { data: zoeRow, error: zoeInsertErr } = await db
    .from("cell_zoe_leads")
    .insert({
      workspace_id: resolvedWorkspaceId,
      prospect_id: prospectId,
      owner_id: ownerId,
      source: normalized.source,
      lead_name: normalized.leadName,
      phone: displayPhone,
      email: normalized.email,
      company: normalized.company,
      inquiry_summary: normalized.inquirySummary,
      status: initialZoeStatus,
      ring_seconds: Number(zoeConfig.ringTargetSeconds ?? 11),
      raw_payload: rawPayload,
    })
    .select("*")
    .single();

  if (zoeInsertErr || !zoeRow) {
    return NextResponse.json(
      {
        ok: false,
        error: zoeInsertErr?.message || "Failed to record inbound Zoe lead.",
      },
      { status: 500, headers: CORS_HEADERS }
    );
  }

  // 5. Dispatch immediate (<15s) Vapi Voice AI Call injected with Cell's Offer Nucleus
  let vapiCallId: string | null = null;
  let dispatchMode: "vapi_live" | "queued_no_vapi_keys" | "paused_or_low_wallet" =
    !zoeEnabled || !hasFunds
      ? "paused_or_low_wallet"
      : "queued_no_vapi_keys";

  if (canDispatchLiveVapi) {
    const proto = req.headers.get("x-forwarded-proto") || "https";
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const baseAppUrl =
      (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "") ||
      (host ? `${proto}://${host}` : "https://voicel.xyz");

    const businessName = String(
      nucleus.businessName || cell.name || "our team"
    );
    const coreOffer = String(
      nucleus.coreOffer ||
        nucleus.valueProp ||
        nucleus.offerName ||
        "a priority consultation"
    );
    const bookingLink = String(
      nucleus.bookingLink || nucleus.bookingUrl || "https://cal.com/voicel/15min"
    );
    const proofPoint = String(
      nucleus.proofPoint || "top-rated client outcomes"
    );
    const firstName = normalized.leadName.split(/\s+/)[0] || "there";
    const questions = Array.isArray(zoeConfig.qualifyingQuestions)
      ? (zoeConfig.qualifyingQuestions as string[]).join("\n- ")
      : "Ask what timeline they are aiming for and whether morning or afternoon works better for a 15-minute slot.";

    const firstMessage = `Hi ${firstName}! This is Zoe calling from ${businessName} — you just submitted an inquiry through ${normalized.source} a few seconds ago. Did I catch you at an okay moment?`;

    const systemPrompt = `You are Zoe, a warm, sharp, natural-sounding speed-to-lead executive assistant calling on behalf of ${businessName} (${cell.industry || "Growth Operations"}).
The lead (${normalized.leadName}, phone ${normalized.phoneE164}) submitted an inquiry seconds ago via ${normalized.source}: "${normalized.inquirySummary}".

OFFER NUCLEUS:
- Core Offer: ${coreOffer}
- Proof Point: ${proofPoint}
- Calendar Booking URL: ${bookingLink}

YOUR GOAL:
1. Keep responses concise (1-2 natural spoken sentences at a time, never robotic).
2. Ask these qualifying questions naturally over the conversation:
- ${questions}
3. Propose two concrete day/time options to lock in their 15-minute appointment and confirm you are texting them the calendar confirmation link (${bookingLink}).
4. If they ask not to be called or want a callback later, respect it politely and wrap up.`;

    const vapiPayload: Record<string, unknown> = {
      phoneNumberId: vapiPhoneNumberId,
      customer: {
        number: normalized.phoneE164,
        name: normalized.leadName,
      },
      metadata: {
        zoeLeadId: String(zoeRow.id),
        workspaceId: resolvedWorkspaceId,
        prospectId: prospectId || "",
        ownerId,
        bookingLink,
        businessName,
      },
      ...(process.env.VAPI_ASSISTANT_ID
        ? {
            assistantId: process.env.VAPI_ASSISTANT_ID,
            assistantOverrides: {
              firstMessage,
              serverUrl: `${baseAppUrl}/api/webhooks/vapi`,
            },
          }
        : {
            assistant: {
              name: `Zoe - ${businessName}`.slice(0, 40),
              firstMessage,
              serverUrl: `${baseAppUrl}/api/webhooks/vapi`,
              model: {
                provider: "openai",
                model: "gpt-4o-mini",
                temperature: 0.6,
                messages: [{ role: "system", content: systemPrompt }],
              },
              voice: {
                provider: "11labs",
                voiceId: process.env.VAPI_VOICE_ID || "21m00Tcm4TlvDq8ikWAM",
              },
              endCallFunctionEnabled: true,
              recordingEnabled: true,
            },
          }),
    };

    try {
      const vapiRes = await fetch("https://api.vapi.ai/call/phone", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${vapiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(vapiPayload),
      });

      const vapiData = await vapiRes.json().catch(() => ({}));
      if (vapiRes.ok && vapiData.id) {
        vapiCallId = String(vapiData.id);
        dispatchMode = "vapi_live";

        await db
          .from("cell_zoe_leads")
          .update({
            vapi_call_id: vapiCallId,
            status: "Dialing Live",
          })
          .eq("id", zoeRow.id);
      } else {
        await db
          .from("cell_zoe_leads")
          .update({
            status: "Queued",
            transcript: `Vapi dispatch warning: ${
              vapiData.message || `HTTP ${vapiRes.status}`
            }`,
          })
          .eq("id", zoeRow.id);
      }
    } catch (err) {
      await db
        .from("cell_zoe_leads")
        .update({
          status: "Queued",
          transcript:
            err instanceof Error ? err.message : "Vapi network error",
        })
        .eq("id", zoeRow.id);
    }
  }

  return NextResponse.json(
    {
      ok: true,
      mode: dispatchMode,
      workspaceId: resolvedWorkspaceId,
      zoeLeadId: zoeRow.id,
      prospectId,
      vapiCallId,
      status: initialZoeStatus,
    },
    { status: 200, headers: CORS_HEADERS }
  );
}