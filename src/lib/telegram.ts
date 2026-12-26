import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type TelegramEventCategory =
  | "scrape"
  | "verify"
  | "chloe"
  | "zoe"
  | "dm_ticket"
  | "billing"
  | "report_daily"
  | "report_weekly"
  | "report_monthly"
  | "test";

export interface TelegramSettingsRow {
  user_id: string;
  email: string;
  chat_id: string;
  telegram_username: string;
  link_code: string | null;
  enabled: boolean;
  notify_scrapes: boolean;
  notify_verifications: boolean;
  notify_chloe: boolean;
  notify_zoe: boolean;
  notify_dms_tickets: boolean;
  notify_billing: boolean;
  report_daily: boolean;
  report_weekly: boolean;
  report_monthly: boolean;
}

const FOUNDER_PRIMARY_EMAIL = "getvoicel@gmail.com";

export function escapeTelegramHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getServiceSupabase(): SupabaseClient | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function sendRawTelegramMessage(opts: {
  chatId: string;
  html: string;
  botTokenOverride?: string;
  buttonText?: string;
  buttonUrl?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const token = (
    opts.botTokenOverride ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ""
  ).trim();
  const chatId = opts.chatId.trim();

  if (!token) {
    return { ok: false, error: "TELEGRAM_BOT_TOKEN is not configured" };
  }
  if (!chatId) {
    return { ok: false, error: "Telegram chat_id is empty" };
  }

  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text: opts.html,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };

  if (opts.buttonText && opts.buttonUrl) {
    payload.reply_markup = {
      inline_keyboard: [[{ text: opts.buttonText, url: opts.buttonUrl }]],
    };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );

    const data = (await res.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: String(data.description || `Telegram HTTP ${res.status}`),
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Telegram network error",
    };
  }
}

function isCategoryEnabled(
  row: TelegramSettingsRow,
  category: TelegramEventCategory
): boolean {
  if (category === "test") return true;
  if (!row.enabled) return false;

  switch (category) {
    case "scrape":
      return row.notify_scrapes;
    case "verify":
      return row.notify_verifications;
    case "chloe":
      return row.notify_chloe;
    case "zoe":
      return row.notify_zoe;
    case "dm_ticket":
      return row.notify_dms_tickets;
    case "billing":
      return row.notify_billing;
    case "report_daily":
      return row.report_daily;
    case "report_weekly":
      return row.report_weekly;
    case "report_monthly":
      return row.report_monthly;
    default:
      return true;
  }
}

/**
 * Fires a formatted HTML Telegram notification to a specific user (by userId or email),
 * respecting their saved toggle preferences. Never throws so API routes stay fast & safe.
 */
export async function notifyUserTelegram(opts: {
  userId?: string | null;
  email?: string | null;
  category: TelegramEventCategory;
  html: string;
  buttonText?: string;
  buttonUrl?: string;
  alsoCopyFounder?: boolean;
}): Promise<{ sent: boolean; reason?: string }> {
  try {
    const admin = getServiceSupabase();
    const fallbackFounderChatId = (
      process.env.TELEGRAM_FOUNDER_CHAT_ID || ""
    ).trim();

    let targetRow: TelegramSettingsRow | null = null;

    if (admin) {
      if (opts.userId) {
        const { data } = await admin
          .from("user_telegram_settings")
          .select("*")
          .eq("user_id", opts.userId)
          .maybeSingle();
        if (data) targetRow = data as TelegramSettingsRow;
      }

      if (!targetRow && opts.email) {
        const cleanEmail = opts.email.trim().toLowerCase();
        const { data } = await admin
          .from("user_telegram_settings")
          .select("*")
          .ilike("email", cleanEmail)
          .maybeSingle();
        if (data) targetRow = data as TelegramSettingsRow;
      }
    }

    let primarySent = false;

    if (targetRow && targetRow.chat_id) {
      if (!isCategoryEnabled(targetRow, opts.category)) {
        return { sent: false, reason: "Category toggled off by user" };
      }
      const res = await sendRawTelegramMessage({
        chatId: targetRow.chat_id,
        html: opts.html,
        buttonText: opts.buttonText,
        buttonUrl: opts.buttonUrl,
      });
      primarySent = res.ok;
    } else if (
      opts.email &&
      opts.email.trim().toLowerCase() === FOUNDER_PRIMARY_EMAIL &&
      fallbackFounderChatId
    ) {
      const res = await sendRawTelegramMessage({
        chatId: fallbackFounderChatId,
        html: opts.html,
        buttonText: opts.buttonText,
        buttonUrl: opts.buttonUrl,
      });
      primarySent = res.ok;
    }

    // Optional Founder Mirror (e.g., when a client DMs Founder or opens a Support Ticket)
    if (opts.alsoCopyFounder && admin) {
      const isAlreadyFounder =
        opts.email?.trim().toLowerCase() === FOUNDER_PRIMARY_EMAIL;
      if (!isAlreadyFounder) {
        const { data: founderRow } = await admin
          .from("user_telegram_settings")
          .select("*")
          .ilike("email", FOUNDER_PRIMARY_EMAIL)
          .maybeSingle();

        const fChatId =
          (founderRow as TelegramSettingsRow | null)?.chat_id ||
          fallbackFounderChatId;

        if (
          fChatId &&
          fChatId !== targetRow?.chat_id &&
          (!founderRow ||
            isCategoryEnabled(founderRow as TelegramSettingsRow, opts.category))
        ) {
          await sendRawTelegramMessage({
            chatId: fChatId,
            html: opts.html,
            buttonText: opts.buttonText,
            buttonUrl: opts.buttonUrl,
          });
        }
      }
    }

    return { sent: primarySent };
  } catch {
    return { sent: false, reason: "Silent catch" };
  }
}

/**
 * Convenience helper to ping Founder HQ directly (new DMs, new Support Tickets, new Stripe Signups).
 */
export async function notifyFounderTelegram(opts: {
  category: TelegramEventCategory;
  html: string;
  buttonText?: string;
  buttonUrl?: string;
}): Promise<{ sent: boolean }> {
  const res = await notifyUserTelegram({
    email: FOUNDER_PRIMARY_EMAIL,
    category: opts.category,
    html: opts.html,
    buttonText: opts.buttonText,
    buttonUrl: opts.buttonUrl,
  });
  return { sent: res.sent };
}