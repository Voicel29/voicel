import { getSupabaseAdmin } from "@/lib/supabase";
import type { FontPairing, HeroLayout, SiteSection, VibePreset } from "@/lib/siteTemplates/types";

export interface SitePageConfig {
  primaryHex: string;
  secondaryHex?: string;
  vibePreset?: VibePreset;
  fontPairing?: FontPairing;
  buttonRadius?: "sharp" | "rounded" | "pill";
  heroLayout?: HeroLayout;
  heroImageUrl?: string;
  sections?: SiteSection[];
  bgMode: "dark" | "light";
  phone: string;
  city: string;
  badgeText: string;
  heroHeadline: string;
  heroSubheadline: string;
  ctaText: string;
  trustStats: Array<{ label: string; value: string }>;
  services: Array<{ title: string; price: string; description: string }>;
  processSteps: Array<{ title: string; description: string }>;
  testimonials: Array<{ name: string; text: string }>;
  faqs: Array<{ question: string; answer: string }>;
  footerNote: string;
  showPoweredBy: boolean;
  guarantees?: string[];
}

export interface LandingPageRow {
  id: string;
  workspace_id: string;
  owner_id: string;
  prospect_id: string | null;
  business_name: string;
  niche: string;
  slug: string;
  status: "draft" | "published";
  trigger_ai_zoe: boolean;
  calendar_slug: string;
  seo_title: string;
  seo_description: string;
  custom_domain?: string | null;
  page_config: SitePageConfig;
  views_count: number;
  leads_count: number;
  created_at: string;
  updated_at: string;
}

export function defaultPageConfig(
  businessName = "Your Local Business",
  niche = "Local Services",
  city = "",
  phone = ""
): SitePageConfig {
  return {
    primaryHex: "#14B8A6",
    secondaryHex: "#0F766E",
    vibePreset: "architectural-minimal",
    fontPairing: "swiss-modern",
    buttonRadius: "rounded",
    heroLayout: "bento-showcase",
    heroImageUrl: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1800&q=88",
    bgMode: "dark",
    phone,
    city,
    badgeText: `★ 4.9 Rated${city ? ` · Serving ${city}` : ""}`,
    heroHeadline: `Trusted ${niche} services${city ? ` in ${city}` : ""}`,
    heroSubheadline: `Fast, reliable help from ${businessName}. Get clear answers and a fast callback today.`,
    ctaText: "Get Instant Quote",
    trustStats: [
      { label: "Verified Reviews", value: "4.9★" },
      { label: "Local Projects", value: "500+" },
      { label: "Response Time", value: "< 15 min" },
      { label: "Workmanship", value: "Guaranteed" },
    ],
    services: [
      { title: "Priority Service", price: "Most Popular", description: "Fast expert help with clear, upfront options." },
      { title: "Repair & Restore", price: "Clear Pricing", description: "Reliable repairs built to last." },
      { title: "New Installation", price: "Free Estimate", description: "A smooth start with professional planning." },
    ],
    processSteps: [
      { title: "Tell Us What You Need", description: "Send a few details or call us directly." },
      { title: "Get a Clear Plan", description: "We confirm the scope, timing, and options." },
      { title: "Enjoy the Result", description: "Our local team delivers with care." },
    ],
    testimonials: [
      { name: "Local Customer", text: "Fast response, great communication, and excellent results." },
      { name: "Verified Client", text: "Professional from start to finish. I would recommend them." },
      { name: "Happy Neighbor", text: "Clear pricing and a team that arrived exactly when promised." },
    ],
    faqs: [
      { question: "Do you offer free estimates?", answer: "Yes. Submit the form and our team will confirm the best next step." },
      { question: "How quickly can you respond?", answer: "We prioritize urgent requests and aim to respond as quickly as possible." },
      { question: "Do you serve nearby areas?", answer: city ? `Yes. We serve ${city} and surrounding communities.` : "Yes. We serve our local community and nearby areas." },
      { question: "How do I get started?", answer: "Call us or submit the estimate form. We will follow up with the details." },
    ],
    footerNote: `Proudly serving ${city || "our local community"}.`,
    showPoweredBy: false,
    guarantees: ["Licensed & insured", "Clear upfront pricing", "Fast local response"],
  };
}

