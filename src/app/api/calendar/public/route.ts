import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  appBaseUrl,
  createAppointmentVideoRoom,
  formatInTimezone,
  notifyAppointmentBooked,
  randomTelegramToken,
  sendTwilioSms,
  upsertBookingProspect,
  zonedTimeToUtc,
  type AppointmentRow,
  type CalendarProfileRow,
} from "@/lib/calendar";

export const dynamic = "force-dynamic";

function missingOptionalColumn(error: { code?: string; message?: string } | null): string | null {
  if (!error) return null;
  const message = String(error.message || "");
  if (error.code !== "PGRST204" && !/schema cache|could not find the '.*' column/i.test(message)) return null;
  const match = message.match(/(?:'([^']+)' column|column ['"]([^'"]+)['"]|Could not find the '([^']+)' column)/i);
  return match?.[1] || match?.[2] || match?.[3] || null;
}

async function insertCalendarRow(
  admin: ReturnType<typeof getSupabaseAdmin>,
  table: "cell_calendar_profiles" | "cell_appointments",
  initialPayload: Record<string, unknown>,
  optionalColumns: string[]
) {
  if (!admin) return { data: null, error: { message: "Supabase unavailable" } };
  let payload = { ...initialPayload };
  for (let attempt = 0; attempt <= optionalColumns.length; attempt += 1) {
    const result = await admin.from(table).insert(payload).select("*").single();
    if (!result.error) return result;
    const missing = missingOptionalColumn(result.error);
    const columnToRemove =
      (missing && optionalColumns.includes(missing) ? missing : null) ||
      optionalColumns.find((column) => column in payload);
    if (!columnToRemove) return result;
    payload = { ...payload };
    delete payload[columnToRemove];
  }
  return { data: null, error: { message: "Unable to insert after optional-column fallback." } };
}

const FOUNDER_EMAILS = [
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
];

const DEMO_AVAILABILITY = {
  mon: { enabled: true, start: "09:00", end: "18:00" },
  tue: { enabled: true, start: "09:00", end: "18:00" },
  wed: { enabled: true, start: "09:00", end: "18:00" },
  thu: { enabled: true, start: "09:00", end: "18:00" },
  fri: { enabled: true, start: "09:00", end: "18:00" },
  sat: { enabled: false, start: "10:00", end: "14:00" },
  sun: { enabled: false, start: "10:00", end: "14:00" },
};

function weekdayKey(dateText: string): string {
  const [year, month, day] = dateText.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][weekday];
}

async function findOrSeedDemoProfile() {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data: existing } = await admin
    .from("cell_calendar_profiles")
    .select("*")
    .eq("slug", "voicel-demo")
    .maybeSingle();
  if (existing) return existing as CalendarProfileRow;

  let ownerId = "";
  try {
    const users = await admin.auth.admin.listUsers({ page: 1, perPage: 100 });
    const founder = users.data.users.find((user) =>
      FOUNDER_EMAILS.includes((user.email || "").trim().toLowerCase())
    );
    ownerId = founder?.id || "";
  } catch {
    ownerId = "";
  }
  if (!ownerId) {
    const { data: founderCell } = await admin
      .from("living_cells")
      .select("id,owner_id")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (founderCell?.owner_id) ownerId = String(founderCell.owner_id);
  }
  if (!ownerId) return null;

  let workspaceId = "";
  const { data: founderCell } = await admin
    .from("living_cells")
    .select("id")
    .eq("owner_id", ownerId)
    .order("is_house", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (founderCell?.id) {
    workspaceId = String(founderCell.id);
  } else {
    const { data: createdCell } = await admin
      .from("living_cells")
      .insert({
        owner_id: ownerId,
        name: "Voicel House View",
        industry: "Software",
        is_house: true,
        status: "active",
        plan_tier: "agency",
      })
      .select("id")
      .maybeSingle();
    if (createdCell?.id) workspaceId = String(createdCell.id);
  }
  if (!workspaceId) return null;

  const result = await insertCalendarRow(
    admin,
    "cell_calendar_profiles",
    {
      workspace_id: workspaceId,
      owner_id: ownerId,
      slug: "voicel-demo",
      title: "15-Minute Voicel Demo",
      subtitle: "See AI Zoe, 1-Tap Video Consults, and Zero-CSV Chrome extraction.",
      host_name: "Arnold",
      duration_min: 15,
      timezone: "America/Chicago",
      availability_json: DEMO_AVAILABILITY,
      buffer_min: 15,
      auto_create_video_room: true,
      is_founder_demo: true,
    },
    ["availability_json", "booking_link", "is_founder_demo", "auto_create_video_room", "buffer_min", "subtitle", "host_name"]
  );
  return result.data ? (result.data as CalendarProfileRow) : null;
}

