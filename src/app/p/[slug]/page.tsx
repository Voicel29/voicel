import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { findLandingPageForPreview, findPublishedLandingPage, hydrateSitePageConfig, type LandingPageRow, type SitePageConfig } from "@/lib/clientSites";
import { TEMPLATE_COLLECTION, matchScrapeCategoryToTemplate } from "@/lib/siteTemplates/registry";
import SiteCanvasRenderer from "@/components/sites/SiteCanvasRenderer";

export const dynamic = "force-dynamic";

async function requestBaseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host")?.split(",")[0]?.trim() || h.get("host");
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host) return `${proto || (host.includes("localhost") ? "http" : "https")}://${host}`;
  return process.env.NEXT_PUBLIC_APP_URL || "https://voicel.xyz";
}

function sampleLandingPage(slug: string): LandingPageRow | null {
  if (!slug.startsWith("sample-")) return null;
  const templateId = slug.slice("sample-".length);
  const template =
    templateId.includes("creative")
      ? TEMPLATE_COLLECTION[0]
      : templateId.includes("marketing")
        ? TEMPLATE_COLLECTION[0]
        : matchScrapeCategoryToTemplate(templateId.replace(/-/g, " "));
  const overrides: Record<string, unknown> =
    templateId.includes("creative")
      ? {
          bgMode: "light",
          fontPairing: "editorial-serif",
          primaryHex: "#111827",
          secondaryHex: "#E5E7EB",
          heroHeadline: "We deliver beautifully innovative brands & websites.",
          heroSubheadline: "Independent creative direction, identity systems, digital experiences, and campaigns for ambitious organizations.",
          heroImageUrl: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1800&q=88",
          sections: undefined,
        }
      : {};
  const raw = hydrateSitePageConfig(
    template.buildConfig(overrides) as Partial<SitePageConfig>,
    template.name,
    template.industry
  );
  return {
    id: `sample-${templateId}`,
    workspace_id: "sample",
    owner_id: "sample",
    prospect_id: null,
    business_name: templateId.includes("creative") ? "Atelier Creative Studio" : template.name,
    niche: template.industry,
    slug,
    status: "published",
    trigger_ai_zoe: false,
    calendar_slug: "",
    seo_title: templateId.includes("creative") ? "Atelier Creative Studio" : `${template.name} | ${template.industry}`,
    seo_description: `Live interactive ${template.industry} sample website.`,
    page_config: raw,
    views_count: 0,
    leads_count: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = sampleLandingPage(slug) || await findPublishedLandingPage(slug);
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
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const builtInSample = sampleLandingPage(slug);
  const site = builtInSample || (preview === "1"
    ? await findLandingPageForPreview(slug)
    : await findPublishedLandingPage(slug));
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
