"use client";

import React, {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  Layers,
  PhoneOff,
  Square,
  ArrowUp,
  ArrowDown,
  Pin,
} from "lucide-react";
import {
  useVoicel,
  hasRealBusinessWebsite,
  NO_WEBSITE_PITCH_LIST_NAME,
  type CustomScrapeList,
  type RepVaultNote,
  type CsvMappingPreview,
} from "@/context/VoicelContext";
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
  | "unverified_only"
  | "no_website"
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

type VerifyPreset = "50" | "100" | "250" | "500" | "all" | "custom";

interface IndexedProspectEntry {
  lead: Prospect;
  hasPhone10: boolean;
  hasRealSite: boolean;
  isUnverifiedWithPhone: boolean;
  isSmsReady: boolean;
  isCallOnly: boolean;
  hasIg: boolean;
  hasFb: boolean;
  hasTt: boolean;
  hasWa: boolean;
  hasEmail: boolean;
  hasLi: boolean;
  hasX: boolean;
  hasYt: boolean;
  channelListSet: Set<string>;
  searchHaystack: string;
}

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

const FALLBACK_CITY_8PACK_LIST: CustomScrapeList = {
  id: "list-city-8pack",
  name: "1,350+ Master City 8-Pack",
  queries: [
    "marketing agency",
    "advertising agency",
    "web design agency",
    "roofing contractor",
    "medical spa",
    "kitchen remodeler",
    "hvac contractor",
    "cosmetic dentist",
  ],
  updatedAtLabel: "Default",
};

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
    hint: "Empty or social-only links auto-route into 'No Website · Pitch List'",
    badge: "Web / No-Web",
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

const EMPTY_CSV_PREVIEW: CsvMappingPreview = {
  headers: [],
  sampleRows: [],
  totalRows: 0,
  suggestedMapping: EMPTY_MAPPING,
};

function hasValid10DigitPhone(rawPhone?: string | null): boolean {
  if (!rawPhone) return false;
  let digitCount = 0;
  for (let i = 0; i < rawPhone.length; i++) {
    const code = rawPhone.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      digitCount++;
      if (digitCount >= 10) return true;
    }
  }
  return false;
}

function inferTierLabel(keyword: string): string {
  const lower = keyword.toLowerCase();
  if (
    lower.includes("agency") ||
    lower.includes("marketing") ||
    lower.includes("advertising") ||
    lower.includes("seo") ||
    lower.includes("web design")
  ) {
    return "$4k Agency";
  }
  return "$1.5k Operator";
}

