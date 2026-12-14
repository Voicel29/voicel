"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Phone,
  PhoneOff,
  MessageSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
  Star,
  Clock,
  FileText,
  Hash,
  Sliders,
  Pause,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  Scissors,
  Smartphone,
  Send,
  Delete,
  Sparkles,
  Mail,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { CallOutcome, OutreachAngle, Prospect } from "@/lib/types";
import { fillOutreachTemplate, formatUsPhone } from "@/lib/supabase";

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

const QUICK_OUTCOMES: {
  key: string;
  outcome: CallOutcome;
  label: string;
  accent: string;
}[] = [
  {
    key: "1",
    outcome: "Meeting booked",
    label: "Meeting booked",
    accent:
      "bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border-[#2DD4BF]/40 text-[#2DD4BF]",
  },
  {
    key: "2",
    outcome: "Left message",
    label: "VM & Next",
    accent:
      "bg-[#1A2027] hover:bg-[#232B35] border-white/10 text-slate-100",
  },
  {
    key: "3",
    outcome: "No answer",
    label: "No answer",
    accent:
      "bg-[#1A2027] hover:bg-[#232B35] border-white/10 text-slate-200",
  },
  {
    key: "4",
    outcome: "Call back",
    label: "Call back",
    accent:
      "bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-300",
  },
];

const SECONDARY_OUTCOMES: CallOutcome[] = [
  "Interested",
  "Not interested",
  "Wrong person",
  "Do not call",
];

const ANGLE_OPTIONS: { id: OutreachAngle; label: string }[] = [
  { id: "direct", label: "Direct Ask" },
  { id: "curiosity", label: "Curiosity Hook" },
  { id: "value", label: "Speed-to-Lead Value" },
  { id: "referral", label: "Partner / Overflow" },
];

