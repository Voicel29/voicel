"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Bot,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronDown,
  Crown,
  ExternalLink,
  Globe,
  HelpCircle,
  Layers,
  Menu,
  Loader2,
  LogOut,
  MessageSquare,
  LayoutDashboard,
  Zap,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";
import LeadDetailDrawer from "@/components/LeadDetailDrawer";
import AiChloeCopilot from "@/components/AiChloeCopilot";
import ThemeToggle from "@/components/ThemeToggle";
import { useWhiteLabel } from "@/context/WhiteLabelContext";

const KEYPAD_DIGITS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "*",
  "0",
  "#",
];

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
  const { brand, isWhiteLabeled } = useWhiteLabel();
  const shellAccent =
    isWhiteLabeled && brand ? brand.accentHex : "#2DD4BF";
  const {
    clientCells,
    activeCell,
    switchCell,
    wallet,
    userEmail,
    isFounder,
    viewerRole,
    memberPermissions,
    isCloudSynced,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    openTicketsCount,
    dialModalOpen,
    dialModalNumber,
    openDialModal,
    closeDialModal,
    placeOutboundCall,
    launchPersonalPhoneCall,
    newCampaignModalOpen,
    setNewCampaignModalOpen,
    createCampaign,
    poolNumbers,
    toastMessage,
    showToast,
  } = useVoicel();

  const [cellMenuOpen, setCellMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string>("");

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

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb) return;

    let mounted = true;
    sb.auth.getUser().then(({ data }) => {
      if (mounted && data?.user?.email) {
        setSessionEmail(data.user.email);
      }
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setSessionEmail(session?.user?.email || "");
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleCommandShortcut = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setCommandPaletteOpen(true);
        setAccountMenuOpen(false);
        setNotifMenuOpen(false);
        setCellMenuOpen(false);
      }
      if (event.key === "Escape") {
        setCommandPaletteOpen(false);
        setAccountMenuOpen(false);
        setNotifMenuOpen(false);
        setCellMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleCommandShortcut);
    return () => window.removeEventListener("keydown", handleCommandShortcut);
  }, []);

  const resolvedEmail = (userEmail || sessionEmail || "").trim().toLowerCase();
  const isLiveAccount = Boolean(resolvedEmail || isCloudSynced);
  const effectiveDialInput = keypadNumber || dialModalNumber;

  const houseCell =
    clientCells.find((c) => c.type === "house") || clientCells[0];
  const isViewingClientCell = activeCell.type === "client";

  // Routes that already manage their own outer padding / fixed viewport container
  const hasSelfManagedContainer =
    pathname?.startsWith("/prospects") ||
    pathname?.startsWith("/blitz") ||
    pathname?.startsWith("/dialer");

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const sb = getBrowserSupabase();
      if (sb && isLiveAccount) {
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

  const handleQuickKeypadPersonalPhone = () => {
    const target = effectiveDialInput.trim();
    if (!target) return;
    launchPersonalPhoneCall({ phone: target });
    setKeypadNumber("");
    closeDialModal();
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

  const commandItems = [
    ...[
      { label: "Command Overview", detail: "/dashboard", kind: "route" as const, value: "/dashboard" },
      { label: "Analytics & Rep Quotas", detail: "/analytics", kind: "route" as const, value: "/analytics" },
      { label: "Lead Vault", detail: "/prospects", kind: "route" as const, value: "/prospects" },
      { label: "Calendar & Appointments", detail: "/calendar", kind: "route" as const, value: "/calendar" },
      { label: "Client Sites", detail: "/sites", kind: "route" as const, value: "/sites" },
      { label: "6-Ch Blitz", detail: "/blitz", kind: "route" as const, value: "/blitz" },
      { label: "Live Power Dialer", detail: "/dialer", kind: "route" as const, value: "/dialer" },
      { label: "Calls & Audio Recordings", detail: "/calls", kind: "route" as const, value: "/calls" },
      { label: "AI Zoe <15s", detail: "/zoe", kind: "route" as const, value: "/zoe" },
      { label: "Offer Nucleus Brain", detail: "/nucleus", kind: "route" as const, value: "/nucleus" },
      { label: "Manage Client Cells", detail: "/agency", kind: "route" as const, value: "/agency" },
    ],
    ...clientCells.map((cell) => ({
      label: `Switch to ${cell.name}`,
      detail: cell.type === "house" ? "Living Cell" : `Client Cell · ${cell.niche}`,
      kind: "cell" as const,
      value: cell.id,
    })),
    { label: "Quick Dial", detail: "Open outbound keypad", kind: "dial" as const, value: "" },
    { label: "+ New Campaign", detail: "Create in active cell", kind: "campaign" as const, value: "" },
  ];
  const filteredCommandItems = commandItems.filter((item) =>
    `${item.label} ${item.detail}`.toLowerCase().includes(commandQuery.trim().toLowerCase())
  );

  const executeCommandItem = (
    item: (typeof commandItems)[number]
  ) => {
    setCommandPaletteOpen(false);
    setCommandQuery("");
    if (item.kind === "route") {
      router.push(item.value);
    } else if (item.kind === "cell") {
      switchCell(item.value);
    } else if (item.kind === "dial") {
      openDialModal("");
    } else if (item.kind === "campaign") {
      setNewCampaignModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-white flex flex-col">
      {/* AGENCY CLIENT CELL CONTEXT BAR */}
      {isViewingClientCell && houseCell && (
        <div
          className="border-b border-white/10 px-5 sm:px-8 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 shrink-0"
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
              Client Cell:{" "}
              <strong className="text-white">{activeCell.name}</strong> (
              {activeCell.niche})
            </span>
          </div>

          {viewerRole === "owner" && (
          <button
            type="button"
            onClick={() => switchCell(houseCell.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/15 px-3 py-1 font-mono text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to House View</span>
          </button>
          )}
        </div>
      )}

      {/* MOBILE WORKSPACE HEADER */}
      <header className="md:hidden sticky top-0 z-40 h-14 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#262626] px-3 flex items-center justify-between gap-2 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
          <VoicelBrandMark className="w-7 h-7 shrink-0" />
          <span className="font-mono text-xs font-extrabold tracking-wider text-[#EDEDED]">
            VOICEL
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="min-w-0 max-w-[150px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#262626] bg-[#111111] px-2 py-1.5 text-[11px] font-semibold text-[#EDEDED]"
        >
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: activeCell.accentHex }} />
          <span className="truncate">{activeCell.name}</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#A1A1AA]" />
        </button>
        <div className="flex items-center gap-1.5 shrink-0">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => openDialModal("")}
            className="inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg bg-[#0D9488] px-2.5 text-xs font-bold text-white"
            aria-label="Open dialer"
          >
            <Phone className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex items-center justify-center min-h-10 min-w-10 rounded-lg border border-[#262626] bg-[#111111] text-[#EDEDED]"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* STICKY TOP WORKSPACE BAR */}
      <header className="hidden md:flex sticky top-0 z-40 h-15 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#262626] px-4 sm:px-6 lg:px-8 items-center gap-3 shrink-0">
        {/* 1. STATIONARY LEFT ZONE */}
        <div className="flex items-center gap-2.5 shrink-0 pr-3 border-r border-white/10">
          <Link href="/dashboard" className="flex items-center gap-2 shrink-0 group">
            {isWhiteLabeled && brand?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt={brand.brandName} className="w-7 h-7 rounded-lg object-contain shrink-0" />
            ) : (
              <VoicelBrandMark className="w-7 h-7 shrink-0" />
            )}
            <span className="font-mono text-sm font-extrabold tracking-wider text-white group-hover:text-[#2DD4BF] transition-colors">
              {isWhiteLabeled && brand ? brand.brandName : "VOICEL"}
            </span>
          </Link>

          <div className="flex items-center rounded-xl border border-white/12 bg-[#11151A]">
            <div className="relative">
              <button
                type="button"
                onClick={() => setCellMenuOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-l-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer max-w-40 sm:max-w-48 transition-colors ${
                  pathname?.startsWith("/agency")
                    ? "text-[#2DD4BF]"
                    : "text-white hover:text-[#2DD4BF]"
                }`}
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
                  <div className="fixed inset-0 z-40" onClick={() => setCellMenuOpen(false)} />
                  <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-white/12 bg-[#11151A] shadow-2xl p-2 z-50 space-y-1">
                    <div className="px-2.5 py-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      <span>1-Click Living Cell Swap</span>
                      <Layers className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-1">
                      {clientCells
                        .filter((cell) =>
                          viewerRole === "owner"
                            ? true
                            : cell.type === "client"
                        )
                        .map((cell) => {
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
                                : "hover:bg-[#2DD4BF]/10 text-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: cell.accentHex }}
                              />
                              <div className="truncate">
                                <div className="font-bold truncate">{cell.name}</div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {cell.type === "house" ? "Master House Cell" : `Client Cell · ${cell.niche}`}
                                </div>
                              </div>
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    {viewerRole === "owner" && (
                    <div className="pt-1 border-t border-white/8 space-y-1">
                      <Link
                        href="/agency"
                        onClick={() => setCellMenuOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/6"
                      >
                        <span>Manage All Client Cells</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        href="/agency"
                        onClick={() => setCellMenuOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/10"
                      >
                        <span>+ Create or Clone Client Cell</span>
                        <Plus className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                    )}
                  </div>
                </>
              )}
            </div>
            {viewerRole === "owner" && (
            <Link
              href="/nucleus"
              className={`inline-flex items-center gap-1 border-l border-white/12 px-2.5 py-1.5 text-xs font-bold rounded-r-xl transition-colors ${
                pathname?.startsWith("/nucleus")
                  ? "text-[#2DD4BF] bg-[#2DD4BF]/10"
                  : "text-slate-300 hover:text-[#2DD4BF]"
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>Brain</span>
            </Link>
            )}
          </div>
        </div>

        {/* 2. CENTER CHRONOLOGICAL 5-STEP WORKFLOW */}
        <nav aria-label="Primary workflow" className="flex-1 min-w-0 overflow-x-auto no-scrollbar flex justify-start xl:justify-center">
          <div className="flex items-center gap-1 xl:gap-1.5 whitespace-nowrap">
            {viewerRole !== "owner" ? (
              <>
                <Link href="/dashboard" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                  Dashboard
                </Link>
                <Link href="/zoe" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                  AI Zoe
                </Link>
                <Link href="/prospects" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                  Prospects
                </Link>
                <Link href="/sites" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                  Client Sites
                </Link>
                <Link href="/inbox" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                  Inbox / Support
                </Link>
                {viewerRole === "agency_team" && (
                  <>
                    <Link href="/blitz" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                      6-Ch Blitz
                    </Link>
                    <Link href="/dialer" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                      Power Dialer
                    </Link>
                  </>
                )}
                {viewerRole === "client_viewer" && memberPermissions.allowOutbound && (
                  <>
                    <Link href="/blitz" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                      6-Ch Blitz
                    </Link>
                    <Link href="/dialer" className="inline-flex items-center px-2 py-1.5 text-xs font-semibold text-slate-300 hover:text-[#2DD4BF]">
                      Power Dialer
                    </Link>
                  </>
                )}
              </>
            ) : (
              <>
            <div className="relative group">
              <Link
                href="/dashboard"
                style={
                  isWhiteLabeled &&
                  (pathname?.startsWith("/dashboard") ||
                    pathname?.startsWith("/analytics"))
                    ? { color: shellAccent, borderColor: shellAccent }
                    : undefined
                }
                className={`inline-flex items-center px-2 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  pathname?.startsWith("/dashboard") || pathname?.startsWith("/analytics")
                    ? "text-[#2DD4BF] border-[#2DD4BF]"
                    : "text-slate-400 border-transparent hover:text-white"
                }`}
              >
                Command
              </Link>
              <div className="absolute left-1/2 top-full -translate-x-1/2 hidden group-hover:block group-focus-within:block pt-2 z-50">
                <div className="w-56 rounded-xl border border-white/12 bg-[#11151A] p-1.5 shadow-2xl">
                  <Link href="/dashboard" className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF]">
                    Command Overview
                  </Link>
                  <Link href="/analytics" className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF]">
                    Analytics &amp; Rep Quotas
                  </Link>
                </div>
              </div>
            </div>

            <Link
              href="/prospects"
              style={
                isWhiteLabeled && pathname?.startsWith("/prospects")
                  ? { color: shellAccent, borderColor: shellAccent }
                  : undefined
              }
              className={`inline-flex items-center px-2 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                pathname?.startsWith("/prospects")
                  ? "text-[#2DD4BF] border-[#2DD4BF]"
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              Lead Vault
            </Link>

            <Link
              href="/calendar"
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                pathname?.startsWith("/calendar")
                  ? "text-[#2DD4BF] border-[#2DD4BF]"
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Calendar
            </Link>

            <Link
              href="/sites"
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                pathname?.startsWith("/sites")
                  ? "text-[#2DD4BF] border-[#2DD4BF]"
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Client Sites
            </Link>

            <Link
              href="/blitz"
              style={
                isWhiteLabeled && pathname?.startsWith("/blitz")
                  ? { color: shellAccent, borderColor: shellAccent }
                  : undefined
              }
              className={`inline-flex items-center px-2 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                pathname?.startsWith("/blitz")
                  ? "text-[#2DD4BF] border-[#2DD4BF]"
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              6-Ch Blitz
            </Link>

            <div className="relative group">
              <Link
                href="/dialer"
                style={
                  isWhiteLabeled &&
                  (pathname?.startsWith("/dialer") ||
                    pathname?.startsWith("/calls"))
                    ? { color: shellAccent, borderColor: shellAccent }
                    : undefined
                }
                className={`inline-flex items-center px-2 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  pathname?.startsWith("/dialer") || pathname?.startsWith("/calls")
                    ? "text-[#2DD4BF] border-[#2DD4BF]"
                    : "text-slate-400 border-transparent hover:text-white"
                }`}
              >
                Power Dialer
              </Link>
              <div className="absolute left-1/2 top-full -translate-x-1/2 hidden group-hover:block group-focus-within:block pt-2 z-50">
                <div className="w-56 rounded-xl border border-white/12 bg-[#11151A] p-1.5 shadow-2xl">
                  <Link href="/dialer" className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF]">
                    Live Power Dialer
                  </Link>
                  <Link href="/calls" className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF]">
                    Calls &amp; Audio Recordings
                  </Link>
                </div>
              </div>
            </div>

            <Link
              href="/zoe"
              style={
                isWhiteLabeled && pathname?.startsWith("/zoe")
                  ? { color: shellAccent, borderColor: shellAccent }
                  : undefined
              }
              className={`inline-flex items-center px-2 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                pathname?.startsWith("/zoe")
                  ? "text-[#2DD4BF] border-[#2DD4BF]"
                  : "text-slate-400 border-transparent hover:text-white"
              }`}
            >
              AI Zoe &lt;15s
            </Link>
              </>
            )}
          </div>
        </nav>

        {/* 3. STATIONARY RIGHT ACTION ZONE (INCLUDES NOTIFICATIONS BELL) */}
        <div className="flex items-center gap-2 shrink-0 pl-2.5 border-l border-white/10">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden lg:inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 px-2.5 py-1.5 text-xs text-slate-300 cursor-pointer"
            title="Open Command Palette (Ctrl+K or Cmd+K)"
          >
            <Search className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <kbd className="font-mono text-[10px] text-slate-400">
              {typeof navigator !== "undefined" && navigator.platform.toLowerCase().includes("mac")
                ? "⌘K"
                : "Ctrl+K"}
            </kbd>
          </button>
          {viewerRole === "owner" && (
          <Link
            href="/settings"
            title="Manage Stripe Billing & Usage Wallet"
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#11151A] hover:border-[#2DD4BF]/40 px-2.5 py-1.5 font-mono text-xs font-bold text-white"
          >
            <Wallet className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span className="tabular-nums">${wallet.balanceUsd.toFixed(2)}</span>
          </Link>
          )}

          {/* NOTIFICATIONS BELL & DROPDOWN POPOVER */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifMenuOpen((v) => !v)}
              title="Account Notifications, Tickets & Founder Updates"
              className="relative inline-flex items-center justify-center rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 p-2 text-slate-200 hover:text-white cursor-pointer transition-colors"
            >
              <Bell className="w-3.5 h-3.5 text-[#2DD4BF]" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#2DD4BF] text-[#0B0D10] font-mono text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount > 9
                    ? "9+"
                    : unreadNotificationsCount}
                </span>
              )}
            </button>

            {notifMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotifMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-white/12 bg-[#11151A] shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-[#0E1217] border-b border-white/8 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                        Account Alerts &amp; Support
                      </div>
                      <div className="text-xs font-bold text-white">
                        Notifications ({unreadNotificationsCount} unread)
                      </div>
                    </div>

                    {unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="rounded-lg bg-white/6 hover:bg-white/12 px-2 py-1 text-[10px] font-mono font-bold text-[#2DD4BF] cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-white/6">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        All caught up — no notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifMenuOpen(false);
                            if (n.href) {
                              router.push(n.href);
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              markNotificationRead(n.id);
                              setNotifMenuOpen(false);
                              if (n.href) router.push(n.href);
                            }
                          }}
                          className={`px-4 py-3 flex items-start gap-2.5 text-xs transition-colors cursor-pointer ${
                            n.read
                              ? "bg-[#11151A] hover:bg-white/4 opacity-80"
                              : "bg-[#0F1B1E] hover:bg-[#142428]"
                          }`}
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#0B0D10] border border-white/10 flex items-center justify-center text-[#2DD4BF] shrink-0 mt-0.5">
                            {n.kind === "zoe" ? (
                              <Bot className="w-3.5 h-3.5" />
                            ) : n.kind === "chloe" ? (
                              <Sparkles className="w-3.5 h-3.5" />
                            ) : n.kind === "dedupe" || n.kind === "verify" ? (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            ) : n.kind === "broadcast" ? (
                              <Crown className="w-3.5 h-3.5 text-amber-300" />
                            ) : n.kind === "ticket" ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                            ) : (
                              <Bell className="w-3.5 h-3.5" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white truncate">
                                {n.title}
                              </span>
                              {!n.read && (
                                <span className="w-2 h-2 rounded-full bg-[#2DD4BF] shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                              {n.body}
                            </p>
                            <div className="font-mono text-[10px] text-slate-500">
                              {n.createdAt}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 bg-[#0E1217] border-t border-white/8 grid grid-cols-3 gap-1.5 text-[11px]">
                    <Link
                      href="/inbox?tab=messages"
                      onClick={() => setNotifMenuOpen(false)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#11151A] hover:bg-white/8 border border-white/10 py-1.5 font-semibold text-slate-200"
                    >
                      <MessageSquare className="w-3 h-3 text-[#2DD4BF]" />
                      <span>Messages</span>
                    </Link>
                    <Link
                      href="/inbox?tab=tickets"
                      onClick={() => setNotifMenuOpen(false)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#11151A] hover:bg-white/8 border border-white/10 py-1.5 font-semibold text-slate-200"
                    >
                      <HelpCircle className="w-3 h-3 text-amber-300" />
                      <span>Tickets ({openTicketsCount})</span>
                    </Link>
                    <Link
                      href="/inbox?tab=notifications"
                      onClick={() => setNotifMenuOpen(false)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/35 py-1.5 font-bold text-[#2DD4BF]"
                    >
                      <span>View All</span>
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>

          {(viewerRole !== "client_viewer" || memberPermissions.allowOutbound) && (
          <button
            type="button"
            onClick={() => openDialModal("")}
            title="Open Quick Dial Keypad"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-3 py-1.5 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Dial</span>
          </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((open) => !open)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 px-2 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {isLiveAccount ? (
                <>
                  <span className="w-6 h-6 rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] flex items-center justify-center font-extrabold">
                    {(resolvedEmail[0] || "U").toUpperCase()}
                  </span>
                  <span className="hidden xl:inline max-w-32 truncate">{resolvedEmail}</span>
                </>
              ) : (
                <span className="rounded-lg bg-amber-400/10 border border-amber-400/30 px-2 py-1 font-mono text-[10px] text-amber-300">
                  Demo
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {accountMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setAccountMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-white/12 bg-[#11151A] shadow-2xl p-2 z-50 space-y-1">
                  {viewerRole === "owner" && (
                  <Link
                    href="/settings"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/6 hover:text-white"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    Settings &amp; Number Pool
                  </Link>
                  )}
                  {viewerRole === "owner" && (
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setNewCampaignModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    + New Campaign
                  </button>
                  )}
                  {isFounder && !isWhiteLabeled && (
                    <Link
                      href="/founder"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-400/10"
                    >
                      <span className="flex items-center gap-2">
                        <Crown className="w-3.5 h-3.5" />
                        Founder HQ
                      </span>
                      {openTicketsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-[#0B0D10] font-mono text-[9px] font-extrabold">
                          {openTicketsCount}
                        </span>
                      )}
                    </Link>
                  )}
                  <div className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-slate-300 border-t border-white/8 mt-1">
                    <span>Theme</span>
                    <ThemeToggle />
                  </div>
                  <Link
                    href="/"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/6 hover:text-white"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Marketing Site
                  </Link>
                  {isLiveAccount ? (
                    <button
                      type="button"
                      disabled={isLoggingOut}
                      onClick={() => void handleLogout()}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                    >
                      {isLoggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
                      Log out
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/10"
                    >
                      <UserRound className="w-3.5 h-3.5" />
                      Sign In
                    </Link>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[70] bg-black/70" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute right-0 top-0 h-full w-[min(86vw,320px)] bg-[#0A0A0A] border-l border-[#262626] p-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#262626]">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#EDEDED]">Navigation</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg border border-[#262626] text-[#EDEDED]" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="mt-3 grid gap-1">
              {[
                ["Command", "/dashboard"],
                ["Brain / Nucleus", "/nucleus"],
                ["Lead Vault", "/prospects"],
                ["Calendar", "/calendar"],
                ["Client Sites", "/sites"],
                ["6-Ch Blitz", "/blitz"],
                ["Power Dialer", "/dialer"],
                ["Calls", "/calls"],
                ["AI Zoe", "/zoe"],
                ["Inbox", "/inbox"],
                ["Settings", "/settings"],
              ].map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-11 flex items-center rounded-lg border px-3 text-sm font-semibold ${
                    pathname === href
                      ? "border-[#0D9488]/50 bg-[#0D9488]/10 text-[#14B8A6]"
                      : "border-transparent text-[#A1A1AA] hover:border-[#262626] hover:bg-[#111111] hover:text-[#EDEDED]"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* MAIN PAGE CONTENT — BALANCED CALLCLOUD GUTTERS ACROSS ALL SCREENS */}
      <main className="flex-1 min-h-0 flex flex-col pb-16 md:pb-0">
        {hasSelfManagedContainer ? (
          children
        ) : (
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        )}
      </main>

      {/* CTRL+K / CMD+K COMMAND PALETTE */}
      {commandPaletteOpen && (
        <div className="fixed inset-0 z-60 bg-black/75 backdrop-blur-xs flex items-start justify-center p-4 pt-[14vh]">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command Palette"
            className="w-full max-w-xl rounded-2xl border border-white/12 bg-[#11151A] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <Search className="w-4 h-4 text-[#2DD4BF] shrink-0" />
              <input
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredCommandItems[0]) {
                    executeCommandItem(filteredCommandItems[0]);
                  }
                }}
                placeholder="Jump to a route, switch a cell, dial, or launch..."
                className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
              <kbd className="rounded border border-white/10 bg-[#0B0D10] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ESC
              </kbd>
            </div>
            <div className="max-h-96 overflow-y-auto p-2">
              {filteredCommandItems.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-slate-400">
                  No matching commands
                </div>
              ) : (
                filteredCommandItems.map((item) => (
                  <button
                    key={`${item.kind}-${item.value}-${item.label}`}
                    type="button"
                    onClick={() => executeCommandItem(item)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#2DD4BF]/10 cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-white">{item.label}</span>
                    <span className="text-[10px] font-mono text-slate-500 truncate">
                      {item.detail}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* FLOATING QUICK DIAL KEYPAD MODAL (TWILIO + MY PHONE $0) */}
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

              <div className="grid grid-cols-1 gap-2 pt-1">
                <button
                  type="button"
                  disabled={!effectiveDialInput.trim()}
                  onClick={handleQuickKeypadPersonalPhone}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-50 py-2.5 font-extrabold text-xs text-[#0B0D10] cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Call via My Phone ($0 Credits · No 10DLC)</span>
                </button>

                <button
                  type="submit"
                  disabled={isDialingKeypad || !effectiveDialInput.trim()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 py-2.5 font-extrabold text-xs text-[#0B0D10] cursor-pointer"
                >
                  {isDialingKeypad ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Phone className="w-4 h-4" />
                  )}
                  <span>Call via Twilio Local Cell Pool</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* + NEW CAMPAIGN MODAL */}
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

      {/* FULL UNICORN LIVING LEAD CARD DRAWER */}
      <LeadDetailDrawer />

      {/* FLOATING AI CHLOE AUTONOMOUS OPERATOR PILL & SCHEDULER */}
      {viewerRole === "owner" && <AiChloeCopilot />}

      {/* MOBILE FIXED QUICK NAV */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 grid grid-cols-5 h-[64px] pb-[env(safe-area-inset-bottom)] border-t border-[#262626] bg-[#0A0A0A]/98 backdrop-blur-md"
      >
        {[
          { label: "Command", href: "/dashboard", icon: LayoutDashboard },
          { label: "Vault", href: "/prospects", icon: Layers },
          { label: "Blitz", href: "/blitz", icon: Zap },
          { label: "Dialer", href: "/dialer", icon: Phone },
          { label: "More", href: "", icon: Menu },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.href && pathname?.startsWith(item.href);
          if (!item.href) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex min-h-[52px] flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#A1A1AA]"
              >
                <Icon className="w-[18px] h-[18px]" />
                <span>{item.label}</span>
              </button>
            );
          }
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 text-[10px] font-semibold ${
                active ? "text-[#14B8A6]" : "text-[#A1A1AA]"
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* GLOBAL TOAST NOTIFICATION (OFFSET ABOVE BOTTOM-RIGHT FOR AI CHLOE PILL) */}
      {toastMessage && (
        <div className="fixed bottom-20 right-5 z-50 rounded-xl border border-[#2DD4BF]/45 bg-[#11151A] px-4 py-3 shadow-2xl flex items-center gap-2.5 text-xs font-semibold text-white">
          <span className="w-2 h-2 rounded-full bg-[#2DD4BF]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default AppShell;