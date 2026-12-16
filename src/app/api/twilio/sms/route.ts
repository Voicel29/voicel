import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return { url, anonKey, serviceKey };
}

function getTwilioAuth() {
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  if (!accountSid || !authToken) return null;
  const basic = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  return { accountSid, authToken, basic };
}

function normalizeE164(raw: string): string | null {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
}

function extractAreaCode(e164: string): string {
  const digits = (e164 || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1, 4);
  return digits.slice(0, 3);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

async function resolveAuthenticatedClient(req: NextRequest): Promise<{
  db: SupabaseClient | null;
  userId: string | null;
}> {
  const { url, anonKey, serviceKey } = getSupabaseEnv();
  if (!url || (!anonKey && !serviceKey)) {
    return { db: null, userId: null };
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return { db: null, userId: null };
  }

  const verifyClient = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error,
  } = await verifyClient.auth.getUser(token);

  if (error || !user) {
    return { db: null, userId: null };
  }

  const db = serviceKey
    ? verifyClient
    : createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

  return { db, userId: user.id };
}

// ----------------------------------------------------------------------------
// POST /api/twilio/sms
// Body: { to, body, from?, workspaceId?, prospectId?, author? }
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => ({}));
  const rawTo = String(payload.to || "").trim();
  const messageBody = String(payload.body || payload.message || "").trim();
  const requestedFrom = String(payload.from || "").trim();
  const workspaceId = String(payload.workspaceId || "").trim();
  const prospectId = String(payload.prospectId || "").trim();
  const author = String(payload.author || "Arnold").trim();

  const toE164 = normalizeE164(rawTo);
  if (!toE164) {
    return NextResponse.json(
      { ok: false, error: "Valid recipient phone number is required." },
      { status: 400 }
    );
  }

  if (!messageBody) {
    return NextResponse.json(
      { ok: false, error: "SMS message body cannot be empty." },
      { status: 400 }
    );
  }

  if (messageBody.length > 1600) {
    return NextResponse.json(
      { ok: false, error: "SMS body exceeds 1,600 character carrier limit." },
      { status: 400 }
    );
  }

  const { db, userId } = await resolveAuthenticatedClient(req);

  // 1. Carrier & DNC Opt-Out Guard on saved cloud prospects
  if (db && userId && isUuid(prospectId)) {
    const { data: leadRow } = await db
      .from("cell_prospects")
      .select("id, status, line_type, name")
      .eq("id", prospectId)
      .eq("owner_id", userId)
      .maybeSingle();

    if (leadRow) {
      if (leadRow.status === "Do not call") {
        return NextResponse.json(
          {
            ok: false,
            error: `${leadRow.name || "Prospect"} opted out (Do not call / STOP). SMS blocked.`,
          },
          { status: 403 }
        );
      }
      if (leadRow.line_type === "landline" || leadRow.line_type === "invalid") {
        return NextResponse.json(
          {
            ok: false,
            error: `Cannot text a verified ${leadRow.line_type} number. Route via Voice or Social DM Blitz instead.`,
          },
          { status: 422 }
        );
      }
    }
  }

  // 2. Pick rotated sender line from active Living Cell pool (if available)
  let selectedPoolRow: {
    id: string;
    phone_number: string;
    sms_today: number;
    daily_cap: number;
  } | null = null;

  let fromE164 =
    normalizeE164(requestedFrom) ||
    normalizeE164(process.env.TWILIO_FROM_NUMBER || "");

  if (db && userId && isUuid(workspaceId)) {
    const { data: poolRows } = await db
      .from("cell_pool_numbers")
      .select("id, phone_number, area_code, sms_today, daily_cap, status")
      .eq("workspace_id", workspaceId)
      .eq("owner_id", userId)
      .eq("status", "healthy");

    const eligibleLines = (poolRows || []).filter(
      (r) => Number(r.sms_today || 0) < Number(r.daily_cap || 35)
    );

    if (eligibleLines.length > 0) {
      const targetArea = extractAreaCode(toE164);
      const exactRequest = fromE164
        ? eligibleLines.find((r) => r.phone_number === fromE164)
        : null;
      const areaMatch = eligibleLines.find((r) => r.area_code === targetArea);
      const leastUsed = [...eligibleLines].sort(
        (a, b) => Number(a.sms_today || 0) - Number(b.sms_today || 0)
      )[0];

      const chosen = exactRequest || areaMatch || leastUsed;
      if (chosen) {
        selectedPoolRow = {
          id: String(chosen.id),
          phone_number: String(chosen.phone_number),
          sms_today: Number(chosen.sms_today || 0),
          daily_cap: Number(chosen.daily_cap || 35),
        };
        fromE164 = String(chosen.phone_number);
      }
    }
  }

  const twilio = getTwilioAuth();
  let messageSid: string | null = null;
  let mode: "twilio" | "simulated" = "simulated";

  // 3. Dispatch live SMS via Twilio REST API when credentials + sender number exist
  if (twilio && fromE164) {
    mode = "twilio";
    const proto = req.headers.get("x-forwarded-proto") || "https";
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const baseAppUrl =
      (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "") ||
      (host && !host.includes("localhost") ? `${proto}://${host}` : "");

    const formBody = new URLSearchParams({
      To: toE164,
      From: fromE164,
      Body: messageBody,
    });

    if (baseAppUrl) {
      formBody.set(
        "StatusCallback",
        `${baseAppUrl}/api/webhooks/twilio/sms?event=status`
      );
    }

    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
      twilio.accountSid
    )}/Messages.json`;

    const twilioRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${twilio.basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: formBody.toString(),
      cache: "no-store",
    });

    const twilioData = await twilioRes.json().catch(() => ({}));
    if (!twilioRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          error:
            twilioData.message ||
            `Twilio SMS dispatch failed (HTTP ${twilioRes.status})`,
        },
        { status: twilioRes.status }
      );
    }

    messageSid = twilioData.sid ? String(twilioData.sid) : null;
  }

  // 4. Increment line daily counter & log outbound SMS touch on cloud Lead Card
  if (db && userId) {
    if (selectedPoolRow) {
      await db
        .from("cell_pool_numbers")
        .update({ sms_today: selectedPoolRow.sms_today + 1 })
        .eq("id", selectedPoolRow.id)
        .eq("owner_id", userId);
    }

    if (isUuid(workspaceId) && isUuid(prospectId)) {
      await Promise.all([
        db.from("cell_prospect_notes").insert({
          workspace_id: workspaceId,
          prospect_id: prospectId,
          owner_id: userId,
          author,
          channel: "SMS",
          body: messageBody,
          pinned: false,
        }),
        db
          .from("cell_prospects")
          .update({
            status: "Contacted",
            last_call_at: "Today",
            last_call_outcome:
              mode === "twilio" ? "Twilio SMS Sent" : "SMS Blitz Sent",
            notes: messageBody,
          })
          .eq("id", prospectId)
          .eq("owner_id", userId),
      ]);
    }
  }

  return NextResponse.json({
    ok: true,
    mode,
    sid: messageSid,
    to: toE164,
    from: fromE164 || "+17028005963",
  });
}