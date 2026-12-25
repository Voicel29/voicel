"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Dna,
  Sparkles,
  Zap,
  Bot,
  Phone,
  Check,
  Building2,
  ExternalLink,
  RotateCcw,
  MessageSquare,
  Mail,
  AtSign,
  BookmarkPlus,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Layers,
  Copy,
  MapPin,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type {
  OfferNucleus,
  BlitzChannel,
  BlitzStage,
  BlitzAngle,
} from "@/lib/types";

interface NucleusPlaybookPreset {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  suggestedCellName: string;
  suggestedRetainerUsd: number;
  scrapeQueries: string[];
  nucleus: OfferNucleus;
  isCustom?: boolean;
}

const CUSTOM_PRESETS_STORAGE_KEY = "voicel_custom_nucleus_presets_v1";

const BUILTIN_PLAYBOOKS: NucleusPlaybookPreset[] = [
  {
    id: "house_agency_4k",
    badge: "House Outbound · $4,000 Close",
    title: "Agencies ($4k Founding)",
    subtitle:
      "Targets marketing, paid ads, web design & lead-gen agencies with multi-client retention + lifetime OS.",
    suggestedCellName: "Voicel — Agencies ($4k)",
    suggestedRetainerUsd: 4000,
    scrapeQueries: [
      "marketing agency",
      "advertising agency",
      "web design agency",
      "lead generation agency",
    ],
    nucleus: {
      businessName: "Voicel by Sivectra",
      niche: "Agency Client Retention & <15s AI Speed-to-Lead",
      icpSummary:
        "Marketing, paid ads, web design, and lead-gen agencies running client campaigns",
      coreOffer:
        "install 1-click isolated client cells where AI Zoe calls your clients' inbound ad leads in under 15 seconds to book their calendar",
      painPointSolved:
        "clients waiting hours to call paid leads and blaming your agency's ads",
      proofPoint:
        "3.4x more booked client appointments + Founding Agency lifetime spots open before Dec 31 (zero $1,997/mo software bill)",
      bookingLink: "https://voicel.xyz/founding",
      ctaQuestion:
        "Want me to trigger a 12-second live AI Zoe test call to your cell right now?",
      brandTone: "Casual Peer",
    },
  },
  {
    id: "house_medspa_1500",
    badge: "House Outbound · $1,500 Close",
    title: "Med Spas & Dental ($1.5k)",
    subtitle:
      "Targets established med spas, aesthetics clinics & cosmetic/implant dentists (20–250 Google reviews).",
    suggestedCellName: "Voicel — Med Spas & Dental ($1.5k)",
    suggestedRetainerUsd: 1500,
    scrapeQueries: [
      "medical spa",
      "cosmetic dentist",
      "dental implants",
      "laser skin clinic",
    ],
    nucleus: {
      businessName: "Voicel",
      niche: "24/7 Patient Speed-to-Lead & Consult Booking",
      icpSummary:
        "Established medical spas, aesthetics clinics, and cosmetic dentists with 20–250 Google reviews",
      coreOffer:
        "have AI Zoe call every website and ad patient inquiry in under 15 seconds 24/7 to qualify and book consultations",
      painPointSolved:
        "losing half your high-ticket after-hours and weekend patient inquiries to slow callbacks",
      proofPoint:
        "391% higher inquiry-to-consult lift + $1,500 one-time year-end Founding bundle (new site + 3 AI video ads + $0/mo OS)",
      bookingLink: "https://voicel.xyz/founding",
      ctaQuestion:
        "Open to hearing a 12-second live AI Zoe test call on your cell?",
      brandTone: "Casual Peer",
    },
  },
  {
    id: "house_roofing_1500",
    badge: "House Outbound · $1,500 Close",
    title: "Roofing & Contractors ($1.5k)",
    subtitle:
      "Targets roofers, kitchen/bath remodelers, HVAC & restoration operators hunting Q1 volume + year-end write-offs.",
    suggestedCellName: "Voicel — Contractors ($1.5k)",
    suggestedRetainerUsd: 1500,
    scrapeQueries: [
      "roofing contractor",
      "kitchen remodeler",
      "hvac contractor",
      "water damage restoration",
    ],
    nucleus: {
      businessName: "Voicel",
      niche: "24/7 Homeowner Speed-to-Lead & Estimate Booking",
      icpSummary:
        "Established roofing, remodeling, HVAC, and restoration contractors with 20–250 Google reviews",
      coreOffer:
        "have AI Zoe call every homeowner web form and missed call in under 15 seconds 24/7 to qualify and book estimates",
      painPointSolved:
        "missing paid homeowner inquiries after 5 PM or while crews are out on jobs",
      proofPoint:
        "3.4x more booked estimates + $1,500 one-time Founding bundle before Dec 31 (speed-to-lead website + 3 AI video ads)",
      bookingLink: "https://voicel.xyz/founding",
      ctaQuestion:
        "Want me to fire a 12-second live AI Zoe test call to your cell right now?",
      brandTone: "Casual Peer",
    },
  },
  {
    id: "client_fulfillment_dfy",
    badge: "Client Fulfillment Blueprint",
    title: "DFY Local Client Template",
    subtitle:
      "Use inside an Agency Client Cell when dialing or catching inbound homeowner/patient leads on a client's behalf.",
    suggestedCellName: "Apex Roofing Client Cell",
    suggestedRetainerUsd: 2500,
    scrapeQueries: [
      "property management company",
      "commercial real estate",
      "insurance agency",
      "hoa management",
    ],
    nucleus: {
      businessName: "Apex Roofing & Restoration",
      niche: "Residential Roof Replacement & Storm Inspections",
      icpSummary:
        "Local homeowners & property managers needing roof inspections, storm repair, or replacements",
      coreOffer:
        "schedule a free 15-point drone roof inspection with priority same-week availability",
      painPointSolved:
        "hidden hail or wind leaks and contractors taking days to call back",
      proofPoint:
        "4.9-star local reputation with 150+ verified reviews and licensed storm specialists",
      bookingLink: "https://cal.com/voicel/inspection",
      ctaQuestion:
        "Does tomorrow morning or afternoon work better for a quick 15-minute inspection window?",
      brandTone: "Casual Peer",
    },
  },
];

