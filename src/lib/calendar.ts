import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { escapeTelegramHtml, notifyFounderTelegram, notifyUserTelegram } from "@/lib/telegram";

export interface CalendarProfileRow {
  id: string;
  workspace_id: string;
  owner_id: string;
  slug: string;
  title: string;
  subtitle: string;
  host_name: string;
  duration_min: number;
  timezone: string;
  availability_json: Record<string, { enabled?: boolean; start?: string; end?: string }>;
  buffer_min: number;
  auto_create_video_room: boolean;
  is_founder_demo: boolean;
  booking_link: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentRow {
  id: string;
  workspace_id: string;
  owner_id: string;
  calendar_profile_id: string | null;
  prospect_id: string | null;
  video_room_id: string | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  guest_notes: string;
  title: string;
  starts_at: string;
  ends_at: string;
  duration_min: number;
  timezone: string;
  status: string;
  source: "guest" | "host";
  guest_telegram_token: string | null;
  guest_telegram_chat_id: string | null;
  video_join_url: string | null;
  host_video_join_url: string | null;
  reminded_24h_at: string | null;
  reminded_1h_at: string | null;
  reminded_30m_at: string | null;
  confirmation_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export function cleanSlug(raw: string): string {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function randomVideoSlug(): string {
  const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let value = "";
  for (let i = 0; i < 8; i += 1) {
    value += chars[crypto.randomInt(0, chars.length)];
  }
  return value;
}

export function randomTelegramToken(): string {
  return `appt_${crypto.randomBytes(9).toString("hex")}`;
}

export function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return digits ? `+${digits}` : "";
}

export function appBaseUrl(reqUrl?: string): string {
  const envUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    ""
  ).trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  if (reqUrl) {
    try {
      const url = new URL(reqUrl);
      if (!url.hostname.includes("localhost")) return `${url.protocol}//${url.host}`;
    } catch {
      // Fall through to production.
    }
  }
  return "https://voicel.xyz";
}

export function formatInTimezone(iso: string, timezone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(date);
  } catch {
    return date.toLocaleString("en-US");
  }
}

function partsInTimezone(date: Date, timezone: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || "";
  const weekdays: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: weekdays[get("weekday")] ?? 0,
  };
}

export function zonedTimeToUtc(dateText: string, timeText: string, timezone: string): Date {
  const [year, month, day] = dateText.split("-").map(Number);
  const [hour, minute] = timeText.split(":").map(Number);
  let guess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  for (let i = 0; i < 3; i += 1) {
    const actual = partsInTimezone(guess, timezone);
    const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
    const actualAsUtc = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute, 0);
    const difference = desiredAsUtc - actualAsUtc;
    guess = new Date(guess.getTime() + difference);
  }
  return guess;
}

