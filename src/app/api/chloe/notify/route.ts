import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  escapeTelegramHtml,
  notifyFounderTelegram,
  notifyUserTelegram,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

function getAppBaseUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://voicel.xyz"
  ).trim();
  return raw.replace(/\/+$/, "");
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function extractBearerOrCookieToken(req: NextRequest): string {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }

  for (const cookie of req.cookies.getAll()) {
    if (cookie.name.includes("auth-token") && cookie.value) {
      try {
        const raw = cookie.value.startsWith("base64-")
          ? Buffer.from(cookie.value.slice(7), "base64").toString("utf8")
          : decodeURIComponent(cookie.value);
        if (/^eyJ[A-Za-z0-9_-]+\./.test(raw)) return raw;
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (typeof parsed.access_token === "string") {
          return parsed.access_token;
        }
      } catch {
        // Ignore malformed cookie chunks
      }
    }
  }

  return "";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    const missionTitle = String(
      body.missionTitle || "Autonomous Pipeline Complete"
    ).trim();
    const workspaceId = String(body.workspaceId || "").trim();
    const workspaceName = String(
      body.workspaceName || "Voicel Living Cell"
    ).trim();
    const city = String(body.city || "").trim();
    const totalImported = Number(body.totalImported || 0);
    const duplicatesRemoved = Number(body.duplicatesRemoved || 0);
    const verifiedCount = Number(body.verifiedCount || 0);
    const cachedHits = Number(body.cachedHits || 0);
    const liveVerifyCostUsd = Number(body.liveVerifyCostUsd || 0);
    const listsCreated = Array.isArray(body.listsCreated)
      ? body.listsCreated.map((x) => String(x))
      : [];
    const customMessage = String(body.message || "").trim();

    const admin = getSupabaseAdmin();
    let userId: string | null = null;
    let userEmail: string | null = null;

    // 1. Try Bearer token or Supabase auth cookie first
    const token = extractBearerOrCookieToken(req);
    if (admin && token) {
      const { data } = await admin.auth.getUser(token);
      if (data?.user) {
        userId = data.user.id;
        userEmail = (data.user.email || "").trim().toLowerCase();
      }
    }

    // 2. Fallback: look up Cell owner from living_cells by workspaceId or workspaceName
    if (admin && !userId) {
      if (
        workspaceId &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          workspaceId
        )
      ) {
        const { data: cellById } = await admin
          .from("living_cells")
          .select("owner_id")
          .eq("id", workspaceId)
          .maybeSingle();
        if (cellById?.owner_id) {
          userId = String(cellById.owner_id);
        }
      }

      if (
        !userId &&
        workspaceName &&
        workspaceName.toLowerCase() !== "voicel house view"
      ) {
        const { data: cellByName } = await admin
          .from("living_cells")
          .select("owner_id")
          .ilike("name", workspaceName)
          .limit(1)
          .maybeSingle();
        if (cellByName?.owner_id) {
          userId = String(cellByName.owner_id);
        }
      }
    }

    const htmlLines: string[] = [
      `🤖 <b>AI Chloe Mission Complete!</b>`,
      `📌 <b>${escapeTelegramHtml(missionTitle)}</b>`,
      `🏢 <b>Cell:</b> ${escapeTelegramHtml(workspaceName)}${
        city ? ` · 📍 ${escapeTelegramHtml(city)}` : ""
      }`,
      `────────────────────`,
      `📥 <b>Leads Scraped &amp; Imported:</b> ${totalImported}${
        listsCreated.length > 0 ? ` <i>(${listsCreated.length} lists)</i>` : ""
      }`,
      `🧹 <b>Duplicates Scrubbed:</b> ${duplicatesRemoved}`,
      `📱 <b>Carrier Verified:</b> ${verifiedCount} <i>(${cachedHits} free $0 cache · $${liveVerifyCostUsd.toFixed(
        3
      )} live)</i>`,
    ];

    if (customMessage) {
      htmlLines.push(
        `────────────────────`,
        `💬 <i>"${escapeTelegramHtml(customMessage)}"</i>`
      );
    }

    const html = htmlLines.join("\n");
    const buttonUrl = `${getAppBaseUrl()}/prospects`;

    let sent = false;
    if (userId || userEmail) {
      const res = await notifyUserTelegram({
        userId,
        email: userEmail,
        category: "chloe",
        html,
        buttonText: "Open Leads in Voicel ↗",
        buttonUrl,
      });
      sent = res.sent;
    } else {
      const res = await notifyFounderTelegram({
        category: "chloe",
        html,
        buttonText: "Open Leads in Voicel ↗",
        buttonUrl,
      });
      sent = res.sent;
    }

    return NextResponse.json({ ok: true, sent });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Chloe notify error",
      },
      { status: 500 }
    );
  }
}