const TONES: OfferNucleus["brandTone"][] = [
  "Casual Peer",
  "Direct Executive",
  "High-Energy Closer",
];

const PREVIEW_CHANNELS: {
  id: BlitzChannel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "sms", label: "SMS", icon: MessageSquare },
  { id: "whatsapp", label: "WhatsApp", icon: MessageSquare },
  { id: "instagram", label: "IG DM", icon: AtSign },
  { id: "facebook", label: "FB DM", icon: MessageSquare },
  { id: "tiktok", label: "TikTok", icon: Sparkles },
  { id: "email", label: "Email", icon: Mail },
];

const PREVIEW_STAGES: { id: BlitzStage; label: string }[] = [
  { id: "opener", label: "1. Opener" },
  { id: "followup", label: "2. Follow-Up" },
  { id: "closer", label: "3. Closer" },
];

const BUSINESS_WORDS = new Set([
  "agency",
  "advertising",
  "advisors",
  "builders",
  "branding",
  "center",
  "clinic",
  "co",
  "company",
  "construction",
  "contractor",
  "contractors",
  "corp",
  "creative",
  "dental",
  "dentist",
  "design",
  "digital",
  "firm",
  "group",
  "heating",
  "home",
  "homes",
  "hvac",
  "inc",
  "kitchen",
  "laser",
  "lead",
  "leads",
  "llc",
  "local",
  "marketing",
  "media",
  "medical",
  "medspa",
  "outdoor",
  "partners",
  "plumbing",
  "pool",
  "realty",
  "remodeling",
  "repair",
  "restoration",
  "roof",
  "roofing",
  "seo",
  "service",
  "services",
  "social",
  "solar",
  "solutions",
  "spa",
  "strategies",
  "studio",
  "systems",
  "team",
  "the",
  "vision",
  "water",
  "web",
]);

const ACTION_VERBS = new Set([
  "add",
  "automate",
  "book",
  "build",
  "call",
  "capture",
  "catch",
  "close",
  "connect",
  "convert",
  "create",
  "cut",
  "deliver",
  "deploy",
  "dial",
  "double",
  "drive",
  "eliminate",
  "equip",
  "fill",
  "fix",
  "generate",
  "get",
  "give",
  "grow",
  "handle",
  "have",
  "help",
  "increase",
  "install",
  "launch",
  "lock",
  "make",
  "plug",
  "power",
  "protect",
  "put",
  "qualify",
  "recover",
  "replace",
  "run",
  "save",
  "scale",
  "schedule",
  "send",
  "set",
  "spin",
  "stop",
  "triple",
  "turn",
]);

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    val || ""
  );
}

function cleanBrandName(raw: string): string {
  const s = String(raw || "Voicel")
    .replace(/\bhouse\s+view\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s\-·|]+$/g, "")
    .trim();
  return s || "Voicel";
}

