import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function xmlEscape(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normalizeE164(raw: string): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

function twimlResponse(xmlBody: string): NextResponse {
  return new NextResponse(
    `<?xml version="1.0" encoding="UTF-8"?>\n<Response>${xmlBody}</Response>`,
    {
      status: 200,
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
        "Cache-Control": "no-store",
      },
    }
  );
}

function verifyTwilioSignature(params: {
  authToken: string;
  signatureHeader: string | null;
  fullUrl: string;
  formEntries: Record<string, string>;
}): boolean {
  const { authToken, signatureHeader, fullUrl, formEntries } = params;
  if (!authToken || !signatureHeader) return true; // Skip check in local dev without tunnel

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

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function parseFormParams(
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
      form.forEach((val, key) => {
        if (typeof val === "string") out[key] = val;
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
// GET /api/twilio/voice — Health check for Settings & Twilio Console test
// ----------------------------------------------------------------------------
export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/twilio/voice",
    recordingPolicy: "record-from-answer-dual",
    ready: Boolean(
      process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_FROM_NUMBER
    ),
  });
}

// ----------------------------------------------------------------------------
// POST /api/twilio/voice
// Handles:
//   1) ?event=recording  -> Twilio RecordingStatusCallback (saves MP3 URL to cell_call_logs)
//   2) ?event=status     -> Twilio Dial action / Call status completion
//   3) ?event=vmdrop     -> 1-click Voicemail Drop TwiML playback
//   4) Default           -> Outbound Browser WebRTC <Dial> OR Inbound <Client> ring
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const eventType = req.nextUrl.searchParams.get("event") || "";
  const formParams = await parseFormParams(req);

  // Optional Twilio signature check when running on public HTTPS production domain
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
    const reconstructedUrl = `${proto}://${host}${req.nextUrl.pathname}${req.nextUrl.search}`;
    const valid = verifyTwilioSignature({
      authToken,
      signatureHeader: sigHeader,
      fullUrl: reconstructedUrl,
      formEntries: formParams,
    });
    if (!valid) {
      return new NextResponse("Invalid Twilio signature", { status: 403 });
    }
  }

  const baseAppUrl =
    (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "") ||
    (host ? `${proto}://${host}` : "https://voicel.xyz");

  // --------------------------------------------------------------------------
  // BRANCH 1: RECORDING COMPLETED WEBHOOK (?event=recording)
  // --------------------------------------------------------------------------
  if (eventType === "recording") {
    const callSid = formParams.CallSid || formParams.ParentCallSid || "";
    const recordingUrl = formParams.RecordingUrl
      ? `${formParams.RecordingUrl}.mp3`
      : "";
    const durationSec = Number(formParams.RecordingDuration || 0);
    const workspaceId = req.nextUrl.searchParams.get("workspaceId") || "";
    const prospectId = req.nextUrl.searchParams.get("prospectId") || "";
    const toPhone = req.nextUrl.searchParams.get("to") || "";
    const fromPhone = req.nextUrl.searchParams.get("from") || "";
    const leadName = req.nextUrl.searchParams.get("leadName") || "";
    const company = req.nextUrl.searchParams.get("company") || "";

    const db = getServiceSupabase();
    if (db && recordingUrl) {
      // Try updating an existing call_log row matching twilio_call_sid first
      const { data: existingLog } = callSid
        ? await db
            .from("cell_call_logs")
            .select("id")
            .eq("twilio_call_sid", callSid)
            .maybeSingle()
        : { data: null };

      if (existingLog?.id) {
        await db
          .from("cell_call_logs")
          .update({
            recording_url: recordingUrl,
            ...(durationSec > 0 ? { duration_seconds: durationSec } : {}),
          })
          .eq("id", existingLog.id);
      } else if (isUuid(workspaceId)) {
        // Look up workspace owner_id so RLS stays 100% consistent
        const { data: cell } = await db
          .from("living_cells")
          .select("id, owner_id")
          .eq("id", workspaceId)
          .maybeSingle();

        if (cell?.owner_id) {
          await db.from("cell_call_logs").insert({
            workspace_id: workspaceId,
            prospect_id: isUuid(prospectId) ? prospectId : null,
            owner_id: cell.owner_id,
            twilio_call_sid: callSid || null,
            lead_name: leadName || toPhone || "Outbound Call",
            company: company || "Power Dialer",
            to_phone: toPhone,
            from_phone: fromPhone,
            direction: "outbound",
            outcome: "Answered",
            duration_seconds: durationSec,
            recording_url: recordingUrl,
          });
        }
      }
    }

    return NextResponse.json({ ok: true, recorded: Boolean(recordingUrl) });
  }

  // --------------------------------------------------------------------------
  // BRANCH 2: DIAL ACTION COMPLETION (?event=status)
  // --------------------------------------------------------------------------
  if (eventType === "status") {
    return twimlResponse("<Hangup/>");
  }

  // --------------------------------------------------------------------------
  // BRANCH 3: 1-CLICK VOICEMAIL DROP AUDIO PLAYBACK (?event=vmdrop)
  // --------------------------------------------------------------------------
  if (eventType === "vmdrop") {
    const audioUrl = req.nextUrl.searchParams.get("audioUrl") || "";
    const fallbackLine =
      req.nextUrl.searchParams.get("script") ||
      "Hey there, sorry I missed you. Give me a quick call or text back on this local number when you have thirty seconds. Talk soon.";

    if (audioUrl && /^https?:\/\//i.test(audioUrl)) {
      return twimlResponse(
        `<Play>${xmlEscape(audioUrl)}</Play><Hangup/>`
      );
    }
    return twimlResponse(
      `<Say voice="Polly.Matthew-Neural">${xmlEscape(fallbackLine)}</Say><Hangup/>`
    );
  }

  // --------------------------------------------------------------------------
  // BRANCH 4: OUTBOUND WEBRTC BROWSER SOFTPHONE CALL OR INBOUND CALLBACK
  // --------------------------------------------------------------------------
  const rawTo = formParams.To || formParams.to || "";
  const callerField = formParams.Caller || formParams.From || "";
  const requestedFrom =
    formParams.callerId ||
    formParams.fromNumber ||
    req.nextUrl.searchParams.get("from") ||
    "";
  const workspaceId =
    formParams.workspaceId ||
    req.nextUrl.searchParams.get("workspaceId") ||
    "";
  const prospectId =
    formParams.prospectId || req.nextUrl.searchParams.get("prospectId") || "";
  const leadName = formParams.leadName || "";
  const company = formParams.company || "";

  const isFromBrowserClient = callerField.startsWith("client:");

  // Case 4A: Rep clicked "Call" inside Browser WebRTC Softphone (/dialer or keypad)
  if (
    isFromBrowserClient ||
    (rawTo && !rawTo.startsWith("client:") && formParams.Direction !== "inbound")
  ) {
    const targetE164 = normalizeE164(rawTo);
    if (!targetE164) {
      return twimlResponse(
        `<Say voice="Polly.Joanna-Neural">Please enter a valid ten digit phone number to dial.</Say><Hangup/>`
      );
    }

    const outboundCallerId =
      normalizeE164(requestedFrom) ||
      normalizeE164(process.env.TWILIO_FROM_NUMBER || "") ||
      "+17028005963";

    const cbQuery = new URLSearchParams({
      event: "recording",
      to: targetE164,
      from: outboundCallerId,
      ...(workspaceId ? { workspaceId } : {}),
      ...(prospectId ? { prospectId } : {}),
      ...(leadName ? { leadName: leadName.slice(0, 80) } : {}),
      ...(company ? { company: company.slice(0, 80) } : {}),
    });

    const recordingCallbackUrl = `${baseAppUrl}/api/twilio/voice?${cbQuery.toString()}`;
    const actionUrl = `${baseAppUrl}/api/twilio/voice?event=status`;

    // Increment calls_today on rented cell pool number in Supabase if workspaceId is UUID
    const db = getServiceSupabase();
    if (db && isUuid(workspaceId)) {
      const { data: line } = await db
        .from("cell_pool_numbers")
        .select("id, calls_today")
        .eq("workspace_id", workspaceId)
        .eq("phone_number", outboundCallerId)
        .maybeSingle();

      if (line?.id) {
        await db
          .from("cell_pool_numbers")
          .update({ calls_today: Number(line.calls_today || 0) + 1 })
          .eq("id", line.id);
      }
    }

    return twimlResponse(
      `<Dial callerId="${xmlEscape(outboundCallerId)}" answerOnBridge="true" timeout="28" record="record-from-answer-dual" recordingStatusCallback="${xmlEscape(recordingCallbackUrl)}" recordingStatusCallbackEvent="completed" action="${xmlEscape(actionUrl)}"><Number>${xmlEscape(targetE164)}</Number></Dial>`
    );
  }

  // Case 4B: Inbound phone call to one of your rented local Twilio lines -> ring live browser headset!
  const targetClientIdentity =
    req.nextUrl.searchParams.get("identity") || "voicel_rep_arnold";

  // Look up which workspace owns this inbound Twilio number (if saved in cell_pool_numbers)
  let resolvedIdentity = targetClientIdentity;
  const inboundToE164 = normalizeE164(rawTo);
  const db = getServiceSupabase();
  if (db && inboundToE164) {
    const { data: poolMatch } = await db
      .from("cell_pool_numbers")
      .select("owner_id, workspace_id")
      .eq("phone_number", inboundToE164)
      .maybeSingle();

    if (poolMatch?.owner_id) {
      resolvedIdentity = `voicel_${String(poolMatch.owner_id).replace(
        /[^a-zA-Z0-9_]/g,
        ""
      )}`;
    }
  }

  return twimlResponse(
    `<Dial answerOnBridge="true" timeout="22" record="record-from-answer-dual"><Client>${xmlEscape(resolvedIdentity)}</Client></Dial><Say voice="Polly.Joanna-Neural">Thanks for calling back. We are assisting another client right now, please text this number or leave a brief message after the tone.</Say><Record maxLength="60" playBeep="true"/>`
  );
}