import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { resolveCellAccess } from "@/lib/cellAccess";
import { cleanSlug, defaultPageConfig, publicUrlForSlug, type SitePageConfig } from "@/lib/clientSites";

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

function templateConfig(niche: string, businessName: string, city: string, phone: string, rating: string, reviewCount: number): SitePageConfig {
  const lower = niche.toLowerCase();
  const config = defaultPageConfig(businessName, niche, city, phone);
  config.primaryHex = lower.includes("roof") ? "#F97316" : lower.includes("solar") ? "#FACC15" : lower.includes("med spa") || lower.includes("dental") ? "#A78BFA" : lower.includes("hvac") || lower.includes("plumbing") ? "#38BDF8" : "#14B8A6";
  config.trustStats = [
    { label: "Verified Reviews", value: rating ? `${rating}★` : "4.9★" },
    { label: "Local Projects", value: reviewCount > 200 ? "500+" : "100+" },
    { label: "Response Time", value: "< 15 min" },
    { label: "Workmanship", value: "Guaranteed" },
  ];
  if (lower.includes("roof")) {
    config.services = [
      { title: "Storm & Hail Inspection", price: "Free Inspection", description: "Fast roof assessment with photo documentation and clear recommendations." },
      { title: "Emergency Tarping", price: "Priority Call", description: "Protect your home immediately from active leaks and storm damage." },
      { title: "Roof Replacement", price: "Financing Available", description: "Premium materials and a clean, warrantied installation." },
      { title: "Repairs & Maintenance", price: "Clear Pricing", description: "Targeted repairs for leaks, flashing, shingles, and aging areas." },
    ];
  } else if (lower.includes("hvac") || lower.includes("plumb")) {
    config.services = [
      { title: "Emergency Repair", price: "Same-Day Options", description: "Fast diagnosis and dependable repairs for urgent comfort issues." },
      { title: "Heating & AC Tune-Up", price: "Seasonal Service", description: "Improve reliability, efficiency, and system performance." },
      { title: "System Installation", price: "Free Estimate", description: "Right-sized equipment professionally installed for lasting comfort." },
    ];
  } else if (lower.includes("med spa") || lower.includes("dental")) {
    config.services = [
      { title: "Signature Consultation", price: "Complimentary", description: "A personalized plan built around your goals and comfort." },
      { title: "Most Popular Treatment", price: "View Pricing", description: "A confidence-building treatment delivered by experienced professionals." },
      { title: "Complete Care Plan", price: "Custom Plan", description: "Thoughtful, staged care with transparent expectations." },
    ];
  } else if (lower.includes("solar") || lower.includes("remodel")) {
    config.services = [
      { title: "Free Site Assessment", price: "No Obligation", description: "Expert guidance tailored to your property and goals." },
      { title: "Design & Planning", price: "Custom Proposal", description: "Clear scope, material options, timeline, and investment." },
      { title: "Professional Installation", price: "Project Guarantee", description: "A streamlined build managed by a local expert team." },
    ];
  } else if (lower.includes("marketing") || lower.includes("agency")) {
    config.services = [
      { title: "Growth Strategy", price: "Strategy Call", description: "A practical plan to improve qualified pipeline and revenue." },
      { title: "Paid Acquisition", price: "Performance Plan", description: "Campaigns built to generate measurable local demand." },
      { title: "Conversion System", price: "Custom Build", description: "Landing pages, CRM follow-up, and automated speed-to-lead." },
    ];
  }
  return config;
}

async function callGemini(prompt: string): Promise<Record<string, unknown> | null> {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;
  const models = Array.from(new Set([process.env.GEMINI_MODEL?.trim(), "gemini-2.5-flash", "gemini-2.0-flash"].filter((value): value is string => Boolean(value))));
  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8500);
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.75, responseMimeType: "application/json" },
        }),
      });
      clearTimeout(timeout);
      if (!response.ok) continue;
      const payload = await response.json();
      const raw = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof raw === "string") return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      // Try the next configured model, then fall back deterministically.
    }
  }
  return null;
}

