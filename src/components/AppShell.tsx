"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  Bot,
  BrainCircuit,
  Building2,
  Check,
  ChevronDown,
  Crown,
  ExternalLink,
  HelpCircle,
  Home,
  Inbox,
  Layers,
  Loader2,
  LogOut,
  MessageSquare,
  Phone,
  PhoneCall,
  Plus,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";
import LeadDetailDrawer from "@/components/LeadDetailDrawer";
import AiChloeCopilot from "@/components/AiChloeCopilot";
import ThemeToggle from "@/components/ThemeToggle";

const FOUNDER_EMAIL = "getvoicel@gmail.com";

const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Command", icon: Home },
  { href: "/prospects", label: "Prospects", icon: Users },
  { href: "/blitz", label: "6-Ch Blitz", icon: Zap },
  { href: "/dialer", label: "Power Dialer", icon: PhoneCall },
  { href: "/zoe", label: "AI Zoe <15s", icon: Bot },
  { href: "/nucleus", label: "Nucleus", icon: BrainCircuit },
  { href: "/agency", label: "Agency Cells", icon: Building2 },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/calls", label: "Calls", icon: Activity },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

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
  const {
    clientCells,
    activeCell,
    switchCell,
    wallet,
    userEmail,
    isCloudSynced,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    unreadMessagesCount,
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

  const resolvedEmail = (userEmail || sessionEmail || "").trim().toLowerCase();
  const isFounder = resolvedEmail === FOUNDER_EMAIL;
  const isLiveAccount = Boolean(resolvedEmail || isCloudSynced);
  const effectiveDialInput = keypadNumber || dialModalNumber;

  const houseCell =
    clientCells.find((c) => c.type === "house") || clientCells[0];
  const isViewingClientCell = activeCell.type === "client";

  const inboxBadgeTotal = unreadMessagesCount + openTicketsCount;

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

          <button
            type="button"
            onClick={() => switchCell(houseCell.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/15 px-3 py-1 font-mono text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to House View</span>
          </button>
        </div>
      )}

      {/* STICKY TOP WORKSPACE BAR */}
      <header className="sticky top-0 z-40 h-15 bg-[#0B0D10]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 lg:px-8 flex items-center gap-3 shrink-0">
        {/* 1. STATIONARY LEFT ZONE */}
        <div className="flex items-center gap-2.5 shrink-0 pr-3 border-r border-white/10">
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer max-w-40 sm:max-w-48 transition-colors"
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
                              : "hover:bg-[#2DD4BF]/10 text-slate-300"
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

        {/* 2. HORIZONTALLY SCROLLABLE MIDDLE MENU (PLUS LOCKED FOUNDER HQ TAB) */}
        <nav
          aria-label="Workspace navigation"
          className="flex-1 min-w-0 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-1.5 w-max pr-2">
            {WORKSPACE_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname?.startsWith(item.href));
              const showInboxBadge =
                item.href === "/inbox" && inboxBadgeTotal > 0;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {showInboxBadge && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#2DD4BF] text-[#0B0D10] font-mono text-[10px] font-extrabold tabular-nums">
                      {inboxBadgeTotal}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* STRICTLY RENDERED ONLY FOR getvoicel@gmail.com */}
            {isFounder && (
              <Link
                href="/founder"
                title="Founder Revenue, Tickets, Messages & Member Telemetry (getvoicel@gmail.com)"
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                  pathname?.startsWith("/founder")
                    ? "bg-amber-400/15 text-amber-300 border border-amber-400/45"
                    : "text-amber-300/90 hover:text-amber-200 border border-amber-400/20 bg-amber-400/6"
                }`}
              >
                <Crown className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span>Founder HQ</span>
                {openTicketsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-[#0B0D10] font-mono text-[10px] font-extrabold tabular-nums">
                    {openTicketsCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </nav>

        {/* 3. STATIONARY RIGHT ACTION ZONE (INCLUDES NOTIFICATIONS BELL) */}
        <div className="flex items-center gap-2 shrink-0 pl-2.5 border-l border-white/10">
          <Link
            href="/settings"
            title="Manage Stripe Billing & Usage Wallet"
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#11151A] hover:border-[#2DD4BF]/40 px-2.5 py-1.5 font-mono text-xs font-bold text-white"
          >
            <Wallet className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span className="tabular-nums">${wallet.balanceUsd.toFixed(2)}</span>
          </Link>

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

          <ThemeToggle />

          <button
            type="button"
            onClick={() => openDialModal("")}
            title="Open Quick Dial Keypad"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-3 py-1.5 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Dial</span>
          </button>

          <button
            type="button"
            onClick={() => setNewCampaignModalOpen(true)}
            title="Create New Campaign"
            className="hidden xl:inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 text-white font-semibold text-xs px-2.5 py-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Campaign</span>
          </button>

          {isLiveAccount ? (
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => void handleLogout()}
              title={`Signed in${resolvedEmail ? ` as ${resolvedEmail}` : ""} — Log out`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-300 text-slate-300 font-semibold text-xs px-2.5 py-1.5 transition-colors cursor-pointer"
            >
              {isLoggingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5 text-[#2DD4BF]" />
              )}
              <span className="hidden sm:inline">Log out</span>
            </button>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 hover:bg-[#2DD4BF]/20 text-[#2DD4BF] font-bold text-xs px-2.5 py-1.5"
              >
                Sign In
              </Link>
              <Link
                href="/"
                title="Exit Demo back to Homepage"
                className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 text-slate-300 hover:text-white font-semibold text-xs px-2.5 py-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span className="hidden sm:inline">Exit Demo</span>
              </Link>
            </>
          )}
        </div>
      </header>

      {/* MAIN PAGE CONTENT — BALANCED CALLCLOUD GUTTERS ACROSS ALL SCREENS */}
      <main className="flex-1 min-h-0 flex flex-col">
        {hasSelfManagedContainer ? (
          children
        ) : (
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        )}
      </main>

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
      <AiChloeCopilot />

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