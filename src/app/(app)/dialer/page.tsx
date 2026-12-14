"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Delete,
  Mail,
  Zap,
  AtSign,
  Dna,
  FolderOpen,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import LeadDetailDrawer from "@/components/LeadDetailDrawer";
import type { CallOutcome, Prospect, BlitzChannel } from "@/lib/types";
import { formatUsPhone } from "@/lib/supabase";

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
    accent: "bg-[#1A2027] hover:bg-[#232B35] border-white/10 text-slate-100",
  },
  {
    key: "3",
    outcome: "No answer",
    label: "No answer",
    accent: "bg-[#1A2027] hover:bg-[#232B35] border-white/10 text-slate-200",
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
  "AI Screener",
  "Do not call",
];

export default function DialerPage() {
  const router = useRouter();

  const {
    activeCell,
    activeNucleus,
    prospects,
    poolNumbers,
    goals,
    activeDialerIndex,
    setActiveDialerIndex,
    selectedListFilter,
    setSelectedListFilter,
    setActiveLeadDrawerId,
    pickOutboundNumber,
    updatePoolNumber,
    resetDailyPoolCounts,
    placeOutboundCall,
    logCallDisposition,
    updateProspect,
    showToast,
  } = useVoicel();

  // Queue filter
  const [lineQueueFilter, setLineQueueFilter] = useState<
    "all" | "mobile" | "call_only"
  >("all");

  // Collapsible drawers (closed by default for uncluttered CallCloud feel)
  const [hoursOpen, setHoursOpen] = useState(false);
  const [scriptOpen, setScriptOpen] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [poolOpen, setPoolOpen] = useState(false);

  // Active call & Power Auto-Advance state
  const [selectedFromId, setSelectedFromId] = useState<string>("");
  const [isCalling, setIsCalling] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [activeFromDisplay, setActiveFromDisplay] = useState("");
  const [keypadOverride, setKeypadOverride] = useState<string | null>(null);
  const [dtmfTrail, setDtmfTrail] = useState("");
  const [callNotes, setCallNotes] = useState("");
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);

  const listNames = useMemo(() => {
    const names = new Set<string>();
    for (const p of prospects) {
      if (p.listName?.trim()) names.add(p.listName.trim());
    }
    return ["All", ...Array.from(names)];
  }, [prospects]);

  const queue = useMemo(() => {
    return prospects.filter((p) => {
      if (!p.phone) return false;
      if (p.lineType === "invalid" || p.status === "Do not call") return false;
      if (
        selectedListFilter !== "All" &&
        p.listName !== selectedListFilter
      ) {
        return false;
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
  }, [prospects, selectedListFilter, lineQueueFilter]);

  const safeIndex =
    queue.length === 0
      ? 0
      : Math.min(Math.max(0, activeDialerIndex), queue.length - 1);

  const currentProspect: Prospect | null = queue[safeIndex] || null;

  // Reset per-lead overrides cleanly on lead change (no useEffect setState!)
  const [trackedLeadId, setTrackedLeadId] = useState<string | null>(
    currentProspect?.id || null
  );
  if (trackedLeadId !== (currentProspect?.id || null)) {
    setTrackedLeadId(currentProspect?.id || null);
    setKeypadOverride(null);
    setCallNotes("");
    setDtmfTrail("");
    setHoursOpen(false);
  }

  const keypadNumber =
    keypadOverride !== null ? keypadOverride : currentProspect?.phone || "";

  // Live call duration timer
  useEffect(() => {
    if (!isCalling) return;
    const timer = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCalling]);

  const matchedOutboundLine = useMemo(
    () =>
      pickOutboundNumber(
        keypadNumber || currentProspect?.phone || "",
        selectedFromId || undefined
      ),
    [pickOutboundNumber, keypadNumber, currentProspect?.phone, selectedFromId]
  );

  async function handleStartCall(overridePhone?: string) {
    const target = (
      overridePhone ||
      keypadNumber ||
      currentProspect?.phone ||
      ""
    ).trim();
    if (!target) {
      showToast("Select or enter a valid phone number first");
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

  // 3-second Power Dialer auto-advance countdown
  useEffect(() => {
    if (countdown === null) return;
    const delayMs = countdown <= 0 ? 50 : 1000;
    const timer = window.setTimeout(() => {
      if (countdown <= 0) {
        setCountdown(null);
        if (queue.length > 1) {
          const nextIdx = (safeIndex + 1) % queue.length;
          setActiveDialerIndex(nextIdx);
          const nextLead = queue[nextIdx];
          if (nextLead?.phone) {
            void handleStartCall(nextLead.phone);
          }
        }
      } else {
        setCountdown((c) => (c !== null ? c - 1 : null));
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  // Keyboard [1]-[4] disposition shortcuts (active whenever user isn't typing in an input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!currentProspect) return;
      const hit = QUICK_OUTCOMES.find((q) => q.key === e.key);
      if (hit) {
        e.preventDefault();
        handleDisposition(hit.outcome);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProspect, callSeconds, callNotes, autoAdvance, safeIndex]);

  // Live Script cooked directly from the active Cell's Offer Nucleus
  const nucleusScript = useMemo(() => {
    const first =
      currentProspect?.name && currentProspect.name !== "(no name)"
        ? currentProspect.name.split(/[\s_]+/)[0]
        : "there";
    const company = currentProspect?.company || "your team";
    const repFirst = goals.repName.split(" ")[0] || "Arnold";

    return {
      opener: `Hey ${first}, ${repFirst} here with ${activeNucleus.businessName} — caught ${company} locally and had a quick 20-second question. Did I catch you at an okay moment?`,
      pitch: `Most ${activeNucleus.niche.toLowerCase()} teams lose high-intent deals to ${activeNucleus.painPointSolved.toLowerCase()}. We ${activeNucleus.coreOffer.toLowerCase()} — and we're seeing ${activeNucleus.proofPoint}.`,
      close: activeNucleus.ctaQuestion,
    };
  }, [activeNucleus, currentProspect, goals.repName]);

  const stepLead = (delta: number) => {
    if (queue.length === 0) return;
    setCountdown(null);
    const next = (safeIndex + delta + queue.length) % queue.length;
    setActiveDialerIndex(next);
  };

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
      setKeypadOverride(keypadNumber + digit);
    }
  }

  const handleDropToBlitz = (channel: BlitzChannel) => {
    if (!currentProspect) return;
    router.push(`/blitz?leadId=${currentProspect.id}&channel=${channel}`);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-5">
      {/* TOP CONTROL BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#11151A] border border-white/8 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B0D10] border border-white/8 text-xs font-bold text-white">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span>Power Dialer · {activeCell.name}</span>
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
        </div>

        {/* Right Controls: Drawer Toggles + Auto-Advance + Stepper */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScriptOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              scriptOpen
                ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                : "bg-[#0B0D10] border-white/8 text-slate-300 hover:text-white"
            }`}
          >
            <Dna className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Nucleus Script</span>
          </button>

          <button
            type="button"
            onClick={() => setKeypadOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              poolOpen
                ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                : "bg-[#0B0D10] border-white/8 text-slate-300 hover:text-white"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Cell Pool ({poolNumbers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoAdvance((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              autoAdvance
                ? "bg-[#2DD4BF]/10 border-[#2DD4BF]/35 text-[#2DD4BF]"
                : "bg-[#0B0D10] border-white/8 text-slate-400"
            }`}
          >
            Auto-Dial: {autoAdvance ? "3s" : "Off"}
          </button>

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
            <span className="text-xs font-bold text-white px-1.5 tabular-nums font-mono">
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

      {/* 3-SECOND AUTO-ADVANCE COUNTDOWN BANNER */}
      {countdown !== null && (
        <div className="bg-[#2DD4BF]/10 border border-[#2DD4BF]/40 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2DD4BF] tabular-nums">
            <span className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-ping" />
            <span>
              Power Dialer advancing &amp; dialing next prospect in {countdown}
              s...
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
            No callable prospects in this segment
          </p>
          <p className="text-xs text-slate-400">
            Adjust your filter above, switch to{" "}
            <Link href="/blitz" className="text-[#2DD4BF] hover:underline">
              6-Channel AI Blitz
            </Link>
            , or import leads in{" "}
            <Link href="/prospects" className="text-[#2DD4BF] hover:underline">
              Prospects
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* MINIMALIST 2-LINE BUSINESS STRIP */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3.5 relative">
            {/* LINE 1: Business + Contact + Carrier Badge + Caller ID + Call Action */}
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
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                      currentProspect.lineType === "mobile" ||
                      currentProspect.smsEligible
                        ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-300"
                        : "bg-amber-500/10 border-amber-500/35 text-amber-300"
                    }`}
                  >
                    {currentProspect.lineType === "mobile" ||
                    currentProspect.smsEligible
                      ? "Mobile · Voice + SMS"
                      : currentProspect.lineType === "unverified"
                        ? "Unverified Line"
                        : `${currentProspect.lineType.toUpperCase()} · Call + Social DM`}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <select
                  value={selectedFromId}
                  onChange={(e) => setSelectedFromId(e.target.value)}
                  aria-label="Outbound rented cell line"
                  className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-[#2DD4BF] cursor-pointer tabular-nums"
                >
                  <option value="">
                    From:{" "}
                    {matchedOutboundLine?.phone || "(702) 800-5963"} (Local
                    Match)
                  </option>
                  {poolNumbers.map((n) => (
                    <option key={n.id} value={n.id}>
                      From: {n.phone} ({n.dialsToday}/{n.dailyCap} today)
                    </option>
                  ))}
                </select>

                <div className="bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-2 text-sm font-bold text-white tabular-nums font-mono">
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
                    className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-[#0B0D10] font-extrabold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Lead</span>
                  </button>
                )}
              </div>
            </div>

            {/* LINE 2: Website + Address + Rating + Lead Card Vault + Opening Hours */}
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
                  <span>No website</span>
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
                  ({currentProspect.reviewCount || 0} reviews)
                </span>
              </span>

              <div className="ml-auto flex items-center gap-2">
                {/* Open Full Lead Card (Socials, Notes & Files) */}
                <button
                  type="button"
                  onClick={() => setActiveLeadDrawerId(currentProspect.id)}
                  className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#2DD4BF] cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>
                    Lead Card ({(currentProspect.attachments || []).length}{" "}
                    files)
                  </span>
                </button>

                {/* Opening Hours Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setHoursOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-slate-200 transition-colors cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Hours</span>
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
          </div>

          {/* COLLAPSIBLE DRAWERS: Nucleus Script / Precision Keypad / Rented Cell Pool */}
          {(scriptOpen || keypadOpen || poolOpen) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {scriptOpen && (
                <div className="lg:col-span-6 bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Live Offer Nucleus Script ({activeNucleus.businessName})
                    </span>
                    <div className="flex items-center gap-3 text-[11px]">
                      <Link
                        href="/nucleus"
                        className="text-[#2DD4BF] hover:underline font-semibold"
                      >
                        Edit DNA
                      </Link>
                      <button
                        type="button"
                        onClick={() => setScriptOpen(false)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        Hide
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        1. Pattern-Interrupt Opener
                      </span>
                      <p className="text-slate-100 leading-relaxed">
                        {nucleusScript.opener}
                      </p>
                    </div>
                    <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF] block mb-0.5">
                        2. Value &amp; Proof Bridge
                      </span>
                      <p className="text-slate-200 leading-relaxed">
                        {nucleusScript.pitch}
                      </p>
                    </div>
                    <div className="bg-[#0B0D10] border border-emerald-500/25 rounded-xl p-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block mb-0.5">
                        3. Low-Friction Close
                      </span>
                      <p className="text-white font-semibold">
                        {nucleusScript.close}
                      </p>
                    </div>
                  </div>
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
                      value={
                        isCalling ? dtmfTrail || keypadNumber : keypadNumber
                      }
                      onChange={(e) => setKeypadOverride(e.target.value)}
                      placeholder="(702) 555-0199"
                      className="bg-transparent text-sm font-semibold text-white outline-none w-full tabular-nums font-mono"
                    />
                    {keypadNumber && !isCalling && (
                      <button
                        type="button"
                        onClick={() =>
                          setKeypadOverride(keypadNumber.slice(0, -1))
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
                      className="w-full bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
                      <span className="text-xs font-bold text-white">
                        Rented Local Cell Pool &amp; Per-Line Daily Caps
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Matches prospect area codes automatically &amp; rests
                        lines at their daily cap to prevent Spam Likely flags.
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
                          <span className="text-xs font-bold text-white tabular-nums font-mono">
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

          {/* BOTTOM WORKSPACE: Dispositions + 1-Click Channel Waterfall + Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left 7 Cols: Dispositions & 6-Channel Waterfall */}
            <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">
                  Call Outcome &amp; 1-Click Channel Waterfall
                </h2>

                {/* 1-Click Drop to AI Blitz Studio */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(currentProspect.smsEligible ||
                    currentProspect.lineType === "mobile") && (
                    <button
                      type="button"
                      onClick={() => handleDropToBlitz("sms")}
                      className="inline-flex items-center gap-1 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Zap className="w-3 h-3" />
                      <span>SMS Blitz</span>
                    </button>
                  )}

                  {currentProspect.socials?.instagram && (
                    <button
                      type="button"
                      onClick={() => handleDropToBlitz("instagram")}
                      className="inline-flex items-center gap-1 bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-[11px] font-bold text-pink-300 px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <AtSign className="w-3 h-3" />
                      <span>IG Blitz</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDropToBlitz("whatsapp")}
                    className="inline-flex items-center gap-1 bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-[11px] font-bold text-teal-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>WhatsApp</span>
                  </button>

                  {currentProspect.email && (
                    <button
                      type="button"
                      onClick={() => handleDropToBlitz("email")}
                      className="inline-flex items-center gap-1 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-[11px] font-bold text-sky-300 px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Mail className="w-3 h-3" />
                      <span>Email Blitz</span>
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={3}
                value={callNotes}
                onChange={(e) => setCallNotes(e.target.value)}
                placeholder="Type quick call notes or objection details before logging disposition (Keys [1]–[4] supported)..."
                className="w-full bg-[#0B0D10] border border-white/8 rounded-xl p-3 text-xs text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
              />

              {/* Primary [1]-[4] Dispositions */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QUICK_OUTCOMES.map((item) => (
                  <button
                    key={item.outcome}
                    type="button"
                    onClick={() => handleDisposition(item.outcome)}
                    className={`border rounded-xl px-3 py-2.5 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${item.accent}`}
                  >
                    <span>{item.label}</span>
                    <span className="text-[10px] opacity-75 font-mono">
                      [{item.key}]
                    </span>
                  </button>
                ))}
              </div>

              {/* Secondary Outcomes */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {SECONDARY_OUTCOMES.map((outcome) => (
                  <button
                    key={outcome}
                    type="button"
                    onClick={() => handleDisposition(outcome)}
                    className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/8 text-slate-300 hover:text-white text-[11px] font-medium px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    {outcome}
                  </button>
                ))}
              </div>
            </div>

            {/* Right 5 Cols: Pinned Lead Notes & Up Next Queue */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Pinned Lead Card Notes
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
                  placeholder="Persistent context synced with Lead Card & AI Blitz..."
                  className="w-full bg-[#0B0D10] border border-white/7 rounded-xl p-3 text-xs text-slate-200 outline-none focus:border-[#2DD4BF]"
                />
              </div>

              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Up Next in Queue
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {queue.length} loaded
                  </span>
                </div>
                <div className="divide-y divide-white/6 max-h-48 overflow-y-auto">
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
                            : "hover:bg-white/3 text-slate-300"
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
                        <span className="text-[11px] text-slate-400 tabular-nums font-mono shrink-0">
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
      )}

      <LeadDetailDrawer />
    </div>
  );
}