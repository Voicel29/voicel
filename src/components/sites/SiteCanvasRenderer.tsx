"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronDown, ExternalLink, ImageIcon, Phone, Star } from "lucide-react";
import type { LandingPageRow, SitePageConfig } from "@/lib/clientSites";
import type { SiteSection } from "@/lib/siteTemplates/types";
import HostedSiteLeadForm from "@/components/HostedSiteLeadForm";

interface Props {
  draft: LandingPageRow;
  config: SitePageConfig;
  editMode?: boolean;
  onPatchConfig?: (patch: Partial<SitePageConfig>) => void;
  onPatchSection?: (sectionId: string, patch: Partial<SiteSection>) => void;
  onMoveSection?: (sectionId: string, direction: -1 | 1) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
  onAddSection?: (afterId: string, type: SiteSection["type"]) => void;
}

const STOCK_IMAGES = [
  "https://images.unsplash.com/photo-1632777901139-7e6a55e9a9d4",
  "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789",
  "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9",
  "https://images.unsplash.com/photo-1606811971618-4486d14f3f99",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c",
  "https://images.unsplash.com/photo-1503736334956-4c8f8e92946d",
  "https://images.unsplash.com/photo-1551434678-e076c223a692",
  "https://images.unsplash.com/photo-1556912172-45b7abe8b7e1",
];

function textValue(section: SiteSection, key: string, fallback = "") {
  const value = section.content?.[key];
  return typeof value === "string" ? value : fallback;
}

