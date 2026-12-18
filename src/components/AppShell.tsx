"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bot,
  BrainCircuit,
  Building2,
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  Home,
  Layers,
  Loader2,
  LogOut,
  Paperclip,
  Phone,
  PhoneCall,
  Plus,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";

const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Command", icon: Home },
  { href: "/prospects", label: "Prospects", icon: Users },
  { href: "/blitz", label: "6-Ch Blitz", icon: Zap },
  { href: "/dialer", label: "Power Dialer", icon: PhoneCall },
  { href: "/zoe", label: "AI Zoe <15s", icon: Bot },
  { href: "/nucleus", label: "Nucleus", icon: BrainCircuit },
  { href: "/agency", label: "Agency Cells", icon: Building2 },
  { href: "/calls", label: "Calls", icon: Activity },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const KEYPAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

function VoicelBrandMark({ className = "w-7 h-7" }: { className?: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/voicel-logo.png"
        alt="Voicel"
        onError={() => setImgFailed(true)}
        className={`${className} object-contain select-none`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      aria-label="Voicel"
      className={className}
    >
      <path d="M46 132L256 446L466 132L256 346L46 132Z" fill="#2DD4BF" />
      <path
        d="M142 186L264 62L196 190L256 250L392 178L256 308L142 186Z"
        fill="#2DD4BF"
      />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    clientCells,
    activeCell,
    switchCell,
    wallet,
    userEmail,
    isCloudSynced,
    bannerVisible,
    setBannerVisible,
    dialModalOpen,
    dialModalNumber,
    openDialModal,
    closeDialModal,
    placeOutboundCall,
    newCampaignModalOpen,
    setNewCampaignModalOpen,
    createCampaign,
    poolNumbers,
    allProspects,
    activeLeadDrawerId,
    setActiveLeadDrawerId,
    updateProspect,
    addProspectNote,
    uploadProspectFile,
    removeProspectAttachment,
    toastMessage,
    showToast,
  } = useVoicel();

  const [cellMenuOpen, setCellMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Floating Dial Modal state
  const [keypadNumber, setKeypadNumber] = useState("");
  const [isDialingKeypad, setIsDialingKeypad] = useState(false);

  // + New Campaign Modal state
  const [campName, setCampName] = useState("");
  const [campChannel, setCampChannel] = useState<"voice" | "sms" | "multi">(
    "multi"
  );
  const [campGroup, setCampGroup] = useState("Local Cell Pool");
  const [campVmDrop, setCampVmDrop] = useState(true);
  const [campAiBypass, setCampAiBypass] = useState(true);

  // Slide-over Lead Card Drawer state
  const [noteDraft, setNoteDraft] = useState("");
  const [isUploadingVault, setIsUploadingVault] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveDialInput = keypadNumber || dialModalNumber;

  const activeDrawerLead = activeLeadDrawerId
    ? allProspects.find((p) => p.id === activeLeadDrawerId) || null
    : null;

  const houseCell =
    clientCells.find((c) => c.type === "house") || clientCells[0];
  const isViewingClientCell = activeCell.type === "client";

  const handleLogoutOrExit = async () => {
    setIsLoggingOut(true);
    try {
      const sb = getBrowserSupabase();
      if (sb && (userEmail || isCloudSynced)) {
        await sb.auth.signOut();
        showToast("Signed out of Voicel");
        router.push("/login");
        return;
      }
      router.push("/");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleQuickKeypadCall = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = effectiveDialInput.trim();
    if (!target) return;
    setIsDialingKeypad(true);
    try {
      const res = await placeOutboundCall({ toPhone: target });
      showToast(
        res.mode === "twilio"
          ? `Dialing ${target} via Twilio (${res.fromNumber})`
          : `Simulated call to ${target} from ${res.fromNumber}`
      );
      setKeypadNumber("");
      closeDialModal();
    } finally {
      setIsDialingKeypad(false);
    }
  };

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campName.trim()) return;
    createCampaign({
      name: campName.trim(),
      channel: campChannel,
      callerGroup: campGroup,
      voicemailDrop: campVmDrop,
      aiScreenerBypass: campAiBypass,
    });
    setCampName("");
    setNewCampaignModalOpen(false);
  };

  const handleSaveDrawerNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDrawerLead || !noteDraft.trim()) return;
    addProspectNote(activeDrawerLead.id, noteDraft.trim(), "NOTE");
    setNoteDraft("");
  };

  const handleVaultFilePick = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeDrawerLead) return;
    setIsUploadingVault(true);
    try {
      await uploadProspectFile(activeDrawerLead.id, file);
    } finally {
      setIsUploadingVault(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-white flex flex-col">
      {/* =========================================================
          OPTIONAL CLIENT CELL ISOLATION STRIP ("← BACK TO HOUSE VIEW")
          ========================================================= */}
      {isViewingClientCell && houseCell && (
        <div
          className="border-b border-white/10 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundColor: `${activeCell.accentHex}14`,
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-200">
              Isolated Client Cell:{" "}
              <strong className="text-white">{activeCell.name}</strong> (
              {activeCell.niche})
            </span>
          </div>

          <button
            type="button"
            onClick={() => switchCell(houseCell.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/15 px-3 py-1 font-mono text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Voicel House View</span>
          </button>
        </div>
      )}

      {/* =========================================================
          DISMISSIBLE FEATURE / DEMO BANNER WITH BACK-TO-SITE LINK
          ========================================================= */}
      {bannerVisible && !isViewingClientCell && (
        <div className="bg-[#11151A] border-b border-white/8 px-4 py-2 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
            <span className="text-slate-300 truncate">
              <strong className="text-white">Voicel Living Cell OS:</strong>{" "}
              1 Offer Nucleus powers 6-Channel AI Blitz, WebRTC Power Dialer &amp;
              Sub-15s AI Zoe.
            </span>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#2DD4BF] hover:underline shrink-0 ml-1"
            >
              <span>← Back to voicel.xyz</span>
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            className="text-slate-500 hover:text-white shrink-0 cursor-pointer"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================
          STICKY TOP WORKSPACE BAR:
          [PINNED LEFT: <- Site + Voicel Logo + Cell Switcher]
          [SCROLLABLE MIDDLE ONLY: 10 Nav Tabs]
          [PINNED RIGHT: Wallet + Dial Keypad + Logout/Exit]
          ========================================================= */}
      <header className="sticky top-0 z-40 h-15 bg-[#0B0D10]/95 backdrop-blur-md border-b border-white/10 px-3 sm:px-5 flex items-center gap-3">
        {/* 1. STATIONARY LEFT ZONE (shrink-0 — NEVER SCROLLS!) */}
        <div className="flex items-center gap-2.5 shrink-0 pr-2 border-r border-white/10">
          <Link
            href="/"
            title="Back to Voicel Homepage"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#11151A] hover:bg-[#1A2027] hover:border-[#2DD4BF]/40 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span className="hidden sm:inline">Home</span>
          </Link>

          <Link
            href="/dashboard"
            className="flex items-center gap-2 shrink-0 group"
          >
            <VoicelBrandMark className="w-7 h-7 shrink-0" />
            <span className="font-mono text-sm font-extrabold tracking-wider text-white group-hover:text-[#2DD4BF] transition-colors">
              VOICEL
            </span>
          </Link>

          {/* 1-Click Agency Cell Switcher Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCellMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] hover:bg-[#1A2027] px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer max-w-40 sm:max-w-48"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeCell.accentHex }}
              />
              <span className="truncate">{activeCell.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {cellMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setCellMenuOpen(false)}
                />
                <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-white/12 bg-[#11151A] shadow-2xl p-2 z-50 space-y-1">
                  <div className="px-2.5 py-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <span>1-Click Living Cell Swap</span>
                    <Layers className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-1">
                    {clientCells.map((cell) => {
                      const selected = cell.id === activeCell.id;
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          onClick={() => {
                            switchCell(cell.id);
                            setCellMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            selected
                              ? "bg-[#2DD4BF]/15 text-white border border-[#2DD4BF]/40"
                              : "hover:bg-white/6 text-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: cell.accentHex }}
                            />
                            <div className="truncate">
                              <div className="font-bold truncate">
                                {cell.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {cell.type === "house"
                                  ? "Master House Cell"
                                  : `Client Cell · ${cell.niche}`}
                              </div>
                            </div>
                          </div>
                          {selected && (
                            <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-1 border-t border-white/8">
                    <Link
                      href="/agency"
                      onClick={() => setCellMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/10"
                    >
                      <span>+ Create or Clone Client Cell</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 2. HORIZONTALLY SCROLLABLE MIDDLE MENU ONLY (flex-1 min-w-0 overflow-x-auto) */}
        <nav
          aria-label="Workspace navigation"
          className="flex-1 min-w-0 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-1 w-max pr-2">
            {WORKSPACE_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname?.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35"
                      : "text-slate-400 hover:text-white hover:bg-white/6 border border-transparent"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* 3. STATIONARY RIGHT ACTION ZONE (shrink-0 — Wallet + Keypad + Logout) */}
        <div className="flex items-center gap-2 shrink-0 pl-2 border-l border-white/10">
          {/* Live Usage Wallet Badge */}
          <Link
            href="/settings"
            title="Manage Stripe Billing & Usage Wallet"
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#11151A] hover:border-[#2DD4BF]/40 px-2.5 py-1.5 font-mono text-xs font-bold text-white"
          >
            <Wallet className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span className="tabular-nums">${wallet.balanceUsd.toFixed(2)}</span>
          </Link>

          {/* Quick Dial Keypad Trigger */}
          <button
            type="button"
            onClick={() => openDialModal("")}
            title="Open Quick Dial Keypad"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-3 py-1.5 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Dial</span>
          </button>

          {/* + Campaign Trigger */}
          <button
            type="button"
            onClick={() => setNewCampaignModalOpen(true)}
            title="Create New Campaign"
            className="hidden xl:inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#11151A] hover:bg-[#1A2027] text-white font-semibold text-xs px-2.5 py-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Campaign</span>
          </button>

          {/* Log out (when authenticated) OR Exit Demo (when browsing sandbox) */}
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={() => void handleLogoutOrExit()}
            title={
              userEmail
                ? `Signed in as ${userEmail} — Click to log out`
                : "Exit workspace demo back to Voicel homepage"
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-200 text-slate-300 font-semibold text-xs px-2.5 py-1.5 transition-colors cursor-pointer"
          >
            {isLoggingOut ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogOut className="w-3.5 h-3.5 text-[#2DD4BF]" />
            )}
            <span className="hidden sm:inline">
              {userEmail || isCloudSynced ? "Log out" : "Exit Demo"}
            </span>
          </button>
        </div>
      </header>

      {/* =========================================================
          MAIN PAGE CONTENT
          ========================================================= */}
      <main className="flex-1">{children}</main>

      {/* =========================================================
          FLOATING QUICK DIAL KEYPAD MODAL
          ========================================================= */}
      {dialModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/12 bg-[#11151A] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#2DD4BF]">
                Quick Outbound Keypad
              </span>
              <button
                type="button"
                onClick={() => {
                  setKeypadNumber("");
                  closeDialModal();
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickKeypadCall} className="space-y-3">
              <input
                type="tel"
                value={effectiveDialInput}
                onChange={(e) => setKeypadNumber(e.target.value)}
                placeholder="(702) 555-0199"
                className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3.5 py-2.5 text-center font-mono text-base font-bold text-white outline-none focus:border-[#2DD4BF]"
              />

              <div className="grid grid-cols-3 gap-2">
                {KEYPAD_DIGITS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setKeypadNumber((prev) => `${prev || dialModalNumber}${d}`)
                    }
                    className="rounded-xl border border-white/8 bg-[#0B0D10] hover:bg-[#2DD4BF]/15 py-2.5 font-mono text-sm font-bold text-white cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isDialingKeypad || !effectiveDialInput.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 py-3 font-extrabold text-xs text-[#0B0D10] cursor-pointer"
              >
                {isDialingKeypad ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Phone className="w-4 h-4" />
                )}
                <span>Call via Local Cell Pool</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          + NEW CAMPAIGN MODAL
          ========================================================= */}
      {newCampaignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCampaign}
            className="w-full max-w-md rounded-2xl border border-white/12 bg-[#11151A] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#2DD4BF]">
                New Cell Campaign ({activeCell.name})
              </span>
              <button
                type="button"
                onClick={() => setNewCampaignModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Campaign Name
                </label>
                <input
                  type="text"
                  required
                  value={campName}
                  onChange={(e) => setCampName(e.target.value)}
                  placeholder="Southwest Solar + Speed-to-Lead"
                  className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3.5 py-2.5 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Channel Mode
                  </label>
                  <select
                    value={campChannel}
                    onChange={(e) =>
                      setCampChannel(
                        e.target.value as "voice" | "sms" | "multi"
                      )
                    }
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-2.5 text-white outline-none focus:border-[#2DD4BF]"
                  >
                    <option value="multi">6-Channel Blitz + Voice</option>
                    <option value="voice">Power Dialer Only</option>
                    <option value="sms">Direct Mobile SMS</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Caller ID Pool
                  </label>
                  <input
                    type="text"
                    value={campGroup}
                    onChange={(e) => setCampGroup(e.target.value)}
                    placeholder={`Local Pool (${poolNumbers.length})`}
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-2.5 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-white/8 bg-[#0B0D10] px-3.5 py-2.5 cursor-pointer">
                <span className="text-slate-200">1-Click Voicemail Drop</span>
                <input
                  type="checkbox"
                  checked={campVmDrop}
                  onChange={(e) => setCampVmDrop(e.target.checked)}
                  className="accent-[#2DD4BF] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-white/8 bg-[#0B0D10] px-3.5 py-2.5 cursor-pointer">
                <span className="text-slate-200">AI Screener Detection</span>
                <input
                  type="checkbox"
                  checked={campAiBypass}
                  onChange={(e) => setCampAiBypass(e.target.checked)}
                  className="accent-[#2DD4BF] w-4 h-4"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setNewCampaignModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] px-5 py-2 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
              >
                Launch Campaign
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          SLIDE-OVER LEAD CARD & 25 MB CLOUD FILE VAULT DRAWER
          ========================================================= */}
      {activeDrawerLead && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-lg bg-[#11151A] border-l border-white/12 h-full overflow-y-auto p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#2DD4BF]">
                  Living Lead Card · {activeDrawerLead.lineType}
                </span>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  {activeDrawerLead.name}
                </h2>
                <p className="text-xs text-slate-400">
                  {activeDrawerLead.company} ·{" "}
                  <span className="font-mono text-slate-200">
                    {activeDrawerLead.phone}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLeadDrawerId(null)}
                className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Social Handles & Contact Channels */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={activeDrawerLead.email || ""}
                  onChange={(e) =>
                    updateProspect(activeDrawerLead.id, {
                      email: e.target.value,
                    })
                  }
                  placeholder="owner@company.com"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Instagram Handle
                </label>
                <input
                  type="text"
                  value={activeDrawerLead.socials?.instagram || ""}
                  onChange={(e) =>
                    updateProspect(activeDrawerLead.id, {
                      socials: {
                        ...activeDrawerLead.socials,
                        instagram: e.target.value,
                      },
                    })
                  }
                  placeholder="@handle"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            {/* 25 MB Cloud File Vault */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0D10] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#2DD4BF]">
                  <Paperclip className="w-3.5 h-3.5" />
                  25 MB Cloud File Vault (
                  {(activeDrawerLead.attachments || []).length})
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleVaultFilePick}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingVault}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 px-2.5 py-1 text-[11px] font-extrabold text-[#0B0D10] cursor-pointer"
                >
                  {isUploadingVault ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  <span>Upload File</span>
                </button>
              </div>

              {(activeDrawerLead.attachments || []).length === 0 ? (
                <p className="text-xs text-slate-500">
                  Attach roof/solar audits, proposals, contracts, or screenshots
                  up to 25 MB.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {(activeDrawerLead.attachments || []).map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#11151A] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 truncate">
                        {att.dataUrl ? (
                          <a
                            href={att.dataUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#2DD4BF] hover:underline truncate block"
                          >
                            {att.name}
                          </a>
                        ) : (
                          <span className="font-semibold text-white truncate block">
                            {att.name}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-slate-400">
                          {att.typeLabel} · {att.sizeLabel} · {att.uploadedAt}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeProspectAttachment(activeDrawerLead.id, att.id)
                        }
                        className="text-slate-500 hover:text-rose-400 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Touch & Discovery Note History */}
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-white">
                <FileText className="w-3.5 h-3.5 text-[#2DD4BF]" />
                Timestamped Touch &amp; Call Notes
              </span>

              <form onSubmit={handleSaveDrawerNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Add a note to this Lead Card..."
                  className="flex-1 rounded-xl border border-white/10 bg-[#0B0D10] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
                <button
                  type="submit"
                  disabled={!noteDraft.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 px-3.5 py-2 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </form>

              <div className="space-y-2">
                {(activeDrawerLead.noteHistory || []).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-white/8 bg-[#0B0D10] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                      <span className="text-[#2DD4BF] font-bold uppercase">
                        {n.channel} · {n.author}
                      </span>
                      <span>{n.createdAt}</span>
                    </div>
                    <p className="text-slate-200 whitespace-pre-line">
                      {n.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          GLOBAL TOAST NOTIFICATION
          ========================================================= */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#2DD4BF]/45 bg-[#11151A] px-4 py-3 shadow-2xl flex items-center gap-2.5 text-xs font-semibold text-white">
          <span className="w-2 h-2 rounded-full bg-[#2DD4BF]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default AppShell;