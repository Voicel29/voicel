import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveCellAccess } from "@/lib/cellAccess";

export const dynamic = "force-dynamic";

function getAuthConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    anonKey:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      "",
  };
}

async function resolveAuthenticatedUser(req: NextRequest) {
  const token = (req.headers.get("authorization") || "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  const { url, anonKey } = getAuthConfig();
  if (!token || !url || !anonKey) return null;
  const auth = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
  } = await auth.auth.getUser(token);
  return user?.id ? user : null;
}

function cleanOrigin(req: NextRequest, slug: string) {
  const forwardedHost =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "";
  const proto = req.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost && !forwardedHost.includes("localhost")) {
    return `${proto}://${forwardedHost}/room/${slug}`;
  }
  return `${new URL(req.url).origin}/room/${slug}`;
}

function makeSlug() {
  const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let value = "";
  for (let i = 0; i < 6; i += 1) {
    value += chars[Math.floor(Math.random() * chars.length)];
  }
  return value;
}

async function sendTwilioSms(
  to: string,
  body: string
) {
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const from =
    (process.env.TWILIO_FROM_NUMBER || "").trim() ||
    (process.env.VOICEL_TWILIO_FROM_NUMBER || "").trim();
  if (!accountSid || !authToken || !from) return false;

  const digits = to.replace(/\D/g, "");
  const e164 =
    digits.length === 10
      ? `+1${digits}`
      : digits.startsWith("1") && digits.length === 11
        ? `+${digits}`
        : `+${digits}`;
  const basic = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
  const form = new URLSearchParams({ To: e164, From: from, Body: body });
  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${basic}`,
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: form.toString(),
        cache: "no-store",
      }
    );
    return response.ok;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const workspaceId = String(body.workspaceId || "").trim();
  if (!workspaceId) {
    return NextResponse.json(
      { ok: false, error: "workspaceId is required." },
      { status: 400 }
    );
  }
  const access = await resolveCellAccess(
    user.id,
    user.email || null,
    workspaceId
  );
  if (!access.authorized) {
    return NextResponse.json(
      { ok: false, error: "You cannot access this workspace." },
      { status: 403 }
    );
  }
  if (
    access.role === "client_viewer" ||
    (access.role === "agency_team" && !access.permissions.allowOutbound)
  ) {
    return NextResponse.json(
      { ok: false, error: "Video consults require outbound access." },
      { status: 403 }
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin unavailable." },
      { status: 500 }
    );
  }

  let slug = makeSlug();
  for (let i = 0; i < 5; i += 1) {
    const { data: existing } = await admin
      .from("video_consult_rooms")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!existing) break;
    slug = makeSlug();
  }

  const dailyRoomName = `voicel-${slug}`;
  const dailyApiKey = (process.env.DAILY_API_KEY || "").trim();
  let dailyRoomUrl = "demo";
  let demoMode = true;

  if (dailyApiKey) {
    try {
      const response = await fetch("https://api.daily.co/v1/rooms", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${dailyApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: dailyRoomName,
          properties: {
            exp: Math.floor(Date.now() / 1000) + 7200,
            enable_chat: true,
            enable_screenshare: true,
            enable_recording: "cloud",
            start_video_off: false,
            start_audio_off: false,
          },
        }),
        cache: "no-store",
      });
      const data = (await response.json().catch(() => ({}))) as {
        url?: string;
      };
      if (response.ok && data.url) {
        dailyRoomUrl = data.url;
        demoMode = false;
      }
    } catch {
      dailyRoomUrl = "demo";
      demoMode = true;
    }
  }

  const prospectName = String(body.prospectName || "").trim();
  const prospectPhone = String(body.prospectPhone || "").trim();
  const quoteAmount =
    typeof body.quoteAmountUsd === "number"
      ? body.quoteAmountUsd
      : null;

  const { data: savedRoom, error } = await admin
    .from("video_consult_rooms")
    .insert({
      slug,
      workspace_id: workspaceId,
      prospect_id:
        typeof body.prospectId === "string" && body.prospectId
          ? body.prospectId
          : null,
      prospect_name: prospectName || null,
      prospect_phone: prospectPhone || null,
      daily_room_name: dailyRoomName,
      daily_room_url: dailyRoomUrl,
      quote_title: String(body.quoteTitle || "").trim() || null,
      quote_amount_usd: quoteAmount,
      quote_link_url: String(body.quoteLinkUrl || "").trim() || null,
      status: "waiting",
      created_by: user.id,
    })
    .select("*")
    .maybeSingle();

  let room = savedRoom;
  if (error || !room) {
    const migrationMissing =
      error &&
      (String(error.code || "") === "42P01" ||
        String(error.message || "").toLowerCase().includes("does not exist"));
    if (!migrationMissing) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Failed to save video room." },
        { status: demoMode ? 200 : 500 }
      );
    }
    room = {
      id: null,
      slug,
      workspace_id: workspaceId,
      prospect_id: body.prospectId || null,
      prospect_name: prospectName || null,
      prospect_phone: prospectPhone || null,
      daily_room_name: dailyRoomName,
      daily_room_url: "demo",
      quote_title: String(body.quoteTitle || "").trim() || null,
      quote_amount_usd: quoteAmount,
      quote_link_url: String(body.quoteLinkUrl || "").trim() || null,
      status: "waiting",
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    demoMode = true;
  }

  const joinUrl = cleanOrigin(req, slug);
  const repJoinUrl = `${joinUrl}?host=1`;
  const firstName =
    prospectName.split(/\s+/)[0]?.trim() ||
    "there";
  const smsBody = `Hi ${firstName}, tap here for our live video estimate (no app needed): ${joinUrl}`;
  const smsHref = prospectPhone
    ? `sms:${prospectPhone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(smsBody)}`
    : "";
  let smsSent = false;
  if (body.sendSms === true && prospectPhone) {
    smsSent = await sendTwilioSms(prospectPhone, smsBody);
  }

  return NextResponse.json({
    ok: true,
    slug,
    joinUrl,
    repJoinUrl,
    smsHref,
    smsSent,
    demoMode,
    room,
  });
}

export async function GET(req: NextRequest) {
  const slug = (req.nextUrl.searchParams.get("slug") || "").trim();
  if (!slug) {
    return NextResponse.json({
      ok: true,
      configured: Boolean(process.env.DAILY_API_KEY),
      demoMode: !process.env.DAILY_API_KEY,
    });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: true, room: null });
  }
  const { data: room } = await admin
    .from("video_consult_rooms")
    .select(
      "slug,prospect_id,prospect_name,prospect_phone,daily_room_url,quote_title,quote_amount_usd,quote_link_url,status,workspace_id,call_notes,transcript_text,ai_summary"
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!room) {
    return NextResponse.json({ ok: true, room: null });
  }

  const { data: cell } = await admin
    .from("living_cells")
    .select("name,nucleus")
    .eq("id", room.workspace_id)
    .maybeSingle();
  const nucleus =
    cell?.nucleus && typeof cell.nucleus === "object"
      ? (cell.nucleus as Record<string, unknown>)
      : {};
  let brandName = String(cell?.name || "");
  let accentHex = "#2DD4BF";
  const forwardedHost =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    "";
  if (
    forwardedHost &&
    !forwardedHost.includes("voicel.xyz") &&
    !forwardedHost.includes("localhost")
  ) {
    const { data: whiteLabel } = await admin
      .from("agency_white_labels")
      .select("brand_name,accent_hex")
      .eq("custom_domain", forwardedHost.split(":")[0])
      .maybeSingle();
    if (whiteLabel) {
      brandName = String(whiteLabel.brand_name);
      accentHex = String(whiteLabel.accent_hex || "#2DD4BF");
    }
  } else if (forwardedHost.endsWith(".voicel.xyz")) {
    const subdomain = forwardedHost.split(":")[0].replace(/\.voicel\.xyz$/, "");
    const { data: whiteLabel } = await admin
      .from("agency_white_labels")
      .select("brand_name,accent_hex")
      .eq("slug", subdomain)
      .maybeSingle();
    if (whiteLabel) {
      brandName = String(whiteLabel.brand_name);
      accentHex = String(whiteLabel.accent_hex || "#2DD4BF");
    }
  }

  return NextResponse.json({
    ok: true,
    room: {
      slug: String(room.slug),
      prospectId: room.prospect_id ? String(room.prospect_id) : null,
      prospectName: String(room.prospect_name || ""),
      prospectPhone: String(room.prospect_phone || ""),
      callNotes: room.call_notes ? String(room.call_notes) : "",
      transcriptText: room.transcript_text ? String(room.transcript_text) : "",
      aiSummary: room.ai_summary ? String(room.ai_summary) : "",
      dailyRoomUrl: String(room.daily_room_url || "demo"),
      quoteTitle: room.quote_title ? String(room.quote_title) : null,
      quoteAmountUsd:
        typeof room.quote_amount_usd === "number"
          ? room.quote_amount_usd
          : room.quote_amount_usd
            ? Number(room.quote_amount_usd)
            : null,
      quoteLinkUrl: room.quote_link_url ? String(room.quote_link_url) : null,
      status: String(room.status || "waiting"),
      brandName: brandName || "Voicel",
      accentHex,
      bookingLink: nucleus.bookingLink ? String(nucleus.bookingLink) : null,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const slug = String(body.slug || "").trim();
  if (!slug) {
    return NextResponse.json(
      { ok: false, error: "slug is required." },
      { status: 400 }
    );
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase unavailable." }, { status: 500 });
  }
  const { data: room } = await admin
    .from("video_consult_rooms")
    .select("workspace_id")
    .eq("slug", slug)
    .maybeSingle();
  if (!room) {
    return NextResponse.json(
      { ok: false, error: "Room not found." },
      { status: 404 }
    );
  }
  const access = await resolveCellAccess(
    user.id,
    user.email || null,
    String(room.workspace_id)
  );
  if (!access.authorized || access.role === "client_viewer") {
    return NextResponse.json(
      { ok: false, error: "Only host reps or owners can update this room." },
      { status: 403 }
    );
  }
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if ("quoteTitle" in body) patch.quote_title = String(body.quoteTitle || "").trim() || null;
  if ("quoteAmountUsd" in body) {
    patch.quote_amount_usd =
      typeof body.quoteAmountUsd === "number" ? body.quoteAmountUsd : null;
  }
  if ("quoteLinkUrl" in body) patch.quote_link_url = String(body.quoteLinkUrl || "").trim() || null;
  if ("callNotes" in body) patch.call_notes = String(body.callNotes || "");
  if ("transcriptText" in body) patch.transcript_text = String(body.transcriptText || "");
  if ("aiSummary" in body) patch.ai_summary = String(body.aiSummary || "");
  if (body.status === "ended" || body.status === "waiting" || body.status === "live") {
    patch.status = body.status;
  }
  const { data, error } = await admin
    .from("video_consult_rooms")
    .update(patch)
    .eq("slug", slug)
    .select("*")
    .maybeSingle();
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true, room: data });
}
