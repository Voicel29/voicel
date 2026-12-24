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

const MAPPABLE_FIELDS: {
  key: keyof LeadImportColumnMapping;
  label: string;
  hint: string;
  badge?: string;
}[] = [
  {
    key: "title",
    label: "Business / Company Title",
    hint: "Maps 'title' or 'company' (e.g. Limestone Investments)",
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
    hint: "Clickable 1-click website link on Unicorn Lead Card",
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
    hint: "Full address for Google Maps 1-click launch",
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
    hint: "Total Google reviews count",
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
      {/* Left: Showing range + 25 / 50 / 100 pills */}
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

      {/* Right: Prev / Numbered Pages / Next + Go to page # */}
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
    prospects,
    availableLists,
    addProspect,
    deleteProspects,
    previewCsvForMapping,
    importMappedCsv,
    verifyProspectsBatch,
    isVerifyingBatch,
    lastBatchSummary,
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

  // ALL-CAPS "DELETE" Safety Confirmation + Chunked Progress state (handles 500 to 10k+ leads)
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
    "Las Vegas REI Import"
  );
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

  // Live preview of CSV headers & rows inside the Import Modal
  const csvPreview = useMemo(
    () => previewCsvForMapping(csvBuffer),
    [csvBuffer, previewCsvForMapping]
  );

  // Live counts for every Social & Carrier Pill (scoped to active workspace / selected list)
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
  // IMPORT & COLUMN MAPPER WORKFLOW (WITH CANCEL / CLEAR / RESET)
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
    setColumnMapping(EMPTY_MAPPING);
    setImportStep("source");
    if (csvFileRef.current) csvFileRef.current.value = "";
    showToast("Cleared staged CSV — upload a different file or load sample");
  };

  const handleLoadSampleCsvIntoModal = () => {
    setUploadedFileName("voicel-sample-leads.csv");
    setCsvBuffer(SAMPLE_SCRAPER_LEAD_CSV);
    setImportListName("Las Vegas REI Sample");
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
    });
    if (res.importedCount > 0) {
      setListFilter(res.listName);
      setCurrentPage(1);
      setImportModalOpen(false);
      setImportStep("source");
    }
  };

  // =========================================================
  // ALL-CAPS "DELETE" CONFIRMATION + CHUNKED HIGH-VOLUME DELETE
  // Safely deletes 1, 500, 1,400, or 10,000+ leads in 250-lead batches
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

        // Yield briefly between 250-ID chunks so 10,000-lead deletes stay 60fps smooth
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
  // SINGLE LEAD ADD & CSV EXPORT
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

  // Sample row helper for Column Mapper preview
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
    /* =========================================================
       FIXED VIEWPORT SHELL (#5):
       Top bars/filters remain permanently locked (`shrink-0`),
       while ONLY the prospect rows scroll inside `flex-1 overflow-y-auto`!
       ========================================================= */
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
          {/* NEW: 1-CLICK CHROME EXTRACTOR DOWNLOAD + 30s INSTALL MODAL */}
          <ChromeExtractorButton />

          <a
            href={VOICEL_SAMPLE_GOOGLE_SHEET_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Open live Voicel Google Sheets Sample Template"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-[#2DD4BF]/30 text-[#2DD4BF] font-semibold text-xs px-3 py-2 rounded-xl transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Sample Google Sheet</span>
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

      {/* 2. PINNED CARRIER & $0 CACHE GUARD STRIP (`shrink-0`) */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 text-xs">
          <div className="w-7 h-7 rounded-xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="text-white font-semibold">
              Carrier Line Verification ·{" "}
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
              {lastBatchSummary && (
                <span className="ml-2 text-[#2DD4BF]">
                  · Last: {lastBatchSummary.totalProcessed} checked (
                  {lastBatchSummary.cacheHits} cached)
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedIds.length > 0 && (
            <button
              type="button"
              disabled={isVerifyingBatch}
              onClick={() => verifyProspectsBatch({ ids: selectedIds })}
              className="bg-[#1A2027] hover:bg-[#232B35] border border-white/10 text-white text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer disabled:opacity-40"
            >
              Verify Selected ({selectedIds.length.toLocaleString()})
            </button>
          )}
          <button
            type="button"
            disabled={isVerifyingBatch || unverifiedCount === 0}
            onClick={() => verifyProspectsBatch({ maxCount: 50 })}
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
            {/* Master Lists + Auto-Segmented Channel Lists Selector */}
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

            {/* 1-CLICK SELECT ALL ACROSS EVERY PAGE (500 / 1,400 / 10,000+ LEADS) */}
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

            {/* DELETE SELECTED OR 1-CLICK DELETE ALL */}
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

        {/* PINNED TOP PAGINATION BAR (`25 / 50 / 100` + `Go to page #`) */}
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

        {/* =========================================================
            INDEPENDENTLY SCROLLING PROSPECTS DATA TABLE ONLY (#5)
            ========================================================= */}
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
                    className="py-14 text-center text-slate-400 text-xs"
                  >
                    No leads match this filter. Click{" "}
                    <button
                      type="button"
                      onClick={openFreshImportModal}
                      className="text-[#2DD4BF] font-bold hover:underline cursor-pointer"
                    >
                      Import &amp; Map CSV
                    </button>{" "}
                    or{" "}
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

                      {/* Business, Contact, Rating & List */}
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

                      {/* Phone & Locked Carrier Badge */}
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

                      {/* Segmented Socials & Website Badges */}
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

                      {/* Stage */}
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-1 rounded-md bg-white/6 text-slate-200 text-[11px] font-semibold whitespace-nowrap">
                          {p.status}
                        </span>
                      </td>

                      {/* Notes & Files Count */}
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

                      {/* Quick Actions: My Phone ($0) + Dial + Blitz + Card + Safe Delete */}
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

        {/* PINNED BOTTOM PAGINATION BAR (`25 / 50 / 100` + `Go to page #`) */}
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
          MODAL 1: 2-STEP IMPORT & INTERACTIVE COLUMN MAPPER
          ========================================================= */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#11151A] border border-white/12 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                    Step{" "}
                    {importStep === "source"
                      ? "1 of 2 · Upload or Paste"
                      : "2 of 2 · Map Columns & Auto-Segment"}
                  </span>
                  {uploadedFileName && (
                    <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 font-mono text-[10px] text-[#2DD4BF]">
                      File: {uploadedFileName}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  Import, Map Columns &amp; Auto-Segment Social Lists (
                  {activeCell.name})
                </h3>
                <p className="text-xs text-slate-400">
                  Supports Google Sheets exports &amp; scraper CSVs (including
                  multi-URL <code className="text-[#2DD4BF]">socials</code>{" "}
                  columns). Automatically splits every social link into its own
                  Blitz channel list.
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

            {/* Google Sheets Sample Template Banner (#3) */}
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

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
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
                        placeholder="e.g. Las Vegas Real Estate Investors"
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
                /* STEP 2: VISUAL COLUMN MAPPER (#4) */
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
                        leads ready ·{" "}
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
                      {csvPreview.totalRows.toLocaleString()} Leads) →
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
                      Import {csvPreview.totalRows.toLocaleString()} Leads &amp;
                      Auto-Segment Social Lists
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
          (HANDLES 1 TO 10,000+ LEADS WITH CHUNKED LIVE PROGRESS)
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

            {/* Optional quick toggle inside modal if user has a filter active */}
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