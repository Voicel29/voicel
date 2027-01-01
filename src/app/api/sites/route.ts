import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { resolveCellAccess } from "@/lib/cellAccess";
import { cleanSlug, defaultPageConfig, publicUrlForSlug } from "@/lib/clientSites";

export const dynamic = "force-dynamic";

async function authenticate(req: NextRequest) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  if (!token || !url || !anon) return null;
  const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await client.auth.getUser(token);
  return data.user;
}

function getAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function requestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const host = forwardedHost || req.headers.get("host");
  if (host) return `${forwardedProto || (host.includes("localhost") ? "http" : "https")}://${host}`;
  return process.env.NEXT_PUBLIC_APP_URL || "https://voicel.xyz";
}

async function uniqueSlug(admin: SupabaseClient, base: string): Promise<string> {
  const slug = cleanSlug(base) || "client-site";
  const { data: existing } = await admin
    .from("cell_landing_pages")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (!existing) return slug;
  for (let i = 0; i < 12; i++) {
    const candidate = `${slug}-${Math.random().toString(36).slice(2, 7)}`;
    const { data } = await admin
      .from("cell_landing_pages")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (!data) return candidate;
  }
  return `${slug}-${Date.now().toString(36).slice(-5)}`;
}

export async function GET(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const workspaceId = req.nextUrl.searchParams.get("workspaceId")?.trim();
  if (!workspaceId) return NextResponse.json({ ok: false, error: "workspaceId is required" }, { status: 400 });
  const access = await resolveCellAccess(user.id, user.email || null, workspaceId);
  if (!access.authorized) return NextResponse.json({ ok: false, error: "Workspace access denied" }, { status: 403 });
  const admin = getAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });

  const { data: sites, error: sitesError } = await admin
    .from("cell_landing_pages")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false });
  if (sitesError) return NextResponse.json({ ok: false, error: sitesError.message }, { status: 500 });

  let submissions: Array<Record<string, unknown>> = [];
  if (sites && sites.length > 0) {
    const { data } = await admin
      .from("cell_landing_page_submissions")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(250);
    submissions = data || [];
  }
  return NextResponse.json({
    ok: true,
    sites: sites || [],
    submissions,
  });
}

export async function POST(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const workspaceId = String(body.workspaceId || "").trim();
  if (!workspaceId) return NextResponse.json({ ok: false, error: "workspaceId is required" }, { status: 400 });
  const access = await resolveCellAccess(user.id, user.email || null, workspaceId);
  if (!access.authorized) return NextResponse.json({ ok: false, error: "Workspace access denied" }, { status: 403 });
  const admin = getAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });

  const { data: cell } = await admin
    .from("living_cells")
    .select("id,owner_id,name,industry,nucleus")
    .eq("id", workspaceId)
    .maybeSingle();
  if (!cell) return NextResponse.json({ ok: false, error: "Living Cell not found" }, { status: 404 });

  const cloneId = String(body.cloneId || "").trim();
  let source: Record<string, unknown> | null = null;
  if (cloneId) {
    const { data } = await admin
      .from("cell_landing_pages")
      .select("*")
      .eq("id", cloneId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    source = data;
  }

  const nucleus = (cell.nucleus as Record<string, unknown> | null) || {};
  const businessName = String(body.businessName || source?.business_name || nucleus.businessName || cell.name || "Your Local Business").trim();
  const niche = String(body.niche || source?.niche || nucleus.niche || cell.industry || "Local Services").trim();
  const requestedSlug = String(body.slug || source?.slug || `${businessName}-services`).trim();
  const slug = await uniqueSlug(admin, requestedSlug);
  const config = source?.page_config && typeof source.page_config === "object"
    ? source.page_config
    : body.page_config && typeof body.page_config === "object"
      ? body.page_config
      : defaultPageConfig(businessName, niche, String(body.city || ""), String(body.phone || ""));

  const { data: created, error } = await admin
    .from("cell_landing_pages")
    .insert({
      workspace_id: workspaceId,
      owner_id: access.effectiveOwnerId,
      prospect_id: source?.prospect_id || body.prospectId || null,
      business_name: businessName,
      niche,
      slug,
      status: body.status === "published" ? "published" : "draft",
      trigger_ai_zoe: Boolean(source?.trigger_ai_zoe ?? body.trigger_ai_zoe ?? false),
      calendar_slug: String(source?.calendar_slug || body.calendar_slug || ""),
      seo_title: String(source?.seo_title || body.seo_title || `${businessName} | ${niche}`),
      seo_description: String(source?.seo_description || body.seo_description || `Fast, local ${niche} help from ${businessName}.`),
      page_config: config,
    })
    .select("*")
    .single();
  if (error || !created) return NextResponse.json({ ok: false, error: error?.message || "Unable to create site" }, { status: 500 });
  return NextResponse.json({
    ok: true,
    site: created,
    publicUrl: publicUrlForSlug(requestOrigin(req), String(created.slug)),
  });
}

