import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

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

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function sanitizeFileName(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .slice(0, 120) || "attachment.bin"
  );
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ----------------------------------------------------------------------------
// GET /api/prospects/[id]/files
// Lists all uploaded files for a prospect with fresh 7-day signed URLs
// ----------------------------------------------------------------------------
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: prospectId } = await context.params;
  if (!isUuid(prospectId)) {
    return NextResponse.json(
      { ok: false, error: "Valid UUID prospect id is required." },
      { status: 400 }
    );
  }

  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const { data: rows, error: listErr } = await db
    .from("cell_prospect_files")
    .select("*")
    .eq("prospect_id", prospectId)
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });

  if (listErr) {
    return NextResponse.json(
      { ok: false, error: listErr.message },
      { status: 500 }
    );
  }

  const files = [];
  for (const row of rows || []) {
    let signedUrl = String(row.public_or_signed_url || "");
    if (row.storage_path) {
      const { data: signed } = await db.storage
        .from("lead-files")
        .createSignedUrl(String(row.storage_path), 60 * 60 * 24 * 7);
      if (signed?.signedUrl) {
        signedUrl = signed.signedUrl;
      }
    }

    files.push({
      id: String(row.id),
      name: String(row.file_name),
      type: String(row.mime_type),
      sizeBytes: Number(row.size_bytes || 0),
      sizeLabel: formatBytes(Number(row.size_bytes || 0)),
      dataUrl: signedUrl,
      storagePath: String(row.storage_path),
      uploadedAt: row.created_at
        ? new Date(String(row.created_at)).toLocaleDateString([], {
            month: "short",
            day: "numeric",
          })
        : "Just now",
    });
  }

  return NextResponse.json({ ok: true, files });
}

// ----------------------------------------------------------------------------
// POST /api/prospects/[id]/files
// Accepts multipart/form-data (field "file") and uploads to bucket "lead-files"
// ----------------------------------------------------------------------------
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: prospectId } = await context.params;
  if (!isUuid(prospectId)) {
    return NextResponse.json(
      { ok: false, error: "Valid UUID prospect id is required." },
      { status: 400 }
    );
  }

  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  // Verify the prospect exists and belongs to the signed-in owner
  const { data: prospect, error: prospectErr } = await db
    .from("cell_prospects")
    .select("id, workspace_id")
    .eq("id", prospectId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (prospectErr || !prospect) {
    return NextResponse.json(
      { ok: false, error: "Prospect not found in your Living Cell." },
      { status: 404 }
    );
  }

  const formData = await req.formData().catch(() => null);
  const uploaded = formData?.get("file");

  if (!uploaded || !(uploaded instanceof File)) {
    return NextResponse.json(
      { ok: false, error: 'Multipart form field "file" is required.' },
      { status: 400 }
    );
  }

  if (uploaded.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { ok: false, error: "File exceeds the 25 MB Lead Vault limit." },
      { status: 413 }
    );
  }

  const safeName = sanitizeFileName(uploaded.name);
  const workspaceId = String(prospect.workspace_id);
  // First path segment MUST be userId so storage.objects RLS passes cleanly
  const storagePath = `${userId}/${workspaceId}/${prospectId}/${Date.now()}-${safeName}`;
  const mimeType = uploaded.type || "application/octet-stream";
  const fileBuffer = Buffer.from(await uploaded.arrayBuffer());

  const { error: uploadErr } = await db.storage
    .from("lead-files")
    .upload(storagePath, fileBuffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { ok: false, error: uploadErr.message },
      { status: 500 }
    );
  }

  const { data: signed } = await db.storage
    .from("lead-files")
    .createSignedUrl(storagePath, 60 * 60 * 24 * 7);

  const signedUrl = signed?.signedUrl || "";

  const { data: savedRow, error: dbErr } = await db
    .from("cell_prospect_files")
    .insert({
      workspace_id: workspaceId,
      prospect_id: prospectId,
      owner_id: userId,
      file_name: uploaded.name,
      mime_type: mimeType,
      size_bytes: uploaded.size,
      storage_path: storagePath,
      public_or_signed_url: signedUrl,
    })
    .select("*")
    .single();

  if (dbErr || !savedRow) {
    await db.storage.from("lead-files").remove([storagePath]);
    return NextResponse.json(
      {
        ok: false,
        error: dbErr?.message || "Failed to save file record.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    attachment: {
      id: String(savedRow.id),
      name: String(savedRow.file_name),
      type: String(savedRow.mime_type),
      sizeBytes: Number(savedRow.size_bytes || 0),
      sizeLabel: formatBytes(Number(savedRow.size_bytes || 0)),
      dataUrl: signedUrl,
      storagePath,
      uploadedAt: "Just now",
    },
  });
}

// ----------------------------------------------------------------------------
// DELETE /api/prospects/[id]/files?fileId=<uuid>
// Removes both the Supabase Storage object and the cell_prospect_files row
// ----------------------------------------------------------------------------
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: prospectId } = await context.params;
  const fileId = req.nextUrl.searchParams.get("fileId") || "";

  if (!isUuid(prospectId) || !isUuid(fileId)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Valid UUID prospect id and fileId query param are required.",
      },
      { status: 400 }
    );
  }

  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const { data: target, error: findErr } = await db
    .from("cell_prospect_files")
    .select("id, storage_path")
    .eq("id", fileId)
    .eq("prospect_id", prospectId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (findErr || !target) {
    return NextResponse.json(
      { ok: false, error: "Attachment not found." },
      { status: 404 }
    );
  }

  if (target.storage_path) {
    await db.storage
      .from("lead-files")
      .remove([String(target.storage_path)]);
  }

  const { error: delErr } = await db
    .from("cell_prospect_files")
    .delete()
    .eq("id", fileId)
    .eq("owner_id", userId);

  if (delErr) {
    return NextResponse.json(
      { ok: false, error: delErr.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    deletedFileId: fileId,
  });
}