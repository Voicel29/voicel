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
  CheckSquare,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import LeadDetailDrawer from "@/components/LeadDetailDrawer";
import type { Prospect, ProspectStatus, BlitzChannel } from "@/lib/types";

type ChannelSegment =
  | "all"
  | "sms_ready"
  | "call_only"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "whatsapp"
  | "email";

const STATUS_TABS: ("All" | ProspectStatus)[] = [
  "All",
  "New",
  "Contacted",
  "Connected",
  "Call back",
  "Bad number",
  "Do not call",
];

const SAMPLE_MULTI_CHANNEL_CSV = `name,company,phone,email,instagram,facebook,tiktok,whatsapp,address,notes
Carlos Mendez,Sunbelt Roof & Solar,(702) 614-3329,carlos@sunbeltroofnv.com,@sunbeltroofnv,fb.com/sunbeltroofnv,@carlosroofs,+17026143329,"Las Vegas, NV",Running storm restoration ads on FB
Brianna Cole,Luxe Glow MedSpa,(210) 748-9921,brianna@luxeglowtx.com,@luxeglowmedspa,fb.com/luxeglowtx,@luxeglowtx,+12107489921,"San Antonio, TX",14 active Meta Lead Ads running
Devon Price,Bayou Cash Home Buyers,(713) 591-2240,devon@bayoucashhomes.com,@devonbuyshtx,fb.com/bayoucashhomes,@devonflipshtx,+17135912240,"Houston, TX",Acquisitions team looking for speed-to-lead`;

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
      return Boolean(s.whatsapp?.trim() || p.smsEligible);
    case "email":
      return Boolean(p.email?.trim());
  }
}