export async function sendTwilioSms(to: string, body: string): Promise<boolean> {
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const from =
    (process.env.TWILIO_FROM_NUMBER || "").trim() ||
    (process.env.VOICEL_TWILIO_FROM_NUMBER || "").trim();
  const e164 = normalizePhone(to);
  if (!accountSid || !authToken || !from || !e164) return false;
  try {
    const basic = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const form = new URLSearchParams({ To: e164, From: from, Body: body });
    const res = await fetch(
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
    return res.ok;
  } catch {
    return false;
  }
}

export async function createAppointmentVideoRoom(opts: {
  admin: SupabaseClient;
  workspaceId: string;
  ownerId: string;
  prospectId: string | null;
  guestName: string;
  guestPhone: string;
  startsAt: string;
  durationMin: number;
  title: string;
  baseUrl: string;
}): Promise<{ roomId: string | null; videoSlug: string | null; videoJoinUrl: string; hostVideoJoinUrl: string }> {
  let videoSlug = randomVideoSlug();
  for (let i = 0; i < 5; i += 1) {
    const { data: existing } = await opts.admin
      .from("video_consult_rooms")
      .select("id")
      .eq("slug", videoSlug)
      .maybeSingle();
    if (!existing) break;
    videoSlug = randomVideoSlug();
  }

  let dailyRoomUrl = "demo";
  const dailyApiKey = (process.env.DAILY_API_KEY || "").trim();
  const expiresAt = new Date(new Date(opts.startsAt).getTime() + 4 * 60 * 60 * 1000);
  if (dailyApiKey) {
    try {
      const dailyRes = await fetch("https://api.daily.co/v1/rooms", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${dailyApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `voicel-${videoSlug}`,
          properties: {
            exp: Math.floor(expiresAt.getTime() / 1000),
            enable_chat: true,
            enable_screenshare: true,
            start_video_off: false,
            start_audio_off: false,
          },
        }),
        cache: "no-store",
      });
      const dailyData = (await dailyRes.json().catch(() => ({}))) as { url?: string };
      if (dailyRes.ok && dailyData.url) dailyRoomUrl = dailyData.url;
    } catch {
      dailyRoomUrl = "demo";
    }
  }

  const videoJoinUrl = `${opts.baseUrl}/room/${videoSlug}`;
  const hostVideoJoinUrl = `${videoJoinUrl}?host=1`;
  const { data: room } = await opts.admin
    .from("video_consult_rooms")
    .insert({
      slug: videoSlug,
      workspace_id: opts.workspaceId,
      prospect_id: opts.prospectId,
      prospect_name: opts.guestName,
      prospect_phone: opts.guestPhone,
      daily_room_name: `voicel-${videoSlug}`,
      daily_room_url: dailyRoomUrl,
      quote_title: "Written Estimate",
      quote_amount_usd: null,
      quote_link_url: null,
      status: "waiting",
      created_by: opts.ownerId,
    })
    .select("id")
    .maybeSingle();

  return {
    roomId: room?.id ? String(room.id) : null,
    videoSlug,
    videoJoinUrl,
    hostVideoJoinUrl,
  };
}

