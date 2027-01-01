import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveCellAccess } from "@/lib/cellAccess";
import {
  appBaseUrl,
  cleanSlug,
  createAppointmentVideoRoom,
  formatInTimezone,
  notifyAppointmentBooked,
  randomTelegramToken,
  sendTwilioSms,
  upsertBookingProspect,
  type AppointmentRow,
  type CalendarProfileRow,
} from "@/lib/calendar";

export const dynamic = "force-dynamic";

const FOUNDER_EMAILS = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

function missingOptionalColumn(error: { code?: string; message?: string } | null): string | null {
  if (!error) return null;
  const message = String(error.message || "");
  if (error.code !== "PGRST204" && !/schema cache|could not find the '.*' column/i.test(message)) {
    return null;
  }
  const match = message.match(/(?:'([^']+)' column|column ['"]([^'"]+)['"]|Could not find the '([^']+)' column)/i);
  return match?.[1] || match?.[2] || match?.[3] || null;
}

async function insertWithoutMissingOptionalColumns(
  admin: SupabaseClient,
  table: "cell_calendar_profiles" | "cell_appointments",
  initialPayload: Record<string, unknown>,
  optionalColumns: string[],
  single: boolean = true
) {
  let payload = { ...initialPayload };
  for (let attempt = 0; attempt <= optionalColumns.length; attempt += 1) {
    const query = admin.from(table).insert(payload).select("*");
    const result = single ? await query.single() : await query.maybeSingle();
    if (!result.error) return result;
    const missing = missingOptionalColumn(result.error);
    const columnToRemove =
      (missing && optionalColumns.includes(missing) ? missing : null) ||
      optionalColumns.find((column) => optionalColumns.includes(column) && column in payload);
    if (!columnToRemove) return result;
    payload = { ...payload };
    delete payload[columnToRemove];
  }
  return { data: null, error: { message: "Unable to insert after optional-column fallback." } };
}

async function authenticate(req: NextRequest) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  if (!token || !url || !anon) return null;
  const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await client.auth.getUser(token);
  return data.user;
}

async function resolveWorkspace(
  req: NextRequest,
  admin: SupabaseClient,
  userId: string,
  requestedId?: string
): Promise<string | null> {
  const bodyId = requestedId?.trim();
  if (bodyId) return bodyId;
  const queryId = req.nextUrl.searchParams.get("workspace_id")?.trim();
  if (queryId) return queryId;
  const { data: house } = await admin
    .from("living_cells")
    .select("id")
    .eq("owner_id", userId)
    .order("is_house", { ascending: false })
    .limit(1)
    .maybeSingle();
  return house?.id ? String(house.id) : null;
}

async function ensureProfile(
  admin: SupabaseClient,
  workspaceId: string,
  ownerId: string,
  ownerEmail: string
): Promise<CalendarProfileRow | null> {
  const { data: existing } = await admin
    .from("cell_calendar_profiles")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (existing) return existing as CalendarProfileRow;

  const { data: cell } = await admin
    .from("living_cells")
    .select("name,nucleus")
    .eq("id", workspaceId)
    .maybeSingle();
  const founder = FOUNDER_EMAILS.has(ownerEmail.trim().toLowerCase());
  const baseName = founder ? "voicel-demo" : String(cell?.name || "voicel");
  let slug = founder ? "voicel-demo" : cleanSlug(baseName);
  if (!slug) slug = "voicel";
  const nucleus =
    cell?.nucleus && typeof cell.nucleus === "object"
      ? (cell.nucleus as Record<string, unknown>)
      : {};
  const hostName =
    typeof nucleus.repName === "string" && nucleus.repName.trim()
      ? nucleus.repName.trim()
      : founder
        ? "Arnold"
        : "Host";

  const result = await insertWithoutMissingOptionalColumns(
    admin,
    "cell_calendar_profiles",
    {
      workspace_id: workspaceId,
      owner_id: ownerId,
      slug,
      title: founder ? "15-Minute Voicel Demo" : "15-Minute Consultation",
      subtitle: "A focused walkthrough of Voicel for your team.",
      host_name: hostName,
      duration_min: 15,
      timezone: "America/Chicago",
      availability_json: founder ? {
        mon: { enabled: true, start: "09:00", end: "18:00" },
        tue: { enabled: true, start: "09:00", end: "18:00" },
        wed: { enabled: true, start: "09:00", end: "18:00" },
        thu: { enabled: true, start: "09:00", end: "18:00" },
        fri: { enabled: true, start: "09:00", end: "18:00" },
        sat: { enabled: false, start: "10:00", end: "14:00" },
        sun: { enabled: false, start: "10:00", end: "14:00" },
      } : undefined,
      buffer_min: 15,
      auto_create_video_room: true,
      is_founder_demo: founder,
    },
    ["availability_json", "booking_link", "is_founder_demo", "auto_create_video_room", "buffer_min", "subtitle", "host_name"]
  );
  if (result.error) return null;
  return result.data as CalendarProfileRow | null;
}

