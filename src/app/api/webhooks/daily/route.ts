import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function verifySignature(
  req: NextRequest,
  rawBody: string
): boolean {
  const secret = (process.env.DAILY_WEBHOOK_SECRET || "").trim();
  if (!secret) return true;
  const signature =
    req.headers.get("x-webhook-signature") ||
    req.headers.get("x-daily-signature") ||
    "";
  if (!signature) return false;
  const expected = createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const cleanSignature = signature.replace(/^sha256=/i, "").trim();
  try {
    const actual = Buffer.from(cleanSignature, "hex");
    const wanted = Buffer.from(expected, "hex");
    return (
      actual.length === wanted.length &&
      timingSafeEqual(actual, wanted)
    );
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  let body: Record<string, unknown> = {};
  try {
    body = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
  } catch {
    return NextResponse.json({ ok: true });
  }
  if (body.test === "test") {
    return NextResponse.json({ ok: true });
  }
  if (!verifySignature(req, rawBody)) {
    return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 401 });
  }

  const event = String(body.event || body.type || "").toLowerCase();
  const payload =
    body.payload && typeof body.payload === "object"
      ? (body.payload as Record<string, unknown>)
      : body;
  const roomName = String(
    payload.room_name ||
      payload.roomName ||
      (payload.room &&
      typeof payload.room === "object" &&
      "name" in payload.room
        ? String((payload.room as Record<string, unknown>).name || "")
        : "") ||
      ""
  ).trim();

  const admin = getSupabaseAdmin();
  if (!admin || !roomName) {
    return NextResponse.json({ ok: true });
  }

  const { data: room } = await admin
    .from("video_consult_rooms")
    .select("*")
    .eq("daily_room_name", roomName)
    .maybeSingle();
  if (!room) {
    return NextResponse.json({ ok: true });
  }

  if (event === "meeting.ended") {
    const participants = Array.isArray(payload.participants)
      ? (payload.participants as Array<Record<string, unknown>>)
      : [];
    const participantSeconds = participants.reduce((sum, participant) => {
      const seconds =
        Number(participant.duration || participant.duration_sec || 0);
      return sum + (Number.isFinite(seconds) ? seconds : 0);
    }, 0);
    const durationSec =
      participantSeconds > 0
        ? Math.round(participantSeconds)
        : Number(payload.duration || payload.duration_sec || 0);
    const participantCount =
      participants.length > 0
        ? participants.length
        : Number(payload.participant_count || payload.participants_count || 2);
    const participantMinutes =
      participantSeconds > 0
        ? participantSeconds / 60
        : (durationSec / 60) * participantCount;
    const billedAmount = Number(
      (Math.ceil(participantMinutes) * 0.05).toFixed(4)
    );

    await admin
      .from("video_consult_rooms")
      .update({
        duration_sec: durationSec,
        billed_amount_usd: billedAmount,
        status: "ended",
        updated_at: new Date().toISOString(),
      })
      .eq("id", room.id);

    const workspaceId = String(room.workspace_id);
    const { data: wallet } = await admin
      .from("cell_wallets")
      .select("balance_usd")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (wallet) {
      const nextBalance = Math.max(
        0,
        Number(
          (Number(wallet.balance_usd || 0) - billedAmount).toFixed(4)
        )
      );
      await admin
        .from("cell_wallets")
        .update({
          balance_usd: nextBalance,
          updated_at: new Date().toISOString(),
        })
        .eq("workspace_id", workspaceId);
    }

    await appendVideoTouch(admin, room, "meeting ended", durationSec);
  }

  if (event === "recording.ready-to-download") {
    const recordingUrl = String(
      payload.download_url ||
        payload.downloadLink ||
        payload.recording_url ||
        ""
    );
    if (recordingUrl) {
      await admin
        .from("video_consult_rooms")
        .update({
          recording_url: recordingUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", room.id);
      await appendVideoTouch(admin, room, "recording ready");
    }
  }

  return NextResponse.json({ ok: true });
}

async function appendVideoTouch(
  admin: ReturnType<typeof getSupabaseAdmin>,
  room: Record<string, unknown>,
  action: string,
  durationSec?: number
) {
  if (!admin) return;
  const prospectId =
    typeof room.prospect_id === "string" ? room.prospect_id : "";
  if (!prospectId) return;
  const now = new Date().toISOString();
  const { data: cell } = await admin
    .from("living_cells")
    .select("owner_id")
    .eq("id", room.workspace_id)
    .maybeSingle();
  const ownerId =
    typeof cell?.owner_id === "string" ? cell.owner_id : room.created_by;
  const detail =
    action === "meeting ended"
      ? `[VIDEO CONSULT] Meeting ended${durationSec ? ` · ${Math.ceil(durationSec / 60)} participant-minutes` : ""}`
      : "[VIDEO CONSULT] Recording ready";
  await admin.from("cell_prospect_notes").insert({
    workspace_id: room.workspace_id,
    prospect_id: prospectId,
    owner_id: ownerId,
    author: "Voicel Video Consult",
    channel: "NOTE",
    body: detail,
    pinned: false,
  });
  await admin
    .from("cell_prospects")
    .update({
      notes: detail,
      last_call_at: now,
      last_call_outcome: "[VIDEO]",
    })
    .eq("id", prospectId);
}