export default function SiteCanvasRenderer({
  draft,
  config,
  editMode = false,
  onPatchConfig,
  onPatchSection,
  onMoveSection,
  onDuplicateSection,
  onDeleteSection,
  onAddSection,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [imagePicker, setImagePicker] = useState<string | null>(null);
  const [imagePickerItemIndex, setImagePickerItemIndex] = useState<number | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const isLight = config.bgMode === "light";
  const accent = config.primaryHex || "#14B8A6";
  const phone = config.phone || "";
  const sections = config.sections || [];
  const radius =
    config.buttonRadius === "sharp"
      ? "rounded-none"
      : config.buttonRadius === "pill"
        ? "rounded-full"
        : "rounded-xl";

  function setSectionText(section: SiteSection, key: string, value: string) {
    onPatchSection?.(section.id, {
      content: { ...section.content, [key]: value },
    });
  }

  function setSectionItemText(section: SiteSection, index: number, key: string, value: string) {
    const items = [...(section.items || [])];
    items[index] = { ...items[index], [key]: value };
    onPatchSection?.(section.id, { items });
  }

  function Editable({
    section,
    field,
    fallback,
    className,
    tag: Tag = "span",
  }: {
    section: SiteSection;
    field: string;
    fallback: string;
    className?: string;
    tag?: "span" | "h1" | "h2" | "h3" | "p";
  }) {
    const value = textValue(section, field, fallback);
    if (!editMode) return <Tag className={className}>{value}</Tag>;
    return (
      <Tag
        className={`${className || ""} rounded outline-none focus:ring-2 focus:ring-[#0D9488] focus:ring-offset-2 focus:ring-offset-transparent`}
        contentEditable
        suppressContentEditableWarning
        onBlur={(event) => setSectionText(section, field, event.currentTarget.textContent || "")}
      >
        {value}
      </Tag>
    );
  }

  function ImageBlock({
    section,
    field,
    fallback,
    className,
  }: {
    section: SiteSection;
    field: string;
    fallback: string;
    className: string;
  }) {
    const src =
      String(section.content?.[field] || "") ||
      fallback ||
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72";
    return (
      <div className={`relative overflow-hidden ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${src}${src.includes("?") ? "&" : "?"}auto=format&fit=crop&w=1600&q=88`} alt="" className="h-full w-full object-cover" />
        {editMode && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setImagePicker(section.id);
              setImageUrl(src);
            }}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-3 py-2 text-xs font-bold text-white backdrop-blur"
          >
            <ImageIcon className="h-3.5 w-3.5" /> Swap image
          </button>
        )}
        {editMode && imagePicker === section.id && (
          <div
            onClick={(event) => event.stopPropagation()}
            className="absolute left-3 right-3 top-3 z-30 rounded-xl border border-[#262626] bg-[#0A0A0A] p-3 text-left shadow-2xl"
          >
            <input
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="Paste a production image URL"
              className="h-9 w-full rounded-lg border border-[#262626] bg-[#111111] px-3 text-xs text-white"
            />
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {STOCK_IMAGES.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setSectionText(section, field, url)}
                  className="h-12 overflow-hidden rounded-md border border-white/10"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${url}?auto=format&fit=crop&w=300&q=80`} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setImagePicker(null)} className="px-2 py-1 text-xs text-slate-400">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  setSectionText(section, field, imageUrl.trim());
                  setImagePicker(null);
                }}
                className="rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-bold text-white"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  function SectionShell({ section, children, className = "" }: { section: SiteSection; children: React.ReactNode; className?: string }) {
    if (!section.visible) return null;
    const selected = selectedId === section.id;
    return (
      <section
        onClick={() => editMode && setSelectedId(section.id)}
        className={`relative ${selected && editMode ? "ring-2 ring-inset ring-[#0D9488]" : ""} ${className}`}
      >
        {editMode && (selected || undefined) && (
          <div className="absolute right-3 top-3 z-40 flex items-center gap-1 rounded-lg border border-[#262626] bg-[#0A0A0A] p-1 text-[10px] text-white shadow-xl">
            <span className="px-2 font-mono uppercase text-[#14B8A6]">{section.type.replaceAll("_", " ")}</span>
            <button type="button" onClick={(event) => { event.stopPropagation(); onPatchSection?.(section.id, { variant: section.variant === "A" ? "B" : section.variant === "B" ? "C" : "A" }); }} className="rounded px-2 py-1.5 hover:bg-white/10">Layout {section.variant}</button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onMoveSection?.(section.id, -1); }} className="rounded px-2 py-1.5 hover:bg-white/10">↑</button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onMoveSection?.(section.id, 1); }} className="rounded px-2 py-1.5 hover:bg-white/10">↓</button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onDuplicateSection?.(section.id); }} className="rounded px-2 py-1.5 hover:bg-white/10">Duplicate</button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onPatchSection?.(section.id, { visible: false }); }} className="rounded px-2 py-1.5 hover:bg-white/10">Hide</button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onDeleteSection?.(section.id); }} className="rounded px-2 py-1.5 text-rose-300 hover:bg-rose-500/10">Delete</button>
          </div>
        )}
        {children}
      </section>
    );
  }

  const muted = isLight ? "text-slate-600" : "text-[#A1A1AA]";

  return (
    <div className={`site-canvas min-h-full ${isLight ? "bg-[#FAFAFA] text-[#171717]" : "bg-[#000000] text-[#EDEDED]"}`} style={{ fontFamily: config.fontPairing === "industrial-display" ? "Impact, sans-serif" : config.fontPairing === "editorial-serif" ? "Georgia, serif" : "Inter, system-ui, sans-serif" }}>
      {sections.map((section) => (
        <div key={section.id}>
          {editMode && (
            <div className="group relative z-20 h-1.5 bg-transparent">
              <button
                type="button"
                onClick={() => onAddSection?.(section.id, "services_showcase")}
                className="absolute left-1/2 top-1/2 z-30 hidden -translate-x-1/2 -translate-y-1/2 items-center rounded-full border border-[#0D9488] bg-[#0A0A0A] px-3 py-1.5 text-[10px] font-bold text-white shadow-lg group-hover:inline-flex"
              >
                + Add Section
              </button>
            </div>
          )}
          {section.type === "announcement_bar" && (
            <SectionShell section={section} className="px-4 py-2 text-center text-xs font-bold text-white" >
              <Editable section={section} field="text" fallback="Priority appointments available — Contact our team today" className="inline" />
            </SectionShell>
          )}
          {section.type === "announcement_bar" && (
            <style>{`[data-announcement="${section.id}"]{}`}</style>
          )}
          {section.type === "navbar" && (
            <SectionShell section={section} className={`sticky top-0 z-30 border-b backdrop-blur-xl ${isLight ? "border-slate-200/80 bg-white/90" : "border-[#262626] bg-[#0A0A0A]/90"}`}>
              <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
                <Editable section={section} field="logoText" fallback={draft.business_name} className="text-sm font-black" tag="span" />
                {editMode ? (
                  <button type="button" className={`inline-flex h-10 items-center px-4 text-xs font-black text-white ${radius}`} style={{ backgroundColor: accent }}>
                    <Editable section={section} field="ctaText" fallback="Book Revenue Audit" className="inline" />
                  </button>
                ) : (
                  phone ? <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={`inline-flex h-10 items-center gap-2 px-4 text-sm font-black text-white ${radius}`} style={{ backgroundColor: accent }}><Phone className="h-4 w-4" /><span className="hidden sm:inline">Call Now</span></a> : null
                )}
              </div>
            </SectionShell>
          )}
          {section.type === "hero" && (
            <SectionShell section={section} className="overflow-hidden">
              {config.heroLayout === "full-bleed-editorial" ? (
                <div className="relative min-h-[560px]">
                  <ImageBlock section={section} field="imageUrl" fallback={config.heroImageUrl || ""} className="absolute inset-0" />
                  <div className="absolute inset-0 bg-black/55" />
                  <div className="relative z-10 mx-auto flex min-h-[560px] max-w-7xl items-end px-6 py-16 text-white">
                    <div className="max-w-3xl">
                      <Editable section={section} field="badgeText" fallback={config.badgeText} className="text-sm font-bold" />
                      <Editable section={section} field="headline" fallback={config.heroHeadline} className="mt-5 block text-5xl font-black leading-[0.95] sm:text-7xl" tag="h1" />
                      <Editable section={section} field="subheadline" fallback={config.heroSubheadline} className="mt-6 block max-w-xl text-lg text-white/80" tag="p" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:items-center">
                  <div>
                    <Editable section={section} field="badgeText" fallback={config.badgeText} className="inline-block text-xs font-bold uppercase tracking-[0.18em]" />
                    <Editable section={section} field="headline" fallback={config.heroHeadline} className="mt-5 block text-4xl font-black leading-[0.98] sm:text-6xl" tag="h1" />
                    <Editable section={section} field="subheadline" fallback={config.heroSubheadline} className={`mt-6 block max-w-xl text-lg leading-relaxed ${muted}`} tag="p" />
                    <div className="mt-8 flex flex-wrap gap-3">
                      <a href="#estimate-form" className={`inline-flex h-12 items-center gap-2 px-5 text-sm font-black text-white ${radius}`} style={{ backgroundColor: accent }}>
                        <Editable section={section} field="ctaText" fallback={config.ctaText} className="inline" />
                        <ArrowRight className="h-4 w-4" />
                      </a>
                      {editMode ? (
                        <button type="button" className={`inline-flex h-12 items-center gap-2 border px-5 text-sm font-black ${radius} ${isLight ? "border-slate-300" : "border-[#404040]"}`}>
                          <Editable section={section} field="secondaryCtaText" fallback="View Verified Case Studies" className="inline" />
                        </button>
                      ) : (
                        phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={`inline-flex h-12 items-center gap-2 border px-5 text-sm font-black ${radius} ${isLight ? "border-slate-300" : "border-[#404040]"}`}><Phone className="h-4 w-4" />Call Now</a>
                      )}
                    </div>
                  </div>
                  <div className="relative">
                    <ImageBlock section={section} field="imageUrl" fallback={config.heroImageUrl || ""} className={`h-[420px] ${radius}`} />
                    <div className="absolute -bottom-5 left-5 right-5 rounded-xl border border-white/20 bg-black/70 p-4 text-white backdrop-blur-xl">
                      <div className="flex items-center gap-2 text-sm font-bold"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{config.trustStats?.[0]?.value || "5.0★"} <span className="text-white/60">Verified local excellence</span></div>
                    </div>
                  </div>
                </div>
              )}
            </SectionShell>
          )}
          {section.type === "trust_marquee" && (
            <SectionShell section={section} className={`border-y ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`}>
              <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
                {config.trustStats.map((stat, statIndex) => (
                  <div key={`${stat.label}-${statIndex}`} className={`px-4 py-6 text-center ${statIndex ? "border-l border-inherit" : ""}`}>
                    {editMode ? (
                      <>
                        <input
                          value={stat.value}
                          onChange={(event) => {
                            const trustStats = config.trustStats.map((item, index) =>
                              index === statIndex ? { ...item, value: event.target.value } : item
                            );
                            onPatchConfig?.({ trustStats });
                          }}
                          className="w-full border-0 bg-transparent text-center text-xl font-black outline-none"
                          style={{ color: statIndex === 0 ? accent : undefined }}
                        />
                        <input
                          value={stat.label}
                          onChange={(event) => {
                            const trustStats = config.trustStats.map((item, index) =>
                              index === statIndex ? { ...item, label: event.target.value } : item
                            );
                            onPatchConfig?.({ trustStats });
                          }}
                          className={`mt-1 w-full border-0 bg-transparent text-center text-[10px] font-bold uppercase tracking-wider outline-none ${muted}`}
                        />
                      </>
                    ) : (
                      <>
                        <div className="text-xl font-black" style={{ color: statIndex === 0 ? accent : undefined }}>{stat.value}</div>
                        <div className={`mt-1 text-[10px] font-bold uppercase tracking-wider ${muted}`}>{stat.label}</div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </SectionShell>
          )}
          {section.type === "services_showcase" && (
            <SectionShell section={section} className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
              <Editable section={section} field="eyebrow" fallback="Signature Services" className="text-xs font-bold uppercase tracking-[0.2em]" />
              <Editable section={section} field="title" fallback="Made for remarkable results" className="mt-3 block text-3xl font-black sm:text-5xl" tag="h2" />
              <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {(section.items?.length ? section.items : config.services.map((item) => ({ ...item }))).map((item, itemIndex) => (
                  <article key={`${String(item.title)}-${itemIndex}`} className={`group overflow-hidden border ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`}>
                    {"imageUrl" in item && item.imageUrl && (
                      <div className="h-56 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`${String(item.imageUrl)}${String(item.imageUrl).includes("?") ? "&" : "?"}auto=format&fit=crop&w=900&q=86`} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      </div>
                    )}
                    <div className="p-6">
                      {editMode ? (
                        <>
                          <input value={String(item.price || "")} onChange={(event) => setSectionItemText(section, itemIndex, "price", event.target.value)} className="w-full border-0 bg-transparent text-xs font-black uppercase" style={{ color: accent }} />
                          <input value={String(item.title || "")} onChange={(event) => setSectionItemText(section, itemIndex, "title", event.target.value)} className="mt-3 w-full border-0 bg-transparent text-xl font-black" />
                          <textarea value={String(item.description || "")} onChange={(event) => setSectionItemText(section, itemIndex, "description", event.target.value)} className={`mt-3 w-full resize-none border-0 bg-transparent text-sm ${muted}`} />
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-black uppercase" style={{ color: accent }}>{String(item.price || "")}</p>
                          <h3 className="mt-3 text-xl font-black">{String(item.title || "")}</h3>
                          <p className={`mt-3 text-sm leading-relaxed ${muted}`}>{String(item.description || "")}</p>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </SectionShell>
          )}
          {section.type === "before_after_gallery" || section.type === "visual_lookbook" ? (
            <SectionShell section={section} className={`border-y px-4 py-20 sm:px-6 ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`}>
              <div className="mx-auto max-w-7xl">
                <Editable section={section} field="eyebrow" fallback="Project Stories" className="text-xs font-bold uppercase tracking-[0.2em]" />
                <Editable section={section} field="title" fallback="Selected work" className="mt-3 block text-3xl font-black sm:text-5xl" tag="h2" />
                <div className="mt-9 grid gap-4 md:grid-cols-3">
                  {(section.items?.length ? section.items : config.services.map((item) => ({ ...item }))).slice(0, 3).map((item, itemIndex) => (
                    <article key={itemIndex} className="group relative h-96 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${String(("imageUrl" in item ? item.imageUrl : "") || config.heroImageUrl || "")}?auto=format&fit=crop&w=900&q=86`} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent p-5 text-white">
                        {editMode ? (
                          <>
                            <input value={String("value" in item ? item.value || "" : "")} onChange={(event) => setSectionItemText(section, itemIndex, "value", event.target.value)} className="w-full border-0 bg-transparent text-xs font-black uppercase text-[#2DD4BF] outline-none" />
                            <input value={String(item.title || "")} onChange={(event) => setSectionItemText(section, itemIndex, "title", event.target.value)} className="mt-1 w-full border-0 bg-transparent text-lg font-black outline-none" />
                            <input value={String(item.description || "")} onChange={(event) => setSectionItemText(section, itemIndex, "description", event.target.value)} className="mt-1 w-full border-0 bg-transparent text-xs text-white/70 outline-none" />
                          </>
                        ) : (
                          <>
                            {"value" in item && item.value && <p className="text-xs font-black uppercase text-[#2DD4BF]">{String(item.value)}</p>}
                            <p className="mt-1 text-lg font-black">{String(item.title || "")}</p>
                            {item.description && <p className="mt-1 text-xs text-white/70">{String(item.description)}</p>}
                          </>
                        )}
                      </div>
                      {editMode && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setImagePicker(section.id);
                            setImagePickerItemIndex(itemIndex);
                            setImageUrl(String(("imageUrl" in item ? item.imageUrl : "") || ""));
                          }}
                          className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-3 py-2 text-xs font-bold text-white"
                        >
                          <ImageIcon className="h-3.5 w-3.5" /> Swap image
                        </button>
                      )}
                      {editMode && imagePicker === section.id && imagePickerItemIndex === itemIndex && (
                        <div onClick={(event) => event.stopPropagation()} className="absolute left-3 right-3 top-14 z-30 rounded-xl border border-[#262626] bg-[#0A0A0A] p-3">
                          <input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="Paste a production image URL" className="h-9 w-full rounded-lg border border-[#262626] bg-[#111111] px-3 text-xs text-white" />
                          <div className="mt-2 grid grid-cols-4 gap-1.5">
                            {STOCK_IMAGES.map((url) => (
                              <button key={url} type="button" onClick={() => setImageUrl(url)} className="h-10 overflow-hidden rounded-md border border-white/10">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={`${url}?auto=format&fit=crop&w=300&q=80`} alt="" className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                          <div className="mt-2 flex justify-end gap-2">
                            <button type="button" onClick={() => { setImagePicker(null); setImagePickerItemIndex(null); }} className="px-2 py-1 text-xs text-slate-400">Cancel</button>
                            <button type="button" onClick={() => {
                              const items = [...(section.items || [])];
                              items[itemIndex] = { ...items[itemIndex], imageUrl: imageUrl.trim() };
                              onPatchSection?.(section.id, { items });
                              setImagePicker(null);
                              setImagePickerItemIndex(null);
                            }} className="rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-bold text-white">Apply</button>
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            </SectionShell>
          ) : null}
          {section.type === "value_split" && (
            <SectionShell section={section} className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
              <div className="grid items-center gap-10 lg:grid-cols-2">
                <ImageBlock section={section} field="imageUrl" fallback={config.heroImageUrl || ""} className="h-[480px] rounded-2xl" />
                <div>
                  <Editable section={section} field="title" fallback="Why choose us" className="block text-3xl font-black sm:text-5xl" tag="h2" />
                  <Editable section={section} field="text" fallback="One exceptional standard, from the first conversation to the final detail." className={`mt-5 block text-lg ${muted}`} tag="p" />
                  <div className="mt-7 grid gap-3 sm:grid-cols-2">
                    {(section.items?.length ? section.items : (config.guarantees || []).map((text) => ({ text }))).map((item, itemIndex) => (
                      <div key={itemIndex} className={`flex items-center gap-3 border p-4 ${isLight ? "border-slate-200" : "border-[#262626]"}`}><Check className="h-4 w-4" style={{ color: accent }} /><span className="text-sm font-bold">{String(item.text || "")}</span></div>
                    ))}
                  </div>
                </div>
              </div>
            </SectionShell>
          )}
          {section.type === "process_timeline" && (
            <SectionShell section={section} className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
              <Editable section={section} field="title" fallback="How it works" className="block text-3xl font-black sm:text-5xl" tag="h2" />
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {(section.items?.length ? section.items : config.processSteps.map((item) => ({ ...item }))).map((item, itemIndex) => (
                  <div key={itemIndex} className={`border-t-2 pt-5 ${isLight ? "border-slate-200" : "border-[#262626]"}`}>
                    <span className="text-xs font-black" style={{ color: accent }}>0{itemIndex + 1}</span>
                    {editMode ? (
                      <>
                        <input value={String(item.title || "")} onChange={(event) => setSectionItemText(section, itemIndex, "title", event.target.value)} className="mt-4 w-full border-0 bg-transparent text-xl font-black outline-none" />
                        <textarea value={String(item.description || "")} onChange={(event) => setSectionItemText(section, itemIndex, "description", event.target.value)} className={`mt-2 w-full resize-none border-0 bg-transparent text-sm outline-none ${muted}`} />
                      </>
                    ) : (
                      <>
                        <h3 className="mt-4 text-xl font-black">{String(item.title || "")}</h3>
                        <p className={`mt-2 text-sm ${muted}`}>{String(item.description || "")}</p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </SectionShell>
          )}
          {section.type === "reviews_wall" && (
            <SectionShell section={section} className={`border-y px-4 py-20 sm:px-6 ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`}>
              <div className="mx-auto max-w-7xl">
                <Editable section={section} field="title" fallback="Client stories" className="block text-3xl font-black sm:text-5xl" tag="h2" />
                <div className="mt-9 grid gap-4 md:grid-cols-3">
                  {(section.items?.length ? section.items : config.testimonials.map((item) => ({ ...item }))).map((item, itemIndex) => (
                    <blockquote key={itemIndex} className={`border p-6 ${isLight ? "border-slate-200" : "border-[#262626]"}`}>
                      <div className="text-sm tracking-widest" style={{ color: accent }}>★★★★★</div>
                      {editMode ? (
                        <>
                          <textarea value={String(item.text || "")} onChange={(event) => setSectionItemText(section, itemIndex, "text", event.target.value)} className={`mt-5 w-full resize-none border-0 bg-transparent text-sm leading-relaxed outline-none ${muted}`} />
                          <input value={String(item.name || "")} onChange={(event) => setSectionItemText(section, itemIndex, "name", event.target.value)} className="mt-5 w-full border-0 bg-transparent text-sm font-black outline-none" />
                          <input value={String("serviceTag" in item ? item.serviceTag || "" : "")} onChange={(event) => setSectionItemText(section, itemIndex, "serviceTag", event.target.value)} className="mt-2 w-full border-0 bg-transparent text-[10px] font-bold uppercase outline-none" style={{ color: accent }} />
                        </>
                      ) : (
                        <>
                          <p className={`mt-5 text-sm leading-relaxed ${muted}`}>&ldquo;{String(item.text || "")}&rdquo;</p>
                          <footer className="mt-5 text-sm font-black">{String(item.name || "")}{"verified" in item && item.verified ? " · Verified" : ""}</footer>
                          {"serviceTag" in item && item.serviceTag && <p className="mt-2 text-[10px] font-bold uppercase" style={{ color: accent }}>{String(item.serviceTag)}</p>}
                        </>
                      )}
                    </blockquote>
                  ))}
                </div>
              </div>
            </SectionShell>
          )}
          {section.type === "booking_calendar" && (
            <SectionShell section={section} className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
              <div className={`flex flex-col gap-6 border p-7 sm:flex-row sm:items-center sm:justify-between ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`} style={{ boxShadow: `0 24px 80px ${accent}18` }}>
                <div>
                  <Editable section={section} field="title" fallback="Book your next step" className="block text-2xl font-black sm:text-3xl" tag="h2" />
                  <Editable section={section} field="text" fallback="Choose a convenient time or request a callback." className={`mt-2 block ${muted}`} tag="p" />
                </div>
                <a href={draft.calendar_slug ? `/book/${draft.calendar_slug}` : "#estimate-form"} className={`inline-flex h-12 items-center justify-center gap-2 px-5 text-sm font-black text-white ${radius}`} style={{ backgroundColor: accent }}>Open Booking <ExternalLink className="h-4 w-4" /></a>
              </div>
            </SectionShell>
          )}
          {section.type === "faq_concierge" && (
            <SectionShell section={section} className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
              <Editable section={section} field="title" fallback="Frequently asked questions" className="block text-center text-3xl font-black" tag="h2" />
              <div className="mt-9 grid gap-3">
                {(section.items?.length ? section.items : config.faqs.map((item) => ({ ...item }))).map((item, itemIndex) => (
                  <details key={itemIndex} className={`border px-5 ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`}>
                    {editMode ? (
                      <>
                        <input value={String(item.question || "")} onChange={(event) => setSectionItemText(section, itemIndex, "question", event.target.value)} className="w-full border-0 bg-transparent py-4 text-sm font-black outline-none" />
                        <textarea value={String(item.answer || "")} onChange={(event) => setSectionItemText(section, itemIndex, "answer", event.target.value)} className={`w-full resize-none border-0 bg-transparent pb-5 text-sm outline-none ${muted}`} />
                      </>
                    ) : (
                      <>
                        <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-black">{String(item.question || "")}<ChevronDown className="h-4 w-4" /></summary>
                        <p className={`pb-5 text-sm ${muted}`}>{String(item.answer || "")}</p>
                      </>
                    )}
                  </details>
                ))}
              </div>
            </SectionShell>
          )}
          {section.type === "footer" && (
            <SectionShell section={section} className={`border-t pb-24 md:pb-0 ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`}>
              <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 sm:px-6 sm:flex-row sm:items-center sm:justify-between">
                <p className={`text-sm ${muted}`}>{config.footerNote}</p>
                {config.showPoweredBy && <p className={`text-xs ${muted}`}>Powered by Voicel</p>}
              </div>
              {!editMode && phone && (
                <div className={`fixed bottom-0 left-0 right-0 z-50 grid grid-cols-2 gap-2 border-t p-2 md:hidden ${isLight ? "border-slate-200 bg-white" : "border-[#262626] bg-[#0A0A0A]"}`}>
                  <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={`flex h-12 items-center justify-center gap-2 border text-sm font-black ${radius}`}><Phone className="h-4 w-4" />Call Now</a>
                  <a href="#estimate-form" className={`flex h-12 items-center justify-center text-sm font-black text-white ${radius}`} style={{ backgroundColor: accent }}>Get Instant Quote</a>
                </div>
              )}
            </SectionShell>
          )}
        </div>
      ))}
      {!editMode && (
        <div id="estimate-form" className="mx-auto max-w-2xl px-4 pb-20">
          <HostedSiteLeadForm slug={draft.slug} ctaText={config.ctaText} accent={accent} calendarSlug={draft.calendar_slug || undefined} />
        </div>
      )}
    </div>
  );
}
