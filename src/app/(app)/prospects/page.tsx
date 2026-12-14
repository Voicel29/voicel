"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  Upload,
  Download,
  Trash2,
  Plus,
  ShieldCheck,
  PhoneCall,
  MessageSquare,
  CheckCircle2,
  HelpCircle,
  Ban,
  Phone,
  Globe,
  Sparkles,
  X,
  Filter,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { LineType, Prospect, ProspectStatus } from "@/lib/types";
import {
  exportProspectsToCsv,
  formatUsPhone,
  SAMPLE_PROSPECTS_CSV,
} from "@/lib/supabase";

type StatusTab = "All" | ProspectStatus;
type LineFilter = "all" | "sms_ready" | "call_only" | "unverified" | "invalid";

const STATUS_TABS: StatusTab[] = [
  "All",
  "New",
  "Contacted",
  "Connected",
  "Call back",
  "Bad number",
  "Do not call",
];

const BATCH_PRESETS = [25, 50, 100, 250];
const LOOKUP_COST = 0.004;

function isValidatedProspect(p: Prospect): boolean {
  return p.lineType !== "unverified" || Boolean(p.validatedAt);
}

export default function ProspectsPage() {
  const {
    prospects,
    campaigns,
    addProspect,
    updateProspect,
    deleteProspects,
    importCsvText,
    verifyProspectsBatch,
    isVerifyingBatch,
    lastBatchSummary,
    openDialModal,
    setActiveDialerIndex,
    setDialerMode,
    showToast,
  } = useVoicel();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Filters & Pagination
  const [statusTab, setStatusTab] = useState<StatusTab>("All");
  const [lineFilter, setLineFilter] = useState<LineFilter>("all");
  const [selectedSegment, setSelectedSegment] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [batchSize, setBatchSize] = useState<number>(50);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [perPage, setPerPage] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // CSV Import Modal
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvRawText, setCsvRawText] = useState("");
  const [csvListName, setCsvListName] = useState("CSV Import");

  // Add Prospect Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newWebsite, setNewWebsite] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newSegment, setNewSegment] = useState("Main List");
  const [newNotes, setNewNotes] = useState("");

  const availableSegments = useMemo(() => {
    const set = new Set<string>();
    for (const p of prospects) {
      if (p.listName?.trim()) set.add(p.listName.trim());
      for (const tag of p.tags || []) {
        if (tag.trim()) set.add(tag.trim());
      }
    }
    return Array.from(set);
  }, [prospects]);

  const statusCounts = useMemo(() => {
    const map: Record<StatusTab, number> = {
      All: prospects.length,
      New: 0,
      Contacted: 0,
      Connected: 0,
      "Call back": 0,
      "Bad number": 0,
      "Do not call": 0,
    };
    for (const p of prospects) {
      if (map[p.status] !== undefined) {
        map[p.status] += 1;
      }
    }
    return map;
  }, [prospects]);

  const lineCounts = useMemo(() => {
    let mobile = 0;
    let callOnly = 0;
    let unverified = 0;
    let invalid = 0;

    for (const p of prospects) {
      if (p.lineType === "mobile" || p.smsEligible) {
        mobile += 1;
      } else if (
        p.lineType === "landline" ||
        p.lineType === "voip" ||
        p.lineType === "toll_free"
      ) {
        callOnly += 1;
      } else if (p.lineType === "invalid") {
        invalid += 1;
      } else if (!isValidatedProspect(p)) {
        unverified += 1;
      }
    }

    return { mobile, callOnly, unverified, invalid };
  }, [prospects]);

  const filteredProspects = useMemo(() => {
    return prospects.filter((p) => {
      if (statusTab !== "All" && p.status !== statusTab) return false;

      if (selectedSegment !== "all") {
        const inSegment =
          p.listName === selectedSegment ||
          (p.tags || []).includes(selectedSegment);
        if (!inSegment) return false;
      }

      if (lineFilter === "sms_ready") {
        if (!(p.lineType === "mobile" || p.smsEligible)) return false;
      } else if (lineFilter === "call_only") {
        if (
          p.lineType !== "landline" &&
          p.lineType !== "voip" &&
          p.lineType !== "toll_free"
        ) {
          return false;
        }
      } else if (lineFilter === "unverified") {
        if (isValidatedProspect(p)) return false;
      } else if (lineFilter === "invalid") {
        if (p.lineType !== "invalid") return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const haystack = [
          p.name,
          p.company,
          p.phone,
          p.email,
          p.website,
          p.address,
          p.carrier,
          p.listName,
          ...(p.tags || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [prospects, statusTab, selectedSegment, lineFilter, searchQuery]);

  // Batch Verification Pool (automatically skips already-validated leads)
  const unverifiedPool = useMemo(() => {
    const base =
      selectedSegment === "all"
        ? prospects
        : prospects.filter(
            (p) =>
              p.listName === selectedSegment ||
              (p.tags || []).includes(selectedSegment)
          );
    return base.filter((p) => !isValidatedProspect(p));
  }, [prospects, selectedSegment]);

  const batchTargets = useMemo(
    () => unverifiedPool.slice(0, Math.max(1, batchSize)),
    [unverifiedPool, batchSize]
  );

  const estimatedBatchCost = (batchTargets.length * LOOKUP_COST).toFixed(2);

  // Pagination math
  const totalPages = Math.max(1, Math.ceil(filteredProspects.length / perPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * perPage;
  const paginatedProspects = filteredProspects.slice(
    startIdx,
    startIdx + perPage
  );

  const selectedProspects = useMemo(
    () => prospects.filter((p) => selectedIds.includes(p.id)),
    [prospects, selectedIds]
  );

  const selectedSmsReady = useMemo(
    () =>
      selectedProspects.filter((p) => p.lineType === "mobile" || p.smsEligible),
    [selectedProspects]
  );

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllPage = () => {
    const pageIds = paginatedProspects.map((p) => p.id);
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleRunBatchVerify = async () => {
    if (batchTargets.length === 0) return;
    await verifyProspectsBatch({
      ids: batchTargets.map((p) => p.id),
      maxCount: batchTargets.length,
    });
  };

  const handleVerifySingle = async (prospect: Prospect) => {
    if (isValidatedProspect(prospect)) return;
    await verifyProspectsBatch({
      ids: [prospect.id],
      maxCount: 1,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvRawText(String(reader.result || ""));
      setCsvListName(file.name.replace(/\.csv$/i, "") || "CSV Import");
      setCsvModalOpen(true);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleConfirmCsvImport = (e: React.FormEvent) => {
    e.preventDefault();
    const count = importCsvText(csvRawText, csvListName);
    if (count > 0) {
      setCsvRawText("");
      setCsvModalOpen(false);
    }
  };

  const handleExportCsv = () => {
    const listToExport =
      selectedProspects.length > 0 ? selectedProspects : filteredProspects;
    const csv = exportProspectsToCsv(listToExport);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `voicel-prospects-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${listToExport.length} prospects to CSV`);
  };

  const handleCreateProspect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhone.trim()) return;
    addProspect({
      name: newName || "(no name)",
      company: newCompany || "Local Business",
      phone: formatUsPhone(newPhone),
      email: newEmail,
      website: newWebsite.replace(/^https?:\/\//i, "").replace(/\/$/, ""),
      address: newAddress,
      listName: newSegment || "Main List",
      tags: newSegment
        ? [newSegment.toLowerCase().replace(/\s+/g, "-")]
        : [],
      notes: newNotes,
    });
    setNewName("");
    setNewCompany("");
    setNewPhone("");
    setNewEmail("");
    setNewWebsite("");
    setNewAddress("");
    setNewNotes("");
    setAddModalOpen(false);
  };

  const routeToDialer = (prospectId: string, mode: "voice" | "sms") => {
    const idx = prospects.findIndex((p) => p.id === prospectId);
    if (idx !== -1) setActiveDialerIndex(idx);
    setDialerMode(mode);
  };

  const renderLineBadge = (p: Prospect) => {
    const type: LineType = p.lineType;
    if (type === "mobile" || p.smsEligible) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
          <CheckCircle2 className="w-2.5 h-2.5" />
          Mobile · SMS
        </span>
      );
    }
    if (type === "landline" || type === "voip" || type === "toll_free") {
      const label =
        type === "voip"
          ? "VoIP · Call"
          : type === "toll_free"
            ? "Toll-Free · Call"
            : "Landline · Call";
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-400/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">
          <Phone className="w-2.5 h-2.5" />
          {label}
        </span>
      );
    }
    if (type === "invalid") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-400">
          <Ban className="w-2.5 h-2.5" />
          Invalid
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/3 px-2 py-0.5 text-[10px] font-medium text-slate-400">
        <HelpCircle className="w-2.5 h-2.5" />
        Unverified
      </span>
    );
  };

  const renderStatusDot = (status: ProspectStatus) => {
    if (status === "Connected") return "bg-[#2DD4BF]";
    if (status === "Contacted") return "bg-[#2DD4BF]";
    if (status === "Call back") return "bg-amber-400";
    if (status === "Bad number" || status === "Do not call")
      return "bg-rose-400";
    return "bg-slate-400";
  };

  return (
    <div className="space-y-5">
      {/* TOP HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Prospects
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-white text-xs font-medium px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-slate-300" />
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setCsvModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Paste / Sample CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedIds.length === 0) {
                showToast("Select rows first to move prospects to Recycle bin");
                return;
              }
              deleteProspects(selectedIds);
              setSelectedIds([]);
            }}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-300 text-xs font-medium px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Recycle bin</span>
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add prospect</span>
          </button>
        </div>
      </div>

      {/* FOLDER-STYLE STATUS TABS */}
      <div className="border-b border-white/8 flex items-end gap-1 overflow-x-auto no-scrollbar">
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
              className={`px-3.5 py-2.5 text-xs rounded-t-xl border-t border-x transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                active
                  ? "bg-[#11151A] text-white font-semibold border-white/9 -mb-px"
                  : "bg-transparent text-slate-400 hover:text-slate-200 border-transparent font-medium"
              }`}
            >
              <span>{tab}</span>{" "}
              <span className={active ? "text-slate-300" : "text-slate-500"}>
                {statusCounts[tab]}
              </span>
            </button>
          );
        })}
      </div>

      {/* BATCH & SEGMENT CARRIER VERIFICATION BAR ($0.004 / $0 CACHED) */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2DD4BF]">
            <ShieldCheck className="w-4 h-4" />
            <span>
              PhoneValidator Batch Carrier Intelligence ($0.004/lookup · $0
              cached)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 tabular-nums">
            <span>Mobile/SMS: {lineCounts.mobile}</span>
            <span>Call-Only: {lineCounts.callOnly}</span>
            <span>Unverified: {lineCounts.unverified}</span>
            <span>Invalid: {lineCounts.invalid}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSegment}
            onChange={(e) => {
              setSelectedSegment(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] cursor-pointer"
          >
            <option value="all">All Lists & Segments</option>
            {availableSegments.map((seg) => (
              <option key={seg} value={seg}>
                {seg}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1">
            {BATCH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setBatchSize(preset)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border tabular-nums transition-colors cursor-pointer ${
                  batchSize === preset
                    ? "bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/8 text-slate-300 hover:border-white/16"
                }`}
              >
                Next {preset}
              </button>
            ))}
          </div>

          <input
            type="number"
            min={1}
            max={2000}
            value={batchSize}
            onChange={(e) =>
              setBatchSize(Math.max(1, Number(e.target.value) || 1))
            }
            aria-label="Custom batch size"
            className="w-20 bg-[#0B0D10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
          />

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedIds(batchTargets.map((p) => p.id));
                showToast(`Selected ${batchTargets.length} unverified leads`);
              }}
              disabled={batchTargets.length === 0 || isVerifyingBatch}
              className="px-3 py-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs text-slate-200 font-medium disabled:opacity-40 cursor-pointer"
            >
              Select Next {batchTargets.length}
            </button>

            <button
              type="button"
              onClick={handleRunBatchVerify}
              disabled={batchTargets.length === 0 || isVerifyingBatch}
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer tabular-nums"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {isVerifyingBatch
                  ? "Verifying..."
                  : `Verify ${batchTargets.length} (Est. $${estimatedBatchCost})`}
              </span>
            </button>
          </div>
        </div>

        {lastBatchSummary && (
          <div className="bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 rounded-xl px-3.5 py-2 text-xs text-[#2DD4BF] flex items-center gap-2 tabular-nums">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              Verified {lastBatchSummary.totalProcessed} numbers ·{" "}
              {lastBatchSummary.cacheHits} cached ($0) ·{" "}
              {lastBatchSummary.liveLookups} live ($
              {lastBatchSummary.estimatedCostUsd.toFixed(3)})
            </span>
          </div>
        )}
      </div>

      {/* BULK ACTION BAR WHEN ROWS ARE CHECKED */}
      {selectedIds.length > 0 && (
        <div className="bg-[#11151A] border border-[#2DD4BF]/40 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-white font-medium tabular-nums">
            {selectedIds.length} selected ({selectedSmsReady.length} Mobile /
            SMS-Ready)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                verifyProspectsBatch({
                  ids: selectedIds,
                  maxCount: selectedIds.length,
                })
              }
              disabled={isVerifyingBatch}
              className="px-3 py-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-200 font-medium cursor-pointer"
            >
              Verify Unchecked
            </button>

            <Link
              href="/dialer"
              onClick={() => {
                const target = selectedSmsReady[0] || selectedProspects[0];
                if (target) routeToDialer(target.id, "sms");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 text-[#2DD4BF] font-semibold"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>4-Phone SMS Blitz ({selectedSmsReady.length})</span>
            </Link>

            <Link
              href="/dialer"
              onClick={() => {
                if (selectedProspects[0]) {
                  routeToDialer(selectedProspects[0].id, "voice");
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Launch Power Dialer</span>
            </Link>
          </div>
        </div>
      )}

      {/* MAIN PROSPECTS TABLE CARD */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl overflow-hidden">
        {/* Search + Line-Type Filter Strip */}
        <div className="p-3.5 border-b border-white/7 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by name, company, phone, or email..."
              className="w-full bg-[#0B0D10] border border-white/8 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={lineFilter}
                onChange={(e) => {
                  setLineFilter(e.target.value as LineFilter);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-xs text-white outline-none cursor-pointer"
              >
                <option value="all" className="bg-[#11151A]">
                  Filters: All Line Types
                </option>
                <option value="sms_ready" className="bg-[#11151A]">
                  Mobile · SMS Ready ({lineCounts.mobile})
                </option>
                <option value="call_only" className="bg-[#11151A]">
                  Landline / VoIP · Call Only ({lineCounts.callOnly})
                </option>
                <option value="unverified" className="bg-[#11151A]">
                  Unverified Only ({lineCounts.unverified})
                </option>
                <option value="invalid" className="bg-[#11151A]">
                  Invalid / Bad # ({lineCounts.invalid})
                </option>
              </select>
            </div>

            <span className="text-xs text-slate-400 tabular-nums pl-1">
              {filteredProspects.length === 0
                ? "0 of 0"
                : `${startIdx + 1}-${Math.min(
                    startIdx + perPage,
                    filteredProspects.length
                  )} of ${filteredProspects.length}`}
            </span>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/7 text-[11px] font-medium text-slate-400">
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={
                      paginatedProspects.length > 0 &&
                      paginatedProspects.every((p) =>
                        selectedIds.includes(p.id)
                      )
                    }
                    onChange={toggleSelectAllPage}
                    className="accent-[#2DD4BF] w-3.5 h-3.5 rounded cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3">Phone & Carrier</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Campaign</th>
                <th className="py-3 px-3">Next step</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-3">Last call</th>
                <th className="py-3 px-3 text-right">Dials</th>
                <th className="py-3 pl-3 pr-4 text-right">Outreach</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {paginatedProspects.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-12 text-center text-xs text-slate-400"
                  >
                    No prospects match these filters. Import a CSV or adjust
                    your filter pills above.
                  </td>
                </tr>
              ) : (
                paginatedProspects.map((p) => {
                  const validated = isValidatedProspect(p);
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-white/2 transition-colors"
                    >
                      <td className="py-3.5 pl-4 pr-2 align-middle">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleRow(p.id)}
                          className="accent-[#2DD4BF] w-3.5 h-3.5 rounded cursor-pointer"
                        />
                      </td>

                      {/* Name & Company */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="font-semibold text-white">
                          {p.name || "(no name)"}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>{p.company || "-"}</span>
                          {p.website && (
                            <a
                              href={`https://${p.website.replace(/^https?:\/\//i, "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#2DD4BF] hover:underline"
                            >
                              <Globe className="w-3 h-3" />
                              <span>site</span>
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Phone + Locked Validation Badge (No Re-Check once validated) */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="text-slate-200 font-medium tabular-nums">
                          {p.phone}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {renderLineBadge(p)}
                          {!validated ? (
                            <button
                              type="button"
                              disabled={isVerifyingBatch}
                              onClick={() => handleVerifySingle(p)}
                              className="text-[10px] font-semibold text-[#2DD4BF] hover:underline disabled:opacity-40 cursor-pointer"
                            >
                              Verify ($0.004)
                            </button>
                          ) : (
                            p.carrier && (
                              <span className="text-[10px] text-slate-500">
                                {p.carrier}
                              </span>
                            )
                          )}
                        </div>
                      </td>

                      {/* Status Selector */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="inline-flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${renderStatusDot(
                              p.status
                            )}`}
                          />
                          <select
                            value={p.status}
                            onChange={(e) =>
                              updateProspect(p.id, {
                                status: e.target.value as ProspectStatus,
                              })
                            }
                            className="bg-transparent text-xs text-slate-200 outline-none cursor-pointer"
                          >
                            {STATUS_TABS.filter((s) => s !== "All").map((s) => (
                              <option
                                key={s}
                                value={s}
                                className="bg-[#11151A]"
                              >
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      {/* Campaign Pill */}
                      <td className="py-3.5 px-3 align-middle">
                        <select
                          value={p.campaign}
                          onChange={(e) =>
                            updateProspect(p.id, { campaign: e.target.value })
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium outline-none cursor-pointer ${
                            p.campaign === "Not added"
                              ? "bg-amber-500/15 text-amber-300 border border-amber-500/25"
                              : "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/30"
                          }`}
                        >
                          <option value="Not added" className="bg-[#11151A]">
                            Not added
                          </option>
                          {campaigns.map((c) => (
                            <option
                              key={c.id}
                              value={c.name}
                              className="bg-[#11151A]"
                            >
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Next Step */}
                      <td className="py-3.5 px-3 align-middle text-slate-400">
                        {p.nextStep || "-"}
                      </td>

                      {/* Owner */}
                      <td className="py-3.5 px-3 align-middle text-slate-400">
                        {p.owner || "Unassigned"}
                      </td>

                      {/* Last Call */}
                      <td className="py-3.5 px-3 align-middle">
                        <div className="text-slate-200">
                          {p.lastCallAt !== "-"
                            ? `${p.lastCallAt} · ${p.owner}`
                            : "-"}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.lastCallOutcome}
                        </div>
                      </td>

                      {/* Dials */}
                      <td className="py-3.5 px-3 align-middle text-right font-semibold text-white tabular-nums">
                        {p.dials}
                      </td>

                      {/* Direct Outreach Actions */}
                      <td className="py-3.5 pl-3 pr-4 align-middle text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDialModal(p.phone)}
                            disabled={p.lineType === "invalid"}
                            title="Quick Call"
                            className="p-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/8 text-slate-200 hover:text-white disabled:opacity-35 cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            href="/dialer"
                            onClick={() =>
                              routeToDialer(
                                p.id,
                                p.lineType === "mobile" || p.smsEligible
                                  ? "sms"
                                  : "voice"
                              )
                            }
                            title={
                              p.lineType === "mobile" || p.smsEligible
                                ? "Open in 4-Phone SMS Blitz"
                                : "Open in Power Dialer"
                            }
                            className={`p-1.5 rounded-lg border ${
                              p.lineType === "mobile" || p.smsEligible
                                ? "bg-[#2DD4BF]/10 border-[#2DD4BF]/30 text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                                : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION FOOTER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
        <div className="tabular-nums">
          Showing{" "}
          {filteredProspects.length === 0
            ? "0"
            : `${startIdx + 1}-${Math.min(
                startIdx + perPage,
                filteredProspects.length
              )}`}{" "}
          of {filteredProspects.length}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <span>Per page</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-[#11151A] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none cursor-pointer tabular-nums"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>

          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 bg-[#11151A] hover:bg-[#1A2027] disabled:opacity-40 border border-white/10 text-slate-200 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          <span className="tabular-nums text-slate-300">
            Page {safePage} of {totalPages}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 bg-[#11151A] hover:bg-[#1A2027] disabled:opacity-40 border border-white/10 text-slate-200 px-3 py-1.5 rounded-lg cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* IMPORT / PASTE CSV MODAL */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCsvImport}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Import Prospects CSV
              </h3>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-slate-400">
                Target List / Segment Name
              </label>
              <button
                type="button"
                onClick={() => {
                  setCsvRawText(SAMPLE_PROSPECTS_CSV);
                  setCsvListName("Texas Sample Leads");
                }}
                className="text-xs font-semibold text-[#2DD4BF] hover:underline cursor-pointer"
              >
                Load sample Texas leads CSV
              </button>
            </div>

            <input
              type="text"
              value={csvListName}
              onChange={(e) => setCsvListName(e.target.value)}
              placeholder="e.g. Houston Roofers"
              className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-slate-400">
                  CSV Rows (auto-maps Name, Company, Phone, Email, Website,
                  Address)
                </label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>Choose .csv file</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={csvRawText}
                onChange={(e) => setCsvRawText(e.target.value)}
                placeholder="Name,Company,Phone,Email,Website..."
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-xs font-mono text-slate-200 outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                Import Prospects
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD PROSPECT MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProspect}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Add New Prospect
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Marcus Vance"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="(702) 555-0144"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Company / Business
                </label>
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Apex Roofing LLC"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  List / Industry Tag
                </label>
                <input
                  type="text"
                  value={newSegment}
                  onChange={(e) => setNewSegment(e.target.value)}
                  placeholder="Roofing"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="owner@company.com"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Website
                </label>
                <input
                  type="text"
                  value={newWebsite}
                  onChange={(e) => setNewWebsite(e.target.value)}
                  placeholder="apexroofing.com"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Street Address
              </label>
              <input
                type="text"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="4100 W Flamingo Rd, Las Vegas, NV"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Notes</label>
              <textarea
                rows={2}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Context or opening hook..."
                className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                Save Prospect
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}