export async function PATCH(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "").trim();
  const workspaceId = String(body.workspaceId || "").trim();
  if (!id || !workspaceId) return NextResponse.json({ ok: false, error: "id and workspaceId are required" }, { status: 400 });
  const access = await resolveCellAccess(user.id, user.email || null, workspaceId);
  if (!access.authorized) return NextResponse.json({ ok: false, error: "Workspace access denied" }, { status: 403 });
  const admin = getAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });

  const patch: Record<string, unknown> = {};
  if (typeof body.slug === "string") {
    const slug = cleanSlug(body.slug);
    if (!slug) return NextResponse.json({ ok: false, error: "Slug is invalid" }, { status: 400 });
    const { data: collision } = await admin
      .from("cell_landing_pages")
      .select("id")
      .eq("slug", slug)
      .neq("id", id)
      .maybeSingle();
    if (collision) return NextResponse.json({ ok: false, error: "That slug is already in use" }, { status: 409 });
    patch.slug = slug;
  }
  if (body.status === "draft" || body.status === "published") patch.status = body.status;
  if (typeof body.business_name === "string") patch.business_name = body.business_name.trim();
  if (typeof body.niche === "string") patch.niche = body.niche.trim();
  if (typeof body.trigger_ai_zoe === "boolean") patch.trigger_ai_zoe = body.trigger_ai_zoe;
  if (typeof body.calendar_slug === "string") patch.calendar_slug = body.calendar_slug.trim();
  if (typeof body.seo_title === "string") patch.seo_title = body.seo_title.trim();
  if (typeof body.seo_description === "string") patch.seo_description = body.seo_description.trim();
  if (typeof body.custom_domain === "string") {
    const domain = body.custom_domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    patch.custom_domain = domain || null;
  }
  if (body.page_config && typeof body.page_config === "object") patch.page_config = body.page_config;
  patch.updated_at = new Date().toISOString();

  const { data: updated, error } = await admin
    .from("cell_landing_pages")
    .update(patch)
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .select("*")
    .maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  if (!updated) return NextResponse.json({ ok: false, error: "Site not found" }, { status: 404 });
  return NextResponse.json({
    ok: true,
    site: updated,
    publicUrl: publicUrlForSlug(requestOrigin(req), String(updated.slug)),
  });
}

export async function DELETE(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id")?.trim();
  const workspaceId = req.nextUrl.searchParams.get("workspaceId")?.trim();
  if (!id || !workspaceId) return NextResponse.json({ ok: false, error: "id and workspaceId are required" }, { status: 400 });
  const access = await resolveCellAccess(user.id, user.email || null, workspaceId);
  if (!access.authorized) return NextResponse.json({ ok: false, error: "Workspace access denied" }, { status: 403 });
  const admin = getAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  const { error } = await admin
    .from("cell_landing_pages")
    .delete()
    .eq("id", id)
    .eq("workspace_id", workspaceId);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
