import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { escapeTelegramHtml, notifyUserTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

type ZoeDbStatus =
  | "Queued"
  | "Dialing Live"
  | "Booked"
  | "Qualified Callback"
  | "Voicemail + SMS Sent"
  | "Unanswered"
  | "Failed";

function getAppBaseUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://voicel.xyz"
  ).trim();
  return raw.replace(/\/+$/, "");
}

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

function getServiceSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getTwilioAuth() {
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  if (!accountSid || !authToken) return null;
  const basic = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  return { accountSid, authToken, basic };
}

function classifyZoeCallOutcome(params: {
  endedReason: string;
  durationSeconds: number;
  transcript: string;
  summary: string;
  smsSent: boolean;
}): {
  zoeStatus: ZoeDbStatus;
  prospectStatus: string;
  bookedSlot: string | null;
} {
  const reason = (params.endedReason || "").toLowerCase();
  const combined = `${params.summary}\n${params.transcript}`.toLowerCase();

  const missedReasons = [
    "no-answer",
    "customer-did-not-answer",
    "voicemail",
    "customer-busy",
    "twilio-failed-to-connect-call",
  ];
  const isMissed =
    missedReasons.some((r) => reason.includes(r)) ||
    params.durationSeconds < 12;

  if (reason.includes("error") || reason.includes("failed")) {
    return {
      zoeStatus: params.smsSent ? "Voicemail + SMS Sent" : "Failed",
      prospectStatus: "Contacted",
      bookedSlot: null,
    };
  }

  if (isMissed) {
    return {
      zoeStatus: params.smsSent ? "Voicemail + SMS Sent" : "Unanswered",
      prospectStatus: "Contacted",
      bookedSlot: null,
    };
  }

  const bookingSignals = [
    "booked",
    "scheduled",
    "locked in",
    "calendar",
    "appointment",
    "tomorrow at",
    "thursday at",
    "friday at",
    "monday at",
    "tuesday at",
    "wednesday at",
  ];
  const looksBooked = bookingSignals.some((kw) => combined.includes(kw));

  if (looksBooked) {
    const slotMatch = params.summary.match(
      /\b(tomorrow|monday|tuesday|wednesday|thursday|friday|saturday)[^.,\n]{0,28}/i
    );
    return {
      zoeStatus: "Booked",
      prospectStatus: "Connected",
      bookedSlot: slotMatch ? slotMatch[0].trim() : "Confirmed on Call",
    };
  }

  return {
    zoeStatus: "Qualified Callback",
    prospectStatus: "Call back",
    bookedSlot: null,
  };
}

