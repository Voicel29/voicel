import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const RESERVED_SLUGS = new Set([
  "www",
  "app",
  "api",
  "admin",
  "founder",
  "mail",
  "support",
  "billing",
  "voicel",
]);

async function resolveOwner(req: NextRequest) {
  const token = (req.headers.get("authorization") || "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return null;

  const { createClient } = await import("@supabase/supabase-js");
  const authClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
  } = await authClient.auth.getUser(token);
  return user?.id && user.email ? user : null;
}

function safeSlug(value: unknown): string {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET(req: NextRequest) {
  const user = await resolveOwner(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: true, config: null });
  }
  const { data, error } = await admin
    .from("agency_white_labels")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) {
    return NextResponse.json({ ok: true, config: null });
  }
  return NextResponse.json({ ok: true, config: data });
}

export async function POST(req: NextRequest) {
  const user = await resolveOwner(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin is not configured." },
      { status: 500 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const slug = safeSlug(body.slug);
  const brandName = String(body.brandName || "").trim();
  const logoUrl =
    typeof body.logoUrl === "string" && body.logoUrl.trim()
      ? body.logoUrl.trim()
      : null;
  const accentHex =
    /^#[0-9A-Fa-f]{6}$/.test(String(body.accentHex || "").trim())
      ? String(body.accentHex).trim()
      : "#2DD4BF";
  const supportEmail =
    typeof body.supportEmail === "string" && body.supportEmail.trim()
      ? body.supportEmail.trim()
      : null;
  const customDomain =
    typeof body.customDomain === "string" && body.customDomain.trim()
      ? body.customDomain
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, "")
          .replace(/\/$/, "")
      : null;
  const hideVoicelBranding = body.hideVoicelBranding !== false;
  const allowClientWalletTopup = body.allowClientWalletTopup === true;

  if (!slug || RESERVED_SLUGS.has(slug)) {
    return NextResponse.json(
      { ok: false, error: "That subdomain slug is reserved or invalid." },
      { status: 400 }
    );
  }
  if (!brandName) {
    return NextResponse.json(
      { ok: false, error: "Agency display name is required." },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from("agency_white_labels")
    .upsert(
      {
        owner_id: user.id,
        slug,
        brand_name: brandName,
        logo_url: logoUrl,
        accent_hex: accentHex,
        support_email: supportEmail,
        custom_domain: customDomain,
        hide_voicel_branding: hideVoicelBranding,
        allow_client_wallet_topup: allowClientWalletTopup,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "owner_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, config: data });
}
