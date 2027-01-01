import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  escapeTelegramHtml,
  notifyFounderTelegram,
  notifyUserTelegram,
  sendRawTelegramMessage,
  type TelegramSettingsRow,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

const DEFAULT_BOT_USERNAME = "VoicelOSbot";
const founderInquiryChats = new Set<string>();

const FOUNDER_EMAILS = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

let webhookRegisteredThisInstance = false;

function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  return FOUNDER_EMAILS.has(email.trim().toLowerCase());
}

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

async function authenticateRequest(req: NextRequest) {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return { user: null, admin: null, error: "Missing Bearer token" };
  }
  if (!url || (!anonKey && !serviceKey)) {
    return { user: null, admin: null, error: "Supabase env vars missing" };
  }

  const verifyClient = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error,
  } = await verifyClient.auth.getUser(token);

  if (error || !user) {
    return {
      user: null,
      admin: null,
      error: error?.message || "Invalid session",
    };
  }

  const admin =
    getSupabaseAdmin() ||
    createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

  return { user, admin, error: null };
}

function generateDeterministicFallbackCode(userId: string): string {
  const clean = userId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
  return `vcl_${clean || crypto.randomBytes(6).toString("hex")}`;
}

function generateLinkCode(): string {
  return `vcl_${crypto.randomBytes(6).toString("hex")}`;
}

async function ensureTelegramWebhookRegistered() {
  if (webhookRegisteredThisInstance) return;
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const appBase = getAppBaseUrl();
  if (
    !botToken ||
    !appBase.startsWith("https://") ||
    appBase.includes("localhost")
  ) {
    return;
  }

  webhookRegisteredThisInstance = true;
  const secret = (process.env.TELEGRAM_WEBHOOK_SECRET || "").trim();
  await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: `${appBase}/api/telegram`,
      ...(secret ? { secret_token: secret } : {}),
    }),
  }).catch(() => {
    webhookRegisteredThisInstance = false;
  });
}

async function resolveBotUsername(): Promise<string> {
  const envUsername = (process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "")
    .trim()
    .replace(/^@/, "");
  if (envUsername) return envUsername;

  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  if (token) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      const result = (
        data.result && typeof data.result === "object" ? data.result : {}
      ) as Record<string, unknown>;
      const fetchedName = String(result.username || "").trim();
      if (fetchedName) return fetchedName;
    } catch {
      // Fall back to default bot username
    }
  }

  return DEFAULT_BOT_USERNAME;
}