async function findProfile(slug: string) {
  const admin = getSupabaseAdmin();
  if (!admin) return { admin: null, profile: null };
  const { data } = await admin
    .from("cell_calendar_profiles")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  return { admin, profile: data as CalendarProfileRow | null };
}

export async function GET(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  }
  const slug = (req.nextUrl.searchParams.get("slug") || "").trim();
  const date = (req.nextUrl.searchParams.get("date") || "").trim();
  if (!slug) return NextResponse.json({ ok: false, error: "slug is required" }, { status: 400 });

  let profile: CalendarProfileRow | null = null;
  if (slug === "voicel-demo") {
    profile = await findOrSeedDemoProfile();
  } else {
    const found = await findProfile(slug);
    profile = found.profile;
  }
  if (!profile) return NextResponse.json({ ok: true, profile: null, slots: [] });
  if (!date) {
    return NextResponse.json({ ok: true, profile, slots: [] });
  }

  const key = weekdayKey(date);
  const day = profile.availability_json?.[key];
  if (!day?.enabled || !day.start || !day.end) {
    return NextResponse.json({ ok: true, profile, slots: [] });
  }

  const duration = Math.max(15, Number(profile.duration_min || 15));
  const buffer = Math.max(0, Number(profile.buffer_min || 0));
  const slots: string[] = [];
  let cursor = zonedTimeToUtc(date, day.start, profile.timezone);
  const end = zonedTimeToUtc(date, day.end, profile.timezone);
  const now = Date.now();
  const { data: appointments } = await admin
    .from("cell_appointments")
    .select("starts_at,ends_at")
    .eq("workspace_id", profile.workspace_id)
    .eq("status", "confirmed")
    .gte("ends_at", new Date(cursor.getTime()).toISOString())
    .lt("starts_at", end.toISOString());

  while (cursor.getTime() + duration * 60_000 <= end.getTime()) {
    const slotEnd = new Date(cursor.getTime() + duration * 60_000);
    const slotStartMs = cursor.getTime();
    const blocked = (appointments || []).some((row) => {
      const start = new Date(String(row.starts_at)).getTime() - buffer * 60_000;
      const endBooked = new Date(String(row.ends_at)).getTime() + buffer * 60_000;
      return slotStartMs < endBooked && slotEnd.getTime() > start;
    });
    if (slotStartMs > now && !blocked) slots.push(cursor.toISOString());
    cursor = new Date(cursor.getTime() + 30 * 60_000);
  }

  return NextResponse.json({ ok: true, profile, slots });
}