export async function upsertBookingProspect(opts: {
  admin: SupabaseClient;
  workspaceId: string;
  ownerId: string;
  prospectId?: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestCompany?: string;
  guestNotes: string;
  title: string;
  startsAt: string;
  timezone: string;
  includeInCrm?: boolean;
}): Promise<string | null> {
  if (opts.includeInCrm === false) return null;

  if (opts.prospectId) {
    const { data: existing } = await opts.admin
      .from("cell_prospects")
      .select("id,name,company,email,phone,phone_e164,status")
      .eq("id", opts.prospectId)
      .eq("workspace_id", opts.workspaceId)
      .maybeSingle();
    if (existing?.id) {
      await opts.admin
        .from("cell_prospects")
        .update({
          name: opts.guestName,
          company: opts.guestCompany?.trim() || existing.company || opts.guestName,
          email: opts.guestEmail || existing.email || null,
          phone: opts.guestPhone || existing.phone || null,
          phone_e164: normalizePhone(opts.guestPhone) || existing.phone_e164 || null,
          status: "Meeting booked",
          next_step: `Book: ${opts.title}`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", String(existing.id));
      await appendBookingNote(opts, String(existing.id));
      return String(existing.id);
    }
  }

  const guestPhoneLast10 = normalizePhone(opts.guestPhone).replace(/\D/g, "").slice(-10);
  const guestEmail = opts.guestEmail.trim().toLowerCase();
  let existing: Record<string, unknown> | null = null;
  if (guestPhoneLast10 || guestEmail) {
    const { data: prospects } = await opts.admin
      .from("cell_prospects")
      .select("id,name,company,email,phone,phone_e164,status")
      .eq("workspace_id", opts.workspaceId)
      .limit(500);
    existing = (prospects || []).find((prospect) => {
      const emailMatches =
        guestEmail &&
        String(prospect.email || "").trim().toLowerCase() === guestEmail;
      const phoneDigits = String(prospect.phone_e164 || prospect.phone || "").replace(/\D/g, "").slice(-10);
      const phoneMatches = guestPhoneLast10 && phoneDigits === guestPhoneLast10;
      return Boolean(emailMatches || phoneMatches);
    }) as Record<string, unknown> | null;
  }

  if (existing?.id) {
    const prospectId = String(existing.id);
    await opts.admin
      .from("cell_prospects")
      .update({
        name: opts.guestName || String(existing.name || ""),
        company: opts.guestCompany?.trim() || String(existing.company || "").trim() || opts.guestName,
        email: opts.guestEmail || String(existing.email || "") || null,
        phone: opts.guestPhone || String(existing.phone || "") || null,
        phone_e164: normalizePhone(opts.guestPhone) || String(existing.phone_e164 || "") || null,
        status: "Meeting booked",
        next_step: `Book: ${opts.title}`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", prospectId)
      .eq("workspace_id", opts.workspaceId);
    await appendBookingNote(opts, prospectId);
    return prospectId;
  }

  const clientRef = `calendar-${crypto.randomBytes(8).toString("hex")}`;
  const { data: prospect } = await opts.admin
    .from("cell_prospects")
    .insert({
      workspace_id: opts.workspaceId,
      owner_id: opts.ownerId,
      client_ref_id: clientRef,
      name: opts.guestName,
      company: opts.guestCompany?.trim() || opts.guestName,
      phone: opts.guestPhone,
      phone_e164: normalizePhone(opts.guestPhone) || null,
      email: opts.guestEmail,
      status: "Meeting booked",
      next_step: `Book: ${opts.title}`,
      rep_owner: null,
    })
    .select("id")
    .maybeSingle();

  if (!prospect?.id) return null;
  const prospectId = String(prospect.id);
  await appendBookingNote(opts, prospectId);
  return prospectId;
}

async function appendBookingNote(
  opts: Parameters<typeof upsertBookingProspect>[0],
  prospectId: string
) {
  await opts.admin.from("cell_prospect_notes").insert({
    workspace_id: opts.workspaceId,
    prospect_id: prospectId,
    owner_id: opts.ownerId,
    author: "Voicel Calendar",
    channel: "CALENDAR",
    body: `[CALENDAR BOOKED] ${opts.title} — ${formatInTimezone(opts.startsAt, opts.timezone)}${opts.guestNotes ? ` — ${opts.guestNotes}` : ""}`,
  });
}

export async function notifyAppointmentBooked(opts: {
  admin: SupabaseClient;
  profile: CalendarProfileRow;
  appointment: AppointmentRow;
  baseUrl: string;
  source: "guest" | "host";
}): Promise<void> {
  const when = formatInTimezone(opts.appointment.starts_at, opts.profile.timezone);
  const html = [
    `📅 <b>${opts.appointment.source === "host" ? "HOST-BOOKED APPOINTMENT" : "NEW APPOINTMENT BOOKED"}</b>`,
    `👤 <b>Guest:</b> ${escapeTelegramHtml(opts.appointment.guest_name)}`,
    `✉️ <b>Email:</b> ${escapeTelegramHtml(opts.appointment.guest_email || "Not provided")}`,
    `📱 <b>Phone:</b> ${escapeTelegramHtml(opts.appointment.guest_phone || "Not provided")}`,
    `🕒 <b>When:</b> ${escapeTelegramHtml(when)}`,
    `📝 <b>Notes:</b> ${escapeTelegramHtml(opts.appointment.guest_notes || "None")}`,
    `📍 <b>Source:</b> ${opts.appointment.source === "host" ? "Booked by You" : "Guest Self-Booked"}`,
  ].join("\n");
  await notifyUserTelegram({
    userId: opts.profile.owner_id,
    category: "dm_ticket",
    html,
    buttonText: "Open Host Video Room ↗",
    buttonUrl: opts.appointment.host_video_join_url || opts.appointment.video_join_url || `${opts.baseUrl}/calendar`,
  });
  if (opts.profile.is_founder_demo) {
    await notifyFounderTelegram({
      category: "dm_ticket",
      html,
      buttonText: "Open Host Video Room ↗",
      buttonUrl: opts.appointment.host_video_join_url || opts.appointment.video_join_url || `${opts.baseUrl}/calendar`,
    });
  }
}
