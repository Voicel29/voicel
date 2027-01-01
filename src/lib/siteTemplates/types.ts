export type VibePreset =
  | "luxury-editorial"
  | "bold-industrial"
  | "architectural-minimal"
  | "modern-clinical"
  | "cyber-noir"
  | "warm-artisan";

export type FontPairing =
  | "editorial-serif"
  | "industrial-display"
  | "swiss-modern"
  | "luxury-avant";

export type HeroLayout =
  | "split-cinematic"
  | "full-bleed-editorial"
  | "bento-showcase"
  | "architectural-grid";

export type SiteSectionType =
  | "announcement_bar"
  | "navbar"
  | "hero"
  | "trust_marquee"
  | "services_showcase"
  | "before_after_gallery"
  | "visual_lookbook"
  | "value_split"
  | "process_timeline"
  | "reviews_wall"
  | "booking_calendar"
  | "faq_concierge"
  | "footer";

export interface SiteDesignTokens {
  vibePreset: VibePreset;
  fontPairing: FontPairing;
  primaryHex: string;
  secondaryHex: string;
  bgMode: "dark" | "light";
  buttonRadius: "sharp" | "rounded" | "pill";
  heroLayout: HeroLayout;
}

export interface SiteSectionItem {
  title?: string;
  description?: string;
  price?: string;
  imageUrl?: string;
  icon?: string;
  badge?: string;
  name?: string;
  text?: string;
  rating?: number;
  verified?: boolean;
  serviceTag?: string;
  question?: string;
  answer?: string;
  value?: string;
  label?: string;
  cta?: string;
  href?: string;
  [key: string]: unknown;
}

export interface SiteSection {
  id: string;
  type: SiteSectionType;
  visible: boolean;
  variant: "A" | "B" | "C";
  bgStyle?: "transparent" | "surface" | "inverse" | "tinted";
  content: Record<string, unknown>;
  items?: SiteSectionItem[];
}

export interface TemplateCollectionItem {
  dayNumber: number;
  scrapeQuerySlug?: string;
  aliases?: string[];
  live?: boolean;
  addedDateLabel: string;
  industry: string;
  name: string;
  vibeLabel: string;
  previewThumbnailUrl: string;
  accentHex: string;
  buildConfig: (overrides?: Record<string, unknown>) => Record<string, unknown>;
}

export interface ScrapeCategoryRoadmapItem {
  dayNumber: number;
  scrapeQuerySlug: string;
  aliases: string[];
  status: "live" | "planned";
  templateName: string | null;
}
