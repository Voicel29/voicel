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

function isUuid(value: string | null | undefined): value is string {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value
      )
  );
}

async function verifyWorkspaceOwnership(
  db: SupabaseClient,
  workspaceId: string,
  userId: string
): Promise<boolean> {
  if (!isUuid(workspaceId)) return false;
  const { data } = await db
    .from("living_cells")
    .select("id")
    .eq("id", workspaceId)
    .eq("owner_id", userId)
    .maybeSingle();
  return Boolean(data?.id);
}

function normalizeRecordingSource(
  rawSource: unknown,
  rawCallMode: unknown
): "twilio" | "vapi" | "personal_phone" {
  if (
    rawSource === "twilio" ||
    rawSource === "vapi" ||
    rawSource === "personal_phone"
  ) {
    return rawSource;
  }
  return rawCallMode === "personal_phone" ? "personal_phone" : "twilio";
}

function mapDbRowToCallRecord(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    prospectId: row.prospect_id ? String(row.prospect_id) : null,
    prospectName: String(row.lead_name || "(direct dial)"),
    company: String(row.company || "Outbound Call"),
    phone: String(row.to_phone || ""),
    fromNumber: String(row.from_phone || ""),
    rep: String(row.rep || "Arnold"),
    campaign: String(row.campaign || ""),
    category: String(row.category || "Answered"),
    outcome: String(row.outcome || "No answer"),
    durationSec: Number(row.duration_seconds ?? 0),
    hasRecording: Boolean(row.has_recording || row.recording_url),
    recordingUrl: row.recording_url ? String(row.recording_url) : undefined,
    recordingSource: normalizeRecordingSource(
      row.recording_source,
      row.call_mode
    ),
    callMode:
      row.call_mode === "personal_phone" ? "personal_phone" : "twilio",
    transcriptText: row.transcript ? String(row.transcript) : undefined,
    notes: String(row.notes || ""),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

// ----------------------------------------------------------------------------
// GET /api/calls?workspaceId=<uuid>
// Hydrates Twilio, Vapi, & Personal Phone call logs + recordings across Cells
// ----------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, unauthenticated: true, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const workspaceId = req.nextUrl.searchParams.get("workspaceId") || "";

  let query = db
    .from("cell_call_logs")
    .select("*")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
    .limit(1000);

  if (workspaceId && isUuid(workspaceId)) {
    query = query.eq("workspace_id", workspaceId);
  }

  const { data, error: rowsErr } = await query;
  if (rowsErr) {
    return NextResponse.json(
      { ok: false, error: rowsErr.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    calls: (data || []).map((r) =>
      mapDbRowToCallRecord(r as Record<string, unknown>)
    ),
  });
}

// ----------------------------------------------------------------------------
// POST /api/calls
// Persists Twilio, Vapi, or My Phone ($0) call disposition + audio recording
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
  const call = (body?.call || body) as Record<string, unknown>;
  const workspaceId = String(
    call.workspaceId || body.workspaceId || ""
  ).trim();

  if (!(await verifyWorkspaceOwnership(db, workspaceId, userId))) {
    return NextResponse.json(
      { ok: false, error: "Valid workspaceId owned by user is required." },
      { status: 400 }
    );
  }

  const rawProspectId = call.prospectId ? String(call.prospectId) : null;
  const validProspectId = isUuid(rawProspectId) ? rawProspectId : null;
  const callMode =
    call.callMode === "personal_phone" ? "personal_phone" : "twilio";

  const insertPayload = {
    workspace_id: workspaceId,
    prospect_id: validProspectId,
    owner_id: userId,
    twilio_call_sid: call.twilioCallSid ? String(call.twilioCallSid) : null,
    lead_name: String(call.prospectName || "(direct dial)"),
    company: String(call.company || "Outbound Call"),
    to_phone: String(call.phone || ""),
    from_phone: String(
      call.fromNumber ||
        (callMode === "personal_phone" ? "My Personal Phone" : "")
    ),
    direction: "outbound",
    rep: String(call.rep || "Arnold"),
    campaign: String(call.campaign || ""),
    category: String(call.category || "Answered"),
    outcome: String(call.outcome || "No answer"),
    duration_seconds: Math.max(0, Math.round(Number(call.durationSec ?? 0))),
    has_recording: Boolean(call.hasRecording || call.recordingUrl),
    recording_url: call.recordingUrl ? String(call.recordingUrl) : null,
    recording_source: normalizeRecordingSource(call.recordingSource, callMode),
    call_mode: callMode,
    transcript: call.transcriptText ? String(call.transcriptText) : null,
    notes: String(call.notes || ""),
  };

  const { data: inserted, error: insertErr } = await db
    .from("cell_call_logs")
    .insert(insertPayload)
    .select("*")
    .single();

  if (insertErr) {
    return NextResponse.json(
      { ok: false, error: insertErr.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    call: mapDbRowToCallRecord(inserted as Record<string, unknown>),
    clientRefId: call.clientRefId ? String(call.clientRefId) : null,
  });
}