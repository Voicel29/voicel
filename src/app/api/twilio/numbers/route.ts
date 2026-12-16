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

async function resolveAuthenticatedClient(req: NextRequest): Promise<{
  db: SupabaseClient | null;
  userId: string | null;
  error?: string;
}> {
  const { url, anonKey, serviceKey } = getSupabaseEnv();
  if (!url || (!anonKey && !serviceKey)) {
    return {
      db: null,
      userId: null,
      error: "Supabase environment variables are not configured.",
    };
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return { db: null, userId: null, error: "Missing Bearer token." };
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
      error: authError?.message || "Invalid or expired session.",
    };
  }

  const db = serviceKey
    ? verifyClient
    : createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

  return { db, userId: user.id };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

function formatUsDisplay(e164: string): string {
  const digits = (e164 || "").replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length === 10) {
    return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
  }
  return e164;
}

// ----------------------------------------------------------------------------
// GET /api/twilio/numbers?areaCode=702&country=US&limit=8
// Searches real available Twilio local numbers by 3-digit area code
// ----------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const areaCode = (req.nextUrl.searchParams.get("areaCode") || "702")
    .replace(/\D/g, "")
    .slice(0, 3);
  const country = (req.nextUrl.searchParams.get("country") || "US")
    .toUpperCase()
    .slice(0, 2);
  const limit = Math.min(
    20,
    Math.max(1, Number(req.nextUrl.searchParams.get("limit") || 8))
  );

  const twilio = getTwilioAuth();
  if (!twilio) {
    const sampleArea = areaCode.length === 3 ? areaCode : "702";
    const simulated = Array.from({ length: Math.min(limit, 5) }, (_, i) => {
      const mid = String(240 + i * 31).padStart(3, "0");
      const last = String(4100 + i * 719).padStart(4, "0");
      const e164 = `+1${sampleArea}${mid}${last}`;
      return {
        phoneNumber: e164,
        friendlyName: formatUsDisplay(e164),
        locality: "Local Metro",
        region: "US",
        areaCode: sampleArea,
        capabilities: { voice: true, sms: true, mms: true },
        monthlyRentUsd: 4.5,
      };
    });

    return NextResponse.json({
      ok: true,
      mode: "simulated",
      numbers: simulated,
    });
  }

  const searchParams = new URLSearchParams({
    VoiceEnabled: "true",
    SmsEnabled: "true",
    PageSize: String(limit),
  });
  if (areaCode.length === 3) {
    searchParams.set("AreaCode", areaCode);
  }

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    twilio.accountSid
  )}/AvailablePhoneNumbers/${encodeURIComponent(
    country
  )}/Local.json?${searchParams.toString()}`;

  const res = await fetch(endpoint, {
    headers: {
      Authorization: `Basic ${twilio.basic}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(
      {
        ok: false,
        error:
          data.message || `Twilio AvailableNumbers error (HTTP ${res.status})`,
      },
      { status: res.status }
    );
  }

  const rawList: Array<Record<string, unknown>> =
    data.available_phone_numbers || [];
  const numbers = rawList.map((item) => {
    const e164 = String(item.phone_number || "");
    const digits = e164.replace(/\D/g, "");
    const ac =
      digits.length === 11 && digits.startsWith("1")
        ? digits.slice(1, 4)
        : digits.slice(0, 3);
    const caps = (item.capabilities as Record<string, boolean> | undefined) || {};
    return {
      phoneNumber: e164,
      friendlyName: formatUsDisplay(e164),
      locality: String(item.locality || "Local Metro"),
      region: String(item.region || country),
      areaCode: ac,
      capabilities: {
        voice: Boolean(caps.voice ?? true),
        sms: Boolean(caps.SMS ?? caps.sms ?? true),
        mms: Boolean(caps.MMS ?? caps.mms ?? true),
      },
      monthlyRentUsd: 4.5,
    };
  });

  return NextResponse.json({
    ok: true,
    mode: "twilio",
    numbers,
  });
}