export default function DialerPage() {
  const {
    prospects,
    poolNumbers,
    smsDevices,
    goals,
    activeDialerIndex,
    setActiveDialerIndex,
    selectedListFilter,
    setSelectedListFilter,
    dialerMode,
    setDialerMode,
    pickOutboundNumber,
    updatePoolNumber,
    resetDailyPoolCounts,
    placeOutboundCall,
    logCallDisposition,
    pickNextSmsDevice,
    updateSmsDevice,
    logSmsSent,
    resetDailySmsCounts,
    updateProspect,
    showToast,
  } = useVoicel();

  // Queue filters
  const [lineQueueFilter, setLineQueueFilter] = useState<
    "all" | "mobile" | "call_only"
  >("all");
  const [mobileOnlySms, setMobileOnlySms] = useState<boolean>(false);

  // Collapsible drawers in Power Dialer (closed by default for uncluttered UI)
  const [hoursOpen, setHoursOpen] = useState(false);
  const [scriptOpen, setScriptOpen] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [poolOpen, setPoolOpen] = useState(false);

  // Active Call & Power Auto-Advance state
  const [selectedFromId, setSelectedFromId] = useState<string>("");
  const [isCalling, setIsCalling] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [activeFromDisplay, setActiveFromDisplay] = useState("");
  const [keypadNumber, setKeypadNumber] = useState("");
  const [dtmfTrail, setDtmfTrail] = useState("");
  const [callNotes, setCallNotes] = useState("");
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);

  // 4-Phone SMS Blitz state
  const [smsAngle, setSmsAngle] = useState<OutreachAngle>("direct");
  const [customSmsDraft, setCustomSmsDraft] = useState<string | null>(null);
  const [manualSimId, setManualSimId] = useState<string>("");
  const [autoRotateSims, setAutoRotateSims] = useState<boolean>(true);
  const [copiedSms, setCopiedSms] = useState(false);

  const listNames = useMemo(() => {
    const names = new Set<string>();
    for (const p of prospects) {
      if (p.listName?.trim()) names.add(p.listName.trim());
    }
    return ["All", ...Array.from(names)];
  }, [prospects]);

  const queue = useMemo(() => {
    return prospects.filter((p) => {
      if (p.lineType === "invalid" || p.status === "Do not call") return false;
      if (
        selectedListFilter !== "All" &&
        p.listName !== selectedListFilter
      ) {
        return false;
      }
      if (dialerMode === "sms" && mobileOnlySms) {
        return p.lineType === "mobile" || p.smsEligible;
      }
      if (lineQueueFilter === "mobile") {
        return p.lineType === "mobile" || p.smsEligible;
      }
      if (lineQueueFilter === "call_only") {
        return (
          p.lineType === "landline" ||
          p.lineType === "voip" ||
          p.lineType === "toll_free"
        );
      }
      return true;
    });
  }, [
    prospects,
    selectedListFilter,
    dialerMode,
    mobileOnlySms,
    lineQueueFilter,
  ]);

  const safeIndex =
    queue.length === 0
      ? 0
      : Math.min(Math.max(0, activeDialerIndex), queue.length - 1);

  const currentProspect: Prospect | null = queue[safeIndex] || null;

  // Sync keypad input & reset per-lead draft when lead changes
  useEffect(() => {
    setKeypadNumber(currentProspect?.phone || "");
    setCallNotes("");
    setDtmfTrail("");
    setCustomSmsDraft(null);
    setHoursOpen(false);
  }, [currentProspect?.id, currentProspect?.phone]);

  // Live call duration timer
  useEffect(() => {
    if (!isCalling) return;
    const timer = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCalling]);

  // 3-second Power Dialer auto-advance countdown
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      if (queue.length > 1) {
        const nextIdx = (safeIndex + 1) % queue.length;
        setActiveDialerIndex(nextIdx);
        const nextLead = queue[nextIdx];
        if (nextLead) {
          void handleStartCall(nextLead.phone);
        }
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  const matchedOutboundLine = useMemo(
    () =>
      pickOutboundNumber(
        keypadNumber || currentProspect?.phone || "",
        selectedFromId || undefined
      ),
    [pickOutboundNumber, keypadNumber, currentProspect?.phone, selectedFromId]
  );

  const renderedScript = useMemo(
    () =>
      fillOutreachTemplate(
        goals.defaultScript,
        currentProspect,
        goals.repName,
        goals.companyName
      ),
    [goals.defaultScript, currentProspect, goals.repName, goals.companyName]
  );

  const generatedSmsText = useMemo(() => {
    const baseTemplate =
      goals.smsTemplates[smsAngle] || goals.smsTemplates.direct;
    return fillOutreachTemplate(
      baseTemplate,
      currentProspect,
      goals.repName,
      goals.companyName
    );
  }, [goals.smsTemplates, smsAngle, currentProspect, goals.repName, goals.companyName]);

  const activeSmsText =
    customSmsDraft !== null ? customSmsDraft : generatedSmsText;

  const activeSimDevice = useMemo(() => {
    if (!autoRotateSims && manualSimId) {
      return (
        smsDevices.find((d) => d.id === manualSimId) ||
        pickNextSmsDevice() ||
        smsDevices[0] ||
        null
      );
    }
    return pickNextSmsDevice() || smsDevices[0] || null;
  }, [autoRotateSims, manualSimId, smsDevices, pickNextSmsDevice]);

  const totalSimSentToday = useMemo(
    () => smsDevices.reduce((sum, d) => sum + d.sentToday, 0),
    [smsDevices]
  );

  const totalSimCapToday = useMemo(
    () =>
      smsDevices
        .filter((d) => d.active)
        .reduce((sum, d) => sum + d.dailyCap, 0),
    [smsDevices]
  );

  const stepLead = (delta: number) => {
    if (queue.length === 0) return;
    setCountdown(null);
    const next = (safeIndex + delta + queue.length) % queue.length;
    setActiveDialerIndex(next);
  };

  async function handleStartCall(overridePhone?: string) {
    const target = (
      overridePhone ||
      keypadNumber ||
      currentProspect?.phone ||
      ""
    ).trim();
    if (!target) {
      showToast("Enter or select a valid phone number first");
      return;
    }
    setCountdown(null);
    const res = await placeOutboundCall({
      toPhone: target,
      fromNumber: matchedOutboundLine?.e164,
    });
    setActiveFromDisplay(
      res.fromNumber || matchedOutboundLine?.phone || "(702) 800-5963"
    );
    setCallSeconds(0);
    setDtmfTrail("");
    setIsCalling(true);
  }

  function handleEndCallOnly() {
    setIsCalling(false);
  }

  function handleDisposition(outcome: CallOutcome) {
    const targetPhone = keypadNumber || currentProspect?.phone || "";
    logCallDisposition({
      prospectId: currentProspect?.id || null,
      phone: targetPhone,
      prospectName: currentProspect?.name || formatUsPhone(targetPhone),
      company: currentProspect?.company || "Outbound Call",
      fromNumber:
        activeFromDisplay || matchedOutboundLine?.phone || "(702) 800-5963",
      outcome,
      durationSec: callSeconds,
      notes: callNotes.trim(),
    });

    setIsCalling(false);
    setCallSeconds(0);
    setCallNotes("");

    if (queue.length > 1) {
      if (autoAdvance) {
        setCountdown(3);
      } else {
        stepLead(1);
      }
    }
  }

  function handleKeypadPress(digit: string) {
    if (isCalling) {
      setDtmfTrail((prev) => prev + digit);
    } else {
      setKeypadNumber((prev) => prev + digit);
    }
  }

  function handleCycleSmsAngle() {
    const idx = ANGLE_OPTIONS.findIndex((a) => a.id === smsAngle);
    const next = ANGLE_OPTIONS[(idx + 1) % ANGLE_OPTIONS.length];
    setSmsAngle(next.id);
    setCustomSmsDraft(null);
  }

  function handleShortenSms() {
    const cleaned = activeSmsText.replace(/\s+/g, " ").trim();
    if (cleaned.length <= 130) {
      showToast("SMS is already under 130 characters");
      return;
    }
    const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
    const shortVersion =
      firstSentence.length <= 145
        ? firstSentence
        : `${cleaned.slice(0, 132).trim()}...`;
    setCustomSmsDraft(shortVersion);
  }

  function handleCopySms() {
    if (!activeSmsText.trim()) return;
    navigator.clipboard?.writeText(activeSmsText);
    setCopiedSms(true);
    window.setTimeout(() => setCopiedSms(false), 1600);
  }

  function handleLogSmsAndNext() {
    if (!currentProspect || !activeSmsText.trim()) return;
    if (!activeSimDevice) {
      showToast("All 4 phones reached today's SMS cap — adjust cap or reset");
      return;
    }
    logSmsSent({
      prospectId: currentProspect.id,
      deviceId: activeSimDevice.id,
      message: activeSmsText.trim(),
    });
    setCustomSmsDraft(null);
    if (queue.length > 1) {
      stepLead(1);
    }
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const smsDigits = (currentProspect?.phone || "").replace(/[^\d+]/g, "");
  const smsHref = smsDigits
    ? `sms:${smsDigits}?body=${encodeURIComponent(activeSmsText)}`
    : "#";
  const waDigits = (currentProspect?.phone || "").replace(/\D/g, "");
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(activeSmsText)}`
    : "#";

  return (
    <div className="space-y-5">
      {/* TOP CONTROL BAR: Mode Switcher + Queue Filter + Auto-Advance */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#11151A] border border-white/8 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Voice vs 4-Phone SMS Blitz Toggle */}
          <div className="inline-flex items-center bg-[#0B0D10] border border-white/8 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setDialerMode("voice")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                dialerMode === "voice"
                  ? "bg-[#1A2027] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Phone className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Power Dialer</span>
            </button>

            <button
              type="button"
              onClick={() => setDialerMode("sms")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                dialerMode === "sms"
                  ? "bg-[#1A2027] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>4-Phone SMS Blitz</span>
            </button>
          </div>

          {/* List Segment Selector */}
          <select
            value={selectedListFilter}
            onChange={(e) => {
              setSelectedListFilter(e.target.value);
              setActiveDialerIndex(0);
            }}
            className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] cursor-pointer"
          >
            {listNames.map((name) => (
              <option key={name} value={name}>
                List: {name}
              </option>
            ))}
          </select>

          {/* Line-Type Queue Filter */}
          {dialerMode === "voice" ? (
            <select
              value={lineQueueFilter}
              onChange={(e) => {
                setLineQueueFilter(
                  e.target.value as "all" | "mobile" | "call_only"
                );
                setActiveDialerIndex(0);
              }}
              className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-[#2DD4BF] cursor-pointer"
            >
              <option value="all">All Valid Numbers</option>
              <option value="call_only">Call-Only (Landline / VoIP)</option>
              <option value="mobile">Mobile Numbers Only</option>
            </select>
          ) : (
            <button
              type="button"
              onClick={() => setMobileOnlySms((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                mobileOnlySms
                  ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                  : "bg-[#0B0D10] border-white/10 text-slate-300"
              }`}
            >
              {mobileOnlySms ? "Mobile-Only Filter: ON" : "Showing All Leads"}
            </button>
          )}
        </div>

        {/* Right Controls: Drawer Toggles + Lead Stepper */}
        <div className="flex flex-wrap items-center gap-2">
          {dialerMode === "voice" && (
            <>
              <button
                type="button"
                onClick={() => setScriptOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  scriptOpen
                    ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/8 text-slate-300 hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Script</span>
              </button>

              <button
                type="button"
                onClick={() => setKeypadOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  keypadOpen
                    ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/8 text-slate-300 hover:text-white"
                }`}
              >
                <Hash className="w-3.5 h-3.5" />
                <span>Keypad</span>
              </button>

              <button
                type="button"
                onClick={() => setPoolOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  poolOpen
                    ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/8 text-slate-300 hover:text-white"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Twilio Pool ({poolNumbers.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoAdvance((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  autoAdvance
                    ? "bg-[#2DD4BF]/10 border-[#2DD4BF]/35 text-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/8 text-slate-400"
                }`}
              >
                Auto-Dial: {autoAdvance ? "3s" : "Off"}
              </button>
            </>
          )}

          {/* Queue Stepper */}
          <div className="inline-flex items-center gap-1 bg-[#0B0D10] border border-white/8 rounded-xl px-2 py-1 ml-auto lg:ml-1">
            <button
              type="button"
              onClick={() => stepLead(-1)}
              disabled={queue.length <= 1}
              className="p-1 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
              aria-label="Previous prospect"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-white px-1.5 tabular-nums">
              {queue.length === 0
                ? "0 / 0"
                : `${safeIndex + 1} / ${queue.length}`}
            </span>
            <button
              type="button"
              onClick={() => stepLead(1)}
              disabled={queue.length <= 1}
              className="p-1 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
              aria-label="Next prospect"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* AUTO-ADVANCE COUNTDOWN BANNER */}
      {countdown !== null && (
        <div className="bg-[#2DD4BF]/10 border border-[#2DD4BF]/40 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2DD4BF] tabular-nums">
            <span className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-ping" />
            <span>
              Power Dialer advancing & dialing next prospect in {countdown}s...
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCountdown(null)}
            className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer"
          >
            <Pause className="w-3 h-3" />
            <span>Pause</span>
          </button>
        </div>
      )}

      {/* EMPTY QUEUE GUARD */}
      {!currentProspect ? (
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-white">
            No prospects in this outreach queue
          </p>
          <p className="text-xs text-slate-400">
            Adjust your line-type filter above or import leads in{" "}
            <Link href="/prospects" className="text-[#2DD4BF] hover:underline">
              Prospects CRM
            </Link>
            .
          </p>
        </div>
      ) : dialerMode === "voice" ? (
        /* =========================================================
           MODE 1: SLEEK POWER DIALER (2-LINE BUSINESS STRIP)
           ========================================================= */
        <div className="space-y-4">
          {/* MINIMALIST 2-LINE BUSINESS STRIP */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3.5 relative">
            {/* LINE 1: Business Name + Contact + Caller ID + Primary Call Button */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-white truncate">
                    {currentProspect.company || currentProspect.name}
                  </h1>
                  {currentProspect.name &&
                    currentProspect.name !== "(no name)" && (
                      <span className="text-xs text-slate-400 font-medium">
                        · {currentProspect.name}
                      </span>
                    )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                      currentProspect.lineType === "mobile" ||
                      currentProspect.smsEligible
                        ? "bg-[#2DD4BF]/10 border-[#2DD4BF]/35 text-[#2DD4BF]"
                        : "bg-white/4 border-white/10 text-slate-300"
                    }`}
                  >
                    {currentProspect.lineType === "mobile" ||
                    currentProspect.smsEligible
                      ? "Mobile · SMS"
                      : currentProspect.lineType === "unverified"
                        ? "Unverified"
                        : `${currentProspect.lineType} · Call`}
                  </span>
                </div>
              </div>

              {/* Right Side of Line 1: Twilio Caller ID + Phone + Call/End Button */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <select
                  value={selectedFromId}
                  onChange={(e) => setSelectedFromId(e.target.value)}
                  aria-label="Twilio outbound caller ID"
                  className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-[#2DD4BF] cursor-pointer tabular-nums"
                >
                  <option value="">
                    From:{" "}
                    {matchedOutboundLine?.phone || "(702) 800-5963"} (Local
                    Match)
                  </option>
                  {poolNumbers.map((n) => (
                    <option key={n.id} value={n.id}>
                      From: {n.phone} ({n.dialsToday}/{n.dailyCap})
                    </option>
                  ))}
                </select>

                <div className="bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-2 text-sm font-semibold text-white tabular-nums">
                  {currentProspect.phone}
                </div>

                {isCalling ? (
                  <button
                    type="button"
                    onClick={handleEndCallOnly}
                    className="inline-flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer tabular-nums shadow-sm"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    <span>End Call · {formatTimer(callSeconds)}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStartCall(currentProspect.phone)}
                    className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-[#0B0D10] font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Lead</span>
                  </button>
                )}
              </div>
            </div>

            {/* LINE 2: Website + Address + Google Maps Rating/Reviews + Opening Hours Dropdown */}
            <div className="pt-2.5 border-t border-white/6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
              {currentProspect.website ? (
                <a
                  href={`https://${currentProspect.website.replace(/^https?:\/\//i, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#2DD4BF] hover:underline font-medium"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{currentProspect.website}</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Globe className="w-3.5 h-3.5" />
                  <span>No website listed</span>
                </span>
              )}

              {currentProspect.address && (
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{currentProspect.address}</span>
                </span>
              )}

              <span className="inline-flex items-center gap-1 text-slate-200 tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <strong className="font-semibold">
                  {currentProspect.rating || "4.8"}
                </strong>
                <span className="text-slate-400">
                  ({currentProspect.reviewCount || 0} Google reviews)
                </span>
              </span>

              {/* Opening Hours Dropdown Trigger */}
              <div className="relative ml-auto">
                <button
                  type="button"
                  onClick={() => setHoursOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/9 rounded-lg px-2.5 py-1 text-xs text-slate-200 transition-colors cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>Opening Hours</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      hoursOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {hoursOpen && (
                  <div className="absolute right-0 mt-2 z-20 w-64 bg-[#0B0D10] border border-white/12 rounded-xl p-3 shadow-2xl space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                      Business Hours
                    </div>
                    {(currentProspect.openingHours &&
                    currentProspect.openingHours.length > 0
                      ? currentProspect.openingHours
                      : ["Mon–Fri: 8:00 AM – 6:00 PM", "Sat–Sun: Closed"]
                    ).map((line, i) => (
                      <div key={i} className="text-xs text-slate-300">
                        {line}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLLAPSIBLE DRAWERS: Script / Keypad / Twilio Pool */}
          {(scriptOpen || keypadOpen || poolOpen) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {scriptOpen && (
                <div className="lg:col-span-6 bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2DD4BF]">
                      Live Call Script
                    </span>
                    <button
                      type="button"
                      onClick={() => setScriptOpen(false)}
                      className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-100 bg-[#0B0D10] border border-white/6 rounded-xl p-3.5">
                    {renderedScript}
                  </p>
                </div>
              )}

              {keypadOpen && (
                <div className="lg:col-span-6 bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      Precision Keypad {isCalling ? "(DTMF Active)" : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => setKeypadOpen(false)}
                      className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>

                  <div className="bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2 flex items-center justify-between">
                    <input
                      type="tel"
                      value={isCalling ? dtmfTrail || keypadNumber : keypadNumber}
                      onChange={(e) => setKeypadNumber(e.target.value)}
                      placeholder="(702) 555-0199"
                      className="bg-transparent text-sm font-semibold text-white outline-none w-full tabular-nums"
                    />
                    {keypadNumber && !isCalling && (
                      <button
                        type="button"
                        onClick={() =>
                          setKeypadNumber((prev) => prev.slice(0, -1))
                        }
                        className="text-slate-400 hover:text-white pl-2 cursor-pointer"
                      >
                        <Delete className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {KEYPAD_KEYS.map((k) => (
                      <button
                        key={k.digit}
                        type="button"
                        onClick={() => handleKeypadPress(k.digit)}
                        className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/7 rounded-xl py-2 flex flex-col items-center justify-center transition-colors cursor-pointer"
                      >
                        <span className="text-sm font-semibold text-white tabular-nums">
                          {k.digit}
                        </span>
                        <span className="text-[9px] text-slate-500 tracking-widest h-2.5">
                          {k.sub}
                        </span>
                      </button>
                    ))}
                  </div>

                  {isCalling ? (
                    <button
                      type="button"
                      onClick={handleEndCallOnly}
                      className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>End Call ({formatTimer(callSeconds)})</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartCall(keypadNumber)}
                      className="w-full bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call Number</span>
                    </button>
                  )}
                </div>
              )}

              {poolOpen && (
                <div className="lg:col-span-12 bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-white">
                        Twilio BYOC Number Pool & Per-Number Daily Caps
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Automatically rotates local area codes & pauses lines at
                        their daily cap to prevent Spam Likely flags.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={resetDailyPoolCounts}
                        className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs text-slate-200 px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Reset Day
                      </button>
                      <Link
                        href="/settings"
                        className="text-xs font-semibold text-[#2DD4BF] hover:underline"
                      >
                        Manage pool →
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {poolNumbers.map((num) => (
                      <div
                        key={num.id}
                        className="bg-[#0B0D10] border border-white/8 rounded-xl p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white tabular-nums">
                            {num.phone}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#2DD4BF]/10 text-[#2DD4BF] font-semibold">
                            {num.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                          <span>
                            Today: {num.dialsToday} / {num.dailyCap}
                          </span>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={num.inPool}
                              onChange={(e) =>
                                updatePoolNumber(num.id, {
                                  inPool: e.target.checked,
                                })
                              }
                              className="accent-[#2DD4BF] rounded"
                            />
                            <span>In pool</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BOTTOM WORKSPACE: Dispositions & Notes (Left) + Queue & Context (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Dispositions & Notes */}
            <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Call Outcome & Notes
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDialerMode("sms")}
                    className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/8 text-xs text-[#2DD4BF] px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>SMS Follow-Up</span>
                  </button>
                  {waDigits && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/8 text-xs text-emerald-400 px-2.5 py-1 rounded-lg"
                    >
                      <span>WhatsApp</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {currentProspect.email && (
                    <a
                      href={`mailto:${currentProspect.email}`}
                      className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/8 text-xs text-slate-300 px-2.5 py-1 rounded-lg"
                    >
                      <Mail className="w-3 h-3" />
                      <span>Email</span>
                    </a>
                  )}
                </div>
              </div>

              <textarea
                rows={3}
                value={callNotes}
                onChange={(e) => setCallNotes(e.target.value)}
                placeholder="Type quick call notes or objection details before logging disposition..."
                className="w-full bg-[#0B0D10] border border-white/8 rounded-xl p-3 text-xs text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
              />

              {/* Primary 1-Click Dispositions */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QUICK_OUTCOMES.map((item) => (
                  <button
                    key={item.outcome}
                    type="button"
                    onClick={() => handleDisposition(item.outcome)}
                    className={`border rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${item.accent}`}
                  >
                    <span>{item.label}</span>
                    <span className="text-[10px] opacity-70 font-mono">
                      [{item.key}]
                    </span>
                  </button>
                ))}
              </div>

              {/* Secondary Outcome Pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {SECONDARY_OUTCOMES.map((outcome) => (
                  <button
                    key={outcome}
                    type="button"
                    onClick={() => handleDisposition(outcome)}
                    className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/7 text-slate-300 hover:text-white text-[11px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    {outcome}
                  </button>
                ))}
              </div>
            </div>

            {/* Lead Notes History & Up Next Queue */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Saved Prospect Notes
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {currentProspect.dials} prior dials
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={currentProspect.notes}
                  onChange={(e) =>
                    updateProspect(currentProspect.id, {
                      notes: e.target.value,
                    })
                  }
                  placeholder="Persistent notes & files context for this business..."
                  className="w-full bg-[#0B0D10] border border-white/7 rounded-xl p-3 text-xs text-slate-200 outline-none focus:border-[#2DD4BF]"
                />
              </div>

              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Up Next in Queue
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {queue.length} loaded
                  </span>
                </div>
                <div className="divide-y divide-white/5 max-h-48 overflow-y-auto">
                  {queue.slice(0, 8).map((item, idx) => {
                    const active = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveDialerIndex(idx)}
                        className={`w-full py-2 px-2.5 text-left flex items-center justify-between gap-2 rounded-lg transition-colors cursor-pointer ${
                          active
                            ? "bg-[#1A2027] text-white"
                            : "hover:bg-white/2 text-slate-300"
                        }`}
                      >
                        <div className="truncate">
                          <span className="text-xs font-semibold">
                            {item.company}
                          </span>
                          <span className="text-[11px] text-slate-400 ml-1.5">
                            {item.name !== "(no name)" ? item.name : ""}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          {item.phone}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* =========================================================
           MODE 2: 4-PHONE SMS BLITZ (SAFE LAUNCHER ROTATION)
           ========================================================= */
        <div className="space-y-4">
          {/* 4-CELL-PHONE ROTATION POOL & DAILY CAPS */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#2DD4BF]" />
                <span className="text-sm font-semibold text-white">
                  4-Phone SMS Blitz Pool
                </span>
                <span className="text-xs text-slate-400 tabular-nums">
                  ({totalSimSentToday} / {totalSimCapToday} sent today · Next:{" "}
                  <strong className="text-[#2DD4BF]">
                    {activeSimDevice?.label || "Cap Reached"}
                  </strong>
                  )
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoRotateSims((v) => !v)}
                  className={`px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                    autoRotateSims
                      ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                      : "bg-[#0B0D10] border-white/10 text-slate-300"
                  }`}
                >
                  Auto-Rotate SIMs: {autoRotateSims ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  onClick={resetDailySmsCounts}
                  className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs text-slate-300 px-3 py-1 rounded-lg cursor-pointer"
                >
                  Reset Day
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {smsDevices.map((sim) => {
                const isCurrent = activeSimDevice?.id === sim.id;
                const atCap = sim.sentToday >= sim.dailyCap;
                return (
                  <div
                    key={sim.id}
                    onClick={() => {
                      setManualSimId(sim.id);
                      setAutoRotateSims(false);
                    }}
                    className={`rounded-xl border p-3 space-y-2 transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#161F27] border-[#2DD4BF]/50"
                        : "bg-[#0B0D10] border-white/8"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={sim.label}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateSmsDevice(sim.id, { label: e.target.value })
                        }
                        className="bg-transparent text-xs font-semibold text-white outline-none w-full"
                      />
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                          atCap
                            ? "bg-amber-500/20 text-amber-300"
                            : isCurrent
                              ? "bg-[#2DD4BF]/20 text-[#2DD4BF]"
                              : "bg-white/5 text-slate-400"
                        }`}
                      >
                        {sim.sentToday}/{sim.dailyCap}
                      </span>
                    </div>

                    <div
                      className="flex items-center justify-between text-[11px] text-slate-400"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <label className="flex items-center gap-1.5">
                        <span>Daily cap</span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={sim.dailyCap}
                          onChange={(e) =>
                            updateSmsDevice(sim.id, {
                              dailyCap: Math.max(
                                1,
                                Number(e.target.value) || 20
                              ),
                            })
                          }
                          className="w-12 bg-[#11151A] border border-white/10 rounded px-1.5 py-0.5 text-white tabular-nums outline-none"
                        />
                      </label>

                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sim.active}
                          onChange={(e) =>
                            updateSmsDevice(sim.id, {
                              active: e.target.checked,
                            })
                          }
                          className="accent-[#2DD4BF] rounded"
                        />
                        <span>Active</span>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1-OF-1 PERSONALIZED SMS RUNNER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Target Card */}
            <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2DD4BF]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Active SMS Target</span>
                </span>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {currentProspect.company}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {currentProspect.name} · {currentProspect.phone}
                  </p>
                </div>

                <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Line Status</span>
                    <span
                      className={
                        currentProspect.lineType === "mobile" ||
                        currentProspect.smsEligible
                          ? "text-[#2DD4BF] font-semibold"
                          : "text-amber-300 font-medium"
                      }
                    >
                      {currentProspect.lineType === "mobile" ||
                      currentProspect.smsEligible
                        ? `Mobile (${currentProspect.carrier || "SMS Ready"})`
                        : `${currentProspect.lineType} (Verify before SMS)`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Assigned SIM</span>
                    <span className="text-white font-medium">
                      {activeSimDevice?.label || "None available"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <a
                  href={smsHref}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 text-[#2DD4BF] font-semibold text-xs py-2.5 rounded-xl transition-colors"
                >
                  <span>
                    Open Pre-Filled SMS ({activeSimDevice?.phoneHint || "SIM"})
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {waDigits && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/9 text-slate-200 font-medium text-xs py-2 rounded-xl transition-colors"
                  >
                    <span>Send via WhatsApp ($0 Carrier Fee)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Personalized Message Composer */}
            <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  1-of-1 Conversational SMS (No Spam Links on Touch #1)
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={smsAngle}
                    onChange={(e) => {
                      setSmsAngle(e.target.value as OutreachAngle);
                      setCustomSmsDraft(null);
                    }}
                    className="bg-[#0B0D10] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-[#2DD4BF] font-semibold outline-none cursor-pointer"
                  >
                    {ANGLE_OPTIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleCycleSmsAngle}
                    className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs text-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Cycle Angle</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShortenSms}
                    className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs text-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    <Scissors className="w-3 h-3" />
                    <span>Shorten</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopySms}
                    className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs text-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    {copiedSms ? (
                      <>
                        <Check className="w-3 h-3 text-[#2DD4BF]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <textarea
                rows={5}
                value={activeSmsText}
                onChange={(e) => setCustomSmsDraft(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3.5 text-sm text-white leading-relaxed outline-none focus:border-[#2DD4BF]"
              />

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="tabular-nums">
                  {activeSmsText.length} chars ·{" "}
                  {Math.max(1, Math.ceil(activeSmsText.length / 160))} SMS
                  segment
                </span>

                <button
                  type="button"
                  onClick={handleLogSmsAndNext}
                  className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-[#0B0D10] font-bold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Log Sent & Next Lead →</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}