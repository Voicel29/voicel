"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Users,
  PhoneCall,
  BarChart3,
  Radio,
  Settings,
  Phone,
  Plus,
  Compass,
  X,
  Sparkles,
  HelpCircle,
  Mic,
  Check,
  Delete,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { CallOutcome } from "@/lib/types";
import { formatUsPhone } from "@/lib/supabase";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/prospects", label: "Prospects", icon: Users },
  { href: "/dialer", label: "Power Dialer", icon: Radio },
  { href: "/calls", label: "Calls", icon: PhoneCall },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

const KEYPAD_KEYS = [
  { digit: "1", sub: "" },
  { digit: "2", sub: "ABC" },
  { digit: "3", sub: "DEF" },
  { digit: "4", sub: "GHI" },
  { digit: "5", sub: "JKL" },
  { digit: "6", sub: "MNO" },
  { digit: "7", sub: "PQRS" },
  { digit: "8", sub: "TUV" },
  { digit: "9", sub: "WXYZ" },
  { digit: "*", sub: "" },
  { digit: "0", sub: "+" },
  { digit: "#", sub: "" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const {
    poolNumbers,
    goals,
    bannerVisible,
    setBannerVisible,
    dialModalOpen,
    dialModalNumber,
    openDialModal,
    closeDialModal,
    newCampaignModalOpen,
    setNewCampaignModalOpen,
    pickOutboundNumber,
    placeOutboundCall,
    logCallDisposition,
    createCampaign,
    toastMessage,
    showToast,
  } = useVoicel();

  const [logoFailed, setLogoFailed] = useState(false);

  // Floating Dial Modal state
  const [dialInput, setDialInput] = useState("");
  const [selectedFromId, setSelectedFromId] = useState("");
  const [callActive, setCallActive] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [activeFromPhone, setActiveFromPhone] = useState("(702) 800-5963");

  // Voicemail / Screener recorder modal
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [isRecordingDrop, setIsRecordingDrop] = useState(false);

  // Quick Ask / Shortcuts drawer
  const [helpOpen, setHelpOpen] = useState(false);

  // New Campaign modal state
  const [campName, setCampName] = useState("");
  const [campChannel, setCampChannel] = useState<"voice" | "sms" | "multi">(
    "voice"
  );
  const [campGroup, setCampGroup] = useState("Southwest Local");
  const [campVmDrop, setCampVmDrop] = useState(true);
  const [campScreener, setCampScreener] = useState(true);

  useEffect(() => {
    if (dialModalOpen) {
      setDialInput(dialModalNumber || "");
    }
  }, [dialModalOpen, dialModalNumber]);

  useEffect(() => {
    if (!callActive) return;
    const interval = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callActive]);

  const matchedCaller = pickOutboundNumber(
    dialInput,
    selectedFromId || undefined
  );

  const handleStartQuickCall = async () => {
    if (!dialInput.trim()) return;
    const res = await placeOutboundCall({
      toPhone: dialInput,
      fromNumber: matchedCaller?.e164,
    });
    setActiveFromPhone(res.fromNumber);
    setCallSeconds(0);
    setCallActive(true);
  };

  const handleQuickDisposition = (outcome: CallOutcome) => {
    logCallDisposition({
      prospectId: null,
      phone: dialInput,
      prospectName: formatUsPhone(dialInput),
      company: "Direct Dial",
      fromNumber: activeFromPhone,
      outcome,
      durationSec: callSeconds,
    });
    setCallActive(false);
    setCallSeconds(0);
    closeDialModal();
  };

  const handleCreateCampaignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createCampaign({
      name: campName || "Q1 Local Outreach",
      channel: campChannel,
      callerGroup: campGroup,
      voicemailDrop: campVmDrop,
      aiScreenerBypass: campScreener,
    });
    setCampName("");
    setNewCampaignModalOpen(false);
    router.push("/dialer");
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#E2E8F0] flex flex-col selection:bg-[#2DD4BF]/25 selection:text-[#2DD4BF]">
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 h-14 bg-[#0B0D10]/95 backdrop-blur-md border-b border-white/7 px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
          {/* Voicel Brand Mark */}
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
          >
            {!logoFailed ? (
              <img
                src="/voicel-logo.png"
                alt="Voicel"
                onError={() => setLogoFailed(true)}
                className="h-8 w-8 object-contain"
              />
            ) : (
              <svg
                viewBox="0 0 40 40"
                className="h-7 w-7 text-[#2DD4BF]"
                fill="none"
              >
                <path
                  d="M4 10L20 34L36 10L20 26L4 10Z"
                  fill="currentColor"
                />
                <path
                  d="M12 13L23 6L17 15L20 18L29 13L20 22L12 13Z"
                  fill="currentColor"
                  opacity="0.88"
                />
              </svg>
            )}
            <span className="text-sm font-bold tracking-[0.16em] text-white uppercase hidden sm:inline">
              VOICEL
            </span>
          </Link>

          {/* Primary Navigation Links */}
          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-[#1A2027] text-white font-semibold"
                      : "text-slate-400 hover:text-slate-200 hover:bg-white/3"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => openDialModal("")}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] text-slate-300 hover:text-white hover:bg-white/4 transition-colors cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Dial a number</span>
          </button>

          <button
            type="button"
            onClick={() => setNewCampaignModalOpen(true)}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-[13px] px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>New campaign</span>
          </button>

          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-white/8 text-[13px] text-slate-300">
            <Compass className="w-4 h-4 text-slate-400" />
            <span>{goals.repName}</span>
          </div>
        </div>
      </header>

      {/* FEATURE ANNOUNCEMENT BANNER */}
      {bannerVisible && (
        <div className="max-w-[1400px] w-full mx-auto px-4 lg:px-8 pt-4">
          <div className="bg-[#11151A] border border-white/8 border-l-[3px] border-l-[#2DD4BF] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-[13px] leading-relaxed text-slate-300">
              <strong className="text-white font-semibold">
                New: Voicel now gets you past AI call screeners, and can leave
                your voicemails for you.
              </strong>{" "}
              When a screener picks up, we play your message and put the person
              through to you if they answer. On campaigns with voicemail drops
              turned on, we also leave your voicemail at the beep.
            </p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setRecorderOpen(true)}
                className="bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Record now
              </button>
              <button
                type="button"
                onClick={() => setBannerVisible(false)}
                aria-label="Dismiss banner"
                className="text-slate-400 hover:text-white p-1 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN PAGE CONTENT */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 lg:px-8 py-6">
        {children}
      </main>

      {/* FLOATING BOTTOM-RIGHT ASK & HELP PILLS */}
      <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setHelpOpen((prev) => !prev)}
          className="flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-medium px-3.5 py-2 rounded-full shadow-lg transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
          <span>Ask</span>
        </button>
        <button
          type="button"
          onClick={() => setHelpOpen((prev) => !prev)}
          aria-label="Workspace shortcuts"
          className="w-8 h-8 rounded-full bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-slate-300 hover:text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {/* SHORTCUTS & SYSTEM GUARDRAILS POPOVER */}
      {helpOpen && (
        <div className="fixed bottom-16 right-4 z-40 w-80 bg-[#11151A] border border-white/12 rounded-2xl p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#2DD4BF] uppercase tracking-wider">
              Voicel Engine Guardrails
            </span>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
            <li>
              <strong className="text-white">$0 Duplicate Cache:</strong>{" "}
              PhoneValidator checks Supabase first so verified numbers are never
              billed twice.
            </li>
            <li>
              <strong className="text-white">Record-From-Answer:</strong> Twilio
              calls only start recording on pickup, saving ~15% on unanswered
              rings.
            </li>
            <li>
              <strong className="text-white">4-Phone SMS Blitz:</strong>{" "}
              Round-robins 20 texts/day per SIM to keep carrier reputation
              clean.
            </li>
          </ul>
        </div>
      )}

      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#11151A] border border-[#2DD4BF]/40 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#2DD4BF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* FLOATING DIAL A NUMBER KEYPAD MODAL */}
      {dialModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Precision Dialer
                </h3>
                <p className="text-[11px] text-slate-400">
                  Local presence caller ID rotation active
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCallActive(false);
                  closeDialModal();
                }}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Caller ID Selector */}
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Dialing from (Twilio BYOC Pool)
              </label>
              <select
                value={selectedFromId}
                onChange={(e) => setSelectedFromId(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              >
                <option value="">
                  Auto Local Match ({matchedCaller?.phone || "(702) 800-5963"})
                </option>
                {poolNumbers.map((num) => (
                  <option key={num.id} value={num.id}>
                    {num.phone} · {num.dialsToday}/{num.dailyCap} today
                  </option>
                ))}
              </select>
            </div>

            {/* Number Display */}
            <div className="bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-3 flex items-center justify-between">
              <input
                type="tel"
                value={dialInput}
                onChange={(e) => setDialInput(e.target.value)}
                placeholder="(702) 555-0199"
                className="bg-transparent text-lg font-semibold text-white tracking-wide outline-none w-full tabular-nums"
              />
              {dialInput && (
                <button
                  type="button"
                  onClick={() => setDialInput((prev) => prev.slice(0, -1))}
                  className="text-slate-400 hover:text-white pl-2 cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                </button>
              )}
            </div>

            {callActive ? (
              <div className="space-y-3 py-2">
                <div className="bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 rounded-xl p-4 text-center space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#2DD4BF] font-semibold">
                    Live Call · {formatDuration(callSeconds)}
                  </span>
                  <p className="text-sm font-semibold text-white tabular-nums">
                    {formatUsPhone(dialInput)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Caller ID: {activeFromPhone}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      "Meeting booked",
                      "Left message",
                      "No answer",
                      "Call back",
                    ] as CallOutcome[]
                  ).map((outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      onClick={() => handleQuickDisposition(outcome)}
                      className="bg-[#1A2027] hover:bg-[#232B35] border border-white/8 text-xs text-white py-2 rounded-lg font-medium cursor-pointer"
                    >
                      {outcome}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleQuickDisposition("No answer")}
                  className="w-full bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  End Call
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {KEYPAD_KEYS.map((k) => (
                    <button
                      key={k.digit}
                      type="button"
                      onClick={() => setDialInput((prev) => prev + k.digit)}
                      className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/7 rounded-xl py-2.5 flex flex-col items-center justify-center transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-white tabular-nums">
                        {k.digit}
                      </span>
                      <span className="text-[9px] text-slate-500 tracking-widest h-3">
                        {k.sub}
                      </span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleStartQuickCall}
                  disabled={!dialInput.trim()}
                  className="w-full bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-bold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Now</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* + NEW CAMPAIGN MODAL */}
      {newCampaignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCampaignSubmit}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Create New Campaign
              </h3>
              <button
                type="button"
                onClick={() => setNewCampaignModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1.5">
                Campaign Name
              </label>
              <input
                type="text"
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                placeholder="e.g. Texas Cash Buyers Power Dial"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">
                  Outreach Mode
                </label>
                <select
                  value={campChannel}
                  onChange={(e) =>
                    setCampChannel(
                      e.target.value as "voice" | "sms" | "multi"
                    )
                  }
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                >
                  <option value="voice">Power Dialer (Twilio)</option>
                  <option value="sms">4-Phone SMS Blitz</option>
                  <option value="multi">Voice + SMS Multi-Touch</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1.5">
                  Caller ID Pool Group
                </label>
                <input
                  type="text"
                  value={campGroup}
                  onChange={(e) => setCampGroup(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={campVmDrop}
                  onChange={(e) => setCampVmDrop(e.target.checked)}
                  className="accent-[#2DD4BF] w-4 h-4 rounded"
                />
                <span>Enable 1-click Voicemail Drop at the beep</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={campScreener}
                  onChange={(e) => setCampScreener(e.target.checked)}
                  className="accent-[#2DD4BF] w-4 h-4 rounded"
                />
                <span>Enable AI Call Screener bypass message</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewCampaignModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                Launch Campaign
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RECORD VOICEMAIL & SCREENER DROP MODAL */}
      {recorderOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Voicemail & AI Screener Drop
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsRecordingDrop(false);
                  setRecorderOpen(false);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Record a natural 20–45 second voicemail drop and a brief 5-second
              AI screener intro (&ldquo;Hi, it&apos;s {goals.repName} calling
              with a quick question&rdquo;).
            </p>

            <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-6 flex flex-col items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsRecordingDrop((prev) => !prev)}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isRecordingDrop
                    ? "bg-rose-500 text-white animate-pulse"
                    : "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40 hover:bg-[#2DD4BF]/25"
                }`}
              >
                <Mic className="w-6 h-6" />
              </button>
              <span className="text-xs font-medium text-slate-300">
                {isRecordingDrop
                  ? "Recording live audio... Click mic to stop"
                  : "Click microphone to record audio drop"}
              </span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsRecordingDrop(false);
                  setRecorderOpen(false);
                  showToast("Saved Voicemail & AI Screener drop to workspace");
                }}
                className="bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Drop</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}