import type { TemplateCollectionItem } from "./types";
import { day01MarketingAgency } from "./day01MarketingAgency";

const image = (id: string, width = 1800) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=88`;

function section(id: string, type: TemplateCollectionItem["buildConfig"] extends never ? never : Parameters<typeof String>[0] extends never ? never : string) {
  return { id, type, visible: true, variant: "A" as const, content: {}, items: [] };
}

function makeTemplate(
  dayNumber: number,
  industry: string,
  name: string,
  vibeLabel: string,
  accentHex: string,
  secondaryHex: string,
  bgMode: "dark" | "light",
  fontPairing: "editorial-serif" | "industrial-display" | "swiss-modern" | "luxury-avant",
  vibePreset: "luxury-editorial" | "bold-industrial" | "architectural-minimal" | "modern-clinical" | "cyber-noir" | "warm-artisan",
  heroLayout: "split-cinematic" | "full-bleed-editorial" | "bento-showcase" | "architectural-grid",
  heroImage: string,
  businessServices: Array<{ title: string; price: string; description: string; imageUrl: string }>
): TemplateCollectionItem {
  return {
    dayNumber,
    addedDateLabel: `Series 01-${String(dayNumber).padStart(2, "0")}`,
    industry,
    name,
    vibeLabel,
    previewThumbnailUrl: heroImage,
    accentHex,
    buildConfig: (overrides = {}) => ({
      primaryHex: accentHex,
      secondaryHex,
      bgMode,
      fontPairing,
      vibePreset,
      buttonRadius: "rounded",
      heroLayout,
      phone: "",
      city: "",
      badgeText: "Trusted local service",
      heroHeadline: name,
      heroSubheadline: "Exceptional expertise, clear pricing, and service designed around you.",
      ctaText: "Get Instant Quote",
      heroImageUrl: heroImage,
      trustStats: [
        { label: "Verified Reviews", value: "4.9★" },
        { label: "Local Projects", value: "500+" },
        { label: "Response Time", value: "< 15 min" },
        { label: "Guaranteed", value: "5-Star Care" },
      ],
      services: businessServices.map((item) => ({
        title: item.title,
        price: item.price,
        description: item.description,
        imageUrl: item.imageUrl,
      })),
      processSteps: [
        { title: "Request", description: "Tell us what you need in under a minute." },
        { title: "Plan", description: "Receive a clear, tailored recommendation." },
        { title: "Experience", description: "Enjoy premium local service without surprises." },
      ],
      testimonials: [
        { name: "Verified Client", text: "Beautiful work, exceptional communication, and a result that exceeded expectations.", rating: 5, verified: true },
        { name: "Local Customer", text: "Fast, professional, and refreshingly clear from start to finish.", rating: 5, verified: true },
        { name: "Repeat Client", text: "The kind of craftsmanship and care you remember.", rating: 5, verified: true },
      ],
      faqs: [
        { question: "How do I get started?", answer: "Call or submit the estimate form. We will follow up with the best next step." },
        { question: "Do you offer estimates?", answer: "Yes. We provide clear options and transparent pricing." },
        { question: "How quickly can you respond?", answer: "We prioritize urgent requests and typically respond the same day." },
        { question: "Where do you work?", answer: "We serve local neighborhoods and surrounding communities." },
      ],
      guarantees: ["Licensed & insured", "Clear upfront pricing", "Fast local response"],
      footerNote: "Proudly serving our local community.",
      showPoweredBy: false,
      sections: [
        {
          id: "announcement",
          type: "announcement_bar",
          visible: true,
          variant: "A",
          content: { text: "Priority appointments available — Contact our team today" },
          items: [],
        },
        {
          id: "navbar",
          type: "navbar",
          visible: true,
          variant: "A",
          content: { logoText: name, navLinks: ["Services", "Work", "Reviews", "FAQ"] },
          items: [],
        },
        {
          id: "hero",
          type: "hero",
          visible: true,
          variant: "A",
          content: {},
          items: [],
        },
        {
          id: "trust",
          type: "trust_marquee",
          visible: true,
          variant: "A",
          content: { title: "Trusted expertise" },
          items: [],
        },
        {
          id: "services",
          type: "services_showcase",
          visible: true,
          variant: "A",
          content: { eyebrow: "Signature Services", title: "Made for remarkable results" },
          items: businessServices.map((item) => ({ ...item })),
        },
        {
          id: "gallery",
          type: "before_after_gallery",
          visible: true,
          variant: "A",
          content: { title: "Selected work", eyebrow: "Project Stories" },
          items: businessServices.slice(0, 3).map((item) => ({ title: item.title, imageUrl: item.imageUrl })),
        },
        {
          id: "value",
          type: "value_split",
          visible: true,
          variant: "A",
          content: { title: "Why choose us", text: "One exceptional standard, from the first conversation to the final detail." },
          items: [{ text: "Clear communication" }, { text: "Certified expertise" }, { text: "Premium materials" }, { text: "Dedicated local team" }],
        },
        {
          id: "process",
          type: "process_timeline",
          visible: true,
          variant: "A",
          content: { title: "A seamless experience" },
          items: [],
        },
        {
          id: "reviews",
          type: "reviews_wall",
          visible: true,
          variant: "A",
          content: { title: "Client stories" },
          items: [],
        },
        {
          id: "booking",
          type: "booking_calendar",
          visible: true,
          variant: "A",
          content: { title: "Book your next step", text: "Choose a convenient time or request a callback." },
          items: [],
        },
        {
          id: "faq",
          type: "faq_concierge",
          visible: true,
          variant: "A",
          content: { title: "Frequently asked questions" },
          items: [],
        },
        {
          id: "footer",
          type: "footer",
          visible: true,
          variant: "A",
          content: {},
          items: [],
        },
      ],
      ...overrides,
    }),
  };
}

export const TEMPLATE_COLLECTION: TemplateCollectionItem[] = [
  day01MarketingAgency,
  makeTemplate(1, "Med Spa & Aesthetics", "Aura Atelier Aesthetics", "Luxury Editorial", "#B69A6A", "#E8DCC4", "light", "editorial-serif", "luxury-editorial", "split-cinematic", image("photo-1570172619644-dfd03ed5d881"), [
    { title: "HydraFacial", price: "From $225", description: "Deep hydration and luminous skin in one signature treatment.", imageUrl: image("photo-1616394584738-fc6e612e71b9") },
    { title: "Botox & Neuromodulators", price: "Consultation", description: "Subtle, natural-looking refinement tailored to your features.", imageUrl: image("photo-1598440947619-2c35fc9aa908") },
    { title: "Laser Resurfacing", price: "Custom Plan", description: "Advanced renewal for tone, texture, and long-term radiance.", imageUrl: image("photo-1515377905703-c4788e51af15") },
  ]),
  makeTemplate(2, "Roofing & Storm Restoration", "Apex Storm & Roofing", "Bold Industrial", "#F97316", "#DC2626", "dark", "industrial-display", "bold-industrial", "full-bleed-editorial", image("photo-1632777901139-7e6a55e9a9d4"), [
    { title: "Storm & Hail Inspection", price: "Free Inspection", description: "Photo-documented assessment and a clear recovery plan.", imageUrl: image("photo-1622993259149-1e08b8b8a4e6") },
    { title: "Emergency Tarping", price: "24/7 Dispatch", description: "Immediate protection for active leaks and exposed roofs.", imageUrl: image("photo-1504307651254-35680f356dfd") },
    { title: "Roof Replacement", price: "Financing Available", description: "Premium materials installed by certified local specialists.", imageUrl: image("photo-1560518883-ce09059eeffa") },
  ]),
  makeTemplate(3, "HVAC, Plumbing & Electrical", "arcticFlow Mechanical", "Architectural Minimal", "#2563EB", "#38BDF8", "light", "swiss-modern", "architectural-minimal", "architectural-grid", image("photo-1581092918056-0c4c3acd3789"), [
    { title: "Priority Repair", price: "Same-Day Options", description: "Fast diagnosis and dependable repairs for urgent comfort issues.", imageUrl: image("photo-1621905252507-b35492cc74b4") },
    { title: "Heating & Cooling", price: "Seasonal Service", description: "Efficient systems tuned for reliability and lower operating cost.", imageUrl: image("photo-1585704032915-c3400ca199e7") },
    { title: "Professional Installation", price: "Free Estimate", description: "Right-sized equipment installed with meticulous attention.", imageUrl: image("photo-1505798572-29d3c2d7bcf4") },
  ]),
  makeTemplate(4, "Cosmetic & Implant Dentistry", "Lumina Smile Studio", "Modern Clinical", "#0F766E", "#5EEAD4", "light", "luxury-avant", "modern-clinical", "bento-showcase", image("photo-1606811971618-4486d14f3f99"), [
    { title: "Veneers", price: "Smile Design", description: "Precision-crafted veneers for a natural, radiant transformation.", imageUrl: image("photo-1609840114035-3c981b782dfe") },
    { title: "Invisalign", price: "Free Consultation", description: "A discreet clear aligner plan shaped around your life.", imageUrl: image("photo-1606265752439-1f18756aa3fc") },
    { title: "Full-Arch Implants", price: "3D Scan", description: "Advanced implant dentistry with planning you can see and trust.", imageUrl: image("photo-1588776814546-1ffcf47267a5") },
  ]),
  makeTemplate(5, "Luxury Remodeling & Custom Homes", "Vanguard Kitchen & Bath", "Warm Architectural", "#A16207", "#D6C0A1", "dark", "editorial-serif", "warm-artisan", "architectural-grid", image("photo-1600585154340-be6161a56a0c"), [
    { title: "Kitchen Design", price: "Private Consultation", description: "Architectural kitchens shaped around light, function, and daily ritual.", imageUrl: image("photo-1556912172-45b7abe8b7e1") },
    { title: "Bath Retreat", price: "Custom Build", description: "Spa-like spaces with exacting finishes and enduring materials.", imageUrl: image("photo-1620626011761-996317b8d101") },
    { title: "Custom Pool & Landscape", price: "Design Review", description: "Indoor-outdoor environments composed as one seamless experience.", imageUrl: image("photo-1600566753086-00f18fb6b3ea") },
  ]),
  makeTemplate(6, "Auto Detailing, Ceramic Coating & PPF", "Obsidian Auto Salon", "Cyber Noir", "#14B8A6", "#94A3B8", "dark", "industrial-display", "cyber-noir", "bento-showcase", image("photo-1503736334956-4c8f8e92946d"), [
    { title: "Ceramic Coating", price: "From $895", description: "Deep gloss and high-performance protection for every surface.", imageUrl: image("photo-1619642751034-765dfdf7c58e") },
    { title: "Paint Protection Film", price: "Custom Package", description: "Invisible defense against chips, scratches, and road debris.", imageUrl: image("photo-1558981806-ec527fa84c39") },
    { title: "Window Tint", price: "From $349", description: "Precision tint with comfort, privacy, and a flawless finish.", imageUrl: image("photo-1492144534655-ae79c964c9d7") },
  ]),
  makeTemplate(7, "AI & Growth Marketing Agency", "Velocity Revenue Partners", "Swiss Modern", "#14B8A6", "#6366F1", "dark", "swiss-modern", "architectural-minimal", "bento-showcase", image("photo-1551434678-e076c223a692"), [
    { title: "Growth Strategy", price: "Strategy Call", description: "A focused plan to improve qualified pipeline and revenue.", imageUrl: image("photo-1556761175-b413da4baf72") },
    { title: "Paid Acquisition", price: "Performance Plan", description: "Campaign systems built for measurable local demand.", imageUrl: image("photo-1460925895917-afdab827c52f") },
    { title: "Conversion Systems", price: "Custom Build", description: "Landing pages, CRM automation, and speed-to-lead workflows.", imageUrl: image("photo-1553877522-43269d4ea984") },
  ]),
];

export function matchTemplate(niche: string) {
  return matchScrapeCategoryToTemplate(niche);
}

export const SCRAPE_CATEGORY_ROADMAP: import("./types").ScrapeCategoryRoadmapItem[] = [
  { dayNumber: 1, scrapeQuerySlug: "marketing agency", aliases: ["marketing", "growth", "b2b", "performance marketing"], status: "live", templateName: "Apex Revenue Partners" },
  { dayNumber: 2, scrapeQuerySlug: "advertising agency", aliases: ["advertising", "ad agency", "media buying"], status: "planned", templateName: null },
  { dayNumber: 3, scrapeQuerySlug: "web design agency", aliases: ["web design", "website design", "ui ux"], status: "planned", templateName: null },
  { dayNumber: 4, scrapeQuerySlug: "roofing contractor", aliases: ["roofing", "roofer", "storm restoration"], status: "planned", templateName: null },
  { dayNumber: 5, scrapeQuerySlug: "medical spa", aliases: ["med spa", "aesthetics", "esthetician"], status: "planned", templateName: null },
  { dayNumber: 6, scrapeQuerySlug: "kitchen remodeler", aliases: ["kitchen remodeling", "bath remodel", "remodeler"], status: "planned", templateName: null },
  { dayNumber: 7, scrapeQuerySlug: "hvac contractor", aliases: ["hvac", "heating", "cooling", "air conditioning"], status: "planned", templateName: null },
  { dayNumber: 8, scrapeQuerySlug: "cosmetic dentist", aliases: ["cosmetic dental", "veneers", "dentist"], status: "planned", templateName: null },
  { dayNumber: 9, scrapeQuerySlug: "seo agency", aliases: ["seo", "search optimization"], status: "planned", templateName: null },
  { dayNumber: 10, scrapeQuerySlug: "digital marketing agency", aliases: ["digital marketing", "full service marketing"], status: "planned", templateName: null },
  { dayNumber: 11, scrapeQuerySlug: "social media marketing agency", aliases: ["social media", "smm", "instagram marketing"], status: "planned", templateName: null },
  { dayNumber: 12, scrapeQuerySlug: "lead generation agency", aliases: ["lead generation", "appointment setting", "qualified leads"], status: "planned", templateName: null },
  { dayNumber: 13, scrapeQuerySlug: "dental implants", aliases: ["implant dentist", "dental implant", "full arch"], status: "planned", templateName: null },
  { dayNumber: 14, scrapeQuerySlug: "laser skin clinic", aliases: ["laser clinic", "laser resurfacing", "skin clinic"], status: "planned", templateName: null },
  { dayNumber: 15, scrapeQuerySlug: "plastic surgery clinic", aliases: ["plastic surgery", "cosmetic surgery", "medspa"], status: "planned", templateName: null },
  { dayNumber: 16, scrapeQuerySlug: "water damage restoration", aliases: ["water damage", "restoration", "mold remediation"], status: "planned", templateName: null },
  { dayNumber: 17, scrapeQuerySlug: "solar energy contractor", aliases: ["solar", "solar installer", "solar panel"], status: "planned", templateName: null },
  { dayNumber: 18, scrapeQuerySlug: "plumbing contractor", aliases: ["plumber", "plumbing", "drain service"], status: "planned", templateName: null },
  { dayNumber: 19, scrapeQuerySlug: "landscaping contractor", aliases: ["landscaper", "landscaping", "lawn care"], status: "planned", templateName: null },
  { dayNumber: 20, scrapeQuerySlug: "custom pool builder", aliases: ["pool builder", "pool contractor", "custom pool"], status: "planned", templateName: null },
  { dayNumber: 21, scrapeQuerySlug: "commercial real estate", aliases: ["commercial realtor", "cre", "brokerage"], status: "planned", templateName: null },
  { dayNumber: 22, scrapeQuerySlug: "luxury real estate", aliases: ["luxury realtor", "high end real estate"], status: "planned", templateName: null },
  { dayNumber: 23, scrapeQuerySlug: "law firm", aliases: ["lawyer", "attorney", "legal services"], status: "planned", templateName: null },
  { dayNumber: 24, scrapeQuerySlug: "personal injury lawyer", aliases: ["injury attorney", "accident lawyer"], status: "planned", templateName: null },
  { dayNumber: 25, scrapeQuerySlug: "private wealth advisor", aliases: ["wealth management", "financial advisor"], status: "planned", templateName: null },
  { dayNumber: 26, scrapeQuerySlug: "luxury interior designer", aliases: ["interior designer", "interior architecture"], status: "planned", templateName: null },
  { dayNumber: 27, scrapeQuerySlug: "restaurant marketing", aliases: ["restaurant", "hospitality", "dining"], status: "planned", templateName: null },
  { dayNumber: 28, scrapeQuerySlug: "fitness studio", aliases: ["gym", "pilates", "personal training"], status: "planned", templateName: null },
  { dayNumber: 29, scrapeQuerySlug: "barber and salon", aliases: ["barber", "hair salon", "beauty salon"], status: "planned", templateName: null },
  { dayNumber: 30, scrapeQuerySlug: "tree service contractor", aliases: ["tree service", "arborist", "tree removal"], status: "planned", templateName: null },
];

export function matchScrapeCategoryToTemplate(queryOrNiche: string): TemplateCollectionItem {
  const text = String(queryOrNiche || "").toLowerCase().trim();
  if (
    /(^|[^a-z])(marketing agency|advertising agency|digital marketing|social media marketing|lead generation|growth|b2b|performance marketing|seo agency)([^a-z]|$)/i.test(text)
  ) {
    return day01MarketingAgency;
  }

  if (/roof|storm|gutter/.test(text)) return TEMPLATE_COLLECTION.find((item) => item.industry === "Roofing & Storm Restoration") || TEMPLATE_COLLECTION[1];
  if (/hvac|heating|cooling|plumb|electric|mechanical/.test(text)) return TEMPLATE_COLLECTION.find((item) => item.industry === "HVAC, Plumbing & Electrical") || TEMPLATE_COLLECTION[2];
  if (/med spa|esthetic|aesthetic|salon|beauty/.test(text)) return TEMPLATE_COLLECTION.find((item) => item.industry === "Med Spa & Aesthetics") || TEMPLATE_COLLECTION[1];
  if (/dent|dental|implant|ortho|smile/.test(text)) return TEMPLATE_COLLECTION.find((item) => item.industry === "Cosmetic & Implant Dentistry") || TEMPLATE_COLLECTION[1];
  if (/remodel|kitchen|bath|pool|construction|custom home|contractor/.test(text)) return TEMPLATE_COLLECTION.find((item) => item.industry === "Luxury Remodeling & Custom Homes") || TEMPLATE_COLLECTION[1];
  if (/auto|detailing|ceramic|ppf|car wash|tint/.test(text)) return TEMPLATE_COLLECTION.find((item) => item.industry === "Auto Detailing, Ceramic Coating & PPF") || TEMPLATE_COLLECTION[1];
  return day01MarketingAgency;
}