export async function GET(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  }
  const workspaceId = await resolveWorkspace(req, admin, user.id);
  if (!workspaceId) {
    return NextResponse.json({ ok: false, error: "No workspace found" }, { status: 404 });
  }
  const access = await resolveCellAccess(user.id, user.email || null, workspaceId);
  if (!access.authorized) {
    return NextResponse.json({ ok: false, error: "Workspace access denied" }, { status: 403 });
  }
  const profile = await ensureProfile(
    admin,
    workspaceId,
    access.effectiveOwnerId,
    user.email || ""
  );
  if (!profile) {
    return NextResponse.json({ ok: false, error: "Could not create calendar profile" }, { status: 500 });
  }

  const { data: appointments } = await admin
    .from("cell_appointments")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("starts_at", { ascending: true });
  const now = Date.now();
  const rows = (appointments || []) as AppointmentRow[];
  const upcoming = rows.filter((row) => new Date(row.starts_at).getTime() >= now && row.status !== "cancelled");
  const past = rows.filter((row) => new Date(row.starts_at).getTime() < now || row.status === "cancelled");

  return NextResponse.json({
    ok: true,
    workspaceId,
    profile,
    upcoming,
    past,
    bookingUrl: `${appBaseUrl(req.url)}/book/${encodeURIComponent(profile.slug)}`,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  }
  const body = await req.json().catch(() => ({}));
  const workspaceId = await resolveWorkspace(req, admin, user.id, String(body.workspaceId || ""));
  if (!workspaceId) {
    return NextResponse.json({ ok: false, error: "No workspace found" }, { status: 404 });
  }
  const access = await resolveCellAccess(user.id, user.email || null, workspaceId);
  if (!access.authorized || access.role === "client_viewer") {
    return NextResponse.json({ ok: false, error: "Calendar access denied" }, { status: 403 });
  }

  if (body.action === "update_appointment") {
    const appointmentId = String(body.appointmentId || "").trim();
    if (!appointmentId) {
      return NextResponse.json({ ok: false, error: "appointmentId is required" }, { status: 400 });
    }
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.status && ["confirmed", "cancelled", "completed", "rescheduled"].includes(String(body.status))) {
      patch.status = String(body.status);
    }
    if (body.startsAt) {
      const start = new Date(String(body.startsAt));
      if (!Number.isNaN(start.getTime())) {
        const duration = Number(body.durationMin || 15);
        patch.starts_at = start.toISOString();
        patch.ends_at = new Date(start.getTime() + duration * 60_000).toISOString();
        patch.duration_min = duration;
        patch.status = "rescheduled";
      }
    }
    const { data, error } = await admin
      .from("cell_appointments")
      .update(patch)
      .eq("id", appointmentId)
      .eq("workspace_id", workspaceId)
      .select("*")
      .maybeSingle();
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, appointment: data });
  }

  const profile = await ensureProfile(admin, workspaceId, access.effectiveOwnerId, user.email || "");
  if (!profile) {
    return NextResponse.json({ ok: false, error: "Calendar profile unavailable" }, { status: 500 });
  }
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const key of ["slug", "title", "subtitle", "host_name", "duration_min", "timezone", "availability_json", "buffer_min", "auto_create_video_room", "booking_link"] as const) {
    if (body[key] !== undefined) {
      patch[key] = key === "slug" ? cleanSlug(String(body[key])) : body[key];
    }
  }
  if (typeof patch.duration_min === "number" && ![15, 30, 45, 60].includes(patch.duration_min)) {
    patch.duration_min = 30;
  }

  const { data, error } = await admin
    .from("cell_calendar_profiles")
    .update(patch)
    .eq("id", profile.id)
    .select("*")
    .maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, profile: data });
}