export function cleanSlug(raw: string): string {
  return String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 54)
    .replace(/-+$/g, "");
}

export async function findPublishedLandingPage(slug: string) {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data } = await admin
    .from("cell_landing_pages")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!data) return null;
  const row = data as LandingPageRow;
  row.page_config = hydrateSitePageConfig(row.page_config, row.business_name, row.niche);
  return row;
}

export async function findLandingPageForPreview(slug: string) {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  const { data } = await admin
    .from("cell_landing_pages")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const row = data as LandingPageRow;
  row.page_config = hydrateSitePageConfig(row.page_config, row.business_name, row.niche);
  return row;
}

export function publicUrlForSlug(origin: string, slug: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  return `${cleanOrigin}/p/${encodeURIComponent(slug)}`;
}

export function hydrateSitePageConfig(
  raw: Partial<SitePageConfig> | null | undefined,
  businessName = "Your Local Business",
  niche = "Local Services"
): SitePageConfig {
  const base = defaultPageConfig(
    businessName,
    niche,
    String(raw?.city || ""),
    String(raw?.phone || "")
  );
  const config = { ...base, ...(raw || {}) } as SitePageConfig;
  if (Array.isArray(config.sections) && config.sections.length > 0) {
    config.sections = config.sections.map((section, index) => ({
      id: section.id || `section-${index}`,
      type: section.type,
      visible: section.visible !== false,
      variant: section.variant || "A",
      bgStyle: section.bgStyle || "transparent",
      content: section.content || {},
      items: Array.isArray(section.items) ? section.items : [],
    }));
  } else {
    config.sections = [
      { id: "announcement", type: "announcement_bar", visible: true, variant: "A", bgStyle: "inverse", content: { text: "Priority appointments available — Contact our team today" }, items: [] },
      { id: "navbar", type: "navbar", visible: true, variant: "A", bgStyle: "transparent", content: { logoText: businessName }, items: [] },
      { id: "hero", type: "hero", visible: true, variant: "A", bgStyle: "inverse", content: { headline: config.heroHeadline, subheadline: config.heroSubheadline, badgeText: config.badgeText, ctaText: config.ctaText, imageUrl: config.heroImageUrl }, items: [] },
      { id: "trust", type: "trust_marquee", visible: true, variant: "A", bgStyle: "tinted", content: {}, items: [] },
      { id: "services", type: "services_showcase", visible: true, variant: "A", bgStyle: "transparent", content: { eyebrow: "Our Services", title: "Solutions built around your needs" }, items: config.services.map((service) => ({ ...service })) },
      { id: "gallery", type: "before_after_gallery", visible: false, variant: "A", bgStyle: "surface", content: { title: "Selected work" }, items: [] },
      { id: "value", type: "value_split", visible: true, variant: "A", bgStyle: "surface", content: { title: "Why choose us", text: "One exceptional standard, from the first conversation to the final detail." }, items: (config.guarantees || []).map((text) => ({ text })) },
      { id: "process", type: "process_timeline", visible: true, variant: "A", bgStyle: "transparent", content: { title: "How it works" }, items: config.processSteps.map((step) => ({ ...step })) },
      { id: "reviews", type: "reviews_wall", visible: true, variant: "A", bgStyle: "surface", content: { title: "What customers say" }, items: config.testimonials.map((review) => ({ ...review })) },
      { id: "booking", type: "booking_calendar", visible: true, variant: "A", bgStyle: "tinted", content: { title: "Book your next step", text: "Choose a convenient time or request a callback." }, items: [] },
      { id: "faq", type: "faq_concierge", visible: true, variant: "A", bgStyle: "transparent", content: { title: "Frequently asked questions" }, items: config.faqs.map((faq) => ({ ...faq })) },
      { id: "footer", type: "footer", visible: true, variant: "A", bgStyle: "inverse", content: {}, items: [] },
    ];
  }
  return config;
}
