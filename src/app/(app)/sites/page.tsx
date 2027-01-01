"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Copy,
  ExternalLink,
  Globe2,
  Loader2,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";
import { defaultPageConfig, hydrateSitePageConfig, type LandingPageRow, type SitePageConfig } from "@/lib/clientSites";
import SiteCanvasRenderer from "@/components/sites/SiteCanvasRenderer";
import { SCRAPE_CATEGORY_ROADMAP, TEMPLATE_COLLECTION } from "@/lib/siteTemplates/registry";
import type { SiteSection } from "@/lib/siteTemplates/types";
import type { TemplateCollectionItem } from "@/lib/siteTemplates/types";

type Tab = "brand" | "hero" | "services" | "booking" | "seo" | "leads";

export default function SitesPage() {
  const { activeCell, activeNucleus, showToast } = useVoicel();
  const [sites, setSites] = useState<LandingPageRow[]>([]);
  const [submissions, setSubmissions] = useState<Array<Record<string, unknown>>>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<LandingPageRow | null>(null);
  const [tab, setTab] = useState<Tab>("brand");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [showroomOpen, setShowroomOpen] = useState(false);
  const [industryFilter, setIndustryFilter] = useState("All");
  const [showroomTab, setShowroomTab] = useState<"templates" | "roadmap">("templates");
  const [previewMode, setPreviewMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselOpen, setCarouselOpen] = useState(false);
  const [undoStack, setUndoStack] = useState<LandingPageRow[]>([]);
  const [redoStack, setRedoStack] = useState<LandingPageRow[]>([]);

  async function authorizedFetch(url: string, init: RequestInit = {}) {
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    if (!token) throw new Error("Sign in to manage client sites");
    return fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
    });
  }

  async function load() {
    setLoading(true);
    try {
      const response = await authorizedFetch(`/api/sites?workspaceId=${encodeURIComponent(activeCell.id)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load sites");
      const nextSites = (data.sites || []) as LandingPageRow[];
      setSites(nextSites);
      setSubmissions(data.submissions || []);
      if (!selectedId && nextSites[0]) {
        setSelectedId(nextSites[0].id);
        setDraft(nextSites[0]);
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to load sites");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedId("");
    setDraft(null);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCell.id]);

  useEffect(() => {
    const found = sites.find((site) => site.id === selectedId) || null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(found);
  }, [selectedId, sites]);

  function undo() {
    setUndoStack((stack) => {
      const previous = stack.at(-1);
      if (!previous) return stack;
      setRedoStack((redo) => draft ? [draft, ...redo].slice(0, 30) : redo);
      setDraft(previous);
      return stack.slice(0, -1);
    });
  }

  function redo() {
    setRedoStack((stack) => {
      const next = stack[0];
      if (!next) return stack;
      setUndoStack((undo) => draft ? [...undo.slice(-29), draft] : undo);
      setDraft(next);
      return stack.slice(1);
    });
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (draft) void saveAndPublish(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const config = useMemo(
    () => hydrateSitePageConfig(draft?.page_config, draft?.business_name, draft?.niche),
    [draft]
  );

  function patchDraft(patch: Partial<LandingPageRow>) {
    setDraft((current) => {
      if (!current) return current;
      setUndoStack((stack) => [...stack.slice(-29), current]);
      setRedoStack([]);
      return { ...current, ...patch };
    });
  }

  function patchConfig(patch: Partial<SitePageConfig>) {
    setDraft((current) => {
      if (!current) return current;
      setUndoStack((stack) => [...stack.slice(-29), current]);
      setRedoStack([]);
      return { ...current, page_config: { ...current.page_config, ...patch } };
    });
  }

  function patchSection(sectionId: string, patch: Partial<SiteSection>) {
    setDraft((current) => {
      if (!current) return current;
      const next = hydrateSitePageConfig(current.page_config, current.business_name, current.niche);
      const sections = next.sections?.map((section) =>
        section.id === sectionId ? { ...section, ...patch } : section
      );
      return { ...current, page_config: { ...next, sections } };
    });
  }

  function moveSection(sectionId: string, direction: -1 | 1) {
    setDraft((current) => {
      if (!current) return current;
      const next = hydrateSitePageConfig(current.page_config, current.business_name, current.niche);
      const sections = [...(next.sections || [])];
      const index = sections.findIndex((section) => section.id === sectionId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= sections.length) return current;
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, page_config: { ...next, sections } };
    });
  }

  function duplicateSection(sectionId: string) {
    setDraft((current) => {
      if (!current) return current;
      const next = hydrateSitePageConfig(current.page_config, current.business_name, current.niche);
      const sections = [...(next.sections || [])];
      const index = sections.findIndex((section) => section.id === sectionId);
      if (index < 0) return current;
      const copy = { ...sections[index], id: `${sections[index].id}-copy-${Date.now()}`, content: { ...sections[index].content }, items: [...(sections[index].items || [])] };
      sections.splice(index + 1, 0, copy);
      return { ...current, page_config: { ...next, sections } };
    });
  }

  function deleteSection(sectionId: string) {
    setDraft((current) => {
      if (!current) return current;
      const next = hydrateSitePageConfig(current.page_config, current.business_name, current.niche);
      return { ...current, page_config: { ...next, sections: (next.sections || []).filter((section) => section.id !== sectionId) } };
    });
  }

  function addSection(afterId: string, type: SiteSection["type"]) {
    setDraft((current) => {
      if (!current) return current;
      const next = hydrateSitePageConfig(current.page_config, current.business_name, current.niche);
      const sections = [...(next.sections || [])];
      const index = sections.findIndex((section) => section.id === afterId);
      const section: SiteSection = {
        id: `${type}-${Date.now()}`,
        type,
        visible: true,
        variant: "A",
        bgStyle: "transparent",
        content: type === "faq_concierge"
          ? { title: "Frequently asked questions" }
          : type === "reviews_wall"
            ? { title: "Client stories" }
            : { title: "New section" },
        items: [],
      };
      sections.splice(index >= 0 ? index + 1 : sections.length, 0, section);
      setUndoStack((stack) => [...stack.slice(-29), current]);
      setRedoStack([]);
      return { ...current, page_config: { ...next, sections } };
    });
  }

  async function createTemplateSite(template: TemplateCollectionItem, aiTailored = false) {
    setGenerating(true);
    setShowroomOpen(false);
    try {
      const businessName = activeNucleus.businessName || activeCell.name;
      let pageConfig = template.buildConfig({
        phone: "",
        city: "",
        heroHeadline: `${businessName} — ${template.industry}`,
        heroSubheadline: `Premium ${template.industry.toLowerCase()} expertise, designed around local results and exceptional service.`,
      }) as Partial<SitePageConfig>;

      if (aiTailored) {
        const response = await authorizedFetch("/api/sites/generate", {
          method: "POST",
          body: JSON.stringify({
            workspaceId: activeCell.id,
            mode: "nucleus",
            niche: template.industry,
            businessName,
            city: "",
            phone: "",
          }),
        });
        const data = await response.json();
        if (response.ok && data.page_config) pageConfig = data.page_config;
      }

      const response = await authorizedFetch("/api/sites", {
        method: "POST",
        body: JSON.stringify({
          workspaceId: activeCell.id,
          businessName,
          niche: template.industry,
          page_config: pageConfig,
          seo_title: `${businessName} | ${template.industry}`,
          seo_description: `Premium ${template.industry.toLowerCase()} services from ${businessName}.`,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create site");
      await load();
      setSelectedId(data.site.id);
      showToast(aiTailored ? "AI-tailored showstopper created" : "Showstopper template applied");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to create site");
    } finally {
      setGenerating(false);
    }
  }

  async function createSite(niche?: string, templateMode = "template") {
    setGenerating(templateMode === "nucleus");
    try {
      if (niche) {
        const response = await authorizedFetch("/api/sites/generate", {
          method: "POST",
          body: JSON.stringify({
            workspaceId: activeCell.id,
            mode: templateMode,
            niche,
            businessName: activeNucleus.businessName || activeCell.name,
            city: "",
            phone: "",
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to generate site");
        const siteResponse = await authorizedFetch("/api/sites", {
          method: "POST",
          body: JSON.stringify({
            workspaceId: activeCell.id,
            businessName: activeNucleus.businessName || activeCell.name,
            niche,
            page_config: data.page_config,
            seo_title: data.seo_title,
            seo_description: data.seo_description,
          }),
        });
        const created = await siteResponse.json();
        if (!siteResponse.ok) throw new Error(created.error || "Unable to create site");
        await load();
        setSelectedId(created.site.id);
        showToast("AI client site created");
        return;
      }
      const response = await authorizedFetch("/api/sites", {
        method: "POST",
        body: JSON.stringify({
          workspaceId: activeCell.id,
          businessName: activeNucleus.businessName || activeCell.name,
          niche: activeNucleus.niche || activeCell.niche,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create site");
      await load();
      setSelectedId(data.site.id);
      showToast("New client site created");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to create site");
    } finally {
      setGenerating(false);
    }
  }

  async function saveAndPublish(publish: boolean) {
    if (!draft) return;
    setSaving(true);
    try {
      const response = await authorizedFetch("/api/sites", {
        method: "PATCH",
        body: JSON.stringify({
          id: draft.id,
          workspaceId: activeCell.id,
          slug: draft.slug,
          status: publish ? "published" : draft.status,
          business_name: draft.business_name,
          niche: draft.niche,
          trigger_ai_zoe: draft.trigger_ai_zoe,
          calendar_slug: draft.calendar_slug,
          seo_title: draft.seo_title,
          seo_description: draft.seo_description,
          page_config: draft.page_config,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save");
      await load();
      showToast(publish ? "Site saved and published" : "Site saved");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to save");
    } finally {
      setSaving(false);
    }
  }

  async function openSavedPreview() {
    if (!draft) return;
    setSaving(true);
    try {
      const response = await authorizedFetch("/api/sites", {
        method: "PATCH",
        body: JSON.stringify({
          id: draft.id,
          workspaceId: activeCell.id,
          slug: draft.slug,
          status: draft.status,
          business_name: draft.business_name,
          niche: draft.niche,
          trigger_ai_zoe: draft.trigger_ai_zoe,
          calendar_slug: draft.calendar_slug,
          seo_title: draft.seo_title,
          seo_description: draft.seo_description,
          page_config: draft.page_config,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save preview");
      window.open(`/p/${encodeURIComponent(data.site.slug)}?preview=1`, "_blank", "noopener,noreferrer");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to open preview");
    } finally {
      setSaving(false);
    }
  }

  async function copyPublicLink() {
    if (!draft) return;
    const url = `${window.location.origin}/p/${draft.slug}`;
    await navigator.clipboard?.writeText(url).catch(() => undefined);
    showToast("Live link copied");
  }

  const accent = config.primaryHex || "#14B8A6";
  const carouselTemplate = TEMPLATE_COLLECTION[carouselIndex] || TEMPLATE_COLLECTION[0];
  const carouselConfig = carouselTemplate
    ? hydrateSitePageConfig(carouselTemplate.buildConfig() as Partial<SitePageConfig>, carouselTemplate.name, carouselTemplate.industry)
    : config;
  const carouselDraft: LandingPageRow | null = carouselTemplate
    ? {
        id: "carousel-sample",
        workspace_id: "sample",
        owner_id: "sample",
        prospect_id: null,
        business_name: carouselTemplate.name,
        niche: carouselTemplate.industry,
        slug: `sample-${carouselTemplate.industry.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        status: "published",
        trigger_ai_zoe: false,
        calendar_slug: "",
        seo_title: `${carouselTemplate.name} | ${carouselTemplate.industry}`,
        seo_description: `Live ${carouselTemplate.industry} sample`,
        page_config: carouselConfig,
        views_count: 0,
        leads_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    : null;

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#2DD4BF]">[$0 Hosted]</p>
          <h1 className="mt-1 flex items-center gap-2 font-mono text-2xl font-bold text-white"><Globe2 className="h-6 w-6" />Client Sites</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setShowroomOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#0D9488]/50 bg-[#0D9488]/10 px-3 text-xs font-bold text-[#14B8A6]"><Sparkles className="h-4 w-4" />Template Gallery</button>
          <button type="button" onClick={undo} disabled={undoStack.length === 0} className="h-10 rounded-lg border border-white/12 px-3 text-xs font-bold text-slate-300 disabled:opacity-40">Undo</button>
          <button type="button" onClick={redo} disabled={redoStack.length === 0} className="h-10 rounded-lg border border-white/12 px-3 text-xs font-bold text-slate-300 disabled:opacity-40">Redo</button>
          <select value={draft?.id || ""} onChange={(event) => setSelectedId(event.target.value)} className="h-10 rounded-lg border border-white/12 bg-[#11151A] px-3 text-xs text-white">
            {sites.map((site) => <option key={site.id} value={site.id}>{site.business_name}</option>)}
          </select>
          <button type="button" onClick={() => void createSite()} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 px-3 text-xs font-bold text-white hover:bg-white/5"><Plus className="h-4 w-4" />New Client Site</button>
          <button type="button" disabled={generating} onClick={() => void createSite(activeNucleus.niche || activeCell.niche, "nucleus")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2DD4BF] px-3 text-xs font-black text-[#0B0D10] disabled:opacity-60">
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}AI from Nucleus
          </button>
        </div>
      </div>

      {showroomOpen && (
        <div className="fixed inset-0 z-[80] bg-black/75 p-4 backdrop-blur-sm sm:p-8">
          <div className="mx-auto flex h-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#0A0A0A] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#14B8A6]">Daily Template Registry</p>
                <h2 className="mt-1 text-xl font-black text-[#EDEDED]">Showstopper Collection</h2>
              </div>
              <button type="button" onClick={() => setShowroomOpen(false)} className="min-h-10 rounded-lg border border-[#262626] px-3 text-xs font-bold text-[#A1A1AA]">Close</button>
            </div>
            <div className="flex gap-2 overflow-x-auto border-b border-[#262626] px-5 py-3">
              <button type="button" onClick={() => setShowroomTab("templates")} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${showroomTab === "templates" ? "border-[#0D9488] bg-[#0D9488]/10 text-[#14B8A6]" : "border-[#262626] text-[#A1A1AA]"}`}>Live Showstoppers</button>
              <button type="button" onClick={() => setShowroomTab("roadmap")} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${showroomTab === "roadmap" ? "border-[#0D9488] bg-[#0D9488]/10 text-[#14B8A6]" : "border-[#262626] text-[#A1A1AA]"}`}>30-Day Scrape Category Drop Schedule</button>
            </div>
            {showroomTab === "templates" && (
            <>
            <div className="flex gap-2 overflow-x-auto border-b border-[#262626] px-5 py-3">
              {["All", "Roofing", "HVAC", "Med Spa", "Dental", "Remodeling", "Auto", "Agency"].map((filter) => (
                <button key={filter} type="button" onClick={() => setIndustryFilter(filter)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${industryFilter === filter ? "border-[#0D9488] bg-[#0D9488]/10 text-[#14B8A6]" : "border-[#262626] text-[#A1A1AA]"}`}>{filter}</button>
              ))}
            </div>
            <div className="flex min-h-0 flex-1">
              <aside className="hidden w-52 shrink-0 border-r border-[#262626] p-4 sm:block">
                {["All Showstoppers", "My Saved Sites", "Marketing & Creative", "Web & Design", "Home Services & Roofing", "Med Spa & Dental", "Remodeling & Solar", "30-Day Drop Schedule"].map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => { setIndustryFilter(category === "All Showstoppers" ? "All" : category); if (category === "30-Day Drop Schedule") setShowroomTab("roadmap"); }}
                    className={`mb-1 w-full rounded-lg px-3 py-2 text-left text-xs font-semibold ${industryFilter === category || (category === "All Showstoppers" && industryFilter === "All") ? "bg-[#14B8A6]/10 text-[#14B8A6]" : "text-[#A1A1AA] hover:bg-white/5 hover:text-white"}`}
                  >
                    {category}
                  </button>
                ))}
              </aside>
              <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
                {TEMPLATE_COLLECTION.filter((template) =>
                  industryFilter === "All" ||
                  industryFilter === "All Showstoppers" ||
                  template.industry.toLowerCase().includes(industryFilter.toLowerCase()) ||
                  (industryFilter === "Home Services & Roofing" && /roof|storm|hvac|plumb/i.test(template.industry)) ||
                  (industryFilter === "Med Spa & Dental" && /med spa|dental|aesth/i.test(template.industry)) ||
                  (industryFilter === "Remodeling & Solar" && /remodel|pool|solar/i.test(template.industry))
                ).map((template, index) => (
                  <article
                    key={`${template.dayNumber}-${template.name}`}
                    className={`group relative min-h-[420px] overflow-hidden p-8 sm:p-12 ${index % 4 === 0 ? "bg-[#171717] text-white" : index % 4 === 1 ? "bg-[#E5E5E5] text-[#171717]" : index % 4 === 2 ? "bg-[#F3F4F6] text-[#171717]" : "bg-[#262626] text-white"}`}
                  >
                    <div className="absolute inset-x-8 top-8 bottom-20 overflow-hidden rounded-sm border border-black/10 shadow-2xl sm:inset-x-12 sm:top-12">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={template.previewThumbnailUrl} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                      <div className="absolute bottom-5 left-5 max-w-[70%]">
                        <p className="text-xs font-black uppercase tracking-[0.18em]" style={{ color: template.accentHex }}>{template.industry}</p>
                        <h3 className="mt-2 text-2xl font-black text-white sm:text-3xl">{template.name}</h3>
                      </div>
                    </div>
                    <div className="absolute bottom-5 right-5 z-10 h-[190px] w-[92px] overflow-hidden rounded-[22px] border-[5px] border-white bg-[#111] shadow-2xl sm:bottom-8 sm:right-8 sm:h-[220px] sm:w-[108px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={template.previewThumbnailUrl} alt="" className="h-full w-full object-cover" />
                    </div>
                    <span className="absolute bottom-5 left-5 z-10 rounded-full border border-current/20 bg-white/10 px-3 py-1 font-mono text-[10px] font-bold">Day {String(template.dayNumber).padStart(2, "0")}</span>
                    <div className="absolute inset-0 z-20 grid place-items-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100">
                      <div className="flex items-center gap-4">
                        <button type="button" onClick={() => void createTemplateSite(template)} className="grid h-24 w-24 place-items-center rounded-full bg-[#14B8A6] text-sm font-black text-white shadow-xl">EDIT</button>
                        <div className="text-center">
                          <button
                            type="button"
                            onClick={() => { setCarouselIndex(TEMPLATE_COLLECTION.findIndex((item) => item.name === template.name)); setCarouselOpen(true); setShowroomOpen(false); }}
                            className="grid h-20 w-20 place-items-center rounded-full border border-white/30 bg-white text-xs font-black text-[#171717] shadow-xl"
                          >
                            PREVIEW
                          </button>
                          <button type="button" onClick={() => window.open(`/p/sample-${template.industry.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, "_blank", "noopener,noreferrer")} className="mt-2 block text-xs font-bold text-white drop-shadow">Open Live Sample ↗</button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            </>
            )}
            {showroomTab === "roadmap" && (
              <div className="flex-1 overflow-y-auto p-5">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {SCRAPE_CATEGORY_ROADMAP.map((item) => (
                    <div key={item.dayNumber} className="rounded-xl border border-[#262626] bg-[#111111] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#14B8A6]">DAY {String(item.dayNumber).padStart(2, "0")}</span>
                        <span className={`rounded-full px-2 py-1 text-[9px] font-black uppercase ${item.status === "live" ? "bg-[#14B8A6]/15 text-[#14B8A6]" : "border border-[#262626] text-[#737373]"}`}>
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-black text-[#EDEDED]">{item.scrapeQuerySlug}</p>
                      <p className="mt-1 text-xs text-[#737373]">{item.templateName || "Reserved for daily drop"}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {carouselOpen && carouselTemplate && carouselDraft && (
              <div className="fixed inset-0 z-[90] bg-[#18181B]">
                <button type="button" onClick={() => { setCarouselOpen(false); setShowroomOpen(true); }} className="absolute left-5 top-5 z-30 rounded-lg px-3 py-2 text-sm font-bold text-white">← Back to Templates</button>
                <button type="button" onClick={() => setCarouselIndex((carouselIndex - 1 + TEMPLATE_COLLECTION.length) % TEMPLATE_COLLECTION.length)} className="absolute left-5 top-1/2 z-30 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-white/10 text-xl text-white"><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" onClick={() => setCarouselIndex((carouselIndex + 1) % TEMPLATE_COLLECTION.length)} className="absolute right-5 top-1/2 z-30 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-white/10 text-xl text-white"><ChevronRight className="h-5 w-5" /></button>
                <div className="flex h-full items-center justify-center gap-5 px-16 py-10">
                  <div className="h-[82vh] w-[min(78vw,1100px)] overflow-y-auto rounded-lg bg-white shadow-2xl">
                    <SiteCanvasRenderer draft={carouselDraft} config={carouselConfig} editMode={false} />
                  </div>
                  <div className="h-[74vh] w-[260px] shrink-0 overflow-y-auto rounded-[34px] border-[8px] border-[#09090B] bg-white shadow-2xl">
                    <div className="origin-top scale-[0.72]">
                      <div className="w-[360px]">
                        <SiteCanvasRenderer draft={carouselDraft} config={carouselConfig} editMode={false} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute bottom-5 right-5 z-30 flex flex-col items-end gap-2">
                  <button type="button" onClick={() => void createTemplateSite(carouselTemplate)} className="rounded-full bg-[#14B8A6] px-5 py-3 text-xs font-black text-white shadow-xl">✎ EDIT THIS SITE</button>
                  <button type="button" onClick={() => window.open(`/p/sample-${carouselTemplate.industry.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, "_blank", "noopener,noreferrer")} className="rounded-full border border-white/20 bg-[#09090B] px-4 py-2 text-xs font-bold text-white">Open Full Tab Sample ↗</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {[
          ["Roofing & Storm", "Roofing"],
          ["HVAC & Plumbing", "HVAC & Plumbing"],
          ["Med Spa & Aesthetics", "Med Spa"],
          ["Solar & Remodeling", "Solar & Remodeling"],
          ["Lead-Gen Agency", "Marketing Agency"],
        ].map(([label, niche]) => (
          <button key={label} type="button" onClick={() => void createSite(niche)} className="rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]">{label}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-96 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-[#2DD4BF]" /></div>
      ) : !draft ? (
        <div className="mt-8 rounded-2xl border border-dashed border-white/12 p-16 text-center text-slate-400">Create a client site to begin.</div>
      ) : (
        <div className="mt-5 grid gap-4 xl:grid-cols-[430px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-white/10 bg-[#11151A]">
            <div className="flex flex-wrap gap-1 border-b border-white/10 p-2">
              {([
                ["brand", "Brand"],
                ["hero", "Hero"],
                ["services", "Services"],
                ["booking", "Booking & Zoe"],
                ["seo", "SEO"],
                ["leads", "Leads"],
              ] as [Tab, string][]).map(([key, label]) => (
                <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-lg px-2.5 py-2 text-[11px] font-bold ${tab === key ? "bg-[#2DD4BF]/15 text-[#2DD4BF]" : "text-slate-400 hover:text-white"}`}>{label}</button>
              ))}
            </div>

            <div className="max-h-165 overflow-y-auto p-4">
              {tab === "brand" && (
                <div className="space-y-4">
                  <Field label="Business Name" value={draft.business_name} onChange={(value) => patchDraft({ business_name: value })} />
                  <Field label="Niche" value={draft.niche} onChange={(value) => patchDraft({ niche: value })} />
                  <Field label="City" value={config.city} onChange={(value) => patchConfig({ city: value })} />
                  <Field label="Phone" value={config.phone} onChange={(value) => patchConfig({ phone: value })} />
                  <Field label="URL Slug" value={draft.slug} onChange={(value) => patchDraft({ slug: value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} />
                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-400">Theme</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(["light", "dark"] as const).map((mode) => (
                        <button key={mode} type="button" onClick={() => patchConfig({ bgMode: mode })} className={`rounded-lg border px-3 py-2 text-xs font-bold ${config.bgMode === mode ? "border-[#2DD4BF] text-[#2DD4BF]" : "border-white/10 text-slate-400"}`}>{mode === "light" ? "Light Modern" : "Sleek Dark"}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-400">Accent</label>
                    <div className="flex flex-wrap gap-2">
                      {["#14B8A6", "#38BDF8", "#F97316", "#A78BFA", "#FACC15"].map((color) => (
                        <button key={color} type="button" onClick={() => patchConfig({ primaryHex: color })} className="h-8 w-8 rounded-full border-2 border-white/20" style={{ backgroundColor: color }} aria-label={`Use ${color}`} />
                      ))}
                      <input type="color" value={config.primaryHex} onChange={(event) => patchConfig({ primaryHex: event.target.value })} className="h-8 w-12 rounded border-0 bg-transparent" />
                    </div>
                  </div>
                </div>
              )}

              {tab === "hero" && (
                <div className="space-y-4">
                  <Field label="Trust Badge" value={config.badgeText} onChange={(value) => patchConfig({ badgeText: value })} />
                  <TextField label="Headline" value={config.heroHeadline} onChange={(value) => patchConfig({ heroHeadline: value })} />
                  <TextField label="Subheadline" value={config.heroSubheadline} onChange={(value) => patchConfig({ heroSubheadline: value })} />
                  <Field label="Form CTA" value={config.ctaText} onChange={(value) => patchConfig({ ctaText: value })} />
                  <TextField label="Footer Note" value={config.footerNote} onChange={(value) => patchConfig({ footerNote: value })} />
                </div>
              )}

              {tab === "services" && (
                <div className="space-y-3">
                  {config.services.map((service, index) => (
                    <div key={index} className="rounded-xl border border-white/10 p-3">
                      <Field label={`Service ${index + 1}`} value={service.title} onChange={(value) => {
                        const services = config.services.map((item, i) => i === index ? { ...item, title: value } : item);
                        patchConfig({ services });
                      }} />
                      <Field label="Price" value={service.price} onChange={(value) => {
                        const services = config.services.map((item, i) => i === index ? { ...item, price: value } : item);
                        patchConfig({ services });
                      }} />
                      <TextField label="Description" value={service.description} onChange={(value) => {
                        const services = config.services.map((item, i) => i === index ? { ...item, description: value } : item);
                        patchConfig({ services });
                      }} />
                    </div>
                  ))}
                </div>
              )}

              {tab === "booking" && (
                <div className="space-y-4">
                  <Field label="Calendar Slug" value={draft.calendar_slug} onChange={(value) => patchDraft({ calendar_slug: value })} />
                  <label className="flex items-center justify-between rounded-xl border border-white/10 p-3 text-xs font-bold text-slate-200">
                    Auto-Call Form Leads with AI Zoe
                    <button type="button" onClick={() => patchDraft({ trigger_ai_zoe: !draft.trigger_ai_zoe })} className={`relative h-6 w-11 rounded-full ${draft.trigger_ai_zoe ? "bg-[#2DD4BF]" : "bg-slate-700"}`}>
                      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${draft.trigger_ai_zoe ? "left-6" : "left-1"}`} />
                    </button>
                  </label>
                </div>
              )}

              {tab === "seo" && (
                <div className="space-y-4">
                  <Field label="SEO Title" value={draft.seo_title} onChange={(value) => patchDraft({ seo_title: value })} />
                  <TextField label="Meta Description" value={draft.seo_description} onChange={(value) => patchDraft({ seo_description: value })} />
                </div>
              )}

              {tab === "leads" && (
                <div className="space-y-2">
                  {submissions.filter((row) => row.landing_page_id === draft.id).map((row) => (
                    <div key={String(row.id)} className="rounded-xl border border-white/10 p-3 text-xs">
                      <p className="font-bold text-white">{String(row.name)}</p>
                      <p className="mt-1 text-[#2DD4BF]">{String(row.phone)}</p>
                      <p className="mt-1 text-slate-400">{String(row.service_needed || "General estimate")}</p>
                    </div>
                  ))}
                  {submissions.filter((row) => row.landing_page_id === draft.id).length === 0 && <p className="text-sm text-slate-500">No form submissions yet.</p>}
                </div>
              )}
            </div>

            <div className="flex gap-2 border-t border-white/10 p-3">
              <button type="button" disabled={saving} onClick={() => void saveAndPublish(false)} className="h-10 flex-1 rounded-lg border border-white/12 text-xs font-bold text-white disabled:opacity-60">Save Draft</button>
              <button type="button" disabled={saving} onClick={() => void saveAndPublish(true)} className="h-10 flex-1 rounded-lg bg-[#2DD4BF] text-xs font-black text-[#0B0D10] disabled:opacity-60">{saving ? "Saving..." : "Save & Publish"}</button>
            </div>
          </aside>

          <section className="min-w-0 rounded-2xl border border-white/10 bg-[#090B10] p-3">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${draft.status === "published" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>{draft.status}</span>
                <span className="text-[11px] text-slate-400">{draft.views_count} views · {draft.leads_count} leads</span>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setPreviewMode("desktop")} className={`rounded p-2 ${previewMode === "desktop" ? "bg-white/10 text-white" : "text-slate-500"}`}><Monitor className="h-4 w-4" /></button>
                <button type="button" onClick={() => setPreviewMode("tablet")} className={`hidden rounded p-2 sm:inline-flex ${previewMode === "tablet" ? "bg-white/10 text-white" : "text-slate-500"}`}><Monitor className="h-4 w-4" /></button>
                <button type="button" onClick={() => setPreviewMode("mobile")} className={`rounded p-2 ${previewMode === "mobile" ? "bg-white/10 text-white" : "text-slate-500"}`}><Smartphone className="h-4 w-4" /></button>
                <button type="button" onClick={() => void copyPublicLink()} className="rounded p-2 text-slate-400 hover:text-white"><Copy className="h-4 w-4" /></button>
                <button type="button" onClick={() => void openSavedPreview()} className="rounded p-2 text-slate-400 hover:text-white" title="Open Live URL"><ExternalLink className="h-4 w-4" /></button>
              </div>
            </div>

            <div className="flex min-h-162.5 justify-center overflow-hidden rounded-xl bg-slate-200 p-3">
              <div className={`h-full overflow-y-auto bg-white text-slate-950 shadow-2xl ${previewMode === "mobile" ? "w-[390px] max-w-full" : previewMode === "tablet" ? "w-[768px] max-w-full" : "w-full"}`}>
                <SiteCanvasRenderer
                  draft={draft}
                  config={config}
                  editMode
                  onPatchConfig={patchConfig}
                  onPatchSection={patchSection}
                  onMoveSection={moveSection}
                  onDuplicateSection={duplicateSection}
                  onDeleteSection={deleteSection}
                  onAddSection={addSection}
                />
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-slate-400">{label}</span>
      <input value={value || ""} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm text-white outline-none focus:border-[#2DD4BF]" />
    </label>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-slate-400">{label}</span>
      <textarea value={value || ""} onChange={(event) => onChange(event.target.value)} rows={3} className="w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2 text-sm text-white outline-none focus:border-[#2DD4BF]" />
    </label>
  );
}

function PreviewCanvas({ draft, config, accent }: { draft: LandingPageRow; config: SitePageConfig; accent: string }) {
  const light = config.bgMode === "light";
  return (
    <div className={light ? "min-h-full bg-slate-50" : "min-h-full bg-[#090B10] text-white"}>
      <nav className={`flex h-14 items-center justify-between px-5 ${light ? "border-b border-slate-200 bg-white" : "border-b border-white/10 bg-[#090B10]"}`}>
        <span className="text-sm font-black">{draft.business_name}</span>
        <button type="button" className="rounded-lg px-3 py-2 text-xs font-black text-white" style={{ backgroundColor: accent }}>{config.phone ? "Call Now" : "Call"}</button>
      </nav>
      <div className="grid gap-6 px-6 py-10 md:grid-cols-2">
        <div>
          <span className="text-xs font-bold" style={{ color: accent }}>{config.badgeText}</span>
          <h2 className="mt-4 text-3xl font-black leading-tight">{config.heroHeadline}</h2>
          <p className={`mt-4 text-sm ${light ? "text-slate-600" : "text-slate-300"}`}>{config.heroSubheadline}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 text-slate-950 shadow-xl">
          <p className="font-black">Instant Estimate / Callback</p>
          <div className="mt-4 space-y-2">
            <div className="h-9 rounded-lg border border-slate-200" />
            <div className="h-9 rounded-lg border border-slate-200" />
            <button type="button" className="h-10 w-full rounded-lg text-xs font-black text-white" style={{ backgroundColor: accent }}>{config.ctaText}</button>
          </div>
        </div>
      </div>
      <div className={`grid grid-cols-2 border-y md:grid-cols-4 ${light ? "border-slate-200 bg-white" : "border-white/10 bg-white/3"}`}>
        {config.trustStats.map((stat) => (
          <div key={stat.label} className="p-4 text-center">
            <p className="text-lg font-black" style={{ color: accent }}>{stat.value}</p>
            <p className={`text-[10px] ${light ? "text-slate-500" : "text-slate-400"}`}>{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 p-6 md:grid-cols-3">
        {config.services.slice(0, 3).map((service) => (
          <div key={service.title} className={`rounded-xl border p-4 ${light ? "border-slate-200 bg-white" : "border-white/10 bg-white/3"}`}>
            <p className="text-[10px] font-black uppercase" style={{ color: accent }}>{service.price}</p>
            <p className="mt-2 text-sm font-black">{service.title}</p>
            <p className={`mt-2 text-xs ${light ? "text-slate-500" : "text-slate-400"}`}>{service.description}</p>
          </div>
        ))}
      </div>
      {draft.status === "published" && (
        <div className="mx-6 mb-6 flex items-center justify-center gap-2 rounded-lg bg-emerald-500/10 py-2 text-xs font-bold text-emerald-500"><Check className="h-3.5 w-3.5" />Published Preview</div>
      )}
    </div>
  );
}
