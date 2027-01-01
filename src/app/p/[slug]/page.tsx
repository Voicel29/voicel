import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { findPublishedLandingPage, hydrateSitePageConfig } from "@/lib/clientSites";
import SiteCanvasRenderer from "@/components/sites/SiteCanvasRenderer";

export const dynamic = "force-dynamic";

async function requestBaseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host")?.split(",")[0]?.trim() || h.get("host");
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host) return `${proto || (host.includes("localhost") ? "http" : "https")}://${host}`;
  return process.env.NEXT_PUBLIC_APP_URL || "https://voicel.xyz";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = await findPublishedLandingPage(slug);
  if (!site) return { title: "Website Not Found" };
  const baseUrl = await requestBaseUrl();
  const title = site.seo_title || `${site.business_name} | ${site.niche}`;
  const description = site.seo_description || `Fast, local ${site.niche} help from ${site.business_name}.`;
  const canonical = `${baseUrl}/p/${site.slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: site.business_name,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PublicLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const site = await findPublishedLandingPage(slug);
  if (!site) notFound();

  const admin = getSupabaseAdmin();
  if (admin) {
    await admin
      .from("cell_landing_pages")
      .update({ views_count: Number(site.views_count || 0) + 1 })
      .eq("id", site.id);
  }

  const config = hydrateSitePageConfig(site.page_config, site.business_name, site.niche);
  return (
    <main className="min-h-screen">
      <SiteCanvasRenderer draft={site} config={config} editMode={false} />
    </main>
  );
}
