import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase";
import { escapeTelegramHtml, notifyFounderTelegram, notifyUserTelegram, sendRawTelegramMessage } from "@/lib/telegram";
import { formatInTimezone, sendTwilioSms, type AppointmentRow, type CalendarProfileRow } from "@/lib/calendar";

export const dynamic = "force-dynamic";

const FOUNDER_EMAILS = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

async function isAuthorized(req: NextRequest, admin: SupabaseClient): Promise<boolean> {
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (cronSecret && auth === cronSecret) return true;
  if (auth) {
    const { data } = await admin.auth.getUser(auth);
    const email = data.user?.email?.trim().toLowerCase() || "";
    if (FOUNDER_EMAILS.has(email)) return true;
  }
  if (req.headers.get("vercel-cron") || req.headers.get("user-agent")?.toLowerCase().includes("vercel-cron")) return true;
  if (!cronSecret && req.nextUrl.hostname === "localhost") return true;
  return false;
}

export async function runCalendarReminderSweep(): Promise<{
  sent24h: number;
  sent1h: number;
  sent30m: number;
}> {
  const admin = getSupabaseAdmin();
  if (!admin) return { sent24h: 0, sent1h: 0, sent30m: 0 };

  const now = Date.now();
  const upper = new Date(now + 25 * 60 * 60 * 1000).toISOString();
  const { data: appointments } = await admin
    .from("cell_appointments")
    .select("*")
    .eq("status", "confirmed")
    .gt("starts_at", new Date(now).toISOString())
    .lte("starts_at", upper);

  let sent24h = 0;
  let sent1h = 0;
  let sent30m = 0;
  for (const raw of appointments || []) {
    const appointment = raw as AppointmentRow;
    const start = new Date(appointment.starts_at).getTime();
    const diffMinutes = (start - now) / 60_000;
    let window: "24h" | "1h" | "30m" | null = null;
    if (!appointment.reminded_24h_at && diffMinutes >= 1380 && diffMinutes <= 1500) window = "24h";
    else if (!appointment.reminded_1h_at && diffMinutes >= 45 && diffMinutes <= 70) window = "1h";
    else if (!appointment.reminded_30m_at && diffMinutes >= 15 && diffMinutes <= 38) window = "30m";
    if (!window) continue;

    const stampColumn =
      window === "24h"
        ? "reminded_24h_at"
        : window === "1h"
          ? "reminded_1h_at"
          : "reminded_30m_at";
    await admin
      .from("cell_appointments")
      .update({ [stampColumn]: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", appointment.id)
      .is(stampColumn, null);

    const { data: profileData } = await admin
      .from("cell_calendar_profiles")
      .select("*")
      .eq("id", appointment.calendar_profile_id)
      .maybeSingle();
    const profile = (profileData as CalendarProfileRow | null) || null;
    const timezone = profile?.timezone || appointment.timezone || "America/Chicago";
    const when = formatInTimezone(appointment.starts_at, timezone);
    const label =
      window === "24h"
        ? "24-Hour Reminder"
        : window === "1h"
          ? "1-Hour Reminder"
          : "30-Minute Starting Soon Reminder";
    const hostHtml = [
      `⏰ <b>${label}</b>`,
      `📅 <b>${escapeTelegramHtml(appointment.title)}</b>`,
      `👤 <b>Guest:</b> ${escapeTelegramHtml(appointment.guest_name)}`,
      `📱 <b>Phone:</b> ${escapeTelegramHtml(appointment.guest_phone || "Not provided")}`,
      `🕒 <b>When:</b> ${escapeTelegramHtml(when)}`,
      `📝 <b>Notes:</b> ${escapeTelegramHtml(appointment.guest_notes || "None")}`,
    ].join("\n");
    await notifyUserTelegram({
      userId: appointment.owner_id,
      category: "dm_ticket",
      html: hostHtml,
      buttonText: "Open Host Video Room ↗",
      buttonUrl: appointment.host_video_join_url || appointment.video_join_url || "https://voicel.xyz/calendar",
    });
    if (profile?.is_founder_demo) {
      await notifyFounderTelegram({
        category: "dm_ticket",
        html: hostHtml,
        buttonText: "Open Host Video Room ↗",
        buttonUrl: appointment.host_video_join_url || appointment.video_join_url || "https://voicel.xyz/calendar",
      });
    }

    const guestHtml = [
      `⏰ <b>${label}</b>`,
      `📅 <b>${escapeTelegramHtml(appointment.title)}</b>`,
      `🕒 ${escapeTelegramHtml(when)}`,
      `Your video consultation is almost ready.`,
    ].join("\n");
    if (appointment.guest_telegram_chat_id) {
      await sendRawTelegramMessage({
        chatId: appointment.guest_telegram_chat_id,
        html: guestHtml,
        buttonText: "Join Video Call ↗",
        buttonUrl: appointment.video_join_url || "https://voicel.xyz/demo",
      });
    }
    if (appointment.guest_phone) {
      await sendTwilioSms(
        appointment.guest_phone,
        `${label}: ${appointment.title} at ${when}.${appointment.video_join_url ? ` Join: ${appointment.video_join_url}` : ""}`
      );
    }

    if (window === "24h") sent24h += 1;
    if (window === "1h") sent1h += 1;
    if (window === "30m") sent30m += 1;
  }

  return { sent24h, sent1h, sent30m };
}

export async function GET(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  }
  if (!(await isAuthorized(req, admin))) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const result = await runCalendarReminderSweep();
  return NextResponse.json({ ok: true, ...result, ranAt: new Date().toISOString() });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
