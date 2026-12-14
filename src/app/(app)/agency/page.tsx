"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Copy,
  ArrowRight,
  Home,
  Users,
  CalendarCheck,
  Smartphone,
  DollarSign,
  CheckCircle2,
  Sparkles,
  Search,
  Bot,
  Zap,
  Dna,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";

export default function AgencyPage() {
  const router = useRouter();
  const {
    clientCells,
    activeCell,
    allProspects,
    wallet,
    switchCell,
    createClientCell,
    cloneClientCell,
  } = useVoicel();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "client" | "house">(
    "all"
  );

  // Spin up new Client Cell modal state
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [clientNiche, setClientNiche] = useState("");
  const [clientRetainer, setClientRetainer] = useState("3000");
  const [clientIcp, setClientIcp] = useState("");
  const [clientOffer, setClientOffer] = useState("");
  const [clientBooking, setClientBooking] = useState(
    "https://cal.com/client/15min"
  );

  // 10-Second Blueprint Clone modal state
  const [cloneSourceId, setCloneSourceId] = useState<string | null>(null);
  const [cloneName, setCloneName] = useState("");

  const agencyStats = useMemo(() => {
    const clients = clientCells.filter((c) => c.type === "client");
    const mrr = clients.reduce((sum, c) => sum + c.monthlyRetainerUsd, 0);
    const totalBooked = clientCells.reduce(
      (sum, c) => sum + c.bookedMeetings,
      0
    );
    const totalRented = clientCells.reduce((sum, c) => sum + c.rentedCells, 0);
    const totalMinutes = clientCells.reduce(
      (sum, c) => sum + c.minutesUsed,
      0
    );
    const estUsageUsd =
      totalRented * wallet.rentedCellRatePerMoUsd +
      totalMinutes * wallet.zoeRatePerMinUsd;

    return {
      clientCount: clients.length,
      mrr,
      totalBooked,
      totalRented,
      totalMinutes,
      estUsageUsd,
    };
  }, [
    clientCells,
    wallet.rentedCellRatePerMoUsd,
    wallet.zoeRatePerMinUsd,
  ]);

  const visibleCells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clientCells.filter((c) => {
      if (filterType !== "all" && c.type !== filterType) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.niche.toLowerCase().includes(q) ||
        c.nucleus.coreOffer.toLowerCase().includes(q)
      );
    });
  }, [clientCells, filterType, searchQuery]);

  const handleEnterCell = (
    cellId: string,
    destination: "/dashboard" | "/blitz" | "/zoe" | "/nucleus" = "/dashboard"
  ) => {
    switchCell(cellId);
    router.push(destination);
  };

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createClientCell({
      name: clientName,
      niche: clientNiche,
      monthlyRetainerUsd: Number(clientRetainer) || 2500,
      icpSummary: clientIcp,
      coreOffer: clientOffer,
      bookingLink: clientBooking,
    });
    setClientName("");
    setClientNiche("");
    setClientIcp("");
    setClientOffer("");
    setNewModalOpen(false);
    switchCell(created.id);
    router.push("/nucleus");
  };

  const handleCloneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloneSourceId) return;
    const cloned = cloneClientCell(cloneSourceId, cloneName);
    setCloneSourceId(null);
    setCloneName("");
    switchCell(cloned.id);
    router.push("/dashboard");
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] text-[10px] font-extrabold uppercase tracking-wider">
              Agency Command ($1,997/mo Tier)
            </span>
            <span className="text-xs text-slate-400">
              · Multi-Cell Biological Isolation
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-1">
            Agency View &amp; Living Client Cells
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Swap into any client workspace in 1 click—reloading leads, Offer
            Nucleus, 6-Channel AI Blitz &amp; AI Zoe cleanly—or jump right back
            to House View anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeCell.type === "client" && (
            <button
              type="button"
              onClick={() => handleEnterCell("house", "/dashboard")}
              className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Back to House View</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Spin Up Client Cell</span>
          </button>
        </div>
      </div>

      {/* AGENCY PORTFOLIO KPI STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Isolated Client Cells</span>
            <Building2 className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {agencyStats.clientCount}
          </p>
          <p className="text-[11px] text-slate-400">
            + 1 Voicel House Master Cell
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Client Retainer MRR</span>
            <DollarSign className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            ${agencyStats.mrr.toLocaleString()}/mo
          </p>
          <p className="text-[11px] text-[#2DD4BF]">
            Managed under 1 Agency seat
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Appointments Booked</span>
            <CalendarCheck className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {agencyStats.totalBooked}
          </p>
          <p className="text-[11px] text-slate-400">
            6-Ch Blitz + Dialer + AI Zoe
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cells &amp; Zoe Minutes</span>
            <Smartphone className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {agencyStats.totalRented} cells{" "}
            <span className="text-xs font-normal text-slate-400">
              · {agencyStats.totalMinutes}m
            </span>
          </p>
          <p className="text-[11px] text-slate-400">
            Est. usage: ${agencyStats.estUsageUsd.toFixed(2)} billed via wallet
          </p>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: `All Workspaces (${clientCells.length})` },
              {
                id: "client",
                label: `Client Cells (${agencyStats.clientCount})`,
              },
              { id: "house", label: "House View (1)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                filterType === tab.id
                  ? "bg-[#1A2027] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search client cell, niche, offer..."
            className="bg-[#0B0D10] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] w-full sm:w-64"
          />
        </div>
      </div>

      {/* CLIENT & HOUSE CELLS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleCells.map((cell) => {
          const isCurrent = cell.id === activeCell.id;
          const leadCount = allProspects.filter(
            (p) => (p.workspaceId || "house") === cell.id
          ).length;

          return (
            <div
              key={cell.id}
              className={`bg-[#11151A] rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                isCurrent
                  ? "border-[#2DD4BF]/55 shadow-lg"
                  : "border-white/8 hover:border-white/18"
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: cell.accentHex }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-white truncate">
                          {cell.name}
                        </h2>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Active View
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {cell.niche}
                        {cell.monthlyRetainerUsd > 0
                          ? ` · $${cell.monthlyRetainerUsd.toLocaleString()}/mo retainer`
                          : " · Internal Master Workspace"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCloneSourceId(cell.id);
                      setCloneName(`${cell.name} — Territory 2`);
                    }}
                    title="10-Second Cell Blueprint Clone"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer shrink-0"
                  >
                    <Copy className="w-3 h-3 text-[#2DD4BF]" />
                    <span>Clone</span>
                  </button>
                </div>

                {/* Nucleus Offer Snapshot */}
                <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3 text-xs space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#2DD4BF]" />
                    Cell Offer Nucleus
                  </span>
                  <p className="text-slate-200 line-clamp-2 leading-relaxed">
                    {cell.nucleus.coreOffer}
                  </p>
                </div>

                {/* Cell Telemetry Row */}
                <div className="grid grid-cols-4 gap-2 text-center bg-[#0B0D10] border border-white/6 rounded-xl py-2.5 px-2 text-xs">
                  <div>
                    <p className="font-mono font-bold text-white">
                      {leadCount}
                    </p>
                    <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Users className="w-3 h-3" /> Leads
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#2DD4BF]">
                      {cell.bookedMeetings}
                    </p>
                    <p className="text-[10px] text-slate-400">Booked</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-white">
                      {cell.rentedCells}
                    </p>
                    <p className="text-[10px] text-slate-400">Cells</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-white">
                      {cell.minutesUsed}m
                    </p>
                    <p className="text-[10px] text-slate-400">Zoe Mins</p>
                  </div>
                </div>
              </div>

              {/* 1-CLICK DEEP JUMP CONTROLS */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEnterCell(cell.id, "/blitz")}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-[#2DD4BF]" />
                    <span>Blitz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnterCell(cell.id, "/zoe")}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    <Bot className="w-3 h-3 text-[#2DD4BF]" />
                    <span>Zoe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnterCell(cell.id, "/nucleus")}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    <Dna className="w-3 h-3 text-[#2DD4BF]" />
                    <span>DNA</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleEnterCell(cell.id, "/dashboard")}
                  className={`flex-1 min-w-42.5 inline-flex items-center justify-center gap-1.5 font-extrabold text-xs py-2.5 px-4 rounded-xl transition-colors cursor-pointer ${
                    cell.type === "house"
                      ? "bg-white hover:bg-slate-100 text-[#0B0D10]"
                      : "bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10]"
                  }`}
                >
                  <span>
                    {cell.type === "house"
                      ? isCurrent
                        ? "Open House Dashboard"
                        : "Switch to House View"
                      : isCurrent
                        ? "Open Client Dashboard"
                        : "Enter Client View"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE NEW CLIENT CELL MODAL */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateClient}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Spin Up New Client Cell
              </h3>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Client Business Name
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Lone Star Solar Pros"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">
                  Industry / Niche
                </label>
                <input
                  type="text"
                  value={clientNiche}
                  onChange={(e) => setClientNiche(e.target.value)}
                  placeholder="Residential Solar"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  required
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">
                  Monthly Retainer ($)
                </label>
                <input
                  type="number"
                  value={clientRetainer}
                  onChange={(e) => setClientRetainer(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Target ICP (Optional)
              </label>
              <input
                type="text"
                value={clientIcp}
                onChange={(e) => setClientIcp(e.target.value)}
                placeholder="Texas homeowners with $250+/mo electric bills"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Client Core Offer (Seeds AI Blitz &amp; Zoe)
              </label>
              <textarea
                rows={2}
                value={clientOffer}
                onChange={(e) => setClientOffer(e.target.value)}
                placeholder="Free satellite solar savings audit + $1,000 installation credit"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
                required
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Client Booking Calendar URL
              </label>
              <input
                type="text"
                value={clientBooking}
                onChange={(e) => setClientBooking(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="px-4 py-2 text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 rounded-xl cursor-pointer"
              >
                Create &amp; Enter Client Cell →
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 10-SECOND CLONE BLUEPRINT MODAL */}
      {cloneSourceId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCloneSubmit}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                10-Second Cell Blueprint Clone
              </h3>
              <button
                type="button"
                onClick={() => setCloneSourceId(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Duplicates the Offer Nucleus, 6-Channel AI Blitz angles, and AI
              Zoe qualification script into a brand-new isolated client
              workspace.
            </p>
            <div>
              <label className="text-slate-400 block mb-1">
                New Client Workspace Name
              </label>
              <input
                type="text"
                value={cloneName}
                onChange={(e) => setCloneName(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCloneSourceId(null)}
                className="px-4 py-2 text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 rounded-xl cursor-pointer"
              >
                Clone &amp; Launch Cell →
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}