async function uniqueSlug(admin: SupabaseClient, base: string): Promise<string> {
  const slug = cleanSlug(base) || "client-site";
  for (let i = 0; i < 15; i++) {
    const candidate = i === 0 ? slug : `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const { data } = await admin.from("cell_landing_pages").select("id").eq("slug", candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${slug}-${Date.now().toString(36).slice(-6)}`;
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

  const { data: cell } = await admin.from("living_cells").select("id,owner_id,name,industry,nucleus").eq("id", workspaceId).maybeSingle();
  if (!cell) return NextResponse.json({ ok: false, error: "Living Cell not found" }, { status: 404 });

  let prospect: Record<string, unknown> | null = null;
  const prospectId = String(body.prospectId || "").trim();
  if (prospectId) {
    const { data } = await admin.from("cell_prospects").select("*").eq("id", prospectId).eq("workspace_id", workspaceId).maybeSingle();
    prospect = data;
  }

  const nucleus = (body.nucleus && typeof body.nucleus === "object" ? body.nucleus : (cell.nucleus as Record<string, unknown> | null) || {}) as Record<string, unknown>;
  const niche = String(body.niche || prospect?.list_name || nucleus.niche || cell.industry || "Local Services").trim();
  const businessName = String(body.businessName || prospect?.company || nucleus.businessName || cell.name || "Your Local Business").trim();
  const city = String(body.city || prospect?.address || "").trim();
  const phone = String(body.phone || prospect?.phone || "").trim();
  const rating = String(body.rating || prospect?.rating || "4.9").trim();
  const reviewCount = Number(body.reviewCount ?? prospect?.review_count ?? 0);

  let pageConfig = templateConfig(niche, businessName, city, phone, rating, reviewCount);
  let seoTitle = `${businessName} | ${niche}${city ? ` in ${city}` : ""}`;
  let seoDescription = `Fast, local ${niche} help from ${businessName}. Call or request an instant estimate${city ? ` in ${city}` : ""}.`;

  const prompt = `Create a complete conversion-ready landing page JSON for this exact business.
Business: ${businessName}
Niche: ${niche}
City/address: ${city || "Local area"}
Phone: ${phone || "Not provided"}
Rating: ${rating}
Review count: ${reviewCount}
Hours: ${String(body.hours || "") || "Not provided"}
Existing nucleus: ${JSON.stringify(nucleus)}
Return JSON with exactly these keys: seo_title, seo_description, page_config.
page_config must include primaryHex, bgMode ("dark"|"light"), phone, city, badgeText, heroHeadline, heroSubheadline, ctaText, trustStats (3-4), services (3-6), processSteps (3), testimonials (3), faqs (4), footerNote, showPoweredBy (false), guarantees (3).`;
  const generated = await callGemini(prompt);
  if (generated) {
    if (typeof generated.seo_title === "string") seoTitle = generated.seo_title;
    if (typeof generated.seo_description === "string") seoDescription = generated.seo_description;
    if (generated.page_config && typeof generated.page_config === "object") {
      pageConfig = { ...pageConfig, ...(generated.page_config as Partial<SitePageConfig>) };
    }
  }

  if (body.autoSave === true) {
    let existing = null;
    if (prospectId) {
      const { data } = await admin.from("cell_landing_pages").select("*").eq("workspace_id", workspaceId).eq("prospect_id", prospectId).maybeSingle();
      existing = data;
    }
    const slug = existing ? String(existing.slug) : await uniqueSlug(admin, `${businessName}-${niche}`);
    const payload = {
      workspace_id: workspaceId,
      owner_id: access.effectiveOwnerId,
      prospect_id: prospectId || null,
      business_name: businessName,
      niche,
      slug,
      status: "published",
      trigger_ai_zoe: Boolean(body.trigger_ai_zoe ?? true),
      calendar_slug: String(body.calendarSlug || ""),
      seo_title: seoTitle,
      seo_description: seoDescription,
      page_config: pageConfig,
      updated_at: new Date().toISOString(),
    };
    let site: Record<string, unknown> | null = null;
    if (existing) {
      const { data, error } = await admin.from("cell_landing_pages").update(payload).eq("id", existing.id).select("*").maybeSingle();
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      site = data;
    } else {
      const { data, error } = await admin.from("cell_landing_pages").insert(payload).select("*").single();
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      site = data;
    }
    if (prospectId && site) {
      const publicUrl = publicUrlForSlug(requestOrigin(req), slug);
      await admin.from("cell_prospect_notes").insert({
        workspace_id: workspaceId,
        prospect_id: prospectId,
        owner_id: access.effectiveOwnerId,
        author: "Voicel Sites",
        channel: "WEBSITE",
        body: `[PITCH SITE CREATED] ${publicUrl}`,
      });
    }
    return NextResponse.json({
      ok: true,
      site,
      publicUrl: publicUrlForSlug(requestOrigin(req), slug),
    });
  }

  return NextResponse.json({ ok: true, page_config: pageConfig, seo_title: seoTitle, seo_description: seoDescription });
}