function cleanRepFirst(rawRep: string): string {
  const first = String(rawRep || "Arnold")
    .trim()
    .split(/\s+/)[0];
  if (!first) return "Arnold";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

function resolvePreviewIdentity(rawName?: string, rawCompany?: string, rawAddress?: string) {
  const addr = String(rawAddress || "");
  const addrParts = addr
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  let city = "";
  for (let i = 0; i < addrParts.length; i++) {
    if (/^[A-Z]{2}(\s+\d{5})?$/i.test(addrParts[i]) && i > 0) {
      const cand = addrParts[i - 1].replace(/^\d+\s+/, "").trim();
      if (cand && !/\d/.test(cand)) {
        city = cand;
        break;
      }
    }
  }

  let shortCompany = String(rawCompany || rawName || "ThriveFuel")
    .split(/\s+(?:-|–|—|\||:)\s+/)[0]
    .replace(/,?\s+\b(LLC|Inc\.?|Corp\.?|Co\.?|Ltd\.?)\b.*$/i, "")
    .replace(/\s+\bin\s+[A-Z][A-Za-z\s,]{2,25}$/i, "")
    .trim();

  if (shortCompany.split(/\s+/).length >= 3) {
    const trimmed = shortCompany
      .replace(
        /\s+\b(Digital\s+Marketing|Outdoor\s+Advertising|Marketing\s+Firm(?:\s+Studio)?|Marketing\s+Agency|Advertising\s+Agency|Creative\s+Agency|Social\s+Media|SEO\s+Agency|Web\s+Design|Strategies|Solutions)\b$/i,
        ""
      )
      .trim();
    if (trimmed.length >= 3 && !BUSINESS_WORDS.has(trimmed.toLowerCase())) {
      shortCompany = trimmed;
    }
  }

  const combined = `${rawName || ""} ${rawCompany || ""}`;
  const byMatch = combined.match(/\b(?:by|with)\s+([A-Z][a-z]{2,11})\b/i);
  if (byMatch?.[1] && !BUSINESS_WORDS.has(byMatch[1].toLowerCase())) {
    const fn =
      byMatch[1].charAt(0).toUpperCase() + byMatch[1].slice(1).toLowerCase();
    return { shortCompany, firstName: fn, hasHuman: true, city };
  }

  const cleanN = String(rawName || "").trim();
  if (
    !cleanN ||
    cleanN === "(no name)" ||
    cleanN.toLowerCase() === String(rawCompany || "").trim().toLowerCase() ||
    /[\d/&@|]/.test(cleanN)
  ) {
    return { shortCompany, firstName: "", hasHuman: false, city };
  }

  const tokens = cleanN.split(/\s+/).filter(Boolean);
  if (
    tokens.length > 0 &&
    tokens.length <= 3 &&
    !tokens.some((t) => BUSINESS_WORDS.has(t.toLowerCase())) &&
    /^[A-Za-z]{2,14}$/.test(tokens[0])
  ) {
    const fn =
      tokens[0].charAt(0).toUpperCase() + tokens[0].slice(1).toLowerCase();
    return { shortCompany, firstName: fn, hasHuman: true, city };
  }

  return { shortCompany, firstName: "", hasHuman: false, city };
}

function normalizePhrase(raw: string): string {
  const t = String(raw || "")
    .trim()
    .replace(/[.!?]+$/g, "");
  if (!t) return "";
  const idx = t.indexOf(" ");
  const first = idx > 0 ? t.slice(0, idx) : t;
  const rest = idx > 0 ? t.slice(idx) : "";
  const keepUpper =
    /^(AI|SMS|DM|IG|FB|CRM|OS|B2B|SEO|PPC|HVAC|Zoe|Voicel|Sivectra)\b/.test(
      first
    );
  const normFirst = keepUpper
    ? first
    : first.charAt(0).toLowerCase() + first.slice(1);
  return `${normFirst}${rest}`
    .replace(/\bai\b/g, "AI")
    .replace(/\bzoe\b/gi, "Zoe");
}

function buildWeClause(rawOffer: string): string {
  const clean = normalizePhrase(rawOffer);
  if (!clean) return "we have AI Zoe call every new lead in under 15 seconds";
  if (/^we\s+/i.test(clean)) return `we ${clean.replace(/^we\s+/i, "")}`;
  const firstWord = clean.split(/\s+/)[0]?.toLowerCase() || "";
  return ACTION_VERBS.has(firstWord) ? `we ${clean}` : `we install ${clean}`;
}

export default function NucleusPage() {
  const {
    clientCells,
    activeCell,
    activeNucleus,
    prospects,
    goals,
    switchCell,
    createClientCell,
    updateActiveNucleus,
    showToast,
  } = useVoicel();

  const [form, setForm] = useState<OfferNucleus>(activeNucleus);
  const [previewChannel, setPreviewChannel] = useState<BlitzChannel>("sms");
  const [previewStage, setPreviewStage] = useState<BlitzStage>("opener");
  const [previewAngle] = useState<BlitzAngle>("curiosity");
  const [sampleIdx, setSampleIdx] = useState(0);
  const [savedFlag, setSavedFlag] = useState(false);

  // Live Gemini 1-of-1 test state inside Nucleus
  const [liveGeminiPreview, setLiveGeminiPreview] = useState<{
    key: string;
    subject?: string;
    body: string;
    source: string;
  } | null>(null);
  const [isTestingGemini, setIsTestingGemini] = useState(false);

  // Custom saved presets (persisted locally so user can save unlimited playbooks)
  const [customPresets, setCustomPresets] = useState<NucleusPlaybookPreset[]>(
    []
  );
  const [savePresetOpen, setSavePresetOpen] = useState(false);
  const [customPresetTitle, setCustomPresetTitle] = useState("");
  const [scrapeCityDraft, setScrapeCityDraft] = useState("Las Vegas, NV");
  const [copiedQuery, setCopiedQuery] = useState<string | null>(null);

  // Pending spawned cell tracker so "Spawn Isolated Cell" switches & syncs cleanly
  const [pendingSpawn, setPendingSpawn] = useState<{
    name: string;
    nucleus: OfferNucleus;
    startedAt: number;
  } | null>(null);

  // Sync local form whenever user switches Living Cells
  const [trackedCellId, setTrackedCellId] = useState(activeCell.id);
  if (trackedCellId !== activeCell.id) {
    setTrackedCellId(activeCell.id);
    setForm(activeNucleus);
    setLiveGeminiPreview(null);
  }

  // Hydrate saved custom presets cleanly without triggering React 19 set-state-in-effect lint
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || typeof window === "undefined") return;
      try {
        const raw = window.localStorage.getItem(CUSTOM_PRESETS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setCustomPresets(parsed);
          }
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Watch for newly spawned isolated Cell to finish cloud/local creation, then switch & sync all 9 fields
  useEffect(() => {
    if (!pendingSpawn) return;
    const match = clientCells.find((c) => c.name === pendingSpawn.name);
    if (!match) return;

    const readyNow = isUuid(match.id);
    const delayMs = readyNow ? 20 : 900;

    const timer = window.setTimeout(() => {
      switchCell(match.id);
      setForm(pendingSpawn.nucleus);
      setPendingSpawn(null);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [clientCells, pendingSpawn, switchCell]);

  const allPlaybooks = useMemo(
    () => [...BUILTIN_PLAYBOOKS, ...customPresets],
    [customPresets]
  );

  const activeSampleLead =
    prospects.length > 0 ? prospects[sampleIdx % prospects.length] : null;

  const resolvedSample = useMemo(
    () =>
      resolvePreviewIdentity(
        activeSampleLead?.name || "Taniya",
        activeSampleLead?.company || "ThriveFuel Digital Marketing In Las Vegas",
        activeSampleLead?.address || "Las Vegas, NV"
      ),
    [activeSampleLead]
  );

  const liveCookedPreview = useMemo(() => {
    const biz = cleanBrandName(form.businessName);
    const repFirst = cleanRepFirst(goals.repName);
    const weOffer = buildWeClause(form.coreOffer);
    const pain =
      normalizePhrase(form.painPointSolved) ||
      "losing warm leads to slow follow-up";
    const proof =
      form.proofPoint.trim().replace(/[.]+$/, "") ||
      "3.4x more booked appointments";
    const cta =
      form.ctaQuestion.trim() ||
      "Want me to trigger a 12-second live AI test call to your cell?";
    const booking = form.bookingLink.trim() || "https://voicel.xyz/founding";
    const greetWord =
      form.brandTone === "Direct Executive"
        ? "Hi"
        : form.brandTone === "High-Energy Closer"
          ? "Hey"
          : "Hey";

    const localTag = resolvedSample.city ? ` here in ${resolvedSample.city}` : "";
    const salutation = resolvedSample.hasHuman
      ? `${greetWord} ${resolvedSample.firstName}`
      : `${greetWord} ${resolvedSample.shortCompany} team`;

    if (previewChannel === "email") {
      const subject =
        previewStage === "opener"
          ? `quick question for ${resolvedSample.shortCompany}`
          : previewStage === "followup"
            ? `re: ${resolvedSample.shortCompany}`
            : `closing the loop for ${resolvedSample.shortCompany}`;

      if (previewStage === "opener") {
        return {
          subject,
          body: `${salutation},\n\n${repFirst} here with ${biz}${localTag} — came across ${resolvedSample.shortCompany} and had a quick question.\n\nMost teams we talk to are tired of ${pain}. To fix that, ${weOffer} (${proof}).\n\n${cta}\n\n— ${repFirst}`,
        };
      }
      if (previewStage === "followup") {
        return {
          subject,
          body: `${salutation},\n\nQuick bump in case stopping ${pain} is on your radar heading into next month.\n\nHappy to show you how ${weOffer} in a quick 10-minute live demo.\n\n${cta}\n\n— ${repFirst}`,
        };
      }
      return {
        subject,
        body: `${salutation},\n\nLast note from me — if ${proof} would move the needle for ${resolvedSample.shortCompany}, grab an easy slot or peek anytime here:\n${booking}\n\n— ${repFirst}`,
      };
    }

    if (previewChannel === "sms") {
      if (previewStage === "opener") {
        const intro = resolvedSample.hasHuman
          ? `${greetWord} ${resolvedSample.firstName}, ${repFirst} here${localTag}. Saw ${resolvedSample.shortCompany}`
          : `${greetWord} ${resolvedSample.shortCompany} team — ${repFirst} here${localTag}`;
        return {
          subject: "",
          body: `${intro}. Quick q: how are you guys stopping ${pain} right now? ${cta}`,
        };
      }
      if (previewStage === "followup") {
        return {
          subject: "",
          body: `${salutation} — ${repFirst} circling back real quick. Still open to a quick peek at how ${weOffer}?`,
        };
      }
      return {
        subject: "",
        body: `${salutation}, last ping from me — if fixing ${pain} is on your radar, check this out or grab 10 mins here: ${booking}`,
      };
    }

    if (previewChannel === "whatsapp") {
      if (previewStage === "opener") {
        return {
          subject: "",
          body: `${salutation} — ${repFirst} with ${biz}${localTag}. Quick question: how are you handling ${pain} right now? ${
            weOffer.charAt(0).toUpperCase() + weOffer.slice(1)
          } (${proof}). ${cta}`,
        };
      }
      if (previewStage === "followup") {
        return {
          subject: "",
          body: `${salutation} — bumping this real quick in case ${pain} is still on your radar. ${cta}`,
        };
      }
      return {
        subject: "",
        body: `${salutation} — closing the loop from ${biz}! Grab a quick 10-min slot here whenever convenient: ${booking}`,
      };
    }

    // IG, FB, TikTok DMs
    const platform =
      previewChannel === "instagram"
        ? "IG"
        : previewChannel === "tiktok"
          ? "TikTok"
          : "FB";

    if (previewStage === "opener") {
      const dmOpen = resolvedSample.hasHuman
        ? `${greetWord} ${resolvedSample.firstName}! Saw ${resolvedSample.shortCompany} on ${platform}${localTag}`
        : `${greetWord}! Came across ${resolvedSample.shortCompany} on ${platform}${localTag}`;
      return {
        subject: "",
        body: `${dmOpen} — quick q: how are you guys preventing ${pain} right now? ${cta}`,
      };
    }
    if (previewStage === "followup") {
      return {
        subject: "",
        body: `${salutation} — circling back real quick! Still happy to show how ${weOffer} (${proof}) if you're open to a peek.`,
      };
    }
    return {
      subject: "",
      body: `${salutation} — didn't want to crowd your ${platform} DMs. If stopping ${pain} is on your list, peek here anytime: ${booking}`,
    };
  }, [
    form,
    goals.repName,
    previewChannel,
    previewStage,
    resolvedSample,
  ]);

  const previewKey = `${previewChannel}::${previewStage}::${sampleIdx}::${form.businessName}::${form.coreOffer}::${form.ctaQuestion}`;
  const activeGeminiMatch =
    liveGeminiPreview?.key === previewKey ? liveGeminiPreview : null;

  const shownSubject = activeGeminiMatch
    ? activeGeminiMatch.subject
    : liveCookedPreview.subject;
  const shownBody = activeGeminiMatch
    ? activeGeminiMatch.body
    : liveCookedPreview.body;

  // Auto-recommended Google Maps scrape queries derived live from the active Nucleus
  const suggestedScrapeQueries = useMemo(() => {
    const hay = `${form.niche} ${form.icpSummary} ${form.coreOffer}`.toLowerCase();
    if (hay.includes("agency") || hay.includes("agencies") || hay.includes("client cell")) {
      return [
        "marketing agency",
        "advertising agency",
        "web design agency",
        "seo agency",
      ];
    }
    if (hay.includes("spa") || hay.includes("dental") || hay.includes("dentist") || hay.includes("patient")) {
      return [
        "medical spa",
        "cosmetic dentist",
        "dental implants",
        "plastic surgery clinic",
      ];
    }
    if (hay.includes("roof") || hay.includes("homeowner") || hay.includes("contractor") || hay.includes("hvac")) {
      return [
        "roofing contractor",
        "kitchen remodeler",
        "hvac contractor",
        "water damage restoration",
      ];
    }
    return [
      `${form.niche.split("&")[0]?.trim() || "marketing agency"}`,
      "roofing contractor",
      "medical spa",
      "kitchen remodeler",
    ];
  }, [form.coreOffer, form.icpSummary, form.niche]);

  const handleApplyPlaybookToCurrentCell = (preset: NucleusPlaybookPreset) => {
    const nextNucleus: OfferNucleus =
      preset.id === "client_fulfillment_dfy" && activeCell.type === "client"
        ? { ...preset.nucleus, businessName: activeCell.name }
        : preset.nucleus;

    setForm(nextNucleus);
    updateActiveNucleus(nextNucleus);
    setLiveGeminiPreview(null);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleSpawnIsolatedCellFromPlaybook = (
    preset: NucleusPlaybookPreset
  ) => {
    const existing = clientCells.find(
      (c) => c.name.toLowerCase() === preset.suggestedCellName.toLowerCase()
    );
    if (existing) {
      switchCell(existing.id);
      showToast(`Switched to "${existing.name}"`);
      return;
    }

    const created = createClientCell({
      name: preset.suggestedCellName,
      niche: preset.nucleus.niche,
      monthlyRetainerUsd: preset.suggestedRetainerUsd,
      coreOffer: preset.nucleus.coreOffer,
      icpSummary: preset.nucleus.icpSummary,
      bookingLink: preset.nucleus.bookingLink,
    });

    setPendingSpawn({
      name: created.name,
      nucleus: preset.nucleus,
      startedAt: Date.now(),
    });
  };

  const handleSaveCustomPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = customPresetTitle.trim();
    if (!cleanTitle) return;

    const created: NucleusPlaybookPreset = {
      id: `custom-${Date.now()}`,
      badge: "Saved Custom Playbook",
      title: cleanTitle,
      subtitle: `${form.businessName} · ${form.niche}`,
      suggestedCellName: cleanTitle,
      suggestedRetainerUsd: 2500,
      scrapeQueries: suggestedScrapeQueries,
      nucleus: { ...form },
      isCustom: true,
    };

    const nextList = [...customPresets, created];
    setCustomPresets(nextList);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          CUSTOM_PRESETS_STORAGE_KEY,
          JSON.stringify(nextList)
        );
      } catch {
        // Ignore storage quota warnings
      }
    }
    setCustomPresetTitle("");
    setSavePresetOpen(false);
    showToast(`Saved "${cleanTitle}" to your 1-click Nucleus Playbooks`);
  };

  const handleDeleteCustomPreset = (id: string) => {
    const nextList = customPresets.filter((p) => p.id !== id);
    setCustomPresets(nextList);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          CUSTOM_PRESETS_STORAGE_KEY,
          JSON.stringify(nextList)
        );
      } catch {
        // Ignore storage quota warnings
      }
    }
    showToast("Removed custom playbook preset");
  };

  const handleTestLiveGemini = async () => {
    setIsTestingGemini(true);
    try {
      const res = await fetch("/api/blitz/cook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: previewChannel,
          stage: previewStage,
          angle: previewAngle,
          variationSeed: Date.now() % 7,
          nucleus: {
            ...form,
            repName: goals.repName,
          },
          prospect: activeSampleLead || {
            name: "Taniya",
            company: "Social By Taniya",
            address: scrapeCityDraft,
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.body) {
          setLiveGeminiPreview({
            key: previewKey,
            subject: data.subject ? String(data.subject) : undefined,
            body: String(data.body),
            source: data.source === "gemini" ? "Gemini 3.8 Live" : "Smart Cooker",
          });
        }
      }
    } catch {
      showToast("Previewed using Smart Local Cooker");
    } finally {
      setIsTestingGemini(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateActiveNucleus(form);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleReset = () => {
    setForm(activeNucleus);
    setLiveGeminiPreview(null);
  };

  const hasUnsavedChanges =
    JSON.stringify(form) !== JSON.stringify(activeNucleus);

  const zoeVoiceSampleName = resolvedSample.hasHuman
    ? resolvedSample.firstName
    : "Derek";
  const zoeCleanBrand = cleanBrandName(form.businessName);

  return (
    <div className="space-y-5">
      {/* HEADER + INLINE CELL SWITCHER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.name} · Biological Cell Brain
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/6 border border-white/10 font-mono text-[10px] text-slate-300">
              {activeCell.type === "house" ? "House Workspace" : "Isolated Client Cell"}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            Offer Nucleus &amp; Playbook Switcher
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Load a 1-click House or Client playbook (or customize below). Syncs
            6-Channel AI Blitz copy, Power Dialer scripts &amp; AI Zoe sub-15s
            inbound calls immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Direct Cell Switcher right inside /nucleus */}
          <div className="inline-flex items-center gap-1.5 bg-[#11151A] border border-white/12 rounded-xl px-3 py-1.5 text-xs">
            <Layers className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
            <span className="text-slate-400 font-mono text-[10px] uppercase">
              Cell:
            </span>
            <select
              value={activeCell.id}
              onChange={(e) => switchCell(e.target.value)}
              className="bg-transparent text-white font-bold outline-none cursor-pointer max-w-52"
            >
              {clientCells.map((cell) => (
                <option
                  key={cell.id}
                  value={cell.id}
                  className="bg-[#0B0D10] text-white"
                >
                  {cell.type === "house" ? `★ ${cell.name}` : cell.name}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/agency"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Manage Cells ({clientCells.length})</span>
          </Link>

          <Link
            href="/blitz"
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl transition-colors shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Launch AI Blitz →</span>
          </Link>
        </div>
      </div>

      {/* =========================================================
          1-CLICK HOUSE & AGENCY PLAYBOOK PRESET BAR
          ========================================================= */}
      <div className="bg-[#11151A] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              1-Click Offer Mode Switcher · House ($4k / $1.5k) &amp; Client Blueprints
            </span>
            <p className="text-xs text-slate-400 mt-0.5">
              Click <strong className="text-white">Load &amp; Sync Here</strong>{" "}
              to switch your current Cell&apos;s pitch immediately, or{" "}
              <strong className="text-[#2DD4BF]">Spawn Isolated Cell</strong> so
              Agencies and Local Operators stay in separate lead vaults.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSavePresetOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Save Current as Preset</span>
          </button>
        </div>

        {savePresetOpen && (
          <form
            onSubmit={handleSaveCustomPreset}
            className="rounded-xl bg-[#0B0D10] border border-[#2DD4BF]/35 p-3 flex flex-wrap items-center gap-2 text-xs"
          >
            <input
              type="text"
              value={customPresetTitle}
              onChange={(e) => setCustomPresetTitle(e.target.value)}
              placeholder="Preset name (e.g. Solar $1.5k Founding or Miami MedSpa Client)..."
              className="flex-1 min-w-56 bg-[#11151A] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              required
            />
            <button
              type="submit"
              className="rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 cursor-pointer"
            >
              Save Playbook
            </button>
            <button
              type="button"
              onClick={() => setSavePresetOpen(false)}
              className="rounded-lg bg-white/6 hover:bg-white/12 text-slate-300 px-3 py-2 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {allPlaybooks.map((preset) => {
            const isLoaded =
              form.coreOffer.trim() === preset.nucleus.coreOffer.trim() &&
              form.niche.trim() === preset.nucleus.niche.trim();

            return (
              <div
                key={preset.id}
                className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 transition-all ${
                  isLoaded
                    ? "bg-[#2DD4BF]/10 border-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/8 hover:border-white/20"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      {preset.badge}
                    </span>
                    {preset.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPreset(preset.id)}
                        title="Delete custom preset"
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <h3 className="text-xs font-bold text-white">
                    {preset.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                    {preset.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleApplyPlaybookToCurrentCell(preset)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg py-1.5 px-2.5 text-[11px] font-extrabold transition-colors cursor-pointer ${
                      isLoaded
                        ? "bg-[#2DD4BF] text-[#0B0D10]"
                        : "bg-white hover:bg-slate-100 text-[#0B0D10]"
                    }`}
                  >
                    {isLoaded ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Active in Cell</span>
                      </>
                    ) : (
                      <span>Load &amp; Sync Here</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSpawnIsolatedCellFromPlaybook(preset)}
                    title={`Create or switch to dedicated "${preset.suggestedCellName}" workspace`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/12 py-1.5 px-2.5 text-[11px] font-semibold text-[#2DD4BF] cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Isolated Cell</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MAIN 2-COLUMN EDITOR + LIVE 6-CHANNEL RECEPTOR PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/8">
            <div className="flex items-center gap-2">
              <Dna className="w-4 h-4 text-[#2DD4BF]" />
              <span className="font-extrabold uppercase tracking-wider text-white">
                Cell DNA Fields ({activeCell.name})
              </span>
            </div>
            {hasUnsavedChanges ? (
              <span className="text-[11px] font-semibold text-amber-300">
                ● Unsaved edits — click Save &amp; Sync
              </span>
            ) : (
              <span className="text-[11px] text-emerald-300">
                ✓ Synced across Blitz, Dialer &amp; Zoe
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">
                Sender Brand / Client Business Name
              </label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) =>
                  setForm({ ...form, businessName: e.target.value })
                }
                placeholder="e.g. Voicel by Sivectra (never 'House View')"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Vertical / Niche
              </label>
              <input
                type="text"
                value={form.niche}
                onChange={(e) => setForm({ ...form, niche: e.target.value })}
                placeholder="e.g. Agency Client Retention & Speed-to-Lead"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">
              Ideal Customer Profile (ICP)
            </label>
            <input
              type="text"
              value={form.icpSummary}
              onChange={(e) => setForm({ ...form, icpSummary: e.target.value })}
              placeholder="Who are we reaching out to or qualifying?"
              className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-400">
                Core Offer / Value Hook{" "}
                <span className="text-[#2DD4BF]">
                  (Tip: start with an action verb like &ldquo;install...&rdquo; or
                  &ldquo;have AI Zoe call...&rdquo;)
                </span>
              </label>
            </div>
            <textarea
              rows={2}
              value={form.coreOffer}
              onChange={(e) => setForm({ ...form, coreOffer: e.target.value })}
              placeholder="e.g. have AI Zoe call every website and ad lead in under 15 seconds 24/7 to book your calendar"
              className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">
                Primary Pain Point Solved
              </label>
              <textarea
                rows={2}
                value={form.painPointSolved}
                onChange={(e) =>
                  setForm({ ...form, painPointSolved: e.target.value })
                }
                placeholder="e.g. clients waiting 4+ hours to call paid leads and blaming your ads"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Proof Point / Offer Hook
              </label>
              <textarea
                rows={2}
                value={form.proofPoint}
                onChange={(e) =>
                  setForm({ ...form, proofPoint: e.target.value })
                }
                placeholder="e.g. 3.4x more booked appointments + Founding lifetime spots before Dec 31"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">
                Booking / Offer URL (Closer Stage)
              </label>
              <input
                type="text"
                value={form.bookingLink}
                onChange={(e) =>
                  setForm({ ...form, bookingLink: e.target.value })
                }
                placeholder="https://voicel.xyz/founding"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Low-Friction CTA Question
              </label>
              <input
                type="text"
                value={form.ctaQuestion}
                onChange={(e) =>
                  setForm({ ...form, ctaQuestion: e.target.value })
                }
                placeholder="Want me to trigger a 12-sec live AI test call?"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Voice &amp; Tone</label>
              <select
                value={form.brandTone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    brandTone: e.target.value as OfferNucleus["brandTone"],
                  })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={!hasUnsavedChanges}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revert Changes</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer shadow-sm"
            >
              {savedFlag ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Nucleus Synced Across Cell!</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Save &amp; Sync Cell Nucleus</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* RIGHT COLUMN: REAL-TIME 6-CHANNEL + GEMINI + ZOE + SCRAPE PREVIEW */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/8">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
                Live 6-Channel Receptor Preview
              </span>
              <div className="flex items-center gap-2">
                {prospects.length > 1 && (
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#0B0D10] border border-white/10 px-2 py-1 text-[10px] font-mono text-slate-300">
                    <button
                      type="button"
                      onClick={() =>
                        setSampleIdx(
                          (i) => (i - 1 + prospects.length) % prospects.length
                        )
                      }
                      className="hover:text-white cursor-pointer"
                      title="Previous lead in vault"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <span>
                      Lead {(sampleIdx % prospects.length) + 1}/
                      {prospects.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSampleIdx((i) => (i + 1) % prospects.length)
                      }
                      className="hover:text-white cursor-pointer"
                      title="Next lead in vault"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
                <Link
                  href="/zoe"
                  className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                >
                  <span>AI Zoe Hub</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* 6 Channel Switcher Pills */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {PREVIEW_CHANNELS.map((ch) => {
                const active = previewChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setPreviewChannel(ch.id)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer text-center ${
                      active
                        ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/50 text-[#2DD4BF]"
                        : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                    }`}
                  >
                    {ch.label}
                  </button>
                );
              })}
            </div>

            {/* Stage Toggle + Live Gemini Test Button */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 bg-[#0B0D10] border border-white/10 rounded-xl p-1">
                {PREVIEW_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setPreviewStage(st.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold cursor-pointer ${
                      previewStage === st.id
                        ? "bg-[#2DD4BF] text-[#0B0D10]"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={isTestingGemini}
                onClick={() => void handleTestLiveGemini()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 px-3 py-1.5 text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
              >
                {isTestingGemini ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {isTestingGemini ? "Cooking..." : "Test Live Gemini AI"}
                </span>
              </button>
            </div>

            {/* Live Blitz Output */}
            <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  {previewChannel.toUpperCase()} · {previewStage.toUpperCase()} (
                  {resolvedSample.shortCompany})
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {activeGeminiMatch ? `${activeGeminiMatch.source} · ` : ""}
                  {shownBody.length} chars
                </span>
              </div>
              {shownSubject && (
                <p className="text-[11px] font-semibold text-white pb-1.5 border-b border-white/6">
                  Subject: {shownSubject}
                </p>
              )}
              <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                {shownBody}
              </p>
            </div>

            {/* Live AI Zoe Speed-to-Lead Greeting */}
            <div className="bg-[#0B0D10] border border-[#2DD4BF]/25 rounded-xl p-4 space-y-1.5 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5" />
                AI Zoe (&lt;15s Inbound Form Lead Voice Opener)
              </span>
              <p className="text-slate-200 leading-relaxed">
                &ldquo;Hi {zoeVoiceSampleName}! This is Zoe calling from{" "}
                {zoeCleanBrand} — saw you just requested info a few seconds ago,
                so I wanted to take care of you right away. Do you have 60
                seconds so we can get your walkthrough locked onto the
                calendar?&rdquo;
              </p>
            </div>
          </div>

          {/* AUTO-RECOMMENDED GOOGLE MAPS SCRAPE QUERIES CARD */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  AI Scrape Queries Matched to This Nucleus
                </span>
              </div>
              <input
                type="text"
                value={scrapeCityDraft}
                onChange={(e) => setScrapeCityDraft(e.target.value)}
                placeholder="City, ST"
                className="bg-[#0B0D10] border border-white/12 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white outline-none focus:border-[#2DD4BF] w-36"
              />
            </div>

            <div className="space-y-1.5">
              {suggestedScrapeQueries.map((q) => {
                const fullQuery = `${q} ${scrapeCityDraft}`.trim();
                const mapsHref = `https://www.google.com/maps/search/${encodeURIComponent(
                  fullQuery
                )}`;
                return (
                  <div
                    key={q}
                    className="rounded-xl bg-[#0B0D10] border border-white/8 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-mono text-[11px] text-slate-200 truncate">
                      {fullQuery}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(fullQuery);
                            setCopiedQuery(fullQuery);
                            setTimeout(() => setCopiedQuery(null), 1500);
                          } catch {
                            // Ignore clipboard restriction
                          }
                        }}
                        className="p-1 rounded bg-white/6 hover:bg-white/12 text-slate-300 cursor-pointer"
                        title="Copy search query"
                      >
                        {copiedQuery === fullQuery ? (
                          <Check className="w-3 h-3 text-[#2DD4BF]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/35 px-2 py-1 font-mono text-[10px] font-bold text-[#2DD4BF]"
                      >
                        <span>Maps</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>Open in Maps → click Voicel Chrome Extractor (300/run)</span>
              <Phone className="w-3.5 h-3.5 text-[#2DD4BF]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}