function matchesIndexedSegment(
  item: IndexedProspectEntry,
  seg: ChannelSegment
): boolean {
  switch (seg) {
    case "all":
      return true;
    case "unverified_only":
      return item.isUnverifiedWithPhone;
    case "no_website":
      return !item.hasRealSite;
    case "sms_ready":
      return item.isSmsReady;
    case "call_only":
      return item.isCallOnly;
    case "instagram":
      return item.hasIg;
    case "facebook":
      return item.hasFb;
    case "tiktok":
      return item.hasTt;
    case "whatsapp":
      return item.hasWa;
    case "email":
      return item.hasEmail;
    case "linkedin":
      return item.hasLi;
    case "x":
      return item.hasX;
    case "youtube":
      return item.hasYt;
    case "website":
      return item.hasRealSite;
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
  const ctx = useVoicel();

  const {
    activeCell,
    activeNucleus,
    prospects,
    allProspects,
    availableLists,
    noWebsiteCount,
    autoDeleteNoPhoneOnImport,
    setAutoDeleteNoPhoneOnImport,
    purgeNoPhoneLeads,
    mergeAndRenameLists,
    sweepAndTagNoWebsiteLeads,
    addProspect,
    deleteProspects,
    previewCsvForMapping,
    importMappedCsv,
    verifyProspectsBatch,
    isVerifyingBatch,
    batchVerifyProgress,
    cancelBatchVerification,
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
  } = ctx;

  const scrapeLists: CustomScrapeList[] =
    ctx.scrapeLists && ctx.scrapeLists.length > 0
      ? ctx.scrapeLists
      : [FALLBACK_CITY_8PACK_LIST];
  const activeScrapeList: CustomScrapeList =
    ctx.activeScrapeList || scrapeLists[0] || FALLBACK_CITY_8PACK_LIST;
  const noteVault: RepVaultNote[] = useMemo(
    () => ctx.noteVault || [],
    [ctx.noteVault]
  );

  // Filter & Table state
  const [statusTab, setStatusTab] = useState<"All" | ProspectStatus>("All");
  const [segment, setSegment] = useState<ChannelSegment>("all");
  const [listFilter, setListFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Unlimited Chunked Batch Verification controls
  const [verifyPreset, setVerifyPreset] = useState<VerifyPreset>("50");
  const [customVerifyCount, setCustomVerifyCount] = useState<string>("150");

  // Safe 2-click Purge No-Phone guard
  const [armedPurgeNoPhone, setArmedPurgeNoPhone] = useState(false);

  // Merge, Consolidate & Rename Lists Modal state
  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const [selectedMergeLists, setSelectedMergeLists] = useState<string[]>([]);
  const [mergeTargetName, setMergeTargetName] = useState<string>("");
  const [dedupeAfterMerge, setDedupeAfterMerge] = useState<boolean>(true);

  // Pagination state (25, 50, 100)
  const [perPage, setPerPage] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Sticky Receipt inline batch note draft
  const [receiptNoteDraft, setReceiptNoteDraft] = useState("");

  // Duplicate Preview Inspector Modal
  const [dupePreviewModalOpen, setDupePreviewModalOpen] = useState(false);

  // Master 40k Scrape Planner, Custom Ordered Lists & Multi-Note Vault Drawer
  const [scrapeDrawerOpen, setScrapeDrawerOpen] = useState(false);
  const [scrapeMode, setScrapeMode] = useState<"saved_list" | "ai_nucleus">(
    "saved_list"
  );
  const [customQueryInput, setCustomQueryInput] = useState("");
  const [copiedQueryKey, setCopiedQueryKey] = useState<string | null>(null);
  const [creatingScrapeList, setCreatingScrapeList] = useState(false);
  const [newScrapeListName, setNewScrapeListName] = useState("");
  const [newScrapeListQueries, setNewScrapeListQueries] = useState("");

  // Multi-Note Vault Editor state
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [noteTitleDraft, setNoteTitleDraft] = useState("");
  const [noteBodyDraft, setNoteBodyDraft] = useState("");
  const [notePinnedDraft, setNotePinnedDraft] = useState(false);
  const [noteEditorOpen, setNoteEditorOpen] = useState(false);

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

  // Auto-select list when arriving via ?list=... deep link
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const requestedList = params.get("list")?.trim() || "";
    if (!requestedList) return;

    queueMicrotask(() => {
      if (!cancelled) {
        setListFilter(requestedList);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-disarm 2-click No-Phone purge button after 4.5s
  useEffect(() => {
    if (!armedPurgeNoPhone) return;
    const t = window.setTimeout(() => setArmedPurgeNoPhone(false), 4500);
    return () => window.clearTimeout(t);
  }, [armedPurgeNoPhone]);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  // Lazy CSV parsing: only parse CSV text when the Import Modal is actually open
  const csvPreview = useMemo(
    () =>
      importModalOpen ? previewCsvForMapping(csvBuffer) : EMPTY_CSV_PREVIEW,
    [importModalOpen, csvBuffer, previewCsvForMapping]
  );

  // ========================================================================
  // SINGLE-PASS PRE-INDEXED PROSPECTS (Eliminates 14x regexes & search rebuilds)
  // ========================================================================
  const { indexedProspects, masterListLeadCounts, indexedById } =
    useMemo(() => {
      const entries: IndexedProspectEntry[] = new Array(prospects.length);
      const listCounts = new Map<string, number>();
      const byId = new Map<string, IndexedProspectEntry>();

      for (let i = 0; i < prospects.length; i++) {
        const p = prospects[i];
        const s = p.socials || {};
        const ln = (p.listName || "").trim();
        if (ln) {
          listCounts.set(ln, (listCounts.get(ln) || 0) + 1);
        }

        const hasPhone10 = hasValid10DigitPhone(p.phone);
        const hasRealSite = hasRealBusinessWebsite(p.website);
        const isUnverifiedWithPhone =
          hasPhone10 &&
          (p.lineType === "unverified" || !p.lineType) &&
          !p.validatedAt;

        const searchHaystack = `${p.name || ""} ${p.company || ""} ${p.phone || ""} ${p.email || ""} ${p.website || ""} ${p.address || ""} ${p.listName || ""} ${p.carrier || ""} ${p.notes || ""} ${s.instagram || ""} ${s.facebook || ""} ${s.tiktok || ""} ${s.whatsapp || ""} ${s.linkedin || ""} ${s.x || ""} ${s.youtube || ""} ${(p.tags || []).join(" ")}`.toLowerCase();

        const entry: IndexedProspectEntry = {
          lead: p,
          hasPhone10,
          hasRealSite,
          isUnverifiedWithPhone,
          isSmsReady: Boolean(p.smsEligible || p.lineType === "mobile"),
          isCallOnly: p.lineType === "landline" || p.lineType === "voip",
          hasIg: Boolean(s.instagram?.trim()),
          hasFb: Boolean(s.facebook?.trim()),
          hasTt: Boolean(s.tiktok?.trim()),
          hasWa: Boolean(s.whatsapp?.trim()),
          hasEmail: Boolean(p.email?.trim()),
          hasLi: Boolean(s.linkedin?.trim()),
          hasX: Boolean(s.x?.trim()),
          hasYt: Boolean(s.youtube?.trim()),
          channelListSet: new Set(p.channelLists || []),
          searchHaystack,
        };

        entries[i] = entry;
        byId.set(p.id, entry);
      }

      return {
        indexedProspects: entries,
        masterListLeadCounts: listCounts,
        indexedById: byId,
      };
    }, [prospects]);

  const listScopedEntries = useMemo(() => {
    if (listFilter === "All") return indexedProspects;
    return indexedProspects.filter(
      (entry) =>
        entry.lead.listName === listFilter ||
        entry.channelListSet.has(listFilter)
    );
  }, [indexedProspects, listFilter]);

  const { segmentCounts, noPhoneInScopeCount } = useMemo(() => {
    const counts: Record<ChannelSegment, number> = {
      all: listScopedEntries.length,
      unverified_only: 0,
      no_website: 0,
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
    let noPhone = 0;

    for (let i = 0; i < listScopedEntries.length; i++) {
      const e = listScopedEntries[i];
      if (!e.hasPhone10) noPhone++;
      if (e.isUnverifiedWithPhone) counts.unverified_only++;
      if (!e.hasRealSite) counts.no_website++;
      else counts.website++;
      if (e.isSmsReady) counts.sms_ready++;
      if (e.isCallOnly) counts.call_only++;
      if (e.hasIg) counts.instagram++;
      if (e.hasFb) counts.facebook++;
      if (e.hasTt) counts.tiktok++;
      if (e.hasWa) counts.whatsapp++;
      if (e.hasEmail) counts.email++;
      if (e.hasLi) counts.linkedin++;
      if (e.hasX) counts.x++;
      if (e.hasYt) counts.youtube++;
    }

    return { segmentCounts: counts, noPhoneInScopeCount: noPhone };
  }, [listScopedEntries]);

  const unverifiedCount = segmentCounts.unverified_only;

  const resolvedVerifyTargetCount = useMemo(() => {
    if (unverifiedCount === 0) return 0;
    if (verifyPreset === "all") return unverifiedCount;
    if (verifyPreset === "custom") {
      const parsed = parseInt(customVerifyCount, 10);
      if (Number.isNaN(parsed) || parsed <= 0) {
        return Math.min(50, unverifiedCount);
      }
      return Math.min(parsed, unverifiedCount);
    }
    return Math.min(parseInt(verifyPreset, 10), unverifiedCount);
  }, [customVerifyCount, unverifiedCount, verifyPreset]);

  const filteredEntries = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (statusTab === "All" && segment === "all" && !q) {
      return listScopedEntries;
    }
    return listScopedEntries.filter((entry) => {
      if (statusTab !== "All" && entry.lead.status !== statusTab) return false;
      if (!matchesIndexedSegment(entry, segment)) return false;
      if (q && !entry.searchHaystack.includes(q)) return false;
      return true;
    });
  }, [listScopedEntries, statusTab, segment, deferredSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / perPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * perPage;
  const endIdx = Math.min(startIdx + perPage, filteredEntries.length);
  const paginatedEntries = useMemo(
    () => filteredEntries.slice(startIdx, endIdx),
    [filteredEntries, startIdx, endIdx]
  );

  const nucleusMatchedQueries = useMemo(() => {
    const hay =
      `${activeNucleus.niche} ${activeNucleus.icpSummary} ${activeNucleus.coreOffer}`.toLowerCase();
    if (
      hay.includes("agency") ||
      hay.includes("agencies") ||
      hay.includes("client cell")
    ) {
      return [
        "digital marketing agency",
        "advertising agency",
        "web design agency",
        "seo agency",
        "social media marketing agency",
        "public relations firm",
      ];
    }
    if (
      hay.includes("spa") ||
      hay.includes("dental") ||
      hay.includes("dentist") ||
      hay.includes("patient")
    ) {
      return [
        "medical spa",
        "cosmetic dentist",
        "dental implants",
        "laser skin clinic",
        "plastic surgery clinic",
        "orthodontist",
      ];
    }
    return [
      "roofing contractor",
      "kitchen remodeler",
      "hvac contractor",
      "water damage restoration",
      "solar energy contractor",
      "swimming pool contractor",
    ];
  }, [activeNucleus]);

  const activeScrapeRows = useMemo(() => {
    const rawKeywords =
      scrapeMode === "saved_list"
        ? activeScrapeList.queries
        : nucleusMatchedQueries;
    return rawKeywords.map((kw, index) => ({
      keyword: kw,
      orderNum: index + 1,
      tier: inferTierLabel(kw),
      estYield: "160–280",
    }));
  }, [activeScrapeList.queries, nucleusMatchedQueries, scrapeMode]);

  const completedInActiveCityCount = useMemo(() => {
    const prefix = `${scrapePlanner.activeCity}::`;
    const activeSet = new Set(
      activeScrapeRows.map((r) => `${prefix}${r.keyword}`)
    );
    return (scrapePlanner.completedQueryKeys || []).filter((k) =>
      activeSet.has(k)
    ).length;
  }, [
    activeScrapeRows,
    scrapePlanner.activeCity,
    scrapePlanner.completedQueryKeys,
  ]);

  const sortedVaultNotes = useMemo(
    () =>
      [...noteVault].sort(
        (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
      ),
    [noteVault]
  );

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
    paginatedEntries.length > 0 &&
    paginatedEntries.every((e) => selectedIdSet.has(e.lead.id));

  const allFilteredSelected =
    filteredEntries.length > 0 &&
    selectedIds.length >= filteredEntries.length &&
    filteredEntries.every((e) => selectedIdSet.has(e.lead.id));

  const toggleSelectPage = () => {
    const pageIds = paginatedEntries.map((e) => e.lead.id);
    if (allPageSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredEntries.map((e) => e.lead.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
      showToast("Cleared selection");
    } else {
      const allIds = filteredEntries.map((e) => e.lead.id);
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
  // MERGE, RENAME & CONSOLIDATE LISTS WORKFLOW
  // =========================================================
  const openMergeListsModal = () => {
    const preselected =
      listFilter !== "All" && availableLists.masterLists.includes(listFilter)
        ? [listFilter]
        : availableLists.masterLists.length > 0
          ? [...availableLists.masterLists]
          : [];
    setSelectedMergeLists(preselected);
    setMergeTargetName(
      preselected.length === 1
        ? preselected[0]
        : `${activeCell.name} · Master List`
    );
    setDedupeAfterMerge(true);
    setMergeModalOpen(true);
  };

  const toggleMergeSourceList = (ln: string) => {
    setSelectedMergeLists((prev) =>
      prev.includes(ln) ? prev.filter((item) => item !== ln) : [...prev, ln]
    );
  };

  const selectedMergeLeadsTotal = useMemo(
    () =>
      selectedMergeLists.reduce(
        (sum, ln) => sum + (masterListLeadCounts.get(ln) || 0),
        0
      ),
    [masterListLeadCounts, selectedMergeLists]
  );

  const handleCommitMergeLists = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTarget = mergeTargetName.trim();
    if (!cleanTarget || selectedMergeLists.length === 0) return;

    const res = mergeAndRenameLists({
      sourceLists: selectedMergeLists,
      targetListName: cleanTarget,
    });

    if (res.updatedCount > 0) {
      if (dedupeAfterMerge) {
        scanAndCleanDuplicates({ listName: cleanTarget });
      }
      setListFilter(cleanTarget);
      setCurrentPage(1);
      setMergeModalOpen(false);
    }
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
    const livePreview = previewCsvForMapping(csvBuffer);
    if (!csvBuffer.trim() || livePreview.headers.length === 0) {
      showToast("Upload a .CSV file or paste CSV rows first");
      return;
    }
    setColumnMapping(livePreview.suggestedMapping);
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
      skipNoPhone: autoDeleteNoPhoneOnImport,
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
  // SINGLE LEAD ADD, CSV EXPORT, ORDERED SCRAPE LISTS & MULTI-NOTE VAULT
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
      "title,name,phone,lineType,carrier,email,website,has_website,address,rating,opening_hours,instagram,facebook,tiktok,whatsapp,linkedin,x_twitter,youtube,listName,status,notes";
    const rows = filteredEntries.map(({ lead: p, hasRealSite }) =>
      [
        p.company,
        p.name,
        p.phone,
        p.lineType,
        p.carrier,
        p.email,
        p.website,
        hasRealSite ? "Yes" : "No Website",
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
      unverified_only: "sms",
      no_website: "sms",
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
    const effectiveList =
      segment === "no_website" && listFilter === "All"
        ? NO_WEBSITE_PITCH_LIST_NAME
        : listFilter;

    if (effectiveList !== "All") {
      setSelectedListFilter(effectiveList);
    }
    router.push(
      `/blitz?channel=${chosenChannel}${
        effectiveList !== "All"
          ? `&list=${encodeURIComponent(effectiveList)}`
          : ""
      }`
    );
  };

  const handleLaunchDialer = () => {
    const effectiveList =
      segment === "no_website" && listFilter === "All"
        ? NO_WEBSITE_PITCH_LIST_NAME
        : listFilter;
    if (effectiveList !== "All") setSelectedListFilter(effectiveList);
    setActiveDialerIndex(0);
    router.push("/dialer");
  };

  const handleAddQueryToActiveScrapeList = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customQueryInput.trim();
    if (!clean) return;

    if (typeof ctx.saveCustomScrapeList === "function") {
      ctx.saveCustomScrapeList({
        id: activeScrapeList.id,
        name: activeScrapeList.name,
        queries: [...activeScrapeList.queries, clean],
      });
    } else if (!(scrapePlanner.customQueries || []).includes(clean)) {
      updateScrapePlanner({
        customQueries: [...(scrapePlanner.customQueries || []), clean],
      });
    }
    setCustomQueryInput("");
  };

  const handleRemoveQueryFromActiveScrapeList = (kw: string) => {
    if (typeof ctx.saveCustomScrapeList === "function") {
      const next = activeScrapeList.queries.filter((q) => q !== kw);
      if (next.length === 0) {
        showToast("Keep at least 1 query in a scrape list");
        return;
      }
      ctx.saveCustomScrapeList({
        id: activeScrapeList.id,
        name: activeScrapeList.name,
        queries: next,
      });
    } else {
      updateScrapePlanner({
        customQueries: (scrapePlanner.customQueries || []).filter(
          (q) => q !== kw
        ),
      });
    }
  };

  const handleCreateNamedScrapeList = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof ctx.saveCustomScrapeList !== "function") return;
    const cleanName = newScrapeListName.trim();
    if (!cleanName) return;
    const queries = newScrapeListQueries
      .split(/\r?\n|,/)
      .map((q) => q.trim())
      .filter(Boolean);
    ctx.saveCustomScrapeList({
      name: cleanName,
      queries: queries.length > 0 ? queries : ["marketing agency"],
    });
    setNewScrapeListName("");
    setNewScrapeListQueries("");
    setCreatingScrapeList(false);
    setScrapeMode("saved_list");
  };

  const handleDispatchOrderedListToExtractor = () => {
    if (typeof window === "undefined") return;
    const orderedQueries = activeScrapeRows.map((r) => r.keyword);
    if (orderedQueries.length === 0) return;
    window.postMessage(
      {
        source: "voicel-chloe-auto-scrape",
        missionId: `drawer-${Date.now()}`,
        workspaceId: activeCell.id,
        targetWorkspaceId: activeCell.id,
        targetWorkspaceName: activeCell.name,
        city: scrapePlanner.activeCity,
        queries: orderedQueries,
        targetMax: 200,
        maxLeadsPerQuery: 200,
        autoDedupe: true,
        runDedupeAfter: true,
        autoVerify: false,
        verifyLimit: 0,
        verifyPhoneCap: 0,
      },
      "*"
    );
    showToast(
      `Dispatched ${orderedQueries.length} ordered queries (${scrapePlanner.activeCity}) to Chrome Extractor`
    );
  };

  const openNewVaultNoteEditor = () => {
    setActiveNoteId(null);
    setNoteTitleDraft("");
    setNoteBodyDraft("");
    setNotePinnedDraft(false);
    setNoteEditorOpen(true);
  };

  const openExistingVaultNoteEditor = (note: RepVaultNote) => {
    setActiveNoteId(note.id);
    setNoteTitleDraft(note.title);
    setNoteBodyDraft(note.body);
    setNotePinnedDraft(Boolean(note.pinned));
    setNoteEditorOpen(true);
  };

  const handleCommitVaultNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof ctx.saveVaultNote !== "function") return;
    ctx.saveVaultNote({
      id: activeNoteId || undefined,
      title: noteTitleDraft.trim() || "Sprint Note",
      body: noteBodyDraft,
      pinned: notePinnedDraft,
    });
    setNoteEditorOpen(false);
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
      id: "no_website",
      label: "🌐 No Website",
      count: segmentCounts.no_website,
      accent: "border-orange-400/45 text-orange-200",
    },
    {
      id: "unverified_only",
      label: "Unverified Only",
      count: segmentCounts.unverified_only,
      accent: "border-yellow-400/45 text-yellow-200",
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
      label: "Has Website",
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
    <div className="min-h-dvh overflow-y-auto pb-24 lg:h-[calc(100vh-3.75rem)] lg:overflow-hidden flex flex-col px-4 sm:px-6 py-4 gap-3">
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
          <button
            type="button"
            onClick={() => setScrapeDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#0E181B] hover:bg-[#142327] border border-[#2DD4BF]/45 text-[#2DD4BF] font-extrabold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
            title="Open Custom Ordered Scrape Lists, 40k Tracker & Multi-Note Vault"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Scrape Lists &amp; Notes</span>
            <span className="px-1.5 py-0.5 rounded-md bg-black/50 font-mono text-[10px] text-white tabular-nums">
              {completedInActiveCityCount}/{activeScrapeRows.length}
            </span>
          </button>

          <button
            type="button"
            onClick={openMergeListsModal}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/14 text-slate-200 hover:text-white font-semibold text-xs px-3 py-2 rounded-xl transition-colors cursor-pointer"
            title="Combine, consolidate, or rename uploaded Master Lists & organize No-Website leads"
          >
            <Layers className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Merge / Rename Lists</span>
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
            <span>Blitz ({filteredEntries.length.toLocaleString()}) →</span>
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

      {/* 1B. FAIL-SAFE STICKY RECEIPT BANNER */}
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
                  {typeof stickyVaultReceipt.skippedNoPhoneCount === "number" &&
                    stickyVaultReceipt.skippedNoPhoneCount > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-rose-300 font-bold">
                        {stickyVaultReceipt.skippedNoPhoneCount.toLocaleString()}{" "}
                        No-Phone Dropped
                      </span>
                    )}
                  {typeof stickyVaultReceipt.noWebsiteCount === "number" &&
                    stickyVaultReceipt.noWebsiteCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSegment("no_website");
                          setCurrentPage(1);
                        }}
                        className="px-2 py-0.5 rounded bg-orange-500/15 border border-orange-400/40 text-orange-200 font-bold hover:bg-orange-500/25 cursor-pointer"
                      >
                        🌐 {stickyVaultReceipt.noWebsiteCount.toLocaleString()}{" "}
                        No Website (Click to Filter)
                      </button>
                    )}
                  {typeof stickyVaultReceipt.estimatedSavedUsd === "number" &&
                    stickyVaultReceipt.estimatedSavedUsd > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-bold">
                        Saved ${stickyVaultReceipt.estimatedSavedUsd.toFixed(3)}
                      </span>
                    )}
                  {stickyVaultReceipt.channelCounts &&
                    Object.entries(stickyVaultReceipt.channelCounts)
                      .filter(([k, cnt]) => cnt > 0 && k !== "noWebsite")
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
                placeholder="Anything else to add to this batch? (e.g. Vegas Scrape · 20–250 reviews)..."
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
                      maxCount:
                        stickyVaultReceipt.importedIds &&
                        stickyVaultReceipt.importedIds.length > 0
                          ? stickyVaultReceipt.importedIds.length
                          : resolvedVerifyTargetCount,
                    })
                  }
                  className="rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-[11px] px-3 py-1 cursor-pointer"
                >
                  Verify Imported Batch Next →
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

      {/* 2. PINNED VAULT HYGIENE, NO-PHONE GUARD & UNLIMITED CHUNKED VERIFIER */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-2.5 flex flex-col gap-2 shrink-0">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs">
            <div className="w-7 h-7 rounded-xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="text-white font-semibold">
                1. Dedupe &amp; Hygiene · 2. Unlimited Carrier Verify ·{" "}
                <span className="text-[#2DD4BF]">$0 Cache Guard</span>
              </span>
              <span className="text-[11px] text-slate-400 ml-2">
                {unverifiedCount > 0 ? (
                  <>
                    <strong className="text-yellow-200 font-mono">
                      {unverifiedCount.toLocaleString()}
                    </strong>{" "}
                    unverified w/ phone · Est. max{" "}
                    <strong className="text-slate-200 font-mono">
                      ${(unverifiedCount * 0.004).toFixed(2)}
                    </strong>{" "}
                    (cached = $0.000)
                  </>
                ) : (
                  "All valid phone numbers verified ($0 billed)"
                )}
                {duplicateScanPreview.duplicateCount > 0 && (
                  <span className="ml-2 text-amber-300 font-semibold">
                    · {duplicateScanPreview.duplicateCount} duplicate(s) — clean
                    first to save $
                    {duplicateScanPreview.estimatedVerifySavingsUsd.toFixed(3)}!
                  </span>
                )}
                {lastBatchSummary && !isVerifyingBatch && (
                  <span className="ml-2 text-[#2DD4BF]">
                    · Last: {lastBatchSummary.totalProcessed.toLocaleString()}{" "}
                    checked ({lastBatchSummary.cacheHits.toLocaleString()}{" "}
                    cached $0)
                  </span>
                )}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <label
              title="Automatically drop scraped/CSV rows that don't have a valid 10-digit phone number during import"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                autoDeleteNoPhoneOnImport
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                  : "bg-[#0B0D10] border-white/12 text-slate-300 hover:text-white"
              }`}
            >
              <input
                type="checkbox"
                checked={autoDeleteNoPhoneOnImport}
                onChange={(e) =>
                  setAutoDeleteNoPhoneOnImport(e.target.checked)
                }
                className="accent-[#2DD4BF] rounded cursor-pointer"
              />
              <span>Auto-Drop No-Phone</span>
            </label>

            {noPhoneInScopeCount > 0 && (
              <button
                type="button"
                onClick={async () => {
                  if (!armedPurgeNoPhone) {
                    setArmedPurgeNoPhone(true);
                    return;
                  }
                  const purgedIds = new Set(
                    listScopedEntries
                      .filter((e) => !e.hasPhone10)
                      .map((e) => e.lead.id)
                  );
                  setArmedPurgeNoPhone(false);
                  setSelectedIds((prev) =>
                    prev.filter((id) => !purgedIds.has(id))
                  );
                  const result = await purgeNoPhoneLeads({
                    workspaceId: activeCell.id,
                    listName: listFilter,
                  });
                  showToast(
                    result.removedCount > 0
                      ? `Purged ${result.removedCount.toLocaleString()} no-phone lead${result.removedCount === 1 ? "" : "s"}`
                      : "No no-phone leads found"
                  );
                  setCurrentPage(1);
                }}
                title="Remove leads missing a valid 10-digit phone number from the current list view"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                  armedPurgeNoPhone
                    ? "bg-rose-500 text-white border-rose-400 animate-pulse"
                    : "bg-rose-500/12 hover:bg-rose-500/22 border-rose-500/35 text-rose-300"
                }`}
              >
                <PhoneOff className="w-3 h-3" />
                <span>
                  {armedPurgeNoPhone
                    ? `Confirm Purge (${noPhoneInScopeCount.toLocaleString()})?`
                    : `Purge No-Phone (${noPhoneInScopeCount.toLocaleString()})`}
                </span>
              </button>
            )}

            {duplicateScanPreview.duplicateCount > 0 ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDupePreviewModalOpen(true)}
                  className="bg-amber-500/12 hover:bg-amber-500/20 border border-amber-400/35 text-amber-200 text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
                  title="Inspect duplicate groups before merging & removing"
                >
                  Inspect ({duplicateScanPreview.duplicateCount})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    scanAndCleanDuplicates({ listName: listFilter })
                  }
                  className="bg-amber-400 hover:bg-amber-300 text-[#0B0D10] text-[11px] font-extrabold px-2.5 py-1 rounded-lg cursor-pointer"
                  title="Smart-merges missing socials/emails onto primary cards & deletes duplicate rows before PhoneValidator"
                >
                  Clean Dupes ({duplicateScanPreview.duplicateCount}) · Save $
                  {duplicateScanPreview.estimatedVerifySavingsUsd.toFixed(3)}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={prospects.length === 0}
                onClick={() => scanAndCleanDuplicates({ listName: listFilter })}
                className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-slate-300 hover:text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer disabled:opacity-35"
                title="Run full duplicate scan across phone, email & website domain"
              >
                Dedupe (0) ✓
              </button>
            )}

            {!isVerifyingBatch ? (
              <div className="inline-flex flex-wrap items-center gap-1 bg-[#0B0D10] border border-white/12 rounded-xl p-0.5 pl-1.5">
                <span className="font-mono text-[10px] uppercase text-slate-400 pr-0.5">
                  Batch:
                </span>
                {(
                  [
                    { id: "50", label: "50" },
                    { id: "100", label: "100" },
                    { id: "250", label: "250" },
                    { id: "500", label: "500" },
                    {
                      id: "all",
                      label: `All (${unverifiedCount.toLocaleString()})`,
                    },
                    { id: "custom", label: "Custom" },
                  ] as { id: VerifyPreset; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVerifyPreset(opt.id)}
                    className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                      verifyPreset === opt.id
                        ? "bg-[#2DD4BF] text-[#0B0D10]"
                        : "text-slate-300 hover:text-white hover:bg-white/6"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}

                {verifyPreset === "custom" && (
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    value={customVerifyCount}
                    onChange={(e) => setCustomVerifyCount(e.target.value)}
                    placeholder="#"
                    className="w-16 rounded-lg bg-[#11151A] border border-[#2DD4BF]/45 px-2 py-0.5 font-mono text-[11px] font-bold text-white text-center outline-none tabular-nums"
                  />
                )}

                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      void verifyProspectsBatch({
                        ids: selectedIds,
                        maxCount: selectedIds.length,
                      })
                    }
                    className="bg-[#1A2027] hover:bg-[#232B35] border border-white/12 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    Verify Selected ({selectedIds.length.toLocaleString()})
                  </button>
                )}

                <button
                  type="button"
                  disabled={unverifiedCount === 0}
                  onClick={() =>
                    void verifyProspectsBatch({
                      maxCount: resolvedVerifyTargetCount,
                      listName: listFilter !== "All" ? listFilter : undefined,
                    })
                  }
                  className="bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-35 text-[#0B0D10] text-[11px] font-extrabold px-3 py-1 rounded-lg cursor-pointer"
                >
                  {unverifiedCount > 0
                    ? `Verify ${resolvedVerifyTargetCount.toLocaleString()} ($${(
                        resolvedVerifyTargetCount * 0.004
                      ).toFixed(2)} max)`
                    : "All Verified ✓"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={cancelBatchVerification}
                className="inline-flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold px-3 py-1 rounded-lg cursor-pointer"
              >
                <Square className="w-3 h-3 fill-white" />
                <span>Stop Batch Verify</span>
              </button>
            )}
          </div>
        </div>

        {isVerifyingBatch && batchVerifyProgress && (
          <div className="pt-1.5 border-t border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 font-mono text-slate-200">
              <Loader2 className="w-3.5 h-3.5 text-[#2DD4BF] animate-spin shrink-0" />
              <span>
                Verifying 50-number chunks:{" "}
                <strong className="text-white">
                  {batchVerifyProgress.processed.toLocaleString()} /{" "}
                  {batchVerifyProgress.total.toLocaleString()}
                </strong>
              </span>
              <span className="text-[#2DD4BF]">
                · {batchVerifyProgress.cacheHits.toLocaleString()} cached ($0)
              </span>
              <span className="text-slate-400">
                · {batchVerifyProgress.liveLookups.toLocaleString()} live ($
                {batchVerifyProgress.estimatedCostUsd.toFixed(3)})
              </span>
            </div>

            <div className="w-full sm:w-64 h-2 rounded-full bg-[#0B0D10] border border-white/10 overflow-hidden shrink-0">
              <div
                className="h-full bg-[#2DD4BF] transition-all duration-200"
                style={{
                  width: `${Math.max(
                    4,
                    Math.round(
                      (batchVerifyProgress.processed /
                        Math.max(1, batchVerifyProgress.total)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 3. PINNED LIVE SOCIAL MEDIA, NO-WEBSITE & UNVERIFIED SEGMENTATION PILLS */}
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

        {segment === "no_website" && noWebsiteCount > 0 && (
          <button
            type="button"
            onClick={() => {
              sweepAndTagNoWebsiteLeads({ moveToPitchList: true });
              setListFilter(NO_WEBSITE_PITCH_LIST_NAME);
              setCurrentPage(1);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-orange-500/18 hover:bg-orange-500/28 border border-orange-400/45 text-orange-200 text-xs font-extrabold whitespace-nowrap cursor-pointer"
            title="Ensure every lead missing a website in this cell is grouped inside 'No Website · Web Build Pitch'"
          >
            <span>Sync All → &ldquo;{NO_WEBSITE_PITCH_LIST_NAME}&rdquo;</span>
          </button>
        )}
      </div>

      {/* 4. MAIN FIXED-FRAME TABLE SHELL */}
      <div className="flex-none min-h-130 lg:flex-1 lg:min-h-0 bg-[#11151A] border border-white/10 rounded-2xl overflow-hidden flex flex-col">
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
                      List: {ml} (
                      {(masterListLeadCounts.get(ml) || 0).toLocaleString()})
                    </option>
                  ))}
                </optgroup>
              )}
              {availableLists.channelSubLists.length > 0 && (
                <optgroup label="Auto-Segmented Channel & No-Website Lists">
                  {availableLists.channelSubLists.map((cl) => (
                    <option key={cl} value={cl}>
                      {cl}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            {availableLists.masterLists.length > 0 && (
              <button
                type="button"
                onClick={openMergeListsModal}
                title="Merge multiple lists into one clean Master List or rename messy list titles"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 px-2.5 py-1.5 text-xs font-semibold text-[#2DD4BF] cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Merge Lists</span>
              </button>
            )}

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

            {filteredEntries.length > 0 && (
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
                    ? `Unselect All (${filteredEntries.length.toLocaleString()})`
                    : `Select All (${filteredEntries.length.toLocaleString()})`}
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
              filteredEntries.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    requestSafeDelete(filteredEntries.map((e) => e.lead.id))
                  }
                  title="Delete all leads in the current view (requires typing DELETE in ALL CAPS)"
                  className="inline-flex items-center gap-1 bg-rose-500/12 hover:bg-rose-500/22 border border-rose-500/30 text-rose-300 text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    Delete All ({filteredEntries.length.toLocaleString()})
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        {(allPageSelected || selectedIds.length > 0) &&
          filteredEntries.length > paginatedEntries.length && (
            <div className="px-4 py-2 bg-[#0E1618] border-b border-[#2DD4BF]/25 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              {allFilteredSelected ? (
                <span className="text-slate-200">
                  All{" "}
                  <strong className="text-[#2DD4BF] font-mono">
                    {filteredEntries.length.toLocaleString()}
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
                    Select all {filteredEntries.length.toLocaleString()}{" "}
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
                        ? filteredEntries.map((e) => e.lead.id)
                        : selectedIds
                    )
                  }
                  className="font-bold text-rose-300 hover:text-rose-200 hover:underline cursor-pointer"
                >
                  Delete{" "}
                  {(allFilteredSelected
                    ? filteredEntries.length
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

        <ProspectsPaginationBar
          position="top"
          totalItems={filteredEntries.length}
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
              {paginatedEntries.length === 0 ? (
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
                      Scrape Lists &amp; Notes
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
                paginatedEntries.map((entry, idx) => {
                  const p = entry.lead;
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
                          {entry.isCallOnly && (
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
                          {entry.isUnverifiedWithPhone && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-yellow-500/12 text-yellow-200 border border-yellow-400/30">
                              <HelpCircle className="w-3 h-3" />
                              Unverified
                            </span>
                          )}
                          {!entry.hasPhone10 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-rose-500/10 text-rose-300 border border-rose-500/25">
                              <PhoneOff className="w-3 h-3" />
                              No Phone
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1">
                          {entry.isSmsReady && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                              SMS
                            </span>
                          )}
                          {entry.hasWa && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-300 text-[10px] font-bold">
                              WA
                            </span>
                          )}
                          {entry.hasIg && (
                            <span className="px-1.5 py-0.5 rounded bg-pink-500/15 text-pink-300 text-[10px] font-bold">
                              IG
                            </span>
                          )}
                          {entry.hasFb && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 text-[10px] font-bold">
                              FB
                            </span>
                          )}
                          {entry.hasTt && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-400/15 text-cyan-200 text-[10px] font-bold">
                              TT
                            </span>
                          )}
                          {entry.hasLi && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                              IN
                            </span>
                          )}
                          {entry.hasX && (
                            <span className="px-1.5 py-0.5 rounded bg-white/12 text-slate-200 text-[10px] font-bold">
                              X
                            </span>
                          )}
                          {entry.hasYt && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[10px] font-bold">
                              YT
                            </span>
                          )}
                          {entry.hasEmail && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold">
                              MAIL
                            </span>
                          )}
                          {entry.hasRealSite ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 text-[10px] font-bold">
                              <Globe className="w-2.5 h-2.5" />
                              WEB
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orange-500/15 border border-orange-400/35 text-orange-200 text-[10px] font-extrabold">
                              NO WEB · PITCH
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
                              const foundEntry = indexedById.get(p.id);
                              if (foundEntry) {
                                setActiveDialerIndex(startIdx + idx);
                              }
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

        <ProspectsPaginationBar
          position="bottom"
          totalItems={filteredEntries.length}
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

      {/* SLIDE-OVER DRAWER: ORDERED SCRAPE LISTS (#1 -> #N) & MULTI-NOTE VAULT */}
      {scrapeDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-[#0E1217] border-l border-white/12 h-full flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                  40,000-Lead Engine · Synced With Offer Nucleus &amp; AI Chloe
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Custom Ordered Scrape Lists &amp; Multi-Note Vault
                </h3>
                <p className="text-xs text-slate-400">
                  Switch or create named scrape lists, reorder queries{" "}
                  <code className="text-[#2DD4BF]">#1 → #N</code> for AI Chloe,
                  and manage unlimited pinned sprint notes (
                  {scrapePlanner.updatedAtLabel}).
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

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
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

              <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">
                    1. Pick Active Metro / State (Synced Across Nucleus &amp; AI
                    Chloe)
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

              <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">
                    2. Ordered Scrape List (AI Chloe Runs #1 → #
                    {activeScrapeRows.length})
                  </span>
                  <div className="inline-flex items-center gap-1 bg-[#0B0D10] border border-white/10 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setScrapeMode("saved_list")}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold cursor-pointer ${
                        scrapeMode === "saved_list"
                          ? "bg-[#2DD4BF] text-[#0B0D10]"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Saved Ordered Lists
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

                {scrapeMode === "saved_list" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activeScrapeList.id}
                      onChange={(e) =>
                        ctx.setActiveScrapeListId?.(e.target.value)
                      }
                      className="flex-1 min-w-48 bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#2DD4BF]"
                    >
                      {scrapeLists.map((sl) => (
                        <option key={sl.id} value={sl.id}>
                          {sl.name} ({sl.queries.length} ordered queries)
                        </option>
                      ))}
                    </select>

                    {typeof ctx.saveCustomScrapeList === "function" && (
                      <button
                        type="button"
                        onClick={() => setCreatingScrapeList((v) => !v)}
                        className="rounded-xl bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 px-3 py-2 text-xs font-extrabold text-[#2DD4BF] cursor-pointer"
                      >
                        + New List
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleDispatchOrderedListToExtractor}
                      title="Send all queries in exact #1 → #N order straight to Voicel Chrome Extractor"
                      className="rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-3 py-2 cursor-pointer"
                    >
                      Auto-Scrape List →
                    </button>

                    {scrapeLists.length > 1 &&
                      typeof ctx.deleteCustomScrapeList === "function" && (
                        <button
                          type="button"
                          onClick={() =>
                            ctx.deleteCustomScrapeList(activeScrapeList.id)
                          }
                          title="Delete selected scrape list"
                          className="p-2 rounded-xl bg-[#0B0D10] border border-white/10 text-slate-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                  </div>
                )}

                {creatingScrapeList && (
                  <form
                    onSubmit={handleCreateNamedScrapeList}
                    className="rounded-xl bg-[#0B0D10] border border-[#2DD4BF]/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#2DD4BF]">
                        Create Custom Named Scrape List
                      </span>
                      <button
                        type="button"
                        onClick={() => setCreatingScrapeList(false)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={newScrapeListName}
                      onChange={(e) => setNewScrapeListName(e.target.value)}
                      placeholder="List Name (e.g. Texas Storm Roofers Pack)"
                      className="w-full bg-[#11151A] border border-white/12 rounded-lg px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#2DD4BF]"
                      required
                    />
                    <textarea
                      rows={4}
                      value={newScrapeListQueries}
                      onChange={(e) => setNewScrapeListQueries(e.target.value)}
                      placeholder={
                        "roofing contractor\nwater damage restoration\ngutter installation"
                      }
                      className="w-full bg-[#11151A] border border-white/12 rounded-lg p-2.5 font-mono text-[11px] text-slate-200 outline-none focus:border-[#2DD4BF]"
                      required
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setCreatingScrapeList(false)}
                        className="px-3 py-1.5 rounded-lg bg-[#1A2027] text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-[#2DD4BF] text-[#0B0D10] font-extrabold cursor-pointer"
                      >
                        Save Ordered List
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {activeScrapeRows.map((row, idx) => {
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
                        key={`${checkKey}-${idx}`}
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
                          <span className="w-5 h-5 rounded-md bg-[#11151A] border border-white/10 font-mono text-[10px] font-bold text-[#2DD4BF] flex items-center justify-center shrink-0">
                            {row.orderNum}
                          </span>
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

                        <div className="flex items-center gap-1 shrink-0">
                          {scrapeMode === "saved_list" &&
                            typeof ctx.moveScrapeListQuery === "function" && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    ctx.moveScrapeListQuery(
                                      activeScrapeList.id,
                                      idx,
                                      "up"
                                    )
                                  }
                                  title="Move up in execution order"
                                  className="p-1.5 rounded-lg bg-[#11151A] hover:bg-white/10 disabled:opacity-25 border border-white/10 text-slate-300 cursor-pointer"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === activeScrapeRows.length - 1}
                                  onClick={() =>
                                    ctx.moveScrapeListQuery(
                                      activeScrapeList.id,
                                      idx,
                                      "down"
                                    )
                                  }
                                  title="Move down in execution order"
                                  className="p-1.5 rounded-lg bg-[#11151A] hover:bg-white/10 disabled:opacity-25 border border-white/10 text-slate-300 cursor-pointer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </>
                            )}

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

                          {scrapeMode === "saved_list" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveQueryFromActiveScrapeList(
                                  row.keyword
                                )
                              }
                              className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                              title="Remove keyword from list"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {scrapeMode === "saved_list" && (
                  <form
                    onSubmit={handleAddQueryToActiveScrapeList}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={customQueryInput}
                      onChange={(e) => setCustomQueryInput(e.target.value)}
                      placeholder={`Add ordered keyword to "${activeScrapeList.name}"...`}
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
                )}
              </div>

              <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <StickyNote className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>
                      Rep Multi-Note Vault ({sortedVaultNotes.length} saved) &amp;
                      Daily Scratchpad
                    </span>
                  </span>

                  {typeof ctx.saveVaultNote === "function" && (
                    <button
                      type="button"
                      onClick={openNewVaultNoteEditor}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 px-2.5 py-1 text-[11px] font-extrabold text-[#2DD4BF] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Note</span>
                    </button>
                  )}
                </div>

                {noteEditorOpen && (
                  <form
                    onSubmit={handleCommitVaultNote}
                    className="rounded-xl bg-[#0B0D10] border border-[#2DD4BF]/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={noteTitleDraft}
                        onChange={(e) => setNoteTitleDraft(e.target.value)}
                        placeholder="Note title (e.g. Warm Founding 25 Callbacks)..."
                        className="flex-1 bg-[#11151A] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-[#2DD4BF]"
                        required
                      />
                      <label className="inline-flex items-center gap-1 text-[11px] text-amber-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={notePinnedDraft}
                          onChange={(e) =>
                            setNotePinnedDraft(e.target.checked)
                          }
                          className="accent-[#2DD4BF]"
                        />
                        <span>Pin ★</span>
                      </label>
                    </div>
                    <textarea
                      rows={4}
                      value={noteBodyDraft}
                      onChange={(e) => setNoteBodyDraft(e.target.value)}
                      placeholder="Write scripts, objections, warm callbacks, or scrape reminders..."
                      className="w-full bg-[#11151A] border border-white/12 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-[#2DD4BF]"
                      required
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setNoteEditorOpen(false)}
                        className="px-3 py-1.5 rounded-lg bg-[#1A2027] text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-[#2DD4BF] text-[#0B0D10] font-extrabold cursor-pointer"
                      >
                        Save Note
                      </button>
                    </div>
                  </form>
                )}

                {sortedVaultNotes.length > 0 && (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {sortedVaultNotes.map((note) => (
                      <div
                        key={note.id}
                        className={`rounded-xl border p-3 space-y-1 ${
                          note.pinned
                            ? "bg-[#0D181B] border-[#2DD4BF]/35"
                            : "bg-[#0B0D10] border-white/8"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openExistingVaultNoteEditor(note)}
                            className="font-bold text-white hover:text-[#2DD4BF] text-left inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {note.pinned && (
                              <Pin className="w-3 h-3 text-[#2DD4BF]" />
                            )}
                            <span>{note.title}</span>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono text-[10px] text-slate-500">
                              {note.updatedAtLabel}
                            </span>
                            {typeof ctx.deleteVaultNote === "function" && (
                              <button
                                type="button"
                                onClick={() => ctx.deleteVaultNote(note.id)}
                                className="text-slate-500 hover:text-rose-400 cursor-pointer"
                                title="Delete note"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p
                          onClick={() => openExistingVaultNoteEditor(note)}
                          className="text-[11px] text-slate-300 whitespace-pre-line leading-relaxed cursor-pointer"
                        >
                          {note.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-white/8 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-semibold">
                      Quick Auto-Save Scratchpad
                    </span>
                    <span className="font-mono text-[10px] text-emerald-300">
                      ✓ Auto-saves ({scrapePlanner.updatedAtLabel})
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={scrapePlanner.dailyNotes}
                    onChange={(e) =>
                      updateScrapePlanner({ dailyNotes: e.target.value })
                    }
                    placeholder="Quick daily scratchpad..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-xl p-3 text-xs text-slate-200 leading-relaxed outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL A: MERGE, RENAME & CONSOLIDATE LISTS */}
      {mergeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCommitMergeLists}
            className="bg-[#11151A] border border-white/12 rounded-2xl w-full max-w-xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden text-xs"
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                  List Manager · {activeCell.name}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  Merge, Consolidate &amp; Rename Lists
                </h3>
                <p className="text-slate-400 mt-0.5">
                  Combine multiple scraped/uploaded lists into one clean Master
                  List, or select a single list to rename it across your vault.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMergeModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {availableLists.masterLists.length === 0 ? (
                <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-4 text-center text-slate-400">
                  No uploaded Master Lists in {activeCell.name} yet. Import a
                  CSV or run the Chrome Extractor first.
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">
                        1. Select Source List(s) to Combine or Rename (
                        {selectedMergeLists.length} selected ·{" "}
                        {selectedMergeLeadsTotal.toLocaleString()} leads)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedMergeLists([
                              ...availableLists.masterLists,
                            ])
                          }
                          className="text-[11px] font-bold text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMergeLists([])}
                          className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl bg-[#0B0D10] border border-white/10 p-2.5">
                      {availableLists.masterLists.map((ln) => {
                        const checked = selectedMergeLists.includes(ln);
                        const count = masterListLeadCounts.get(ln) || 0;
                        return (
                          <label
                            key={ln}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                              checked
                                ? "bg-[#2DD4BF]/10 border-[#2DD4BF]/40 text-white"
                                : "bg-[#11151A] border-white/6 text-slate-300 hover:border-white/15"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleMergeSourceList(ln)}
                                className="accent-[#2DD4BF] rounded cursor-pointer"
                              />
                              <span className="font-semibold truncate">
                                {ln}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-[#2DD4BF] shrink-0">
                              {count.toLocaleString()} leads
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="font-bold text-white block">
                      2. Destination Master List Name (Click an existing list or
                      type a new name)
                    </label>
                    {availableLists.masterLists.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {availableLists.masterLists.slice(0, 8).map((ln) => (
                          <button
                            key={ln}
                            type="button"
                            onClick={() => setMergeTargetName(ln)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                              mergeTargetName === ln
                                ? "bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]"
                                : "bg-[#0B0D10] border-white/10 text-slate-300 hover:text-white"
                            }`}
                          >
                            {ln}
                          </button>
                        ))}
                      </div>
                    )}
                    <input
                      type="text"
                      value={mergeTargetName}
                      onChange={(e) => setMergeTargetName(e.target.value)}
                      placeholder="e.g. Las Vegas Master Agencies"
                      className="w-full bg-[#0B0D10] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-[#2DD4BF]"
                      required
                    />
                  </div>

                  <label className="flex items-center gap-2.5 rounded-xl bg-[#0B0D10] border border-white/10 p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dedupeAfterMerge}
                      onChange={(e) => setDedupeAfterMerge(e.target.checked)}
                      className="accent-[#2DD4BF] w-4 h-4 rounded cursor-pointer"
                    />
                    <div>
                      <div className="font-bold text-white">
                        Smart-Dedupe Combined List Automatically
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Merges overlapping social handles/emails and removes
                        duplicate rows across the combined lists.
                      </div>
                    </div>
                  </label>
                </>
              )}

              <div className="rounded-xl bg-[#0E1618] border border-orange-400/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-orange-200">
                    🌐 Auto-Group Businesses With No Website (
                    {noWebsiteCount.toLocaleString()} leads)
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Tags every business missing a real standalone website into{" "}
                    <strong className="text-white">
                      {NO_WEBSITE_PITCH_LIST_NAME}
                    </strong>{" "}
                    for instant website + AI Zoe pitches.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={noWebsiteCount === 0}
                  onClick={() => {
                    sweepAndTagNoWebsiteLeads({ moveToPitchList: true });
                    setListFilter(NO_WEBSITE_PITCH_LIST_NAME);
                    setSegment("no_website");
                    setCurrentPage(1);
                    setMergeModalOpen(false);
                  }}
                  className="rounded-xl bg-orange-400 hover:bg-orange-300 disabled:opacity-35 text-[#0B0D10] font-extrabold text-xs px-3.5 py-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Open No-Website List ({noWebsiteCount.toLocaleString()}) →
                </button>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#0E1217] border-t border-white/10 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMergeModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#1A2027] hover:bg-[#232B35] text-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  selectedMergeLists.length === 0 || !mergeTargetName.trim()
                }
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-35 text-[#0B0D10] font-extrabold cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  Consolidate {selectedMergeLeadsTotal.toLocaleString()} Leads
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 0: DUPLICATE INSPECTOR PREVIEW MODAL */}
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
                  notes onto the primary Lead Card before removing
                  duplicates—saving{" "}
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

      {/* MODAL 1: 2-STEP IMPORT & INTERACTIVE COLUMN MAPPER */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#11151A] border border-white/12 rounded-2xl w-full max-w-4xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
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
                  Import, Auto-Dedupe &amp; Segment Social + No-Website Lists (
                  {activeCell.name})
                </h3>
                <p className="text-xs text-slate-400">
                  Automatically prevents duplicate list inflation, splits
                  multi-URL <code className="text-[#2DD4BF]">socials</code>{" "}
                  columns, and routes website-less businesses into{" "}
                  <strong className="text-orange-200">
                    {NO_WEBSITE_PITCH_LIST_NAME}
                  </strong>
                  .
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
              <div className="rounded-xl bg-[#0B0D10] border border-[#2DD4BF]/30 p-3.5 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={importAutoDedupe}
                    onChange={(e) => setImportAutoDedupe(e.target.checked)}
                    className="accent-[#2DD4BF] w-4 h-4 rounded cursor-pointer"
                  />
                  <div>
                    <div className="font-bold text-white">
                      Auto-Dedupe &amp; Smart-Merge
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Checks phone, email &amp; domain.
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoDeleteNoPhoneOnImport}
                    onChange={(e) =>
                      setAutoDeleteNoPhoneOnImport(e.target.checked)
                    }
                    className="accent-[#2DD4BF] w-4 h-4 rounded cursor-pointer"
                  />
                  <div>
                    <div className="font-bold text-white">
                      Auto-Delete No-Phone Rows
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Drops businesses missing a 10-digit phone.
                    </div>
                  </div>
                </label>

                <div>
                  <input
                    type="text"
                    value={importBatchNote}
                    onChange={(e) => setImportBatchNote(e.target.value)}
                    placeholder="Optional batch note (e.g. Vegas Agencies)..."
                    className="w-full bg-[#11151A] border border-white/12 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              {importStep === "source" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">
                        Master List Name (Channel &amp; No-Website sub-lists
                        auto-generate)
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
                      Import &amp; Auto-Segment{" "}
                      {csvPreview.totalRows.toLocaleString()} Rows
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ALL-CAPS "DELETE" CONFIRMATION SAFETY GUARD */}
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

      {/* MODAL 3: ADD SINGLE MULTI-CHANNEL LEAD */}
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
                <label className="text-slate-400 block mb-1">
                  Website (Leave blank for No-Website list)
                </label>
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