async function sendTwilioFallbackSms(params: {
  db: SupabaseClient;
  workspaceId: string;
  ownerId: string;
  toE164: string;
  leadName: string;
  businessName: string;
  bookingLink: string;
}): Promise<boolean> {
  const twilio = getTwilioAuth();
  if (!twilio) return false;

  let fromE164 = normalizeE164(process.env.TWILIO_FROM_NUMBER || "");

  if (isUuid(params.workspaceId)) {
    const { data: poolLine } = await params.db
      .from("cell_pool_numbers")
      .select("phone_number")
      .eq("workspace_id", params.workspaceId)
      .eq("status", "healthy")
      .order("sms_today", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (poolLine?.phone_number) {
      fromE164 = normalizeE164(String(poolLine.phone_number)) || fromE164;
    }
  }

  if (!fromE164) return false;

  const firstName =
    params.leadName && params.leadName !== "Inbound Inquiry"
      ? params.leadName.split(/\s+/)[0]
      : "there";

  const smsBody = `Hi ${firstName}! Zoe here at ${params.businessName} — just tried calling right back about your inquiry. Grab any 15-min time that works best for you here: ${params.bookingLink} (or reply with a good time!)`;

  const formBody = new URLSearchParams({
    To: params.toE164,
    From: fromE164,
    Body: smsBody,
  });

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    twilio.accountSid
  )}/Messages.json`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${twilio.basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formBody.toString(),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ----------------------------------------------------------------------------
// GET /api/webhooks/vapi — Health check for Settings & Vapi Server URL verification
// ----------------------------------------------------------------------------
export async function GET() {
  return NextResponse.json({
    ok: true,
    webhook: "/api/webhooks/vapi",
    handles: ["status-update", "end-of-call-report"],
  });
}

// ----------------------------------------------------------------------------
// POST /api/webhooks/vapi
// Receives Vapi Server URL events (`status-update`, `end-of-call-report`)
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const expectedSecret = (process.env.VAPI_WEBHOOK_SECRET || "").trim();
  if (expectedSecret) {
    const headerSecret =
      req.headers.get("x-vapi-secret") ||
      req.nextUrl.searchParams.get("secret") ||
      "";
    if (headerSecret !== expectedSecret) {
      return NextResponse.json(
        { ok: false, error: "Invalid Vapi webhook secret." },
        { status: 401 }
      );
    }
  }

  const payload = await req.json().catch(() => ({}));
  const message =
    payload?.message && typeof payload.message === "object"
      ? (payload.message as Record<string, unknown>)
      : (payload as Record<string, unknown>);

  const eventType = String(message.type || "end-of-call-report");
  const callObj =
    (message.call && typeof message.call === "object"
      ? (message.call as Record<string, unknown>)
      : null) || {};

  const vapiCallId = String(callObj.id || message.callId || "").trim();
  const metadata =
    (callObj.metadata && typeof callObj.metadata === "object"
      ? (callObj.metadata as Record<string, unknown>)
      : null) ||
    (message.metadata && typeof message.metadata === "object"
      ? (message.metadata as Record<string, unknown>)
      : null) ||
    {};

  const zoeLeadId = String(metadata.zoeLeadId || "").trim();

  if (eventType !== "end-of-call-report" && eventType !== "status-update") {
    return NextResponse.json({ ok: true, ignoredEvent: eventType });
  }

  const db = getServiceSupabase();
  if (!db) {
    return NextResponse.json({
      ok: false,
      error: "SUPABASE_SERVICE_ROLE_KEY not configured.",
    });
  }

  let zoeRow: Record<string, unknown> | null = null;
  if (isUuid(zoeLeadId)) {
    const { data } = await db
      .from("cell_zoe_leads")
      .select("*")
      .eq("id", zoeLeadId)
      .maybeSingle();
    zoeRow = data;
  }
  if (!zoeRow && vapiCallId) {
    const { data } = await db
      .from("cell_zoe_leads")
      .select("*")
      .eq("vapi_call_id", vapiCallId)
      .maybeSingle();
    zoeRow = data;
  }

  if (!zoeRow) {
    return NextResponse.json({
      ok: true,
      unmatched: true,
      vapiCallId: vapiCallId || null,
    });
  }

  if (eventType === "status-update") {
    const statusStr = String(message.status || "").toLowerCase();
    if (statusStr === "ringing" || statusStr === "in-progress") {
      await db
        .from("cell_zoe_leads")
        .update({ status: "Dialing Live" })
        .eq("id", zoeRow.id);
    }
    return NextResponse.json({ ok: true, statusUpdated: statusStr });
  }

  // ==========================================================================
  // TERMINAL EVENT: end-of-call-report
  // ==========================================================================
  const workspaceId = String(zoeRow.workspace_id);
  const ownerId = String(zoeRow.owner_id);
  const prospectId = zoeRow.prospect_id ? String(zoeRow.prospect_id) : "";

  const artifact =
    (message.artifact && typeof message.artifact === "object"
      ? (message.artifact as Record<string, unknown>)
      : null) || {};
  const analysis =
    (message.analysis && typeof message.analysis === "object"
      ? (message.analysis as Record<string, unknown>)
      : null) || {};

  const transcript = String(
    message.transcript || artifact.transcript || ""
  ).trim();
  const summary = String(message.summary || analysis.summary || "").trim();
  const recordingUrl = String(
    message.recordingUrl ||
      artifact.recordingUrl ||
      artifact.stereoRecordingUrl ||
      ""
  ).trim();
  const endedReason = String(
    message.endedReason || callObj.endedReason || "completed"
  );

  let durationSeconds = Number(
    message.durationSeconds ??
      (typeof message.durationMinutes === "number"
        ? Math.round(message.durationMinutes * 60)
        : 0)
  );
  if (!durationSeconds && callObj.startedAt && callObj.endedAt) {
    const diffMs =
      new Date(String(callObj.endedAt)).getTime() -
      new Date(String(callObj.startedAt)).getTime();
    if (diffMs > 0) durationSeconds = Math.round(diffMs / 1000);
  }
  durationSeconds = Math.max(0, durationSeconds);

  const [{ data: cell }, { data: wallet }] = await Promise.all([
    db
      .from("living_cells")
      .select("name, nucleus, zoe_config")
      .eq("id", workspaceId)
      .maybeSingle(),
    db
      .from("cell_wallets")
      .select("balance_usd, per_minute_rate_usd, minutes_used_month")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
  ]);

  const nucleus = (cell?.nucleus as Record<string, unknown> | null) || {};
  const zoeConfig = (cell?.zoe_config as Record<string, unknown> | null) || {};
  const smsFallbackEnabled = zoeConfig.smsFallbackEnabled !== false;

  const businessName = String(
    metadata.businessName || nucleus.businessName || cell?.name || "Voicel"
  );
  const bookingLink = String(
    metadata.bookingLink ||
      nucleus.bookingLink ||
      nucleus.bookingUrl ||
      "https://cal.com/voicel/15min"
  );

  const preliminaryMissed =
    durationSeconds < 12 ||
    ["no-answer", "voicemail", "busy", "did-not-answer"].some((k) =>
      endedReason.toLowerCase().includes(k)
    );

  let smsSent = false;
  const leadE164 = normalizeE164(String(zoeRow.phone || ""));
  if (preliminaryMissed && smsFallbackEnabled && leadE164) {
    smsSent = await sendTwilioFallbackSms({
      db,
      workspaceId,
      ownerId,
      toE164: leadE164,
      leadName: String(zoeRow.lead_name || "there"),
      businessName,
      bookingLink,
    });
  }

  const classified = classifyZoeCallOutcome({
    endedReason,
    durationSeconds,
    transcript,
    summary,
    smsSent,
  });

  const ratePerMin = Number(wallet?.per_minute_rate_usd ?? 0.24);
  const durationMinutes = Number((durationSeconds / 60).toFixed(2));
  const callCostUsd =
    durationSeconds > 0
      ? Number((durationMinutes * ratePerMin).toFixed(4))
      : 0;

  const fullTranscriptBlock = [
    summary ? `SUMMARY: ${summary}` : "",
    transcript || "",
  ]
    .filter(Boolean)
    .join("\n\n");

  // 1. Update cell_zoe_leads with real transcript, recording MP3, status & cost
  await db
    .from("cell_zoe_leads")
    .update({
      vapi_call_id: vapiCallId || zoeRow.vapi_call_id,
      status: classified.zoeStatus,
      duration_seconds: durationSeconds,
      cost_usd: callCostUsd,
      booked_slot: classified.bookedSlot,
      recording_url: recordingUrl || null,
      transcript: fullTranscriptBlock || `Call ended (${endedReason})`,
    })
    .eq("id", zoeRow.id);

  // 2. Deduct talk minutes from Usage Wallet
  let updatedWalletBalance: number | null = null;
  if (wallet) {
    const nextBalance = Math.max(
      0,
      Number((Number(wallet.balance_usd || 0) - callCostUsd).toFixed(4))
    );
    updatedWalletBalance = nextBalance;
    const nextMins = Number(
      (Number(wallet.minutes_used_month || 0) + durationMinutes).toFixed(2)
    );

    await db
      .from("cell_wallets")
      .update({
        balance_usd: nextBalance,
        minutes_used_month: nextMins,
        updated_at: new Date().toISOString(),
      })
      .eq("workspace_id", workspaceId);
  }

  // 3. Log completed AI Zoe call to cell_call_logs + parent Lead Card noteHistory
  await db.from("cell_call_logs").insert({
    workspace_id: workspaceId,
    prospect_id: isUuid(prospectId) ? prospectId : null,
    owner_id: ownerId,
    twilio_call_sid: vapiCallId || null,
    lead_name: String(zoeRow.lead_name || "Inbound Lead"),
    company: String(zoeRow.company || "AI Zoe Speed-to-Lead"),
    to_phone: String(zoeRow.phone || ""),
    from_phone: "AI Zoe Voice",
    direction: "outbound",
    outcome: classified.zoeStatus,
    duration_seconds: durationSeconds,
    recording_url: recordingUrl || null,
    transcript: fullTranscriptBlock,
    notes: summary || `AI Zoe Speed-to-Lead (${classified.zoeStatus})`,
  });

  if (isUuid(prospectId)) {
    const noteLines = [
      `AI Zoe Speed-to-Lead → ${classified.zoeStatus} (${durationSeconds}s · $${callCostUsd.toFixed(2)})`,
      classified.bookedSlot ? `Booked Slot: ${classified.bookedSlot}` : "",
      summary ? `Summary: ${summary}` : "",
      smsSent ? `Fallback SMS sent with calendar link: ${bookingLink}` : "",
      recordingUrl ? `Recording: ${recordingUrl}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    await Promise.all([
      db
        .from("cell_prospects")
        .update({
          status: classified.prospectStatus,
          last_call_at: "Today",
          last_call_outcome: `AI Zoe: ${classified.zoeStatus}`,
          notes: noteLines,
        })
        .eq("id", prospectId),
      db.from("cell_prospect_notes").insert({
        workspace_id: workspaceId,
        prospect_id: prospectId,
        owner_id: ownerId,
        author: "AI Zoe",
        channel: "ZOE VOICE AI",
        body: noteLines,
        pinned: classified.zoeStatus === "Booked",
      }),
    ]);
  }

  // 4. Fire Instant Telegram Alert for AI Zoe Call Completion / Calendar Booking!
  if (isUuid(ownerId)) {
    const leadDisplay = String(zoeRow.lead_name || "Inbound Lead");
    const phoneDisplay = String(zoeRow.phone || "");
    const headerLine =
      classified.zoeStatus === "Booked"
        ? `📅 <b>AI ZOE BOOKED AN APPOINTMENT!</b>`
        : `⚡ <b>AI Zoe (&lt;15s) Call Complete · ${escapeTelegramHtml(classified.zoeStatus)}</b>`;

    const zoeTelegramLines: string[] = [
      headerLine,
      `🏢 <b>Cell:</b> ${escapeTelegramHtml(businessName)}`,
      `👤 <b>Lead:</b> ${escapeTelegramHtml(leadDisplay)}${
        phoneDisplay ? ` (<code>${escapeTelegramHtml(phoneDisplay)}</code>)` : ""
      }`,
      `────────────────────`,
      `⏱️ <b>Talk Time:</b> ${durationSeconds}s (${durationMinutes}m) · <b>Cost:</b> $${callCostUsd.toFixed(2)}${
        updatedWalletBalance !== null
          ? ` <i>(Wallet: $${updatedWalletBalance.toFixed(2)})</i>`
          : ""
      }`,
    ];

    if (classified.bookedSlot) {
      zoeTelegramLines.push(
        `🗓️ <b>Booked Slot:</b> <b>${escapeTelegramHtml(classified.bookedSlot)}</b>`
      );
    }
    if (smsSent) {
      zoeTelegramLines.push(
        `📲 <b>Fallback SMS:</b> Calendar booking link texted automatically`
      );
    }
    if (summary) {
      zoeTelegramLines.push(
        `────────────────────`,
        `📝 ${escapeTelegramHtml(summary.slice(0, 420))}`
      );
    }

    await notifyUserTelegram({
      userId: ownerId,
      category: "zoe",
      html: zoeTelegramLines.join("\n"),
      buttonText: "Listen & View in AI Zoe ↗",
      buttonUrl: `${getAppBaseUrl()}/zoe`,
    });
  }

  return NextResponse.json({
    ok: true,
    zoeLeadId: zoeRow.id,
    status: classified.zoeStatus,
    durationSeconds,
    costUsd: callCostUsd,
    smsFallbackSent: smsSent,
  });
}