// ----------------------------------------------------------------------------
// POST /api/twilio/numbers
// Purchases a real Twilio local number, configures Voice + SMS webhooks,
// saves it to public.cell_pool_numbers, and deducts rental from cell_wallets.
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
  const requestedPhone = String(body.phoneNumber || "").trim();
  const areaCode = String(body.areaCode || "702")
    .replace(/\D/g, "")
    .slice(0, 3);
  const friendlyLabel = String(
    body.friendlyLabel || body.group || "Local Presence Cell"
  ).trim();
  const dailyCap = Math.min(100, Math.max(5, Number(body.dailyCap || 35)));

  if (!isUuid(workspaceId)) {
    return NextResponse.json(
      { ok: false, error: "Valid UUID workspaceId is required." },
      { status: 400 }
    );
  }

  // Verify user owns this Living Cell
  const { data: cell } = await db
    .from("living_cells")
    .select("id, owner_id, name")
    .eq("id", workspaceId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (!cell) {
    return NextResponse.json(
      { ok: false, error: "Living Cell workspace not found." },
      { status: 404 }
    );
  }

  // Check wallet balance before renting line
  const { data: wallet } = await db
    .from("cell_wallets")
    .select("balance_usd, rented_line_monthly_usd")
    .eq("workspace_id", workspaceId)
    .eq("owner_id", userId)
    .maybeSingle();

  const rentalCost = Number(wallet?.rented_line_monthly_usd ?? 4.5);
  const currentBalance = Number(wallet?.balance_usd ?? 50.0);

  if (currentBalance < rentalCost) {
    return NextResponse.json(
      {
        ok: false,
        error: `Insufficient Usage Wallet balance ($${currentBalance.toFixed(
          2
        )} available, $${rentalCost.toFixed(2)} required). Top up your wallet first.`,
      },
      { status: 402 }
    );
  }

  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const baseAppUrl =
    (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "") ||
    (host ? `${proto}://${host}` : "https://voicel.xyz");

  const voiceWebhookUrl = `${baseAppUrl}/api/twilio/voice`;
  const smsWebhookUrl = `${baseAppUrl}/api/webhooks/twilio/sms`;

  const twilio = getTwilioAuth();
  let purchasedE164 = requestedPhone;
  let twilioSid: string | null = null;
  let resolvedAreaCode = areaCode || "702";
  let mode: "twilio" | "simulated" = "simulated";

  if (twilio) {
    mode = "twilio";
    const buyParams = new URLSearchParams({
      VoiceUrl: voiceWebhookUrl,
      VoiceMethod: "POST",
      SmsUrl: smsWebhookUrl,
      SmsMethod: "POST",
      FriendlyName: `Voicel - ${cell.name}`,
    });

    if (purchasedE164) {
      buyParams.set("PhoneNumber", purchasedE164);
    } else if (resolvedAreaCode.length === 3) {
      buyParams.set("AreaCode", resolvedAreaCode);
    }

    const buyEndpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
      twilio.accountSid
    )}/IncomingPhoneNumbers.json`;

    const buyRes = await fetch(buyEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${twilio.basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: buyParams.toString(),
      cache: "no-store",
    });

    const buyData = await buyRes.json().catch(() => ({}));
    if (!buyRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          error:
            buyData.message ||
            `Twilio number purchase failed (HTTP ${buyRes.status})`,
        },
        { status: buyRes.status }
      );
    }

    purchasedE164 = String(buyData.phone_number || purchasedE164);
    twilioSid = buyData.sid ? String(buyData.sid) : null;
  } else if (!purchasedE164) {
    const mid = String(210 + Math.floor(Math.random() * 700)).padStart(3, "0");
    const last = String(1400 + Math.floor(Math.random() * 8400)).padStart(4, "0");
    purchasedE164 = `+1${resolvedAreaCode}${mid}${last}`;
  }

  const digits = purchasedE164.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) {
    resolvedAreaCode = digits.slice(1, 4);
  } else if (digits.length >= 3) {
    resolvedAreaCode = digits.slice(0, 3);
  }

  // Save rented line into cell_pool_numbers
  const { data: savedLine, error: insertErr } = await db
    .from("cell_pool_numbers")
    .upsert(
      {
        workspace_id: workspaceId,
        owner_id: userId,
        twilio_sid: twilioSid,
        phone_number: purchasedE164,
        friendly_label: friendlyLabel,
        area_code: resolvedAreaCode,
        daily_cap: dailyCap,
        calls_today: 0,
        sms_today: 0,
        status: "healthy",
        monthly_cost_usd: rentalCost,
      },
      { onConflict: "workspace_id,phone_number" }
    )
    .select("*")
    .single();

  if (insertErr) {
    return NextResponse.json(
      { ok: false, error: insertErr.message },
      { status: 500 }
    );
  }

  // Deduct monthly rental from Usage Wallet
  const nextBalance = Math.max(
    0,
    Number((currentBalance - rentalCost).toFixed(4))
  );
  await db
    .from("cell_wallets")
    .update({
      balance_usd: nextBalance,
      updated_at: new Date().toISOString(),
    })
    .eq("workspace_id", workspaceId)
    .eq("owner_id", userId);

  return NextResponse.json({
    ok: true,
    mode,
    number: {
      id: String(savedLine.id),
      workspaceId,
      phone: formatUsDisplay(purchasedE164),
      e164: purchasedE164,
      areaCode: resolvedAreaCode,
      twilioSid,
      dailyCap,
      monthlyRentUsd: rentalCost,
      status: "Healthy",
    },
    walletBalanceUsd: nextBalance,
  });
}

// ----------------------------------------------------------------------------
// DELETE /api/twilio/numbers?id=<uuid>
// Releases a rented number in Twilio & removes it from cell_pool_numbers
// ----------------------------------------------------------------------------
export async function DELETE(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!isUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Valid UUID number id is required." },
      { status: 400 }
    );
  }

  const { data: existing } = await db
    .from("cell_pool_numbers")
    .select("id, twilio_sid")
    .eq("id", id)
    .eq("owner_id", userId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Rented line not found." },
      { status: 404 }
    );
  }

  const twilio = getTwilioAuth();
  if (twilio && existing.twilio_sid) {
    const releaseEndpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
      twilio.accountSid
    )}/IncomingPhoneNumbers/${encodeURIComponent(
      String(existing.twilio_sid)
    )}.json`;

    await fetch(releaseEndpoint, {
      method: "DELETE",
      headers: {
        Authorization: `Basic ${twilio.basic}`,
      },
    }).catch(() => null);
  }

  await db
    .from("cell_pool_numbers")
    .delete()
    .eq("id", id)
    .eq("owner_id", userId);

  return NextResponse.json({ ok: true, releasedId: id });
}