async function ensureUserSettingsRow(
  admin: SupabaseClient,
  userId: string,
  email: string
): Promise<TelegramSettingsRow> {
  const { data: existing } = await admin
    .from("user_telegram_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    const row = existing as TelegramSettingsRow;
    if (!row.link_code) {
      const nextCode = generateLinkCode();
      const { data: updated } = await admin
        .from("user_telegram_settings")
        .update({
          link_code: nextCode,
          email,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId)
        .select("*")
        .single();
      if (updated) return updated as TelegramSettingsRow;
      return { ...row, link_code: nextCode };
    }
    return row;
  }

  const freshCode = generateDeterministicFallbackCode(userId);
  const defaultRow: TelegramSettingsRow = {
    user_id: userId,
    email,
    chat_id: "",
    telegram_username: "",
    link_code: freshCode,
    enabled: true,
    notify_scrapes: true,
    notify_verifications: true,
    notify_chloe: true,
    notify_zoe: true,
    notify_dms_tickets: true,
    notify_billing: true,
    report_daily: true,
    report_weekly: true,
    report_monthly: true,
  };

  const { data: inserted } = await admin
    .from("user_telegram_settings")
    .upsert(defaultRow, { onConflict: "user_id" })
    .select("*")
    .single();

  return (inserted || defaultRow) as TelegramSettingsRow;
}

export async function buildAccountExecutiveDigestHtml(opts: {
  admin: SupabaseClient;
  userId: string;
  email: string;
  period: "daily" | "weekly" | "monthly";
}): Promise<string> {
  const { admin, userId, email, period } = opts;
  const days = period === "daily" ? 1 : period === "weekly" ? 7 : 30;
  const periodTitle =
    period === "daily"
      ? "Daily Executive Report (24h)"
      : period === "weekly"
        ? "Weekly Executive Report (7D)"
        : "Monthly Executive Report (30D)";

  const sinceIso = new Date(Date.now() - days * 86_400_000).toISOString();
  const founder = isFounderEmail(email);

  const [
    prospectsRes,
    callsRes,
    zoeRes,
    walletsRes,
    cellsRes,
    unreadDmsRes,
    openTicketsRes,
  ] = await Promise.all([
    admin
      .from("cell_prospects")
      .select("id, phone_line_type, line_type, created_at, status")
      .eq("owner_id", userId)
      .gte("created_at", sinceIso),
    admin
      .from("cell_call_logs")
      .select("id, outcome, duration_seconds, created_at")
      .eq("owner_id", userId)
      .gte("created_at", sinceIso),
    admin
      .from("cell_zoe_leads")
      .select("id, status, duration_seconds, cost_usd, created_at")
      .eq("owner_id", userId)
      .gte("created_at", sinceIso),
    admin
      .from("cell_wallets")
      .select("balance_usd")
      .eq("owner_id", userId),
    admin
      .from("living_cells")
      .select("id, name")
      .eq("owner_id", userId),
    founder
      ? admin
          .from("direct_messages")
          .select("id", { count: "exact", head: true })
          .eq("is_broadcast", false)
          .eq("read_by_founder", false)
      : admin
          .from("direct_messages")
          .select("id", { count: "exact", head: true })
          .eq("is_broadcast", false)
          .eq("owner_id", userId)
          .eq("read_by_client", false),
    founder
      ? admin
          .from("support_tickets")
          .select("id", { count: "exact", head: true })
          .neq("status", "Closed")
      : admin
          .from("support_tickets")
          .select("id", { count: "exact", head: true })
          .eq("owner_id", userId)
          .neq("status", "Closed"),
  ]);

  const prospects = (prospectsRes.data || []) as Record<string, unknown>[];
  const calls = (callsRes.data || []) as Record<string, unknown>[];
  const zoeCalls = (zoeRes.data || []) as Record<string, unknown>[];
  const wallets = (walletsRes.data || []) as Record<string, unknown>[];
  const cells = (cellsRes.data || []) as Record<string, unknown>[];

  const leadsAdded = prospects.length;
  const verifiedMobile = prospects.filter((p) => {
    const t = String(p.phone_line_type || p.line_type || "").toLowerCase();
    return t === "mobile";
  }).length;
  const verifiedLandline = prospects.filter((p) => {
    const t = String(p.phone_line_type || p.line_type || "").toLowerCase();
    return t === "landline" || t === "voip";
  }).length;

  const totalDials = calls.length;
  const liveConnects = calls.filter((c) => {
    const out = String(c.outcome || "").toLowerCase();
    return (
      Number(c.duration_seconds || 0) >= 20 ||
      out.includes("connect") ||
      out.includes("booked") ||
      out.includes("pitch")
    );
  }).length;
  const talkMins = (
    calls.reduce((acc, c) => acc + Number(c.duration_seconds || 0), 0) / 60
  ).toFixed(1);

  const zoeTotal = zoeCalls.length;
  const zoeBooked = zoeCalls.filter(
    (z) => String(z.status || "").toLowerCase() === "booked"
  ).length;
  const zoeMins = (
    zoeCalls.reduce((acc, z) => acc + Number(z.duration_seconds || 0), 0) / 60
  ).toFixed(1);

  const walletBalanceUsd = wallets.reduce(
    (acc, w) => acc + Number(w.balance_usd || 0),
    0
  );

  const primaryWorkspaceName =
    String(cells[0]?.name || "").trim() || "Voicel Workspace";

  const lines: string[] = [
    `📊 <b>VOICEL ${escapeTelegramHtml(periodTitle.toUpperCase())}</b>`,
    `🏢 <b>Workspace:</b> ${escapeTelegramHtml(primaryWorkspaceName)} (${cells.length || 1} Cell${cells.length === 1 ? "" : "s"})`,
    `────────────────────`,
    `📥 <b>Leads Scraped / Imported:</b> ${leadsAdded}`,
    `📱 <b>Verified SMS-Ready Mobiles:</b> ${verifiedMobile} <i>(+${verifiedLandline} landline/VoIP)</i>`,
    `📞 <b>Outbound Dials:</b> ${totalDials} <i>(${liveConnects} connects · ${talkMins}m talk)</i>`,
    `⚡ <b>AI Zoe (&lt;15s Voice):</b> ${zoeTotal} calls · <b>${zoeBooked} booked</b> (${zoeMins}m)`,
    `💬 <b>Inbox Status:</b> ${unreadDmsRes.count || 0} unread DMs · ${openTicketsRes.count || 0} open tickets`,
    `💳 <b>Usage Wallet Balance:</b> $${walletBalanceUsd.toFixed(2)}`,
  ];

  if (founder) {
    try {
      const usersList = await admin.auth.admin
        .listUsers({ page: 1, perPage: 500 })
        .catch(() => ({ data: { users: [] } }));

      let billingRows: Record<string, unknown>[] = [];
      try {
        const bRes = await admin
          .from("user_billing")
          .select("plan_tier, tier, billing_status")
          .limit(1000);
        billingRows = (bRes.data || []) as Record<string, unknown>[];
      } catch {
        billingRows = [];
      }

      const allUsers = usersList?.data?.users || [];
      const newSignupsInWindow = allUsers.filter(
        (u) => u.created_at && u.created_at >= sinceIso
      ).length;

      const tierMrrMap: Record<string, number> = {
        agency: 797,
        scale: 497,
        growth: 297,
      };
      let liveMrr = 0;
      let payingCount = 0;

      for (const b of billingRows) {
        const tier = String(b.plan_tier || b.tier || "free").toLowerCase();
        const status = String(b.billing_status || "active").toLowerCase();
        if (status !== "paused" && tier !== "free") {
          payingCount += 1;
          liveMrr += tierMrrMap[tier] || 0;
        }
      }

      lines.push(
        `────────────────────`,
        `👑 <b>FOUNDER HQ PLATFORM PULSE</b>`,
        `👥 <b>Total Registered Accounts:</b> ${allUsers.length} <i>(+${newSignupsInWindow} new in window)</i>`,
        `💰 <b>Active Paying Members:</b> ${payingCount} · <b>Live MRR:</b> $${liveMrr.toLocaleString("en-US")}/mo`
      );
    } catch {
      // Non-fatal
    }
  }

  return lines.join("\n");
}

function mapSettingsForClient(
  row: TelegramSettingsRow,
  botUsername: string,
  userId: string
) {
  const effectiveBot = botUsername || DEFAULT_BOT_USERNAME;
  const effectiveCode =
    row.link_code || generateDeterministicFallbackCode(userId);
  const linkUrl = `https://t.me/${effectiveBot}?start=${encodeURIComponent(
    effectiveCode
  )}`;

  return {
    connected: Boolean(row.chat_id && row.chat_id.trim()),
    chatId: row.chat_id || "",
    telegramUsername: row.telegram_username || "",
    linkCode: effectiveCode,
    linkUrl,
    botUsername: effectiveBot,
    botConfigured: Boolean((process.env.TELEGRAM_BOT_TOKEN || "").trim()),
    enabled: row.enabled,
    notifyScrapes: row.notify_scrapes,
    notifyVerifications: row.notify_verifications,
    notifyChloe: row.notify_chloe,
    notifyZoe: row.notify_zoe,
    notifyDmsTickets: row.notify_dms_tickets,
    notifyBilling: row.notify_billing,
    reportDaily: row.report_daily,
    reportWeekly: row.report_weekly,
    reportMonthly: row.report_monthly,
  };
}

// ============================================================================
// GET /api/telegram — Load current user's Telegram link state + auto-setWebhook
// ============================================================================
export async function GET(req: NextRequest) {
  const { user, admin, error } = await authenticateRequest(req);
  if (!user || !admin) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  void ensureTelegramWebhookRegistered();

  const email = (user.email || "").trim().toLowerCase();
  const [row, botUsername] = await Promise.all([
    ensureUserSettingsRow(admin, user.id, email),
    resolveBotUsername(),
  ]);

  return NextResponse.json({
    ok: true,
    settings: mapSettingsForClient(row, botUsername, user.id),
  });
}

// ============================================================================
// POST /api/telegram — Inbound Telegram Bot Webhook (/start vcl_*) + App Actions
// ============================================================================
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  // BRANCH A: Unauthenticated Telegram Bot Webhook Update (when user taps "Start" in Telegram!)
  if (!authHeader && (body.update_id !== undefined || body.message)) {
    const expectedWebhookSecret = (
      process.env.TELEGRAM_WEBHOOK_SECRET || ""
    ).trim();
    if (expectedWebhookSecret) {
      const gotSecret =
        req.headers.get("x-telegram-bot-api-secret-token") || "";
      if (gotSecret !== expectedWebhookSecret) {
        return NextResponse.json({ ok: false }, { status: 401 });
      }
    }

    const msg = (
      body.message && typeof body.message === "object" ? body.message : {}
    ) as Record<string, unknown>;
    const text = String(msg.text || "").trim();
    const chat = (
      msg.chat && typeof msg.chat === "object" ? msg.chat : {}
    ) as Record<string, unknown>;
    const from = (
      msg.from && typeof msg.from === "object" ? msg.from : {}
    ) as Record<string, unknown>;

    const chatId = chat.id !== undefined ? String(chat.id) : "";
    const tgUser = String(from.username || from.first_name || "").trim();

    if (
      chatId &&
      text &&
      !text.startsWith("/start") &&
      founderInquiryChats.has(chatId)
    ) {
      await notifyFounderTelegram({
        category: "dm_ticket",
        html: [
          `📥 <b>NEW FOUNDER INQUIRY VIA @VoicelOSbot</b>`,
          `👤 <b>Visitor:</b> ${escapeTelegramHtml(tgUser || "Telegram Visitor")}`,
          `💬 <b>Message:</b> ${escapeTelegramHtml(text)}`,
          `🆔 <b>Telegram Chat:</b> <code>${escapeTelegramHtml(chatId)}</code>`,
        ].join("\n"),
      });
      await sendRawTelegramMessage({
        chatId,
        html: `✅ <b>Message received.</b>\nArnold will see this and follow up with you shortly.`,
      });
      return NextResponse.json({ ok: true, founderInquiryForwarded: true });
    }

    if (chatId && text.startsWith("/start")) {
      const parts = text.split(/\s+/);
      const startToken = (parts[1] || "").trim();
      const serviceAdmin = getSupabaseAdmin();

      if (startToken.startsWith("appt_") && serviceAdmin) {
        const { data: appointment } = await serviceAdmin
          .from("cell_appointments")
          .select("*")
          .eq("guest_telegram_token", startToken)
          .maybeSingle();
        if (appointment) {
          await serviceAdmin
            .from("cell_appointments")
            .update({
              guest_telegram_chat_id: chatId,
              updated_at: new Date().toISOString(),
            })
            .eq("id", appointment.id);
          const timezone = String(appointment.timezone || "America/Chicago");
          let formatted = String(appointment.starts_at);
          try {
            formatted = new Intl.DateTimeFormat("en-US", {
              timeZone: timezone,
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              timeZoneName: "short",
            }).format(new Date(String(appointment.starts_at)));
          } catch {
            formatted = new Date(String(appointment.starts_at)).toLocaleString();
          }
          await sendRawTelegramMessage({
            chatId,
            html: [
              `✅ <b>Appointment reminders locked in!</b>`,
              ``,
              `📅 <b>${escapeTelegramHtml(appointment.title)}</b>`,
              `🕒 ${escapeTelegramHtml(formatted)}`,
              `I'll ping you here 24 hours, 1 hour, and 30 minutes before the call.`,
            ].join("\n"),
            buttonText: "Join Video Call ↗",
            buttonUrl:
              String(appointment.video_join_url || "") ||
              `${getAppBaseUrl()}/calendar`,
          });
          await notifyUserTelegram({
            userId: String(appointment.owner_id),
            category: "dm_ticket",
            html: `🔔 <b>Guest connected Telegram reminders</b>\nGuest: ${escapeTelegramHtml(appointment.guest_name)}\nChat: <code>${escapeTelegramHtml(chatId)}</code>`,
          });
          await notifyFounderTelegram({
            category: "dm_ticket",
            html: `🔔 <b>Appointment guest connected Telegram reminders</b>\nGuest: ${escapeTelegramHtml(appointment.guest_name)}\nChat: <code>${escapeTelegramHtml(chatId)}</code>`,
          });
          return NextResponse.json({ ok: true, remindersLinked: true });
        }
      }

      if (startToken === "ask_founder") {
        founderInquiryChats.add(chatId);
        await sendRawTelegramMessage({
          chatId,
          html: [
            `👋 <b>Hey! You're connected to Arnold, founder of Voicel.</b>`,
            ``,
            `Drop your question + name/number right here and I'll ping his phone immediately.`,
          ].join("\n"),
        });
        return NextResponse.json({ ok: true, founderInquiryStarted: true });
      }

      if (serviceAdmin && startToken.startsWith("vcl_")) {
        const { data: matched } = await serviceAdmin
          .from("user_telegram_settings")
          .select("*")
          .eq("link_code", startToken)
          .maybeSingle();

        if (matched) {
          await serviceAdmin
            .from("user_telegram_settings")
            .update({
              chat_id: chatId,
              telegram_username: tgUser,
              enabled: true,
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", matched.user_id);

          await sendRawTelegramMessage({
            chatId,
            html: [
              `✅ <b>Voicel Revenue OS Connected!</b>`,
              ``,
              `Account: <code>${escapeTelegramHtml(matched.email)}</code>`,
              `You will now receive instant lock-screen alerts for AI Chloe scrapes, carrier verifications, AI Zoe &lt;15s calls, 1-on-1 DMs, and your Daily/Weekly/Monthly reports.`,
            ].join("\n"),
            buttonText: "Back to Voicel ↗",
            buttonUrl: `${getAppBaseUrl()}/inbox`,
          });

          return NextResponse.json({ ok: true, linked: true });
        }
      }

      await sendRawTelegramMessage({
        chatId,
        html: [
          `👋 <b>Voicel Revenue OS Bot</b>`,
          ``,
          `To connect your Voicel account in 1 tap, open <b>voicel.xyz/inbox</b> and click the green <b>Connect Telegram in 1 Click</b> button!`,
        ].join("\n"),
        buttonText: "Open Voicel Inbox ↗",
        buttonUrl: `${getAppBaseUrl()}/inbox`,
      });
    }

    return NextResponse.json({ ok: true });
  }

  // BRANCH B: Authenticated App User Actions
  const { user, admin, error } = await authenticateRequest(req);
  if (!user || !admin) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const email = (user.email || "").trim().toLowerCase();
  const action = String(body.action || "");
  const botUsername = await resolveBotUsername();
  const currentRow = await ensureUserSettingsRow(admin, user.id, email);

  if (action === "poll_bot_link") {
    void ensureTelegramWebhookRegistered();

    const { data: freshDbRow } = await admin
      .from("user_telegram_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (freshDbRow && String(freshDbRow.chat_id || "").trim()) {
      return NextResponse.json({
        ok: true,
        linked: true,
        settings: mapSettingsForClient(
          freshDbRow as TelegramSettingsRow,
          botUsername,
          user.id
        ),
      });
    }

    // Localhost fallback if webhook isn't active yet
    const botToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
    if (botToken) {
      try {
        const upRes = await fetch(
          `https://api.telegram.org/bot${botToken}/getUpdates?limit=50`,
          { cache: "no-store" }
        );
        const upJson = (await upRes.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        const updates = Array.isArray(upJson.result)
          ? (upJson.result as Record<string, unknown>[])
          : [];

        for (let i = updates.length - 1; i >= 0; i--) {
          const u = updates[i];
          const m = (
            u.message && typeof u.message === "object" ? u.message : {}
          ) as Record<string, unknown>;
          const txt = String(m.text || "").trim();
          if (currentRow.link_code && txt.includes(currentRow.link_code)) {
            const chatObj = (
              m.chat && typeof m.chat === "object" ? m.chat : {}
            ) as Record<string, unknown>;
            const fromObj = (
              m.from && typeof m.from === "object" ? m.from : {}
            ) as Record<string, unknown>;
            const foundChatId =
              chatObj.id !== undefined ? String(chatObj.id) : "";
            const foundUsername = String(
              fromObj.username || fromObj.first_name || ""
            ).trim();

            if (foundChatId) {
              const { data: savedRow } = await admin
                .from("user_telegram_settings")
                .update({
                  chat_id: foundChatId,
                  telegram_username: foundUsername,
                  enabled: true,
                  updated_at: new Date().toISOString(),
                })
                .eq("user_id", user.id)
                .select("*")
                .single();

              await sendRawTelegramMessage({
                chatId: foundChatId,
                html: [
                  `✅ <b>Voicel Revenue OS Connected!</b>`,
                  `Account: <code>${escapeTelegramHtml(email)}</code>`,
                  `Live notifications &amp; scheduled digests are now active on this phone.`,
                ].join("\n"),
                buttonText: "Back to Voicel ↗",
                buttonUrl: `${getAppBaseUrl()}/inbox`,
              });

              return NextResponse.json({
                ok: true,
                linked: true,
                settings: mapSettingsForClient(
                  (savedRow || currentRow) as TelegramSettingsRow,
                  botUsername,
                  user.id
                ),
              });
            }
          }
        }
      } catch {
        // Ignore when webhook is active
      }
    }

    return NextResponse.json({
      ok: true,
      linked: false,
      settings: mapSettingsForClient(currentRow, botUsername, user.id),
    });
  }

  if (action === "save_settings") {
    const patch: Record<string, unknown> = {
      email,
      updated_at: new Date().toISOString(),
    };

    if (typeof body.chatId === "string") patch.chat_id = body.chatId.trim();
    if (typeof body.enabled === "boolean") patch.enabled = body.enabled;
    if (typeof body.notifyScrapes === "boolean") {
      patch.notify_scrapes = body.notifyScrapes;
    }
    if (typeof body.notifyVerifications === "boolean") {
      patch.notify_verifications = body.notifyVerifications;
    }
    if (typeof body.notifyChloe === "boolean") {
      patch.notify_chloe = body.notifyChloe;
    }
    if (typeof body.notifyZoe === "boolean") {
      patch.notify_zoe = body.notifyZoe;
    }
    if (typeof body.notifyDmsTickets === "boolean") {
      patch.notify_dms_tickets = body.notifyDmsTickets;
    }
    if (typeof body.notifyBilling === "boolean") {
      patch.notify_billing = body.notifyBilling;
    }
    if (typeof body.reportDaily === "boolean") {
      patch.report_daily = body.reportDaily;
    }
    if (typeof body.reportWeekly === "boolean") {
      patch.report_weekly = body.reportWeekly;
    }
    if (typeof body.reportMonthly === "boolean") {
      patch.report_monthly = body.reportMonthly;
    }

    const { data: updated, error: upErr } = await admin
      .from("user_telegram_settings")
      .update(patch)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (upErr || !updated) {
      return NextResponse.json(
        { ok: false, error: upErr?.message || "Failed to save settings" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      settings: mapSettingsForClient(
        updated as TelegramSettingsRow,
        botUsername,
        user.id
      ),
    });
  }

  if (action === "disconnect") {
    const { data: cleared } = await admin
      .from("user_telegram_settings")
      .update({
        chat_id: "",
        telegram_username: "",
        link_code: generateLinkCode(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id)
      .select("*")
      .single();

    return NextResponse.json({
      ok: true,
      settings: mapSettingsForClient(
        (cleared || currentRow) as TelegramSettingsRow,
        botUsername,
        user.id
      ),
    });
  }

  if (action === "send_test") {
    const targetChatId = String(body.chatId || currentRow.chat_id || "").trim();
    if (!targetChatId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Click 'Connect Telegram in 1 Click' and tap Start in @VoicelOSbot first!",
        },
        { status: 400 }
      );
    }

    const sent = await sendRawTelegramMessage({
      chatId: targetChatId,
      html: [
        `🚀 <b>Voicel Live Telemetry Ping!</b>`,
        ``,
        `Account: <code>${escapeTelegramHtml(email)}</code>`,
        `🤖 AI Chloe · ⚡ AI Zoe (&lt;15s) · 📱 Carrier Verify · 💬 1-on-1 DMs &amp; Reports are locked onto this phone!`,
      ].join("\n"),
      buttonText: "Open Voicel Command ↗",
      buttonUrl: `${getAppBaseUrl()}/dashboard`,
    });

    if (!sent.ok) {
      return NextResponse.json(
        { ok: false, error: sent.error || "Telegram delivery failed" },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  }

  if (action === "send_report") {
    const rawPeriod = String(body.period || "daily").toLowerCase();
    const period: "daily" | "weekly" | "monthly" =
      rawPeriod === "weekly" || rawPeriod === "monthly" ? rawPeriod : "daily";

    if (!currentRow.chat_id) {
      return NextResponse.json(
        {
          ok: false,
          error: "Connect your Telegram first to receive executive reports.",
        },
        { status: 400 }
      );
    }

    const digestHtml = await buildAccountExecutiveDigestHtml({
      admin,
      userId: user.id,
      email,
      period,
    });

    const sent = await sendRawTelegramMessage({
      chatId: currentRow.chat_id,
      html: digestHtml,
      buttonText: isFounderEmail(email)
        ? "Open Founder HQ ↗"
        : "Open Voicel Command ↗",
      buttonUrl: `${getAppBaseUrl()}${
        isFounderEmail(email) ? "/founder" : "/dashboard"
      }`,
    });

    if (!sent.ok) {
      return NextResponse.json(
        { ok: false, error: sent.error || "Could not deliver report" },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, period });
  }

  if (action === "notify_event") {
    const eventKind = String(body.kind || "chloe");
    const title = escapeTelegramHtml(body.title || "AI Chloe Update");
    const summary = escapeTelegramHtml(
      body.summary || "Autonomous workflow completed."
    );
    const workspaceName = escapeTelegramHtml(
      body.workspaceName || "Living Cell"
    );

    const icon =
      eventKind === "scrape"
        ? "📥"
        : eventKind === "verify"
          ? "🛡️"
          : eventKind === "zoe"
            ? "⚡"
            : "🤖";

    const category =
      eventKind === "scrape"
        ? "scrape"
        : eventKind === "verify"
          ? "verify"
          : eventKind === "zoe"
            ? "zoe"
            : "chloe";

    const res = await notifyUserTelegram({
      userId: user.id,
      email,
      category,
      html: [
        `${icon} <b>${title}</b>`,
        `🏢 <b>Cell:</b> ${workspaceName}`,
        ``,
        summary,
      ].join("\n"),
      buttonText: "View in Voicel ↗",
      buttonUrl: `${getAppBaseUrl()}${String(body.href || "/prospects")}`,
    });

    return NextResponse.json({ ok: true, sent: res.sent });
  }

  return NextResponse.json(
    { ok: false, error: `Unknown Telegram action: ${action}` },
    { status: 400 }
  );
}