export default function ProspectsPage() {
  const router = useRouter();
  const csvFileRef = useRef<HTMLInputElement | null>(null);

  const {
    activeCell,
    prospects,
    addProspect,
    deleteProspects,
    importCsvText,
    verifyProspectsBatch,
    isVerifyingBatch,
    lastBatchSummary,
    setActiveLeadDrawerId,
    setActiveDialerIndex,
    setSelectedListFilter,
  } = useVoicel();

  const [statusTab, setStatusTab] = useState<"All" | ProspectStatus>("All");
  const [segment, setSegment] = useState<ChannelSegment>("all");
  const [listFilter, setListFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [csvBuffer, setCsvBuffer] = useState(SAMPLE_MULTI_CHANNEL_CSV);
  const [importListName, setImportListName] = useState("Multi-Channel Import");

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newIg, setNewIg] = useState("");
  const [newFb, setNewFb] = useState("");
  const [newTt, setNewTt] = useState("");
  const [newList, setNewList] = useState("Main List");

  const listNames = useMemo(() => {
    const names = new Set<string>();
    prospects.forEach((p) => {
      if (p.listName?.trim()) names.add(p.listName.trim());
    });
    return ["All", ...Array.from(names)];
  }, [prospects]);

  const segmentCounts = useMemo(() => {
    const counts: Record<ChannelSegment, number> = {
      all: prospects.length,
      sms_ready: 0,
      call_only: 0,
      instagram: 0,
      facebook: 0,
      tiktok: 0,
      whatsapp: 0,
      email: 0,
    };
    for (const p of prospects) {
      if (matchesSegment(p, "sms_ready")) counts.sms_ready++;
      if (matchesSegment(p, "call_only")) counts.call_only++;
      if (matchesSegment(p, "instagram")) counts.instagram++;
      if (matchesSegment(p, "facebook")) counts.facebook++;
      if (matchesSegment(p, "tiktok")) counts.tiktok++;
      if (matchesSegment(p, "whatsapp")) counts.whatsapp++;
      if (matchesSegment(p, "email")) counts.email++;
    }
    return counts;
  }, [prospects]);

  const unverifiedCount = useMemo(
    () =>
      prospects.filter(
        (p) => p.phone && p.lineType === "unverified" && !p.validatedAt
      ).length,
    [prospects]
  );

  const filteredProspects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prospects.filter((p) => {
      if (statusTab !== "All" && p.status !== statusTab) return false;
      if (listFilter !== "All" && p.listName !== listFilter) return false;
      if (!matchesSegment(p, segment)) return false;
      if (!q) return true;
      const hay = [
        p.name,
        p.company,
        p.phone,
        p.email,
        p.listName,
        p.carrier,
        p.notes,
        p.socials?.instagram,
        p.socials?.facebook,
        p.socials?.tiktok,
        p.socials?.whatsapp,
        ...(p.tags || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [prospects, statusTab, listFilter, segment, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleSelected =
    filteredProspects.length > 0 &&
    filteredProspects.every((p) => selectedIds.includes(p.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredProspects.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...filteredProspects.map((p) => p.id),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvBuffer(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCommitCsvImport = (e: React.FormEvent) => {
    e.preventDefault();
    const count = importCsvText(csvBuffer, importListName || "CSV Import");
    if (count > 0) {
      setListFilter(importListName || "CSV Import");
      setImportModalOpen(false);
    }
  };

  const handleAddSingleLead = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addProspect({
      name: newName,
      company: newCompany,
      phone: newPhone,
      email: newEmail,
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
    setNewIg("");
    setNewFb("");
    setNewTt("");
    setAddModalOpen(false);
    setActiveLeadDrawerId(created.id);
  };

  const handleExportCsv = () => {
    const header =
      "name,company,phone,lineType,carrier,email,instagram,facebook,tiktok,whatsapp,listName,status,notes";
    const rows = filteredProspects.map((p) =>
      [
        p.name,
        p.company,
        p.phone,
        p.lineType,
        p.carrier,
        p.email,
        p.socials?.instagram || "",
        p.socials?.facebook || "",
        p.socials?.tiktok || "",
        p.socials?.whatsapp || "",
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
    };
    const chosenChannel = channelMap[segment];
    if (listFilter !== "All") {
      setSelectedListFilter(listFilter);
    }
    router.push(
      `/blitz?channel=${chosenChannel}${
        listFilter !== "All"
          ? `&list=${encodeURIComponent(listFilter)}`
          : ""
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
      accent: "border-white/15 text-white",
    },
    {
      id: "sms_ready",
      label: "SMS-Ready Mobile",
      count: segmentCounts.sms_ready,
      accent: "border-emerald-500/30 text-emerald-300",
    },
    {
      id: "call_only",
      label: "Landline / Call-Only",
      count: segmentCounts.call_only,
      accent: "border-amber-500/30 text-amber-300",
    },
    {
      id: "instagram",
      label: "AtSign DM",
      count: segmentCounts.instagram,
      accent: "border-pink-500/30 text-pink-300",
    },
    {
      id: "facebook",
      label: "Facebook DM",
      count: segmentCounts.facebook,
      accent: "border-blue-500/30 text-blue-300",
    },
    {
      id: "tiktok",
      label: "TikTok DM",
      count: segmentCounts.tiktok,
      accent: "border-cyan-400/30 text-cyan-200",
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      count: segmentCounts.whatsapp,
      accent: "border-teal-400/30 text-teal-200",
    },
    {
      id: "email",
      label: "Direct Email",
      count: segmentCounts.email,
      accent: "border-sky-400/30 text-sky-300",
    },
  ];

  return (
    <div className="space-y-5">
      {/* HEADER ROW */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.name} · Segmented Lead Vault
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            Prospects & Multi-Channel Lists
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Import once — segment automatically across SMS, Voice, WhatsApp,
            AtSign, Facebook, TikTok & Email. Click any lead to open its full
            card, notes & files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-white font-semibold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Import CSV</span>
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
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-bold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>
              Blitz Segment ({filteredProspects.length}) →
            </span>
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

      {/* PHONEVALIDATOR $0.004 CACHE GUARD STRIP */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs">
          <div className="w-8 h-8 rounded-xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-white font-semibold">
              Carrier & SMS Line Verification ·{" "}
              <span className="text-[#2DD4BF]">$0 Duplicate Cache Guard</span>
            </p>
            <p className="text-[11px] text-slate-400">
              {unverifiedCount > 0 ? (
                <>
                  {unverifiedCount} unverified number(s) in {activeCell.name} ·
                  Est. live lookup:{" "}
                  <strong className="text-slate-200">
                    ${(unverifiedCount * 0.004).toFixed(3)}
                  </strong>{" "}
                  (cached numbers cost $0.000)
                </>
              ) : (
                "All phone numbers in this Cell are verified and permanently locked ($0 billed)."
              )}
              {lastBatchSummary && (
                <span className="ml-2 text-[#2DD4BF]">
                  · Last batch: {lastBatchSummary.totalProcessed} checked (
                  {lastBatchSummary.cacheHits} cached)
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedIds.length > 0 && (
            <button
              type="button"
              disabled={isVerifyingBatch}
              onClick={() => verifyProspectsBatch({ ids: selectedIds })}
              className="bg-[#1A2027] hover:bg-[#232B35] border border-white/10 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer disabled:opacity-40"
            >
              Verify Selected ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            disabled={isVerifyingBatch || unverifiedCount === 0}
            onClick={() => verifyProspectsBatch({ maxCount: 50 })}
            className="bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 text-[#2DD4BF] text-xs font-bold px-3.5 py-1.5 rounded-lg cursor-pointer disabled:opacity-40"
          >
            {isVerifyingBatch
              ? "Verifying..."
              : unverifiedCount > 0
                ? `Verify Unchecked (${Math.min(50, unverifiedCount)})`
                : "All Verified ✓"}
          </button>
        </div>
      </div>

      {/* 6-CHANNEL SOCIAL & LINE SEGMENTATION PILLS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {SEGMENT_PILLS.map((pill) => {
          const active = segment === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setSegment(pill.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? `bg-[#1A2027] ${pill.accent} shadow-sm`
                  : "bg-[#11151A] border-white/7 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>{pill.label}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-black/40 font-mono text-[10px] text-slate-200">
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* PIPELINE FOLDER TABS + LIST FILTER + SEARCH */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl overflow-hidden">
        <div className="px-4 pt-3 pb-3 border-b border-white/7 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1A2027] text-white font-semibold"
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
              onChange={(e) => setListFilter(e.target.value)}
              className="bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
            >
              {listNames.map((ln) => (
                <option key={ln} value={ln}>
                  {ln === "All" ? `All Lists (${prospects.length})` : `List: ${ln}`}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search lead, @handle, list..."
                className="bg-[#0B0D10] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] w-56"
              />
            </div>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  deleteProspects(selectedIds);
                  setSelectedIds([]);
                }}
                className="inline-flex items-center gap-1 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete ({selectedIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* PROSPECTS TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/7 bg-[#0E1217] text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 w-9">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    className="accent-[#2DD4BF] rounded cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3">Lead & List</th>
                <th className="py-3 px-3">Phone & Carrier Line</th>
                <th className="py-3 px-3">Segmented Channels</th>
                <th className="py-3 px-3">Stage</th>
                <th className="py-3 px-3">Card Vault</th>
                <th className="py-3 px-4 text-right">Quick Launch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 text-xs">
              {filteredProspects.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-slate-400 text-xs"
                  >
                    No leads match this channel segment or list filter. Click{" "}
                    <strong className="text-white">Import CSV</strong> or switch
                    segments above.
                  </td>
                </tr>
              ) : (
                filteredProspects.map((p, idx) => {
                  const s = p.socials || {};
                  const notesCount =
                    (p.noteHistory?.length || 0) + (p.notes ? 1 : 0);
                  const filesCount = p.attachments?.length || 0;
                  const checked = selectedIds.includes(p.id);

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setActiveLeadDrawerId(p.id)}
                      className={`hover:bg-white/3 transition-colors cursor-pointer ${
                        checked ? "bg-[#2DD4BF]/5" : ""
                      }`}
                    >
                      <td
                        className="py-3.5 px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(p.id)}
                          className="accent-[#2DD4BF] rounded cursor-pointer"
                        />
                      </td>

                      {/* Lead & List */}
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-white">{p.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {p.company} ·{" "}
                          <span className="text-[#2DD4BF]">{p.listName}</span>
                        </p>
                      </td>

                      {/* Phone & Locked Carrier Badge */}
                      <td className="py-3.5 px-3">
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

                      {/* Segmented Social & Messaging Badges */}
                      <td className="py-3.5 px-3">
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
                          {p.email && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-bold">
                              MAIL
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Stage */}
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-1 rounded-md bg-white/6 text-slate-200 text-[11px] font-semibold">
                          {p.status}
                        </span>
                      </td>

                      {/* Notes & Files Count */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2 text-[11px] text-slate-300">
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

                      {/* Quick Actions */}
                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDialerIndex(idx);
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
                            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] cursor-pointer"
                          >
                            Card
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
      </div>

      {/* SLIDE-OVER LEAD CARD DRAWER */}
      <LeadDetailDrawer />

      {/* MULTI-CHANNEL CSV IMPORT MODAL */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCommitCsvImport}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">
                  Import & Auto-Segment Leads ({activeCell.name})
                </h3>
                <p className="text-xs text-slate-400">
                  Auto-detects Name, Company, Phone, Email, AtSign, Facebook,
                  TikTok, WhatsApp & Notes columns.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Target List / Segment Name
                </label>
                <input
                  type="text"
                  value={importListName}
                  onChange={(e) => setImportListName(e.target.value)}
                  placeholder="e.g. Southwest Contractors"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  required
                />
              </div>

              <div className="flex items-end gap-2">
                <input
                  ref={csvFileRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => csvFileRef.current?.click()}
                  className="w-full bg-[#1A2027] hover:bg-[#232B35] border border-white/10 text-white font-semibold text-xs py-2 px-3 rounded-lg cursor-pointer"
                >
                  Choose .CSV File from Computer
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">
                CSV Data Preview / Paste Buffer
              </label>
              <textarea
                rows={7}
                value={csvBuffer}
                onChange={(e) => setCsvBuffer(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 font-mono text-[11px] text-slate-200 outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-[#2DD4BF]" />
                Automatically maps social columns into 6-Channel AI Blitz
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-3.5 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Import & Segment Leads
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ADD SINGLE LEAD MODAL */}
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Elena Rostova"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  required
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Company
                </label>
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Silver State Roofing"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="(702) 555-0192"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="elena@company.com"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1 mb-1">
                  <AtSign className="w-3 h-3 text-pink-400" /> AtSign
                </label>
                <input
                  type="text"
                  value={newIg}
                  onChange={(e) => setNewIg(e.target.value)}
                  placeholder="@handle"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1 mb-1">
                  <MessageSquare className="w-3 h-3 text-blue-400" /> Facebook
                </label>
                <input
                  type="text"
                  value={newFb}
                  onChange={(e) => setNewFb(e.target.value)}
                  placeholder="fb.com/page"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  TikTok Handle
                </label>
                <input
                  type="text"
                  value={newTt}
                  onChange={(e) => setNewTt(e.target.value)}
                  placeholder="@creator"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1 mb-1">
                  <Mail className="w-3 h-3 text-[#2DD4BF]" /> List Name
                </label>
                <input
                  type="text"
                  value={newList}
                  onChange={(e) => setNewList(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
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
                Save & Open Card
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}