export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  }
  const body = await req.json().catch(() => ({}));
  const slug = String(body.slug || "").trim();
  const guestName = String(body.guestName || "").trim();
  const startsAtText = String(body.startsAt || "").trim();
  if (!slug || !guestName || !startsAtText) {
    return NextResponse.json({ ok: false, error: "Slug, guestName, and startsAt are required" }, { status: 400 });
  }

  let profile: CalendarProfileRow | null = null;
  if (slug === "voicel-demo") {
    profile = await findOrSeedDemoProfile();
  } else {
    profile = (await findProfile(slug)).profile;
  }
  if (!profile) return NextResponse.json({ ok: false, error: "Calendar not found" }, { status: 404 });

  const startsAt = new Date(startsAtText);
  if (Number.isNaN(startsAt.getTime())) {
    return NextResponse.json({ ok: false, error: "Invalid appointment time" }, { status: 400 });
  }
  const durationMin = Number(body.durationMin || profile.duration_min || 15);
  const endsAt = new Date(startsAt.getTime() + durationMin * 60_000);
  const buffer = Math.max(0, Number(profile.buffer_min || 0));

  const { data: overlaps } = await admin
    .from("cell_appointments")
    .select("id")
    .eq("workspace_id", profile.workspace_id)
    .eq("status", "confirmed")
    .lt("starts_at", new Date(endsAt.getTime() + buffer * 60_000).toISOString())
    .gt("ends_at", new Date(startsAt.getTime() - buffer * 60_000).toISOString())
    .limit(1);
  if (overlaps && overlaps.length > 0) {
    return NextResponse.json({ ok: false, error: "That slot was just booked. Please choose another time." }, { status: 409 });
  }

  const guestEmail = String(body.guestEmail || "").trim();
  const guestPhone = String(body.guestPhone || "").trim();
  const guestNotes = String(body.guestNotes || "").trim();
  const guestCompany = String(body.guestCompany || "").trim();
  const title = String(body.title || profile.title).trim();

  let roomId: string | null = null;
  let videoJoinUrl = "";
  let hostVideoJoinUrl = "";
  if (profile.auto_create_video_room) {
    const room = await createAppointmentVideoRoom({
      admin,
      workspaceId: profile.workspace_id,
      ownerId: profile.owner_id,
      prospectId: null,
      guestName,
      guestPhone,
      startsAt: startsAt.toISOString(),
      durationMin,
      title,
      baseUrl: appBaseUrl(req.url),
    });
    roomId = room.roomId;
    videoJoinUrl = room.videoJoinUrl;
    hostVideoJoinUrl = room.hostVideoJoinUrl;
  }

  const guestTelegramToken = randomTelegramToken();
  const appointmentResult = await insertCalendarRow(
    admin,
    "cell_appointments",
    {
      workspace_id: profile.workspace_id,
      owner_id: profile.owner_id,
      calendar_profile_id: profile.id,
      prospect_id: null,
      video_room_id: roomId,
      guest_name: guestName,
      guest_email: guestEmail,
      guest_phone: guestPhone,
      guest_notes: guestNotes,
      title,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      duration_min: durationMin,
      timezone: profile.timezone,
      status: "confirmed",
      source: "guest",
      guest_telegram_token: guestTelegramToken,
      video_join_url: videoJoinUrl || null,
      host_video_join_url: hostVideoJoinUrl || null,
      confirmation_sent_at: new Date().toISOString(),
    },
    [
      "calendar_profile_id",
      "prospect_id",
      "video_room_id",
      "guest_telegram_token",
      "guest_telegram_chat_id",
      "video_join_url",
      "host_video_join_url",
      "confirmation_sent_at",
      "source",
      "duration_min",
      "timezone",
      "meeting_url",
    ]
  );
  const appointment = appointmentResult.data;
  const error = appointmentResult.error;
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  const appt = appointment as AppointmentRow;
  const prospectId = await upsertBookingProspect({
    admin,
    workspaceId: profile.workspace_id,
    ownerId: profile.owner_id,
    prospectId: String(body.prospectId || "") || null,
    guestName,
    guestEmail,
    guestPhone,
    guestCompany,
    guestNotes,
    title,
    startsAt: startsAt.toISOString(),
    timezone: profile.timezone,
    includeInCrm: true,
  });
  if (prospectId || roomId || videoJoinUrl || hostVideoJoinUrl) {
    await admin
      .from("cell_appointments")
      .update({
        prospect_id: prospectId,
        video_room_id: roomId,
        video_join_url: videoJoinUrl || null,
        host_video_join_url: hostVideoJoinUrl || null,
      })
      .eq("id", appt.id)
      .eq("workspace_id", profile.workspace_id);
  }
  await notifyAppointmentBooked({
    admin,
    profile,
    appointment: appt,
    baseUrl: appBaseUrl(req.url),
    source: "guest",
  });
  if (guestPhone) {
    await sendTwilioSms(
      guestPhone,
      `Confirmed: ${title} on ${formatInTimezone(startsAt.toISOString(), profile.timezone)}.${videoJoinUrl ? ` Video: ${videoJoinUrl}` : ""}`
    );
  }

  return NextResponse.json({
    ok: true,
    appointment: appt,
    videoJoinUrl,
    telegramReminderDeepLink: `https://t.me/VoicelOSbot?start=${guestTelegramToken}`,
  });
}
