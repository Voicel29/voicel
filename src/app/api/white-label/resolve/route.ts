import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const slug = (
    req.headers.get("x-wl-slug") ||
    req.nextUrl.searchParams.get("wl") ||
    req.cookies.get("voicel_wl_slug")?.value ||
    ""
  )
    .toLowerCase()
    .trim();

  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .split(":")[0];
  const customDomain =
    host &&
    host !== "localhost" &&
    !host.endsWith(".localhost") &&
    !host.endsWith(".voicel.xyz") &&
    !host.endsWith(".vercel.app")
      ? host
      : "";

  if (!slug && !customDomain) {
    return NextResponse.json({ ok: true, brand: null });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: true, brand: null });
  }

  try {
    let query = admin
      .from("agency_white_labels")
      .select(
        "slug,brand_name,logo_url,accent_hex,support_email,hide_voicel_branding,allow_client_wallet_topup"
      )
      .limit(1);

    if (slug) {
      query = query.eq("slug", slug);
    } else {
      query = query.eq("custom_domain", customDomain);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      return NextResponse.json({ ok: true, brand: null });
    }
    if (!data) {
      return NextResponse.json({ ok: true, brand: null });
    }

    return NextResponse.json({
      ok: true,
      brand: {
        slug: String(data.slug),
        brandName: String(data.brand_name),
        logoUrl: data.logo_url ? String(data.logo_url) : null,
        accentHex: String(data.accent_hex || "#2DD4BF"),
        supportEmail: data.support_email ? String(data.support_email) : null,
        hideVoicelBranding: Boolean(data.hide_voicel_branding),
        allowClientWalletTopup: Boolean(data.allow_client_wallet_topup),
      },
    });
  } catch {
    return NextResponse.json({ ok: true, brand: null });
  }
}
