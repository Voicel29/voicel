"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Upload,
  Download,
  Plus,
  ShieldCheck,
  Phone,
  Zap,
  Trash2,
  Smartphone,
  PhoneForwarded,
  AlertTriangle,
  HelpCircle,
  AtSign,
  Mail,
  MessageSquare,
  Paperclip,
  StickyNote,
  X,
  FileSpreadsheet,
  ExternalLink,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Columns,
  Star,
  Globe,
  CheckCircle2,
  CheckSquare,
  Loader2,
  RefreshCw,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import ChromeExtractorButton from "@/components/ChromeExtractorButton";
import {
  SAMPLE_SCRAPER_LEAD_CSV,
  VOICEL_SAMPLE_GOOGLE_SHEET_URL,
  VOICEL_SAMPLE_GOOGLE_SHEET_COPY_URL,
  type Prospect,
  type ProspectStatus,
  type BlitzChannel,
  type LeadImportColumnMapping,
} from "@/lib/types";

type ChannelSegment =
  | "all"
  | "sms_ready"
  | "call_only"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "whatsapp"
  | "email"
  | "linkedin"
  | "x"
  | "youtube"
  | "website";

const STATUS_TABS: ("All" | ProspectStatus)[] = [
  "All",
  "New",
  "Contacted",
  "Connected",
  "Call back",
  "Bad number",
  "Do not call",
];

const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;
const BULK_DELETE_CHUNK_SIZE = 250;

// 30-Day / 30-Metro Master Rotation (Days 1–7 match your exact local Caller ID area codes)
const MASTER_30_METROS: { label: string; city: string; tag: string }[] = [
  { label: "Day 1 · Las Vegas, NV", city: "Las Vegas, NV", tag: "(702) Local ×3" },
  { label: "Day 2 · Houston, TX", city: "Houston, TX", tag: "(713) Local" },
  { label: "Day 3 · Dallas, TX", city: "Dallas, TX", tag: "(469) Local" },
  { label: "Day 4 · Miami, FL", city: "Miami, FL", tag: "(645) Local" },
  { label: "Day 5 · Los Angeles, CA", city: "Los Angeles, CA", tag: "(213) Local" },
  { label: "Day 6 · Nashville, TN", city: "Nashville, TN", tag: "(615) Local" },
  { label: "Day 7 · Columbus, OH", city: "Columbus, OH", tag: "(614) Local" },
  { label: "Day 8 · San Antonio, TX", city: "San Antonio, TX", tag: "Sunbelt Cash" },
  { label: "Day 9 · Austin, TX", city: "Austin, TX", tag: "Sunbelt Cash" },
  { label: "Day 10 · Phoenix, AZ", city: "Phoenix, AZ", tag: "Sunbelt Cash" },
  { label: "Day 11 · Scottsdale, AZ", city: "Scottsdale, AZ", tag: "High-Ticket" },
  { label: "Day 12 · Tampa, FL", city: "Tampa, FL", tag: "Sunbelt Cash" },
  { label: "Day 13 · Orlando, FL", city: "Orlando, FL", tag: "Sunbelt Cash" },
  { label: "Day 14 · Jacksonville, FL", city: "Jacksonville, FL", tag: "Sunbelt Cash" },
  { label: "Day 15 · Atlanta, GA", city: "Atlanta, GA", tag: "Agency Hub" },
  { label: "Day 16 · Charlotte, NC", city: "Charlotte, NC", tag: "Growth Metro" },
  { label: "Day 17 · Raleigh, NC", city: "Raleigh, NC", tag: "Growth Metro" },
  { label: "Day 18 · Denver, CO", city: "Denver, CO", tag: "Agency + Roof" },
  { label: "Day 19 · Salt Lake City, UT", city: "Salt Lake City, UT", tag: "Growth Metro" },
  { label: "Day 20 · San Diego, CA", city: "San Diego, CA", tag: "MedSpa + Agency" },
  { label: "Day 21 · Irvine / OC, CA", city: "Irvine, CA", tag: "High-Ticket" },
  { label: "Day 22 · Chicago, IL", city: "Chicago, IL", tag: "Tier-1 Volume" },
  { label: "Day 23 · Philadelphia, PA", city: "Philadelphia, PA", tag: "Tier-1 Volume" },
  { label: "Day 24 · Seattle, WA", city: "Seattle, WA", tag: "Agency + Home" },
  { label: "Day 25 · Minneapolis, MN", city: "Minneapolis, MN", tag: "Storm + Agency" },
  { label: "Day 26 · Kansas City, MO", city: "Kansas City, MO", tag: "Storm + Roof" },
  { label: "Day 27 · St. Louis, MO", city: "St. Louis, MO", tag: "Storm + Roof" },
  { label: "Day 28 · Indianapolis, IN", city: "Indianapolis, IN", tag: "Home + Agency" },
  { label: "Day 29 · Cincinnati, OH", city: "Cincinnati, OH", tag: "Home + Agency" },
  { label: "Day 30 · Boston, MA", city: "Boston, MA", tag: "40k Milestone" },
];

// Reusable 8-Query Master City Pack -> Guarantees 1,350 to 1,750+ unique leads per metro
const STANDARD_CITY_PACK: {
  keyword: string;
  tier: "$4k Agency" | "$1.5k Operator";
  estYield: string;
}[] = [
  { keyword: "marketing agency", tier: "$4k Agency", estYield: "220–280" },
  { keyword: "advertising agency", tier: "$4k Agency", estYield: "140–200" },
  { keyword: "web design agency", tier: "$4k Agency", estYield: "180–240" },
  { keyword: "roofing contractor", tier: "$1.5k Operator", estYield: "220–300" },
  { keyword: "medical spa", tier: "$1.5k Operator", estYield: "150–230" },
  { keyword: "kitchen remodeler", tier: "$1.5k Operator", estYield: "180–250" },
  { keyword: "hvac contractor", tier: "$1.5k Operator", estYield: "200–280" },
  { keyword: "cosmetic dentist", tier: "$1.5k Operator", estYield: "150–220" },
];

const MAPPABLE_FIELDS: {
  key: keyof LeadImportColumnMapping;
  label: string;
  hint: string;
  badge?: string;
}[] = [
  {
    key: "title",
    label: "Business / Company Title",
    hint: "Maps 'title' or 'company' (e.g. ThriveFuel Digital)",
    badge: "Primary",
  },
  {
    key: "name",
    label: "Contact / Owner Name",
    hint: "Optional contact person name (falls back to Business Title)",
  },
  {
    key: "phone",
    label: "Phone Number",
    hint: "Auto-formats US/E.164 & routes to Dialer / My Phone / SMS",
    badge: "Voice & SMS",
  },
  {
    key: "email",
    label: "Email Address",
    hint: "Auto-segments into Direct Email Blitz list",
    badge: "Email List",
  },
  {
    key: "website",
    label: "Business Website",
    hint: "Clickable 1-click website link + domain dedupe check",
  },
  {
    key: "socials",
    label: "Combined Socials Column (Multi-URL)",
    hint: "Auto-splits comma/space URLs into IG, FB, LinkedIn, TikTok, X & YouTube!",
    badge: "Auto-Splitter",
  },
  {
    key: "address",
    label: "Full Address / Market",
    hint: "Full address for Google Maps & local city personalization",
  },
  {
    key: "street",
    label: "Street",
    hint: "Street column from Google Maps / scraper sheets",
  },
  {
    key: "rating",
    label: "Google Rating",
    hint: "Star rating (e.g. 4.9)",
  },
  {
    key: "reviewCount",
    label: "Review Count",
    hint: "Total Google reviews count (20–250 sweet spot)",
  },
  {
    key: "openingHours",
    label: "Business Opening Hours",
    hint: "Schedule lines shown on Unicorn Lead Card",
  },
  {
    key: "instagram",
    label: "Instagram (Dedicated Column)",
    hint: "@handle or instagram.com/... → Auto-segments to IG List",
  },
  {
    key: "facebook",
    label: "Facebook (Dedicated Column)",
    hint: "facebook.com/... → Auto-segments to FB List",
  },
  {
    key: "tiktok",
    label: "TikTok (Dedicated Column)",
    hint: "@handle or tiktok.com/... → Auto-segments to TikTok List",
  },
  {
    key: "whatsapp",
    label: "WhatsApp (Dedicated Column)",
    hint: "+1... or wa.me/... → Auto-segments to WhatsApp List",
  },
  {
    key: "linkedin",
    label: "LinkedIn (Dedicated Column)",
    hint: "linkedin.com/in/... → Auto-segments to LinkedIn List",
  },
  {
    key: "x",
    label: "X / Twitter (Dedicated Column)",
    hint: "@handle or x.com/... → Auto-segments to X List",
  },
  {
    key: "youtube",
    label: "YouTube (Dedicated Column)",
    hint: "youtube.com/... → Auto-segments to YouTube List",
  },
  {
    key: "notes",
    label: "Notes / Category / Bio",
    hint: "Pinned Lead Card context fed directly to Gemini 3.8 Cooker",
  },
  {
    key: "tags",
    label: "Tags",
    hint: "Comma-separated custom tags",
  },
];

const EMPTY_MAPPING: LeadImportColumnMapping = {
  title: "",
  name: "",
  address: "",
  street: "",
  rating: "",
  reviewCount: "",
  email: "",
  phone: "",
  website: "",
  openingHours: "",
  socials: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  whatsapp: "",
  linkedin: "",
  x: "",
  youtube: "",
  notes: "",
  tags: "",
};

function matchesSegment(p: Prospect, seg: ChannelSegment): boolean {
  const s = p.socials || {};
  switch (seg) {
    case "all":
      return true;
    case "sms_ready":
      return p.smsEligible || p.lineType === "mobile";
    case "call_only":
      return p.lineType === "landline" || p.lineType === "voip";
    case "instagram":
      return Boolean(s.instagram?.trim());
    case "facebook":
      return Boolean(s.facebook?.trim());
    case "tiktok":
      return Boolean(s.tiktok?.trim());
    case "whatsapp":
      return Boolean(s.whatsapp?.trim());
    case "email":
      return Boolean(p.email?.trim());
    case "linkedin":
      return Boolean(s.linkedin?.trim());
    case "x":
      return Boolean(s.x?.trim());
    case "youtube":
      return Boolean(s.youtube?.trim());
    case "website":
      return Boolean(p.website?.trim());
  }
}