export async function POST(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  }
  const body = await req.json().catch(() => ({}));
  const workspaceId = await resolveWorkspace(req, admin, user.id, String(body.workspaceId || ""));
  if (!workspaceId) {
    return NextResponse.json({ ok: false, error: "No workspace found" }, { status: 404 });
  }
  const access = await resolveCellAccess(user.id, user.email || null, workspaceId);
  if (!access.authorized || access.role === "client_viewer") {
    return NextResponse.json({ ok: false, error: "Calendar access denied" }, { status: 403 });
  }
  const profile = await ensureProfile(admin, workspaceId, access.effectiveOwnerId, user.email || "");
  if (!profile) {
    return NextResponse.json({ ok: false, error: "Calendar profile unavailable" }, { status: 500 });
  }

  const guestName = String(body.guestName || "").trim();
  const startsAt = new Date(String(body.startsAt || ""));
  if (!guestName || Number.isNaN(startsAt.getTime())) {
    return NextResponse.json({ ok: false, error: "Guest name and valid startsAt are required" }, { status: 400 });
  }
  const durationMin = Number(body.durationMin || profile.duration_min || 15);
  const endsAt = new Date(startsAt.getTime() + durationMin * 60_000);

  const { data: overlaps } = await admin
    .from("cell_appointments")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("status", "confirmed")
    .lt("starts_at", endsAt.toISOString())
    .gt("ends_at", startsAt.toISOString())
    .limit(1);
  if (overlaps && overlaps.length > 0) {
    return NextResponse.json({ ok: false, error: "That time conflicts with another appointment" }, { status: 409 });
  }

  const guestPhone = String(body.guestPhone || "").trim();
  const guestEmail = String(body.guestEmail || "").trim();
  const guestNotes = String(body.guestNotes || "").trim();
  const guestCompany = String(body.guestCompany || "").trim();
  const title = String(body.title || profile.title).trim();

  let roomId: string | null = null;
  let videoJoinUrl = "";
  let hostVideoJoinUrl = "";
  if (profile.auto_create_video_room) {
    const room = await createAppointmentVideoRoom({
      admin,
      workspaceId,
      ownerId: access.effectiveOwnerId,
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
  const appointmentResult = await insertWithoutMissingOptionalColumns(
    admin,
    "cell_appointments",
    {
      workspace_id: workspaceId,
      owner_id: access.effectiveOwnerId,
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
      source: "host",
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
    workspaceId,
    ownerId: access.effectiveOwnerId,
    prospectId: String(body.prospectId || "") || null,
    guestName,
    guestEmail,
    guestPhone,
    guestCompany,
    guestNotes,
    title,
    startsAt: startsAt.toISOString(),
    timezone: profile.timezone,
    includeInCrm: body.addToLeadVault === true,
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
      .eq("workspace_id", workspaceId);
  }
  await notifyAppointmentBooked({
    admin,
    profile,
    appointment: appt,
    baseUrl: appBaseUrl(req.url),
    source: "host",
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