interface PaginationBarProps {
  position: "top" | "bottom";
  totalItems: number;
  perPage: number;
  safePage: number;
  totalPages: number;
  startIdx: number;
  endIdx: number;
  onPerPageChange: (nextSize: number) => void;
  onPageChange: (nextPage: number) => void;
}

function ProspectsPaginationBar({
  position,
  totalItems,
  perPage,
  safePage,
  totalPages,
  startIdx,
  endIdx,
  onPerPageChange,
  onPageChange,
}: PaginationBarProps) {
  const [jumpDraft, setJumpDraft] = useState("");

  const pageWindow = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    for (let i = adjustedStart; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }, [safePage, totalPages]);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(jumpDraft, 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(totalPages, Math.max(1, parsed));
      onPageChange(clamped);
      setJumpDraft("");
    }
  };

  return (
    <div
      className={`px-4 py-2.5 bg-[#0E1217] flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0 ${
        position === "top"
          ? "border-b border-white/8"
          : "border-t border-white/8"
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-[11px] text-slate-300 tabular-nums">
          Showing{" "}
          <strong className="text-white">
            {totalItems === 0 ? 0 : (startIdx + 1).toLocaleString()}–
            {endIdx.toLocaleString()}
          </strong>{" "}
          of{" "}
          <strong className="text-[#2DD4BF]">
            {totalItems.toLocaleString()}
          </strong>{" "}
          leads
        </span>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[#0B0D10] border border-white/10 p-0.5">
          <span className="px-2 text-[10px] font-mono uppercase text-slate-400">
            Show:
          </span>
          {PAGE_SIZE_OPTIONS.map((size) => {
            const active = perPage === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onPerPageChange(size)}
                className={`px-2.5 py-1 rounded-md font-mono text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                  active
                    ? "bg-[#2DD4BF] text-[#0B0D10]"
                    : "text-slate-300 hover:text-white hover:bg-white/6"
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            className="inline-flex items-center gap-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] disabled:opacity-35 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          {pageWindow[0] > 1 && (
            <>
              <button
                type="button"
                onClick={() => onPageChange(1)}
                className="px-2.5 py-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/10 font-mono text-[11px] text-slate-300 cursor-pointer"
              >
                1
              </button>
              {pageWindow[0] > 2 && (
                <span className="text-slate-500 px-0.5">…</span>
              )}
            </>
          )}

          {pageWindow.map((pNum) => (
            <button
              key={pNum}
              type="button"
              onClick={() => onPageChange(pNum)}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold tabular-nums border transition-colors cursor-pointer ${
                pNum === safePage
                  ? "bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]"
                  : "bg-[#11151A] hover:bg-[#1A2027] border-white/10 text-slate-300"
              }`}
            >
              {pNum}
            </button>
          ))}

          {pageWindow[pageWindow.length - 1] < totalPages && (
            <>
              {pageWindow[pageWindow.length - 1] < totalPages - 1 && (
                <span className="text-slate-500 px-0.5">…</span>
              )}
              <button
                type="button"
                onClick={() => onPageChange(totalPages)}
                className="px-2.5 py-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/10 font-mono text-[11px] text-slate-300 cursor-pointer"
              >
                {totalPages}
              </button>
            </>
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
            className="inline-flex items-center gap-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] disabled:opacity-35 border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <form
          onSubmit={handleJumpSubmit}
          className="inline-flex items-center gap-1"
        >
          <span className="text-[11px] text-slate-400">Page</span>
          <input
            type="number"
            min={1}
            max={totalPages}
            value={jumpDraft}
            onChange={(e) => setJumpDraft(e.target.value)}
            placeholder={`${safePage}/${totalPages}`}
            className="w-16 rounded-lg bg-[#0B0D10] border border-white/12 px-2 py-1 font-mono text-[11px] text-white text-center outline-none focus:border-[#2DD4BF] tabular-nums"
          />
          <button
            type="submit"
            disabled={!jumpDraft.trim()}
            className="rounded-lg bg-[#1A2027] hover:bg-[#232B35] disabled:opacity-40 border border-white/10 px-2 py-1 text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
          >
            Go
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ProspectsPage() {
  const router = useRouter();
  const csvFileRef = useRef<HTMLInputElement | null>(null);

  const {
    activeCell,
    activeNucleus,
    prospects,
    allProspects,
    availableLists,
    addProspect,
    deleteProspects,
    previewCsvForMapping,
    importMappedCsv,
    verifyProspectsBatch,
    isVerifyingBatch,
    lastBatchSummary,
    duplicateScanPreview,
    scanAndCleanDuplicates,
    stickyVaultReceipt,
    dismissStickyVaultReceipt,
    appendBatchNoteToReceiptLeads,
    scrapePlanner,
    updateScrapePlanner,
    toggleScrapeQueryCompleted,
    setActiveLeadDrawerId,
    setActiveDialerIndex,
    setSelectedListFilter,
    launchPersonalPhoneCall,
    showToast,
  } = useVoicel();

  // Filter & Table state
  const [statusTab, setStatusTab] = useState<"All" | ProspectStatus>("All");
  const [segment, setSegment] = useState<ChannelSegment>("all");
  const [listFilter, setListFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Pagination state (25, 50, 100)
  const [perPage, setPerPage] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Sticky Receipt inline batch note draft
  const [receiptNoteDraft, setReceiptNoteDraft] = useState("");

  // Duplicate Preview Inspector Modal
  const [dupePreviewModalOpen, setDupePreviewModalOpen] = useState(false);

  // Master 40k Scrape Planner & Daily Scratchpad Slide-Over Drawer
  const [scrapeDrawerOpen, setScrapeDrawerOpen] = useState(false);
  const [scrapeMode, setScrapeMode] = useState<"city_8pack" | "ai_nucleus">(
    "city_8pack"
  );
  const [customQueryInput, setCustomQueryInput] = useState("");
  const [copiedQueryKey, setCopiedQueryKey] = useState<string | null>(null);

  // ALL-CAPS "DELETE" Safety Confirmation + Chunked Progress state
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(
    null
  );
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  // Interactive Import & Column Mapper Modal state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<"source" | "map">("source");
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [csvBuffer, setCsvBuffer] = useState<string>(SAMPLE_SCRAPER_LEAD_CSV);
  const [importListName, setImportListName] = useState<string>(
    "Las Vegas Agencies"
  );
  const [importAutoDedupe, setImportAutoDedupe] = useState<boolean>(true);
  const [importBatchNote, setImportBatchNote] = useState<string>("");
  const [columnMapping, setColumnMapping] =
    useState<LeadImportColumnMapping>(EMPTY_MAPPING);

  // Add Single Lead Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newWebsite, setNewWebsite] = useState("");
  const [newHours, setNewHours] = useState("Mon–Fri: 8:00 AM – 6:00 PM");
  const [newIg, setNewIg] = useState("");
  const [newFb, setNewFb] = useState("");
  const [newTt, setNewTt] = useState("");
  const [newList, setNewList] = useState("Main List");

  // O(1) Hash Set so selecting 10,000+ leads has zero UI lag
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const csvPreview = useMemo(
    () => previewCsvForMapping(csvBuffer),
    [csvBuffer, previewCsvForMapping]
  );

  const listScopedProspects = useMemo(() => {
    if (listFilter === "All") return prospects;
    return prospects.filter(
      (p) =>
        p.listName === listFilter ||
        (p.channelLists || []).includes(listFilter)
    );
  }, [prospects, listFilter]);

  const segmentCounts = useMemo(() => {
    const counts: Record<ChannelSegment, number> = {
      all: listScopedProspects.length,
      sms_ready: 0,
      call_only: 0,
      instagram: 0,
      facebook: 0,
      tiktok: 0,
      whatsapp: 0,
      email: 0,
      linkedin: 0,
      x: 0,
      youtube: 0,
      website: 0,
    };
    for (const p of listScopedProspects) {
      if (matchesSegment(p, "sms_ready")) counts.sms_ready++;
      if (matchesSegment(p, "call_only")) counts.call_only++;
      if (matchesSegment(p, "instagram")) counts.instagram++;
      if (matchesSegment(p, "facebook")) counts.facebook++;
      if (matchesSegment(p, "tiktok")) counts.tiktok++;
      if (matchesSegment(p, "whatsapp")) counts.whatsapp++;
      if (matchesSegment(p, "email")) counts.email++;
      if (matchesSegment(p, "linkedin")) counts.linkedin++;
      if (matchesSegment(p, "x")) counts.x++;
      if (matchesSegment(p, "youtube")) counts.youtube++;
      if (matchesSegment(p, "website")) counts.website++;
    }
    return counts;
  }, [listScopedProspects]);

  const unverifiedCount = useMemo(
    () =>
      prospects.filter(
        (p) => p.phone && p.lineType === "unverified" && !p.validatedAt
      ).length,
    [prospects]
  );

  const filteredProspects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listScopedProspects.filter((p) => {
      if (statusTab !== "All" && p.status !== statusTab) return false;
      if (!matchesSegment(p, segment)) return false;
      if (!q) return true;
      const hay = [
        p.name,
        p.company,
        p.phone,
        p.email,
        p.website,
        p.address,
        p.listName,
        p.carrier,
        p.notes,
        p.socials?.instagram,
        p.socials?.facebook,
        p.socials?.tiktok,
        p.socials?.whatsapp,
        p.socials?.linkedin,
        p.socials?.x,
        p.socials?.youtube,
        ...(p.tags || []),
        ...(p.channelLists || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [listScopedProspects, statusTab, segment, search]);

  // Pagination slice
  const totalPages = Math.max(
    1,
    Math.ceil(filteredProspects.length / perPage)
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * perPage;
  const endIdx = Math.min(startIdx + perPage, filteredProspects.length);
  const paginatedProspects = useMemo(
    () => filteredProspects.slice(startIdx, endIdx),
    [filteredProspects, startIdx, endIdx]
  );

  // Nucleus-powered AI Scrape Suggestions
  const nucleusMatchedQueries = useMemo(() => {
    const hay = `${activeNucleus.niche} ${activeNucleus.icpSummary} ${activeNucleus.coreOffer}`.toLowerCase();
    if (
      hay.includes("agency") ||
      hay.includes("agencies") ||
      hay.includes("client cell")
    ) {
      return [
        { keyword: "digital marketing agency", tier: "$4k Agency" as const, estYield: "220–280" },
        { keyword: "advertising agency", tier: "$4k Agency" as const, estYield: "150–210" },
        { keyword: "web design agency", tier: "$4k Agency" as const, estYield: "180–240" },
        { keyword: "seo agency", tier: "$4k Agency" as const, estYield: "140–190" },
        { keyword: "social media marketing agency", tier: "$4k Agency" as const, estYield: "160–220" },
        { keyword: "public relations firm", tier: "$4k Agency" as const, estYield: "90–140" },
      ];
    }
    if (
      hay.includes("spa") ||
      hay.includes("dental") ||
      hay.includes("dentist") ||
      hay.includes("patient")
    ) {
      return [
        { keyword: "medical spa", tier: "$1.5k Operator" as const, estYield: "160–240" },
        { keyword: "cosmetic dentist", tier: "$1.5k Operator" as const, estYield: "150–220" },
        { keyword: "dental implants", tier: "$1.5k Operator" as const, estYield: "120–180" },
        { keyword: "laser skin clinic", tier: "$1.5k Operator" as const, estYield: "110–170" },
        { keyword: "plastic surgery clinic", tier: "$1.5k Operator" as const, estYield: "100–160" },
        { keyword: "orthodontist", tier: "$1.5k Operator" as const, estYield: "140–200" },
      ];
    }
    return [
      { keyword: "roofing contractor", tier: "$1.5k Operator" as const, estYield: "220–300" },
      { keyword: "kitchen remodeler", tier: "$1.5k Operator" as const, estYield: "180–250" },
      { keyword: "hvac contractor", tier: "$1.5k Operator" as const, estYield: "200–280" },
      { keyword: "water damage restoration", tier: "$1.5k Operator" as const, estYield: "140–200" },
      { keyword: "solar energy contractor", tier: "$1.5k Operator" as const, estYield: "120–180" },
      { keyword: "swimming pool contractor", tier: "$1.5k Operator" as const, estYield: "120–190" },
    ];
  }, [activeNucleus]);

  const activeScrapeRows = useMemo(() => {
    const base =
      scrapeMode === "city_8pack" ? STANDARD_CITY_PACK : nucleusMatchedQueries;
    const customRows = (scrapePlanner.customQueries || []).map((q) => ({
      keyword: q,
      tier: "Custom Query" as const,
      estYield: "150–250",
    }));
    return [...base, ...customRows];
  }, [nucleusMatchedQueries, scrapeMode, scrapePlanner.customQueries]);

  const completedInActiveCityCount = useMemo(() => {
    const prefix = `${scrapePlanner.activeCity}::`;
    return (scrapePlanner.completedQueryKeys || []).filter((k) =>
      k.startsWith(prefix)
    ).length;
  }, [scrapePlanner.activeCity, scrapePlanner.completedQueryKeys]);

  const dailyTargetLeads = Math.ceil(
    (scrapePlanner.targetTotalLeads || 40000) /
      Math.max(1, scrapePlanner.targetDays || 30)
  );
  const progress40kPct = Math.min(
    100,
    Number(
      (
        (allProspects.length /
          Math.max(1, scrapePlanner.targetTotalLeads || 40000)) *
        100
      ).toFixed(1)
    )
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      selectedIdSet.has(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  };

  const allPageSelected =
    paginatedProspects.length > 0 &&
    paginatedProspects.every((p) => selectedIdSet.has(p.id));

  const allFilteredSelected =
    filteredProspects.length > 0 &&
    filteredProspects.every((p) => selectedIdSet.has(p.id));

  const toggleSelectPage = () => {
    const pageIds = paginatedProspects.map((p) => p.id);
    if (allPageSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredProspects.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
      showToast("Cleared selection");
    } else {
      const allIds = filteredProspects.map((p) => p.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allIds])));
      showToast(
        `Selected all ${allIds.length.toLocaleString()} matching leads across every page`
      );
    }
  };

  const hasActiveFilters =
    statusTab !== "All" ||
    segment !== "all" ||
    listFilter !== "All" ||
    Boolean(search.trim());

  const resetAllTableFilters = () => {
    setStatusTab("All");
    setSegment("all");
    setListFilter("All");
    setSearch("");
    setCurrentPage(1);
  };

  // =========================================================
  // IMPORT & COLUMN MAPPER WORKFLOW
  // =========================================================
  const openFreshImportModal = () => {
    const initialPreview = previewCsvForMapping(
      csvBuffer || SAMPLE_SCRAPER_LEAD_CSV
    );
    setColumnMapping(initialPreview.suggestedMapping);
    setImportStep("source");
    setImportModalOpen(true);
  };

  const handleCancelAndCloseImport = () => {
    setImportModalOpen(false);
    setImportStep("source");
  };

  const handleClearOrRestartImport = () => {
    setUploadedFileName("");
    setCsvBuffer("");
    setImportBatchNote("");
    setColumnMapping(EMPTY_MAPPING);
    setImportStep("source");
    if (csvFileRef.current) csvFileRef.current.value = "";
    showToast("Cleared staged CSV — upload a different file or load sample");
  };

  const handleLoadSampleCsvIntoModal = () => {
    setUploadedFileName("voicel-sample-leads.csv");
    setCsvBuffer(SAMPLE_SCRAPER_LEAD_CSV);
    setImportListName("Las Vegas Sample Batch");
    const prev = previewCsvForMapping(SAMPLE_SCRAPER_LEAD_CSV);
    setColumnMapping(prev.suggestedMapping);
    showToast("Loaded sample scraper sheet with multi-channel socials");
  };

  const handleDownloadSampleCsvFile = () => {
    const blob = new Blob([SAMPLE_SCRAPER_LEAD_CSV], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "voicel-sample-lead-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded sample .CSV template");
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const cleanName = file.name.replace(/\.(csv|txt|tsv)$/i, "");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const text = reader.result;
        setUploadedFileName(file.name);
        setCsvBuffer(text);
        if (cleanName) setImportListName(cleanName);
        const detected = previewCsvForMapping(text);
        setColumnMapping(detected.suggestedMapping);
        setImportStep("map");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const proceedToColumnMapping = () => {
    if (!csvBuffer.trim() || csvPreview.headers.length === 0) {
      showToast("Upload a .CSV file or paste CSV rows first");
      return;
    }
    setColumnMapping(csvPreview.suggestedMapping);
    setImportStep("map");
  };

  const handleResetAutoMapping = () => {
    setColumnMapping(csvPreview.suggestedMapping);
    showToast("Reset all dropdowns to auto-detected column mapping");
  };

  const handleCommitMappedImport = (e: React.FormEvent) => {
    e.preventDefault();
    const res = importMappedCsv({
      csvText: csvBuffer,
      listName: importListName || "CSV Import",
      mapping: columnMapping,
      autoDedupe: importAutoDedupe,
      batchNote: importBatchNote,
    });
    if (res.totalRowsSubmitted > 0) {
      if (res.importedCount > 0) {
        setListFilter(res.listName);
      }
      setCurrentPage(1);
      setImportBatchNote("");
      setReceiptNoteDraft("");
      setImportModalOpen(false);
      setImportStep("source");
    }
  };

  // =========================================================
  // ALL-CAPS "DELETE" CONFIRMATION + CHUNKED HIGH-VOLUME DELETE
  // =========================================================
  const requestSafeDelete = (ids: string[]) => {
    if (ids.length === 0) return;
    setPendingDeleteIds(ids);
    setDeleteConfirmInput("");
    setBulkDeleteProgress(null);
  };

  const handleConfirmPermanentDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingDeleteIds || deleteConfirmInput !== "DELETE" || isDeletingBulk) {
      return;
    }

    const idsToDelete = [...pendingDeleteIds];
    const total = idsToDelete.length;

    setIsDeletingBulk(true);
    setBulkDeleteProgress({ done: 0, total });

    try {
      for (let i = 0; i < total; i += BULK_DELETE_CHUNK_SIZE) {
        const chunk = idsToDelete.slice(i, i + BULK_DELETE_CHUNK_SIZE);
        deleteProspects(chunk);
        const processed = Math.min(i + chunk.length, total);
        setBulkDeleteProgress({ done: processed, total });

        if (processed < total) {
          await new Promise((resolve) => window.setTimeout(resolve, 45));
        }
      }

      const removedSet = new Set(idsToDelete);
      setSelectedIds((prev) => prev.filter((id) => !removedSet.has(id)));
      setCurrentPage(1);
      setPendingDeleteIds(null);
      setDeleteConfirmInput("");
      showToast(
        `Permanently deleted ${total.toLocaleString()} prospect${
          total === 1 ? "" : "s"
        } from ${activeCell.name}`
      );
    } finally {
      setIsDeletingBulk(false);
      setBulkDeleteProgress(null);
    }
  };

  // =========================================================
  // SINGLE LEAD ADD, CSV EXPORT & SCRAPE PLANNER HELPERS
  // =========================================================
  const handleAddSingleLead = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addProspect({
      name: newName,
      company: newCompany,
      phone: newPhone,
      email: newEmail,
      website: newWebsite,
      openingHours: newHours
        .split(/\r?\n|;/)
        .map((s) => s.trim())
        .filter(Boolean),
      listName: newList,
      socials: {
        instagram: newIg || undefined,
        facebook: newFb || undefined,
        tiktok: newTt || undefined,
        whatsapp:
          newPhone.replace(/\D/g, "").length >= 10
            ? `+1${newPhone.replace(/\D/g, "").slice(-10)}`
            : undefined,
      },
    });
    setNewName("");
    setNewCompany("");
    setNewPhone("");
    setNewEmail("");
    setNewWebsite("");
    setNewIg("");
    setNewFb("");
    setNewTt("");
    setAddModalOpen(false);
    setActiveLeadDrawerId(created.id);
  };

  const handleExportCsv = () => {
    const header =
      "title,name,phone,lineType,carrier,email,website,address,rating,opening_hours,instagram,facebook,tiktok,whatsapp,linkedin,x_twitter,youtube,listName,status,notes";
    const rows = filteredProspects.map((p) =>
      [
        p.company,
        p.name,
        p.phone,
        p.lineType,
        p.carrier,
        p.email,
        p.website,
        p.address,
        p.rating,
        (p.openingHours || []).join(" | "),
        p.socials?.instagram || "",
        p.socials?.facebook || "",
        p.socials?.tiktok || "",
        p.socials?.whatsapp || "",
        p.socials?.linkedin || "",
        p.socials?.x || "",
        p.socials?.youtube || "",
        p.listName,
        p.status,
        (p.notes || "").replace(/\r?\n/g, " "),
      ]
        .map((val) => `"${String(val || "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `voicel-${activeCell.id}-prospects.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLaunchSegmentBlitz = () => {
    const channelMap: Record<ChannelSegment, BlitzChannel> = {
      all: "sms",
      sms_ready: "sms",
      call_only: "instagram",
      instagram: "instagram",
      facebook: "facebook",
      tiktok: "tiktok",
      whatsapp: "whatsapp",
      email: "email",
      linkedin: "email",
      x: "instagram",
      youtube: "email",
      website: "email",
    };
    const chosenChannel = channelMap[segment];
    if (listFilter !== "All") {
      setSelectedListFilter(listFilter);
    }
    router.push(
      `/blitz?channel=${chosenChannel}${
        listFilter !== "All" ? `&list=${encodeURIComponent(listFilter)}` : ""
      }`
    );
  };

  const handleLaunchDialer = () => {
    if (listFilter !== "All") setSelectedListFilter(listFilter);
    setActiveDialerIndex(0);
    router.push("/dialer");
  };

  const handleAddCustomScrapeQuery = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customQueryInput.trim();
    if (!clean) return;
    if (!(scrapePlanner.customQueries || []).includes(clean)) {
      updateScrapePlanner({
        customQueries: [...(scrapePlanner.customQueries || []), clean],
      });
    }
    setCustomQueryInput("");
  };

  const handleRemoveCustomScrapeQuery = (kw: string) => {
    updateScrapePlanner({
      customQueries: (scrapePlanner.customQueries || []).filter(
        (q) => q !== kw
      ),
    });
  };

  const SEGMENT_PILLS: {
    id: ChannelSegment;
    label: string;
    count: number;
    accent: string;
  }[] = [
    {
      id: "all",
      label: "All Leads",
      count: segmentCounts.all,
      accent: "border-white/20 text-white",
    },
    {
      id: "sms_ready",
      label: "SMS-Ready Mobile",
      count: segmentCounts.sms_ready,
      accent: "border-emerald-500/35 text-emerald-300",
    },
    {
      id: "call_only",
      label: "Landline / Call-Only",
      count: segmentCounts.call_only,
      accent: "border-amber-500/35 text-amber-300",
    },
    {
      id: "instagram",
      label: "Instagram",
      count: segmentCounts.instagram,
      accent: "border-pink-500/35 text-pink-300",
    },
    {
      id: "facebook",
      label: "Facebook",
      count: segmentCounts.facebook,
      accent: "border-blue-500/35 text-blue-300",
    },
    {
      id: "tiktok",
      label: "TikTok",
      count: segmentCounts.tiktok,
      accent: "border-cyan-400/35 text-cyan-200",
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      count: segmentCounts.whatsapp,
      accent: "border-teal-400/35 text-teal-200",
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      count: segmentCounts.linkedin,
      accent: "border-indigo-400/35 text-indigo-300",
    },
    {
      id: "x",
      label: "X / Twitter",
      count: segmentCounts.x,
      accent: "border-slate-300/35 text-slate-200",
    },
    {
      id: "youtube",
      label: "YouTube",
      count: segmentCounts.youtube,
      accent: "border-rose-400/35 text-rose-300",
    },
    {
      id: "email",
      label: "Direct Email",
      count: segmentCounts.email,
      accent: "border-sky-400/35 text-sky-300",
    },
    {
      id: "website",
      label: "Website",
      count: segmentCounts.website,
      accent: "border-purple-400/35 text-purple-300",
    },
  ];

  const getSampleValuesForHeader = (headerName: string): string => {
    if (!headerName) return "— Skipped —";
    const idx = csvPreview.headers.findIndex((h) => h === headerName);
    if (idx < 0) return "—";
    const vals = csvPreview.sampleRows
      .map((r) => (r[idx] || "").trim())
      .filter(Boolean)
      .slice(0, 2);
    return vals.length > 0 ? vals.join("  ·  ") : "(empty in first rows)";
  };

  return (
    <div className="h-[calc(100vh-3.75rem)] overflow-hidden flex flex-col px-4 sm:px-6 py-4 gap-3">
      {/* 1. PINNED TOP COMMAND HEADER (`shrink-0`) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.name} · Auto-Segmented Lead Vault
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
            Prospects &amp; Multi-Channel Lists
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* NEW: 40K MASTER SCRAPE LIST & DAILY SCRATCHPAD DRAWER TOGGLE */}
          <button
            type="button"
            onClick={() => setScrapeDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#0E181B] hover:bg-[#142327] border border-[#2DD4BF]/45 text-[#2DD4BF] font-extrabold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
            title="Open 1,350+/City Reusable Scrape List, 40k Tracker & Daily Rep Notes"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Scrape List &amp; Notes</span>
            <span className="px-1.5 py-0.5 rounded-md bg-black/50 font-mono text-[10px] text-white tabular-nums">
              {completedInActiveCityCount}/{activeScrapeRows.length}
            </span>
          </button>

          <ChromeExtractorButton />

          <a
            href={VOICEL_SAMPLE_GOOGLE_SHEET_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Open live Voicel Google Sheets Sample Template"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-[#2DD4BF]/30 text-[#2DD4BF] font-semibold text-xs px-3 py-2 rounded-xl transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Sample Sheet</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          <button
            type="button"
            onClick={openFreshImportModal}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-white font-semibold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Import &amp; Map CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-300 hover:text-white font-medium text-xs px-3 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Lead</span>
          </button>

          <button
            type="button"
            onClick={handleLaunchSegmentBlitz}
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Blitz ({filteredProspects.length.toLocaleString()}) →</span>
          </button>

          <button
            type="button"
            onClick={handleLaunchDialer}
            className="inline-flex items-center gap-1.5 bg-[#1A2027] hover:bg-[#232B35] border border-white/10 text-white font-semibold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Power Dial</span>
          </button>
        </div>
      </div>

      {/* =========================================================
          1B. FAIL-SAFE STICKY RECEIPT BANNER (STAYS UNTIL USER PRESSES X!)
          ========================================================= */}
      {stickyVaultReceipt && (
        <div className="bg-[#0D181B] border-2 border-[#2DD4BF]/55 rounded-2xl px-4 py-3 flex flex-col gap-2.5 shrink-0 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <div className="w-7 h-7 rounded-xl bg-[#2DD4BF]/20 border border-[#2DD4BF]/45 flex items-center justify-center text-[#2DD4BF] shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#2DD4BF] text-[#0B0D10]">
                    {stickyVaultReceipt.kind === "import"
                      ? "Import & Auto-Dedupe Receipt"
                      : stickyVaultReceipt.kind === "dedupe"
                        ? "Duplicate Scrub Receipt"
                        : "AI Chloe Pipeline Receipt"}
                  </span>
                  <strong className="text-white text-xs sm:text-sm">
                    {stickyVaultReceipt.title}
                  </strong>
                  <span className="font-mono text-[10px] text-slate-400">
                    ({stickyVaultReceipt.createdAtLabel} · Pinned until you press
                    X)
                  </span>
                </div>

                <p className="text-slate-300 text-xs leading-relaxed">
                  {stickyVaultReceipt.subtitle}
                </p>

                {/* Stat & Channel Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-mono text-[10px]">
                  {typeof stickyVaultReceipt.importedCount === "number" && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold">
                      +{stickyVaultReceipt.importedCount.toLocaleString()} Net-New
                    </span>
                  )}
                  {typeof stickyVaultReceipt.duplicatesRemovedCount ===
                    "number" && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold">
                      {stickyVaultReceipt.duplicatesRemovedCount.toLocaleString()}{" "}
                      Duplicates Removed
                    </span>
                  )}
                  {typeof stickyVaultReceipt.estimatedSavedUsd === "number" &&
                    stickyVaultReceipt.estimatedSavedUsd > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-bold">
                        Saved ${stickyVaultReceipt.estimatedSavedUsd.toFixed(3)}
                      </span>
                    )}
                  {stickyVaultReceipt.channelCounts &&
                    Object.entries(stickyVaultReceipt.channelCounts)
                      .filter(([, cnt]) => cnt > 0)
                      .map(([chKey, cnt]) => (
                        <span
                          key={chKey}
                          className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-slate-200"
                        >
                          {chKey.toUpperCase()}: {cnt.toLocaleString()}
                        </span>
                      ))}
                  {stickyVaultReceipt.customBatchNote && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-400/35 text-purple-200">
                      Note: &ldquo;{stickyVaultReceipt.customBatchNote}&rdquo;
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={dismissStickyVaultReceipt}
              title="Dismiss receipt (stays pinned until clicked)"
              className="p-1.5 rounded-lg bg-[#0B0D10] hover:bg-white/12 border border-white/15 text-slate-200 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Inline "Anything Else You Want to Add" Batch Note + Quick Next Step Buttons */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pt-1 border-t border-white/10 text-xs">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!receiptNoteDraft.trim()) return;
                appendBatchNoteToReceiptLeads(receiptNoteDraft);
                setReceiptNoteDraft("");
              }}
              className="flex items-center gap-1.5 flex-1 max-w-xl"
            >
              <StickyNote className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
              <input
                type="text"
                value={receiptNoteDraft}
                onChange={(e) => setReceiptNoteDraft(e.target.value)}
                placeholder="Anything else to add to this batch? (e.g. Dec 25 Vegas Scrape · 20–250 reviews)..."
                className="flex-1 bg-[#0B0D10] border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white outline-none focus:border-[#2DD4BF]"
              />
              <button
                type="submit"
                disabled={!receiptNoteDraft.trim()}
                className="rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 text-[#0B0D10] font-extrabold text-[11px] px-2.5 py-1 cursor-pointer whitespace-nowrap"
              >
                Pin Batch Note
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {unverifiedCount > 0 && (
                <button
                  type="button"
                  disabled={isVerifyingBatch}
                  onClick={() =>
                    void verifyProspectsBatch({
                      ids:
                        stickyVaultReceipt.importedIds &&
                        stickyVaultReceipt.importedIds.length > 0
                          ? stickyVaultReceipt.importedIds
                          : undefined,
                      maxCount: 50,
                    })
                  }
                  className="rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-[11px] px-3 py-1 cursor-pointer"
                >
                  Verify 50 Phones Next ($
                  {(Math.min(50, unverifiedCount) * 0.004).toFixed(2)} max) →
                </button>
              )}
              <button
                type="button"
                onClick={handleLaunchSegmentBlitz}
                className="rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/15 text-white font-semibold text-[11px] px-3 py-1 cursor-pointer"
              >
                Open in Blitz →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. PINNED PRE-VERIFY DUPLICATE GUARD + CARRIER $0 CACHE BAR (`shrink-0`) */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 text-xs">
          <div className="w-7 h-7 rounded-xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="text-white font-semibold">
              1. Dedupe &amp; 2. Carrier Verify ·{" "}
              <span className="text-[#2DD4BF]">$0 Duplicate Cache Guard</span>
            </span>
            <span className="text-[11px] text-slate-400 ml-2">
              {unverifiedCount > 0 ? (
                <>
                  {unverifiedCount.toLocaleString()} unverified · Est.{" "}
                  <strong className="text-slate-200">
                    ${(unverifiedCount * 0.004).toFixed(3)}
                  </strong>{" "}
                  (cached = $0.000)
                </>
              ) : (
                "All numbers verified ($0 billed)"
              )}
              {duplicateScanPreview.duplicateCount > 0 && (
                <span className="ml-2 text-amber-300 font-semibold">
                  · {duplicateScanPreview.duplicateCount} duplicate(s) detected
                  — clean first to save $
                  {duplicateScanPreview.estimatedVerifySavingsUsd.toFixed(3)}!
                </span>
              )}
              {lastBatchSummary && (
                <span className="ml-2 text-[#2DD4BF]">
                  · Last: {lastBatchSummary.totalProcessed} checked (
                  {lastBatchSummary.cacheHits} cached)
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* STEP 1 BUTTON: PRE-VERIFICATION DUPLICATE SCANNER & SMART MERGER */}
          {duplicateScanPreview.duplicateCount > 0 ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDupePreviewModalOpen(true)}
                className="bg-amber-500/12 hover:bg-amber-500/20 border border-amber-400/35 text-amber-200 text-xs font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
                title="Inspect duplicate groups before merging & removing"
              >
                Inspect ({duplicateScanPreview.duplicateCount})
              </button>
              <button
                type="button"
                onClick={() =>
                  scanAndCleanDuplicates({ listName: listFilter })
                }
                className="bg-amber-400 hover:bg-amber-300 text-[#0B0D10] text-xs font-extrabold px-3 py-1 rounded-lg cursor-pointer"
                title="Smart-merges missing socials/emails onto primary cards & deletes duplicate rows before PhoneValidator"
              >
                Clean Duplicates ({duplicateScanPreview.duplicateCount}) · Save
                ${duplicateScanPreview.estimatedVerifySavingsUsd.toFixed(3)}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={prospects.length === 0}
              onClick={() => scanAndCleanDuplicates({ listName: listFilter })}
              className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-slate-300 hover:text-white text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer disabled:opacity-35"
              title="Run full duplicate scan across phone, email & website domain"
            >
              Scan Duplicates (0) ✓
            </button>
          )}

          {/* STEP 2 BUTTONS: PHONEVALIDATOR CARRIER VERIFICATION */}
          {selectedIds.length > 0 && (
            <button
              type="button"
              disabled={isVerifyingBatch}
              onClick={() => void verifyProspectsBatch({ ids: selectedIds })}
              className="bg-[#1A2027] hover:bg-[#232B35] border border-white/10 text-white text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer disabled:opacity-40"
            >
              Verify Selected ({selectedIds.length.toLocaleString()})
            </button>
          )}
          <button
            type="button"
            disabled={isVerifyingBatch || unverifiedCount === 0}
            onClick={() =>
              void verifyProspectsBatch({
                maxCount: 50,
                listName: listFilter !== "All" ? listFilter : undefined,
              })
            }
            className="bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 text-[#2DD4BF] text-xs font-bold px-3 py-1 rounded-lg cursor-pointer disabled:opacity-40"
          >
            {isVerifyingBatch
              ? "Verifying..."
              : unverifiedCount > 0
                ? `Verify Unchecked (${Math.min(50, unverifiedCount)})`
                : "All Verified ✓"}
          </button>
        </div>
      </div>

      {/* 3. PINNED LIVE SOCIAL MEDIA & CHANNEL SEGMENTATION PILLS (`shrink-0`) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar shrink-0">
        {SEGMENT_PILLS.map((pill) => {
          const active = segment === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                setSegment(pill.id);
                setCurrentPage(1);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? `bg-[#1A2027] ${pill.accent} shadow-sm`
                  : "bg-[#11151A] border-white/8 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>{pill.label}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-black/45 font-mono text-[10px] text-slate-200 tabular-nums">
                {pill.count.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. MAIN FIXED-FRAME TABLE SHELL (`flex-1 min-h-0 flex flex-col`) */}
      <div className="flex-1 min-h-0 bg-[#11151A] border border-white/10 rounded-2xl overflow-hidden flex flex-col">
        {/* PINNED FILTER, SELECT ALL & DELETE ALL BAR (`shrink-0`) */}
        <div className="px-4 py-2.5 border-b border-white/8 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusTab(tab);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1A2027] text-white font-bold border border-white/10"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={listFilter}
              onChange={(e) => {
                setListFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] max-w-60"
            >
              <option value="All">
                All Lists ({prospects.length.toLocaleString()} total leads)
              </option>
              {availableLists.masterLists.length > 0 && (
                <optgroup label="Master Uploaded Lists">
                  {availableLists.masterLists.map((ml) => (
                    <option key={ml} value={ml}>
                      List: {ml}
                    </option>
                  ))}
                </optgroup>
              )}
              {availableLists.channelSubLists.length > 0 && (
                <optgroup label="Auto-Segmented Channel Lists (Blitz Ready)">
                  {availableLists.channelSubLists.map((cl) => (
                    <option key={cl} value={cl}>
                      {cl}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search business, @handle, phone..."
                className="bg-[#0B0D10] border border-white/12 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] w-52"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  title="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllTableFilters}
                className="inline-flex items-center gap-1 rounded-lg bg-white/6 hover:bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-[#2DD4BF]" />
                <span>Reset Filters</span>
              </button>
            )}

            {filteredProspects.length > 0 && (
              <button
                type="button"
                onClick={handleToggleSelectAllFiltered}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  allFilteredSelected
                    ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/45 text-[#2DD4BF]"
                    : "bg-[#0B0D10] hover:bg-[#1A2027] border-white/12 text-slate-200"
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>
                  {allFilteredSelected
                    ? `Unselect All (${filteredProspects.length.toLocaleString()})`
                    : `Select All (${filteredProspects.length.toLocaleString()})`}
                </span>
              </button>
            )}

            {selectedIds.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => requestSafeDelete(selectedIds)}
                  className="inline-flex items-center gap-1 bg-rose-500/18 hover:bg-rose-500/28 border border-rose-500/40 text-rose-300 text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    Delete Selected ({selectedIds.length.toLocaleString()})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-[11px] font-semibold text-slate-400 hover:text-white px-1.5 py-1 cursor-pointer"
                >
                  Clear
                </button>
              </>
            ) : (
              filteredProspects.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    requestSafeDelete(filteredProspects.map((p) => p.id))
                  }
                  title="Delete all leads in the current view (requires typing DELETE in ALL CAPS)"
                  className="inline-flex items-center gap-1 bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-300 text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    Delete All ({filteredProspects.length.toLocaleString()})
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        {/* GMAIL-STYLE CROSS-PAGE BULK SELECTION BANNER */}
        {(allPageSelected || selectedIds.length > 0) &&
          filteredProspects.length > paginatedProspects.length && (
            <div className="px-4 py-2 bg-[#0E1618] border-b border-[#2DD4BF]/25 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              {allFilteredSelected ? (
                <span className="text-slate-200">
                  All{" "}
                  <strong className="text-[#2DD4BF] font-mono">
                    {filteredProspects.length.toLocaleString()}
                  </strong>{" "}
                  leads across all {totalPages.toLocaleString()} pages are
                  selected.
                </span>
              ) : (
                <span className="text-slate-300">
                  <strong className="text-white font-mono">
                    {selectedIds.length.toLocaleString()}
                  </strong>{" "}
                  lead{selectedIds.length === 1 ? "" : "s"} selected on this
                  view.{" "}
                  <button
                    type="button"
                    onClick={handleToggleSelectAllFiltered}
                    className="ml-1 font-bold text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    Select all {filteredProspects.length.toLocaleString()}{" "}
                    matching leads across every page →
                  </button>
                </span>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    requestSafeDelete(
                      allFilteredSelected
                        ? filteredProspects.map((p) => p.id)
                        : selectedIds
                    )
                  }
                  className="font-bold text-rose-300 hover:text-rose-200 hover:underline cursor-pointer"
                >
                  Delete{" "}
                  {(allFilteredSelected
                    ? filteredProspects.length
                    : selectedIds.length
                  ).toLocaleString()}{" "}
                  Selected
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Clear selection
                </button>
              </div>
            </div>
          )}

        {/* PINNED TOP PAGINATION BAR */}
        <ProspectsPaginationBar
          position="top"
          totalItems={filteredProspects.length}
          perPage={perPage}
          safePage={safePage}
          totalPages={totalPages}
          startIdx={startIdx}
          endIdx={endIdx}
          onPerPageChange={(nextSize) => {
            setPerPage(nextSize);
            setCurrentPage(1);
          }}
          onPageChange={setCurrentPage}
        />

        {/* INDEPENDENTLY SCROLLING PROSPECTS DATA TABLE ONLY */}
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-20 bg-[#0E1217] shadow-xs">
              <tr className="border-b border-white/8 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 px-4 w-9">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectPage}
                    title="Select all leads on this page"
                    className="accent-[#2DD4BF] rounded cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-3">Business &amp; List</th>
                <th className="py-2.5 px-3">Phone &amp; Line</th>
                <th className="py-2.5 px-3">Segmented Socials &amp; Web</th>
                <th className="py-2.5 px-3">Stage</th>
                <th className="py-2.5 px-3">Vault</th>
                <th className="py-2.5 px-4 text-right">Quick Launch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 text-xs">
              {paginatedProspects.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-14 text-center text-slate-400 text-xs space-x-2"
                  >
                    <span>No leads match this filter. Click</span>
                    <button
                      type="button"
                      onClick={openFreshImportModal}
                      className="text-[#2DD4BF] font-bold hover:underline cursor-pointer"
                    >
                      Import &amp; Map CSV
                    </button>
                    <span>, open</span>
                    <button
                      type="button"
                      onClick={() => setScrapeDrawerOpen(true)}
                      className="text-[#2DD4BF] font-bold hover:underline cursor-pointer"
                    >
                      Scrape List &amp; Notes
                    </button>
                    <span>, or</span>
                    <button
                      type="button"
                      onClick={resetAllTableFilters}
                      className="text-white font-semibold hover:underline cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    .
                  </td>
                </tr>
              ) : (
                paginatedProspects.map((p, idx) => {
                  const s = p.socials || {};
                  const notesCount =
                    (p.noteHistory?.length || 0) +
                    (p.touchpoints?.length || 0) +
                    (p.notes ? 1 : 0);
                  const filesCount = p.attachments?.length || 0;
                  const checked = selectedIdSet.has(p.id);

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setActiveLeadDrawerId(p.id)}
                      className={`hover:bg-white/4 transition-colors cursor-pointer ${
                        checked ? "bg-[#2DD4BF]/6" : ""
                      }`}
                    >
                      <td
                        className="py-3 px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(p.id)}
                          className="accent-[#2DD4BF] rounded cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-white">
                            {p.company && p.company !== "Imported Lead"
                              ? p.company
                              : p.name}
                          </p>
                          {p.rating && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/12 text-amber-300 font-mono text-[10px] font-bold">
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                              {p.rating}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate max-w-64">
                          {p.name !== p.company ? `${p.name} · ` : ""}
                          <span className="text-[#2DD4BF]">{p.listName}</span>
                          {p.address ? ` · ${p.address}` : ""}
                        </p>
                      </td>

                      <td className="py-3 px-3">
                        <p className="font-mono text-slate-200 tabular-nums">
                          {p.phone || "No phone"}
                        </p>
                        <div className="mt-1">
                          {p.lineType === "mobile" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              <Smartphone className="w-3 h-3" />
                              Mobile · SMS
                            </span>
                          )}
                          {(p.lineType === "landline" ||
                            p.lineType === "voip") && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              <PhoneForwarded className="w-3 h-3" />
                              {p.lineType.toUpperCase()} · Call Only
                            </span>
                          )}
                          {p.lineType === "invalid" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              <AlertTriangle className="w-3 h-3" />
                              Bad #
                            </span>
                          )}
                          {p.lineType === "unverified" && p.phone && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-white/6 text-slate-400">
                              <HelpCircle className="w-3 h-3" />
                              Unchecked
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1">
                          {(p.smsEligible || p.lineType === "mobile") && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                              SMS
                            </span>
                          )}
                          {s.whatsapp && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-300 text-[10px] font-bold">
                              WA
                            </span>
                          )}
                          {s.instagram && (
                            <span className="px-1.5 py-0.5 rounded bg-pink-500/15 text-pink-300 text-[10px] font-bold">
                              IG
                            </span>
                          )}
                          {s.facebook && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 text-[10px] font-bold">
                              FB
                            </span>
                          )}
                          {s.tiktok && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-400/15 text-cyan-200 text-[10px] font-bold">
                              TT
                            </span>
                          )}
                          {s.linkedin && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                              IN
                            </span>
                          )}
                          {s.x && (
                            <span className="px-1.5 py-0.5 rounded bg-white/12 text-slate-200 text-[10px] font-bold">
                              X
                            </span>
                          )}
                          {s.youtube && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[10px] font-bold">
                              YT
                            </span>
                          )}
                          {p.email && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold">
                              MAIL
                            </span>
                          )}
                          {p.website && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 text-[10px] font-bold">
                              <Globe className="w-2.5 h-2.5" />
                              WEB
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="px-2.5 py-1 rounded-md bg-white/6 text-slate-200 text-[11px] font-semibold whitespace-nowrap">
                          {p.status}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5">
                            <StickyNote className="w-3 h-3 text-[#2DD4BF]" />
                            {notesCount}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5">
                            <Paperclip className="w-3 h-3 text-slate-400" />
                            {filesCount}
                          </span>
                        </div>
                      </td>

                      <td
                        className="py-3 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          {p.phone && (
                            <button
                              type="button"
                              onClick={() =>
                                launchPersonalPhoneCall({
                                  prospectId: p.id,
                                  phone: p.phone,
                                  prospectName: p.name,
                                  company: p.company,
                                })
                              }
                              title="Call via My Phone ($0 Twilio credits · No 10DLC needed)"
                              className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-[#0B0D10] font-extrabold text-[10px] cursor-pointer inline-flex items-center gap-1"
                            >
                              <Smartphone className="w-3 h-3" />
                              <span>My Phone</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDialerIndex(startIdx + idx);
                              router.push("/dialer");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#1A2027] hover:bg-[#232B35] border border-white/8 text-white font-semibold text-[11px] cursor-pointer"
                          >
                            Dial
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/blitz?leadId=${p.id}&channel=${
                                  p.smsEligible
                                    ? "sms"
                                    : s.instagram
                                      ? "instagram"
                                      : p.email
                                        ? "email"
                                        : "whatsapp"
                                }`
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/30 text-[#2DD4BF] font-bold text-[11px] cursor-pointer"
                          >
                            Blitz
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveLeadDrawerId(p.id)}
                            className="px-2 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-slate-200 text-[11px] cursor-pointer"
                          >
                            Card
                          </button>
                          <button
                            type="button"
                            onClick={() => requestSafeDelete([p.id])}
                            title="Delete lead (requires typing DELETE)"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PINNED BOTTOM PAGINATION BAR */}
        <ProspectsPaginationBar
          position="bottom"
          totalItems={filteredProspects.length}
          perPage={perPage}
          safePage={safePage}
          totalPages={totalPages}
          startIdx={startIdx}
          endIdx={endIdx}
          onPerPageChange={(nextSize) => {
            setPerPage(nextSize);
            setCurrentPage(1);
          }}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* =========================================================
          SLIDE-OVER DRAWER: 40,000-LEAD MASTER SCRAPE LIST & DAILY NOTES
          ========================================================= */}
      {scrapeDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-[#0E1217] border-l border-white/12 h-full flex flex-col shadow-2xl">
            {/* Drawer Header */}
            <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                  40,000-Lead Engine · {dailyTargetLeads.toLocaleString()}/Day
                  Reusable City Blueprint
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  AI Master Scrape Planner &amp; Daily Rep Scratchpad
                </h3>
                <p className="text-xs text-slate-400">
                  Run the standardized 8-query pack (1,350–1,750+ leads/city) or
                  AI Nucleus queries across 30 metros, plus save your daily
                  notes ({scrapePlanner.updatedAtLabel}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScrapeDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-[#0B0D10] border border-white/12 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* 1. 40,000-Lead Progress Meter */}
              <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-slate-400">
                      30-Day Account Vault Progress
                    </span>
                    <div className="text-sm font-extrabold text-white mt-0.5">
                      {allProspects.length.toLocaleString()} /{" "}
                      {(scrapePlanner.targetTotalLeads || 40000).toLocaleString()}{" "}
                      Total Leads{" "}
                      <span className="text-[#2DD4BF] font-mono text-xs">
                        ({prospects.length.toLocaleString()} in {activeCell.name}
                        )
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 font-mono text-xs font-bold text-[#2DD4BF]">
                    Target: {dailyTargetLeads.toLocaleString()} leads/day
                  </span>
                </div>

                <div className="h-2.5 w-full rounded-full bg-[#0B0D10] border border-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#2DD4BF] transition-all"
                    style={{ width: `${Math.max(2, progress40kPct)}%` }}
                  />
                </div>
              </div>

              {/* 2. Reusable 30-Metro Selector + Custom City/State Input */}
              <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">
                    1. Pick Active Metro / State (Days 1–7 Match Your Local
                    Caller IDs)
                  </span>
                  <span className="font-mono text-[10px] text-[#2DD4BF]">
                    {completedInActiveCityCount} of {activeScrapeRows.length}{" "}
                    scraped in {scrapePlanner.activeCity}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={
                      MASTER_30_METROS.some(
                        (m) => m.city === scrapePlanner.activeCity
                      )
                        ? scrapePlanner.activeCity
                        : "__custom__"
                    }
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") {
                        updateScrapePlanner({ activeCity: e.target.value });
                      }
                    }}
                    className="bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
                  >
                    {MASTER_30_METROS.map((m) => (
                      <option key={m.city} value={m.city}>
                        {m.label} · {m.tag}
                      </option>
                    ))}
                    <option value="__custom__">
                      Custom City / State (Type on right →)
                    </option>
                  </select>

                  <input
                    type="text"
                    value={scrapePlanner.activeCity}
                    onChange={(e) =>
                      updateScrapePlanner({ activeCity: e.target.value })
                    }
                    placeholder="Type any City, ST (e.g. Boca Raton, FL)"
                    className="bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              {/* 3. Query Pack Switcher + Checklist + 1-Click Maps & IG X-Ray Launchers */}
              <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">
                    2. Run Queries in Chrome Extractor (Set Target: 300 +
                    Enricher ON)
                  </span>
                  <div className="inline-flex items-center gap-1 bg-[#0B0D10] border border-white/10 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setScrapeMode("city_8pack")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold cursor-pointer ${
                        scrapeMode === "city_8pack"
                          ? "bg-[#2DD4BF] text-[#0B0D10]"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      1,350+ City 8-Pack
                    </button>
                    <button
                      type="button"
                      onClick={() => setScrapeMode("ai_nucleus")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold cursor-pointer ${
                        scrapeMode === "ai_nucleus"
                          ? "bg-[#2DD4BF] text-[#0B0D10]"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      AI Nucleus Match
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {activeScrapeRows.map((row) => {
                    const fullQuery =
                      `${row.keyword} ${scrapePlanner.activeCity}`.trim();
                    const checkKey = `${scrapePlanner.activeCity}::${row.keyword}`;
                    const isDone = (
                      scrapePlanner.completedQueryKeys || []
                    ).includes(checkKey);
                    const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(
                      fullQuery
                    )}`;
                    const igXrayUrl = `https://www.google.com/search?q=${encodeURIComponent(
                      `site:instagram.com "${row.keyword}" "${scrapePlanner.activeCity.split(",")[0]}"`
                    )}`;

                    return (
                      <div
                        key={checkKey}
                        className={`rounded-xl border px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 transition-colors ${
                          isDone
                            ? "bg-emerald-500/8 border-emerald-500/35"
                            : "bg-[#0B0D10] border-white/8"
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-48">
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() =>
                              toggleScrapeQueryCompleted(checkKey)
                            }
                            className="accent-[#2DD4BF] w-4 h-4 rounded cursor-pointer"
                          />
                          <div>
                            <div
                              className={`font-mono text-xs font-bold ${
                                isDone
                                  ? "line-through text-slate-400"
                                  : "text-white"
                              }`}
                            >
                              {fullQuery}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                              <span className="px-1.5 py-0.5 rounded bg-white/6 text-[#2DD4BF] font-mono font-bold">
                                {row.tier}
                              </span>
                              <span className="text-slate-400">
                                Est. {row.estYield} unique leads
                              </span>
                            </div>
                          </div>
                        </label>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(fullQuery);
                                setCopiedQueryKey(checkKey);
                                setTimeout(() => setCopiedQueryKey(null), 1500);
                              } catch {
                                // Ignore clipboard restrictions
                              }
                            }}
                            title="Copy search query"
                            className="p-1.5 rounded-lg bg-[#11151A] hover:bg-white/10 border border-white/10 text-slate-300 cursor-pointer"
                          >
                            {copiedQueryKey === checkKey ? (
                              <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-[11px] px-2.5 py-1.5"
                          >
                            <span>Maps</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>

                          <a
                            href={igXrayUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="0%-ban-risk Google X-Ray Instagram Search"
                            className="inline-flex items-center gap-1 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/35 text-pink-200 font-bold text-[10px] px-2 py-1.5"
                          >
                            <span>IG X-Ray</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>

                          {row.tier === "Custom Query" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveCustomScrapeQuery(row.keyword)
                              }
                              className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                              title="Remove custom keyword"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add Custom Niche Keyword */}
                <form
                  onSubmit={handleAddCustomScrapeQuery}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={customQueryInput}
                    onChange={(e) => setCustomQueryInput(e.target.value)}
                    placeholder="Add custom keyword (e.g. commercial insurance agency, custom pool builder)..."
                    className="flex-1 bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                  <button
                    type="submit"
                    disabled={!customQueryInput.trim()}
                    className="rounded-xl bg-white hover:bg-slate-100 disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-3.5 py-2 cursor-pointer"
                  >
                    + Add Keyword
                  </button>
                </form>
              </div>

              {/* 4. Persistent Daily Rep Scratchpad & Notes */}
              <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <StickyNote className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Daily Outreach Scratchpad &amp; Sprint Notes</span>
                  </span>
                  <span className="font-mono text-[10px] text-emerald-300">
                    ✓ Auto-saves per account ({scrapePlanner.updatedAtLabel})
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={scrapePlanner.dailyNotes}
                  onChange={(e) =>
                    updateScrapePlanner({ dailyNotes: e.target.value })
                  }
                  placeholder="Write your daily scrape targets, callback reminders, warm Founding 25 prospects, or pitch tweaks here..."
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-xl p-3 text-xs text-slate-200 leading-relaxed outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 0: DUPLICATE INSPECTOR PREVIEW MODAL
          ========================================================= */}
      {dupePreviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#11151A] border border-amber-400/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Pre-Verification Duplicate Guard
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {duplicateScanPreview.duplicateCount.toLocaleString()}{" "}
                  Duplicate Row(s) Across {duplicateScanPreview.affectedGroups}{" "}
                  Business(es)
                </h3>
                <p className="text-slate-400 mt-0.5">
                  Cleaning merges any extra emails, IG/FB/TikTok handles &amp;
                  notes onto the primary Lead Card before removing duplicates—saving{" "}
                  <strong className="text-[#2DD4BF]">
                    ${duplicateScanPreview.estimatedVerifySavingsUsd.toFixed(3)}
                  </strong>{" "}
                  in carrier lookups.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDupePreviewModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {duplicateScanPreview.sampleDuplicates.map((item, i) => (
                <div
                  key={`${item.company}-${i}`}
                  className="rounded-xl bg-[#0B0D10] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-white">{item.company}</div>
                    <div className="text-[11px] text-slate-400">
                      {item.reason}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 font-mono text-[10px] font-bold text-amber-200">
                    {item.copies} copies
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDupePreviewModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#1A2027] hover:bg-[#232B35] text-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  scanAndCleanDuplicates({ listName: listFilter });
                  setDupePreviewModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B0D10] font-extrabold cursor-pointer"
              >
                Smart-Merge &amp; Remove {duplicateScanPreview.duplicateCount}{" "}
                Duplicates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 1: 2-STEP IMPORT & INTERACTIVE COLUMN MAPPER
          ========================================================= */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#11151A] border border-white/12 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                    Step{" "}
                    {importStep === "source"
                      ? "1 of 2 · Upload or Paste"
                      : "2 of 2 · Map Columns, Dedupe & Auto-Segment"}
                  </span>
                  {uploadedFileName && (
                    <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 font-mono text-[10px] text-[#2DD4BF]">
                      File: {uploadedFileName}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  Import, Auto-Dedupe &amp; Segment Social Lists (
                  {activeCell.name})
                </h3>
                <p className="text-xs text-slate-400">
                  Automatically prevents duplicate list inflation, splits
                  multi-URL <code className="text-[#2DD4BF]">socials</code>{" "}
                  columns, and pins a persistent receipt summary on completion.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelAndCloseImport}
                title="Cancel and discard import"
                className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-3 bg-[#0E1618] border-b border-[#2DD4BF]/20 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2 text-slate-200">
                <FileSpreadsheet className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                <span>
                  Want to prep &amp; map your columns ahead of time? Use the
                  official{" "}
                  <strong className="text-white">
                    Voicel Google Sheets Sample Template
                  </strong>
                  :
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={VOICEL_SAMPLE_GOOGLE_SHEET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 px-2.5 py-1 font-bold text-[#2DD4BF]"
                >
                  <span>View Google Sheet</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={VOICEL_SAMPLE_GOOGLE_SHEET_COPY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/12 px-2.5 py-1 font-semibold text-white"
                >
                  <span>Make a Copy</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsvFile}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/12 px-2.5 py-1 font-semibold text-slate-200 cursor-pointer"
                >
                  <Download className="w-3 h-3 text-[#2DD4BF]" />
                  <span>Sample .CSV</span>
                </button>
              </div>
            </div>

            <input
              ref={csvFileRef}
              type="file"
              accept=".csv,text/csv,.txt"
              onChange={handleCsvFileUpload}
              className="hidden"
            />

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Auto-Dedupe Guard + Optional Batch Note Bar (Visible in Both Steps) */}
              <div className="rounded-xl bg-[#0B0D10] border border-[#2DD4BF]/30 p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={importAutoDedupe}
                    onChange={(e) => setImportAutoDedupe(e.target.checked)}
                    className="accent-[#2DD4BF] w-4 h-4 rounded cursor-pointer"
                  />
                  <div>
                    <div className="font-bold text-white">
                      Auto-Remove &amp; Smart-Merge Duplicates on Import
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Checks phone, email &amp; domain so lists never inflate.
                    </div>
                  </div>
                </label>

                <div>
                  <input
                    type="text"
                    value={importBatchNote}
                    onChange={(e) => setImportBatchNote(e.target.value)}
                    placeholder="Optional batch note (e.g. Vegas Agencies · 20–250 reviews)..."
                    className="w-full bg-[#11151A] border border-white/12 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              {importStep === "source" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">
                        Master List Name (Channel sub-lists auto-generate from
                        this)
                      </label>
                      <input
                        type="text"
                        value={importListName}
                        onChange={(e) => setImportListName(e.target.value)}
                        placeholder="e.g. Las Vegas Marketing Agencies"
                        className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                      />
                    </div>

                    <div className="flex items-end gap-2">
                      <button
                        type="button"
                        onClick={() => csvFileRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs py-2.5 px-3.5 rounded-xl cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadedFileName
                            ? "Choose a Different .CSV File"
                            : "Upload .CSV File from Computer"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLoadSampleCsvIntoModal}
                        className="bg-[#1A2027] hover:bg-[#232B35] border border-white/10 text-slate-200 font-semibold text-xs py-2.5 px-3 rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        Load Sample
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs text-slate-400">
                        CSV Data Buffer (
                        {csvPreview.totalRows.toLocaleString()} row(s) &amp;{" "}
                        {csvPreview.headers.length} column(s) detected)
                      </label>
                      {csvBuffer && (
                        <button
                          type="button"
                          onClick={handleClearOrRestartImport}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Clear / Start Over</span>
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={8}
                      value={csvBuffer}
                      onChange={(e) => setCsvBuffer(e.target.value)}
                      placeholder="Upload a .CSV file above or paste rows directly from Google Sheets / Excel..."
                      className="w-full bg-[#0B0D10] border border-white/12 rounded-xl p-3 font-mono text-[11px] text-slate-200 outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-white/10 bg-[#0B0D10] p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-56">
                      <div>
                        <div className="font-mono text-[10px] uppercase text-[#2DD4BF]">
                          Target Master List
                        </div>
                        <input
                          type="text"
                          value={importListName}
                          onChange={(e) => setImportListName(e.target.value)}
                          className="mt-0.5 bg-[#11151A] border border-white/12 rounded-lg px-2.5 py-1 text-xs font-bold text-white outline-none focus:border-[#2DD4BF] w-64"
                        />
                      </div>
                      <div className="text-xs text-slate-400">
                        <strong className="text-white">
                          {csvPreview.totalRows.toLocaleString()}
                        </strong>{" "}
                        rows staged ·{" "}
                        <strong className="text-[#2DD4BF]">
                          {csvPreview.headers.length}
                        </strong>{" "}
                        sheet columns
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => csvFileRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1A2027] hover:bg-[#232B35] border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Upload className="w-3 h-3 text-[#2DD4BF]" />
                        <span>Wrong CSV? Choose Different File</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleResetAutoMapping}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1A2027] hover:bg-[#232B35] border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-[#2DD4BF] cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Reset Auto-Mapping</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleClearOrRestartImport}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/30 px-2.5 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Clear &amp; Start Over</span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 overflow-hidden">
                    <div className="grid grid-cols-12 bg-[#0E1217] border-b border-white/10 px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      <div className="col-span-4">Voicel Lead Card Field</div>
                      <div className="col-span-4">
                        Your CSV / Google Sheet Column
                      </div>
                      <div className="col-span-4">Sample Row Preview</div>
                    </div>

                    <div className="divide-y divide-white/6 bg-[#0B0D10]">
                      {MAPPABLE_FIELDS.map((field) => {
                        const selectedHeader = columnMapping[field.key] || "";
                        const isMapped = Boolean(selectedHeader);
                        return (
                          <div
                            key={field.key}
                            className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 px-4 py-2.5 text-xs"
                          >
                            <div className="sm:col-span-4">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-white">
                                  {field.label}
                                </span>
                                {field.badge && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] font-mono text-[9px] font-bold uppercase">
                                    {field.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-500">
                                {field.hint}
                              </p>
                            </div>

                            <div className="sm:col-span-4">
                              <select
                                value={selectedHeader}
                                onChange={(e) =>
                                  setColumnMapping((prev) => ({
                                    ...prev,
                                    [field.key]: e.target.value,
                                  }))
                                }
                                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none cursor-pointer ${
                                  isMapped
                                    ? "bg-[#11151A] border-[#2DD4BF]/45 text-white font-semibold"
                                    : "bg-[#11151A] border-white/10 text-slate-400"
                                }`}
                              >
                                <option value="">
                                  — Skip / Do Not Import —
                                </option>
                                {csvPreview.headers.map((h) => (
                                  <option key={h} value={h}>
                                    Column: {h}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-4 font-mono text-[11px] truncate pl-1">
                              {isMapped ? (
                                <span className="inline-flex items-center gap-1 text-emerald-300 truncate max-w-full">
                                  <CheckCircle2 className="w-3 h-3 shrink-0 text-[#2DD4BF]" />
                                  <span className="truncate">
                                    {getSampleValuesForHeader(selectedHeader)}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-slate-600">
                                  — Not mapped —
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-[#0E1217] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelAndCloseImport}
                  className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#11151A] hover:bg-white/8 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel &amp; Discard
                </button>

                {importStep === "map" && (
                  <button
                    type="button"
                    onClick={() => setImportStep("source")}
                    className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#11151A] hover:bg-white/8 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    ← Back to CSV Buffer
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {importStep === "source" ? (
                  <button
                    type="button"
                    disabled={csvPreview.totalRows === 0}
                    onClick={proceedToColumnMapping}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-5 py-2.5 cursor-pointer"
                  >
                    <Columns className="w-3.5 h-3.5" />
                    <span>
                      Next: Map Columns (
                      {csvPreview.totalRows.toLocaleString()} Rows) →
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCommitMappedImport}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-5 py-2.5 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>
                      Import &amp; Auto-Dedupe{" "}
                      {csvPreview.totalRows.toLocaleString()} Rows
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: ALL-CAPS "DELETE" CONFIRMATION SAFETY GUARD
          ========================================================= */}
      {pendingDeleteIds && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleConfirmPermanentDelete(e)}
            className="bg-[#11151A] border border-rose-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Confirm Permanent Deletion
                  </h3>
                  <p className="text-xs text-slate-400">
                    You are about to permanently delete{" "}
                    <strong className="text-rose-300 font-mono">
                      {pendingDeleteIds.length.toLocaleString()} prospect
                      {pendingDeleteIds.length === 1 ? "" : "s"}
                    </strong>{" "}
                    from {activeCell.name}.
                  </p>
                </div>
              </div>
              {!isDeletingBulk && (
                <button
                  type="button"
                  onClick={() => {
                    setPendingDeleteIds(null);
                    setDeleteConfirmInput("");
                  }}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {!isDeletingBulk &&
              pendingDeleteIds.length < prospects.length &&
              prospects.length > 1 && (
                <div className="rounded-xl border border-white/8 bg-[#0B0D10] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-300">
                  <span>
                    Want to wipe the entire Cell vault (
                    {prospects.length.toLocaleString()} leads)?
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDeleteIds(prospects.map((p) => p.id))
                    }
                    className="font-bold text-rose-300 hover:underline shrink-0 cursor-pointer"
                  >
                    Select All {prospects.length.toLocaleString()} →
                  </button>
                </div>
              )}

            <div className="rounded-xl bg-[#0B0D10] border border-white/10 p-3.5 space-y-2 text-xs">
              <label className="block text-slate-300">
                Type{" "}
                <code className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 font-mono font-extrabold text-rose-300">
                  DELETE
                </code>{" "}
                in <strong>ALL CAPS</strong> below to unlock deletion:
              </label>
              <input
                type="text"
                autoFocus
                disabled={isDeletingBulk}
                value={deleteConfirmInput}
                onChange={(e) => setDeleteConfirmInput(e.target.value)}
                placeholder="Type DELETE in all caps"
                className="w-full rounded-lg bg-[#11151A] border border-white/15 px-3 py-2 font-mono text-sm font-bold text-white outline-none focus:border-rose-400 disabled:opacity-50"
              />
              {deleteConfirmInput.length > 0 &&
                deleteConfirmInput !== "DELETE" && (
                  <p className="text-[11px] text-amber-300">
                    Must match uppercase <strong>DELETE</strong> exactly.
                  </p>
                )}
            </div>

            {bulkDeleteProgress && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                  <span>Deleting in safe 250-lead batches...</span>
                  <span>
                    {bulkDeleteProgress.done.toLocaleString()} /{" "}
                    {bulkDeleteProgress.total.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#0B0D10] overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-rose-500 transition-all duration-150"
                    style={{
                      width: `${Math.round(
                        (bulkDeleteProgress.done /
                          Math.max(1, bulkDeleteProgress.total)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isDeletingBulk}
                onClick={() => {
                  setPendingDeleteIds(null);
                  setDeleteConfirmInput("");
                }}
                className="px-4 py-2 rounded-xl bg-[#1A2027] hover:bg-[#232B35] disabled:opacity-40 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleteConfirmInput !== "DELETE" || isDeletingBulk}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-extrabold text-white cursor-pointer transition-opacity"
              >
                {isDeletingBulk ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      Permanently Delete (
                      {pendingDeleteIds.length.toLocaleString()})
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          MODAL 3: ADD SINGLE MULTI-CHANNEL LEAD
          ========================================================= */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSingleLead}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Add Multi-Channel Lead · {activeCell.name}
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Elena Rostova"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  required
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">
                  Business / Company
                </label>
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Silver State Roofing"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="(702) 555-0192"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="elena@company.com"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Website</label>
                <input
                  type="text"
                  value={newWebsite}
                  onChange={(e) => setNewWebsite(e.target.value)}
                  placeholder="silverstateroofing.com"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={newHours}
                  onChange={(e) => setNewHours(e.target.value)}
                  placeholder="Mon–Fri: 8:00 AM – 6:00 PM"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 flex items-center gap-1 mb-1">
                  <AtSign className="w-3 h-3 text-pink-400" /> Instagram
                </label>
                <input
                  type="text"
                  value={newIg}
                  onChange={(e) => setNewIg(e.target.value)}
                  placeholder="@handle"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 flex items-center gap-1 mb-1">
                  <MessageSquare className="w-3 h-3 text-blue-400" /> Facebook
                </label>
                <input
                  type="text"
                  value={newFb}
                  onChange={(e) => setNewFb(e.target.value)}
                  placeholder="fb.com/page"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">
                  TikTok Handle
                </label>
                <input
                  type="text"
                  value={newTt}
                  onChange={(e) => setNewTt(e.target.value)}
                  placeholder="@creator"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 flex items-center gap-1 mb-1">
                  <Mail className="w-3 h-3 text-[#2DD4BF]" /> List Name
                </label>
                <input
                  type="text"
                  value={newList}
                  onChange={(e) => setNewList(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-4 py-2 rounded-xl cursor-pointer"
              >
                Save &amp; Open Card
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}