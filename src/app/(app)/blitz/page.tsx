"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Zap,
  Sparkles,
  Send,
  Copy,
  Check,
  QrCode,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ShieldCheck,
  FileText,
  Phone,
  Mail,
  MessageSquare,
  ExternalLink,
  Loader2,
  BrainCircuit,
  RotateCcw,
} from "lucide-react";
import { useVoicel, type CookedMessageResult } from "@/context/VoicelContext";
import type { BlitzChannel, BlitzStage, BlitzAngle, Prospect } from "@/lib/types";

const CHANNELS: Array<{
  id: BlitzChannel;
  label: string;
  short: string;
  hint: string;
}> = [
  {
    id: "sms",
    label: "Direct SMS",
    short: "SMS",
    hint: "Mobile-Verified Only",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    short: "WA",
    hint: "$0 Carrier Fee",
  },
  {
    id: "instagram",
    label: "Instagram DM",
    short: "IG",
    hint: "Auto-Copy + Open DM",
  },
  {
    id: "facebook",
    label: "FB Messenger",
    short: "FB",
    hint: "Auto-Copy + Open Page",
  },
  {
    id: "tiktok",
    label: "TikTok DM",
    short: "TT",
    hint: "Creator Hook + Copy",
  },
  {
    id: "email",
    label: "Direct Email",
    short: "Email",
    hint: "Subject + 1-of-1 Body",
  },
];

const STAGES: Array<{ id: BlitzStage; label: string; sub: string }> = [
  { id: "opener", label: "1. Opener", sub: "0 links · Low friction" },
  { id: "followup", label: "2. Follow-Up", sub: "Value bump" },
  { id: "closer", label: "3. Closer", sub: "Calendar link" },
];

const ANGLES: Array<{ id: BlitzAngle; label: string }> = [
  { id: "curiosity", label: "Curiosity Hook" },
  { id: "pain_value", label: "Pain → Value" },
  { id: "social_proof", label: "Social Proof" },
  { id: "direct_ask", label: "Direct Ask" },
];

function isLeadEligibleForChannel(lead: Prospect, ch: BlitzChannel): boolean {
  if (ch === "sms") {
    return (
      Boolean(lead.phone) &&
      lead.lineType !== "landline" &&
      lead.lineType !== "invalid"
    );
  }
  if (ch === "whatsapp") {
    return Boolean(lead.socials?.whatsapp || lead.phone);
  }
  if (ch === "instagram") {
    return Boolean(lead.socials?.instagram);
  }
  if (ch === "facebook") {
    return Boolean(lead.socials?.facebook);
  }
  if (ch === "tiktok") {
    return Boolean(lead.socials?.tiktok);
  }
  if (ch === "email") {
    return Boolean(lead.email);
  }
  return true;
}

export default function BlitzStudioPage() {
  const {
    prospects,
    activeCell,
    activeNucleus,
    socialGuards,
    smsDevices,
    cookBlitzMessage,
    cookBlitzMessageLive,
    batchCookBlitzMessages,
    logBlitzTouch,
    pickNextSmsDevice,
    setActiveLeadDrawerId,
    resetSocialGuardCounts,
    showToast,
  } = useVoicel();

  const [channel, setChannel] = useState<BlitzChannel>("sms");
  const [stage, setStage] = useState<BlitzStage>("opener");
  const [angle, setAngle] = useState<BlitzAngle>("curiosity");
  const [selectedList, setSelectedList] = useState<string>("All");
  const [eligibleOnly, setEligibleOnly] = useState<boolean>(true);
  const [leadIdx, setLeadIdx] = useState<number>(0);
  const [variationSeed, setVariationSeed] = useState<number>(0);

  // Keyed cache for Gemini 3.8 Flash live/batch cooked results + manual inline edits
  const [aiCache, setAiCache] = useState<Record<string, CookedMessageResult>>(
    {}
  );
  const [manualEdits, setManualEdits] = useState<
    Record<string, { subject?: string; body: string }>
  >({});

  const [isCookingSingle, setIsCookingSingle] = useState(false);
  const [isBatchCooking, setIsBatchCooking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const listNames = useMemo(() => {
    const names = new Set<string>(["All"]);
    for (const p of prospects) {
      if (p.listName) names.add(p.listName);
    }
    return Array.from(names);
  }, [prospects]);

  const queue = useMemo(() => {
    return prospects.filter((p) => {
      if (p.status === "Do not call" || p.status === "Bad number") return false;
      if (selectedList !== "All" && p.listName !== selectedList) return false;
      if (eligibleOnly && !isLeadEligibleForChannel(p, channel)) return false;
      return true;
    });
  }, [prospects, selectedList, eligibleOnly, channel]);

  const safeIdx = queue.length > 0 ? leadIdx % queue.length : 0;
  const activeLead = queue[safeIdx] || null;

  const cacheKey = activeLead
    ? `${activeLead.id}::${channel}::${stage}::${angle}::${variationSeed}`
    : "empty";

  const baseCooked = useMemo(() => {
    if (aiCache[cacheKey]) return aiCache[cacheKey];
    return cookBlitzMessage({
      prospect: activeLead,
      channel,
      stage,
      angle,
      variationSeed,
    });
  }, [
    aiCache,
    cacheKey,
    cookBlitzMessage,
    activeLead,
    channel,
    stage,
    angle,
    variationSeed,
  ]);

  const currentManual = manualEdits[cacheKey];
  const displayBody = currentManual ? currentManual.body : baseCooked.body;
  const displaySubject =
    channel === "email"
      ? currentManual?.subject ?? baseCooked.subject ?? ""
      : undefined;

  const activeGuard = useMemo(
    () => socialGuards.find((g) => g.channel === channel),
    [socialGuards, channel]
  );

  const nextSimDevice = useMemo(() => pickNextSmsDevice(), [pickNextSmsDevice]);

  // Rebuild launch URL dynamically if rep edited text inline
  const finalLaunchUrl = useMemo(() => {
    if (!activeLead) return "#";
    const digits = (activeLead.phone || "").replace(/\D/g, "");
    if (channel === "sms") {
      return digits
        ? `sms:${digits}?body=${encodeURIComponent(displayBody)}`
        : "#";
    }
    if (channel === "whatsapp") {
      const waDigits =
        (activeLead.socials?.whatsapp || "").replace(/\D/g, "") || digits;
      return waDigits
        ? `https://wa.me/${waDigits}?text=${encodeURIComponent(displayBody)}`
        : "#";
    }
    if (channel === "email") {
      return activeLead.email
        ? `mailto:${activeLead.email}?subject=${encodeURIComponent(
            displaySubject || "quick question"
          )}&body=${encodeURIComponent(displayBody)}`
        : "#";
    }
    return baseCooked.launchUrl;
  }, [activeLead, channel, displayBody, displaySubject, baseCooked.launchUrl]);

  const handleLiveCookCurrent = async () => {
    if (!activeLead) return;
    const nextSeed = variationSeed + 1;
    setVariationSeed(nextSeed);
    const nextKey = `${activeLead.id}::${channel}::${stage}::${angle}::${nextSeed}`;

    setIsCookingSingle(true);
    try {
      const cooked = await cookBlitzMessageLive({
        prospect: activeLead,
        channel,
        stage,
        angle,
        variationSeed: nextSeed,
      });
      setAiCache((prev) => ({ ...prev, [nextKey]: cooked }));
      showToast(
        cooked.source === "gemini"
          ? `Cooked fresh 1-of-1 ${channel.toUpperCase()} message with Gemini 3.8 Flash`
          : `Cooked fresh ${channel.toUpperCase()} variation`
      );
    } finally {
      setIsCookingSingle(false);
    }
  };

  const handleBatchPreCook25 = async () => {
    if (queue.length === 0) return;
    const slice = queue.slice(safeIdx, safeIdx + 25);
    if (slice.length === 0) return;

    setIsBatchCooking(true);
    try {
      const batchMap = await batchCookBlitzMessages({
        prospects: slice,
        channel,
        stage,
        angle,
        variationSeed,
      });

      const count = Object.keys(batchMap).length;
      if (count > 0) {
        setAiCache((prev) => {
          const next = { ...prev };
          for (const [pid, res] of Object.entries(batchMap)) {
            next[`${pid}::${channel}::${stage}::${angle}::${variationSeed}`] =
              res;
          }
          return next;
        });
        showToast(
          `Pre-cooked ${count} 1-of-1 ${channel.toUpperCase()} messages — zero-wait Blitz ready!`
        );
      } else {
        showToast("Batch pre-cook finished using local templates");
      }
    } finally {
      setIsBatchCooking(false);
    }
  };

  const handleShortenBody = () => {
    const trimmed = displayBody
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .join(" ")
      .slice(0, 155);
    setManualEdits((prev) => ({
      ...prev,
      [cacheKey]: {
        subject: displaySubject,
        body: trimmed.endsWith("?") || trimmed.endsWith(".") ? trimmed : `${trimmed}?`,
      },
    }));
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(displayBody);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      showToast("Copied 1-of-1 message to clipboard");
    } catch {
      showToast("Clipboard copy blocked by browser");
    }
  };

  const handleLaunchAndLog = async () => {
    if (!activeLead) return;

    // Auto-copy message so IG / FB / TikTok DMs paste in 1 keystroke
    try {
      await navigator.clipboard.writeText(displayBody);
    } catch {
      // Ignore clipboard restriction
    }

    if (finalLaunchUrl && finalLaunchUrl !== "#") {
      window.open(finalLaunchUrl, "_blank", "noopener,noreferrer");
    }

    logBlitzTouch({
      prospectId: activeLead.id,
      channel,
      message: displayBody,
      simDeviceId: channel === "sms" ? nextSimDevice?.id : undefined,
    });

    if (queue.length > 1) {
      setLeadIdx((idx) => (idx + 1) % queue.length);
    }
  };

  const preCookedCountInQueue = useMemo(() => {
    let total = 0;
    for (const p of queue) {
      const k = `${p.id}::${channel}::${stage}::${angle}::${variationSeed}`;
      if (aiCache[k]?.source === "gemini") total++;
    }
    return total;
  }, [queue, channel, stage, angle, variationSeed, aiCache]);

  const guardPct = activeGuard
    ? Math.min(
        100,
        Math.round((activeGuard.sentToday / Math.max(activeGuard.dailyCap, 1)) * 100)
      )
    : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* =========================================================
          TOP HEADER + ACTIVE CELL OFFER NUCLEUS PILL + PRE-COOK 25
          ========================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#11151A] border border-white/8 rounded-2xl p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-mono text-[10px] font-bold uppercase tracking-wider">
              <Zap className="w-3 h-3" />
              6-Channel AI Blitz Studio
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/6 border border-white/10 text-slate-300 font-mono text-[10px]">
              <BrainCircuit className="w-3 h-3 text-[#2DD4BF]" />
              Nucleus: {activeNucleus.businessName}
            </span>
            {preCookedCountInQueue > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px] font-bold">
                <Sparkles className="w-3 h-3" />
                {preCookedCountInQueue} Gemini Pre-Cooked
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Cook 1-of-1 platform-native outreach across SMS, WhatsApp, Social DMs &amp; Email
          </h1>
          <p className="text-xs text-slate-400">
            Active Cell:{" "}
            <strong className="text-white">{activeCell.name}</strong> · Core
            Offer:{" "}
            <span className="text-slate-300">{activeNucleus.coreOffer}</span> ·{" "}
            <Link
              href="/nucleus"
              className="text-[#2DD4BF] hover:underline font-semibold"
            >
              Edit Offer Nucleus →
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isBatchCooking || queue.length === 0}
            onClick={handleBatchPreCook25}
            className="inline-flex items-center gap-2 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-45 text-[#0B0D10] font-extrabold text-xs px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            {isBatchCooking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {isBatchCooking
                ? "Cooking 25 with Gemini 3.8..."
                : `Pre-Cook Next ${Math.min(25, queue.length)} (Gemini AI)`}
            </span>
          </button>

          <button
            type="button"
            onClick={resetSocialGuardCounts}
            className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-300 text-xs font-semibold px-3 py-2.5 rounded-xl transition-colors cursor-pointer"
            title="Reset daily 6-channel Membrane counters"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Reset Caps</span>
          </button>
        </div>
      </div>

      {/* =========================================================
          6-CHANNEL SELECTOR BAR WITH LIVE DAILY MEMBRANE METERS
          ========================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {CHANNELS.map((ch) => {
          const isActive = channel === ch.id;
          const guard = socialGuards.find((g) => g.channel === ch.id);
          const sent = guard?.sentToday ?? 0;
          const cap = guard?.dailyCap ?? 50;
          const eligibleCount = prospects.filter(
            (p) =>
              p.status !== "Do not call" &&
              p.status !== "Bad number" &&
              (selectedList === "All" || p.listName === selectedList) &&
              isLeadEligibleForChannel(p, ch.id)
          ).length;

          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setChannel(ch.id);
                setLeadIdx(0);
              }}
              className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                isActive
                  ? "bg-[#2DD4BF]/12 border-[#2DD4BF] shadow-lg"
                  : "bg-[#11151A] border-white/8 hover:border-white/20"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    isActive ? "text-[#2DD4BF]" : "text-white"
                  }`}
                >
                  {ch.label}
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0B0D10] border border-white/10 text-slate-300">
                  {eligibleCount}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 truncate">
                {ch.hint}
              </p>
              <div className="mt-2.5 space-y-1">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>Membrane</span>
                  <span className="text-slate-200">
                    {sent}/{cap}
                  </span>
                </div>
                <div className="h-1 w-full rounded-full bg-[#0B0D10] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      sent / Math.max(cap, 1) > 0.85
                        ? "bg-amber-400"
                        : "bg-[#2DD4BF]"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((sent / Math.max(cap, 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* =========================================================
          MAIN BLITZ WORKBENCH (LEFT QUEUE + RIGHT AI MESSAGE COOKER)
          ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (4 cols): List Segment Filter + Active Queue */}
        <div className="lg:col-span-4 bg-[#11151A] border border-white/8 rounded-2xl p-4 flex flex-col space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                List &amp; Channel Filter
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {queue.length} eligible
              </span>
            </div>

            <select
              value={selectedList}
              onChange={(e) => {
                setSelectedList(e.target.value);
                setLeadIdx(0);
              }}
              className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
            >
              {listNames.map((name) => (
                <option key={name} value={name}>
                  {name === "All" ? "All Segmented Lists" : `List: ${name}`}
                </option>
              ))}
            </select>

            <label className="flex items-center justify-between text-xs text-slate-300 bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2 cursor-pointer">
              <span>Only show leads valid for {channel.toUpperCase()}</span>
              <input
                type="checkbox"
                checked={eligibleOnly}
                onChange={(e) => {
                  setEligibleOnly(e.target.checked);
                  setLeadIdx(0);
                }}
                className="accent-[#2DD4BF] w-4 h-4"
              />
            </label>
          </div>

          {/* Queue List */}
          <div className="flex-1 max-h-105 overflow-y-auto space-y-2 pr-1">
            {queue.length === 0 ? (
              <div className="text-center py-10 px-3 space-y-2">
                <p className="text-xs font-semibold text-slate-300">
                  No leads match {channel.toUpperCase()} in this segment.
                </p>
                <p className="text-[11px] text-slate-500">
                  Switch channels above, uncheck the filter toggle, or import
                  leads in{" "}
                  <Link
                    href="/prospects"
                    className="text-[#2DD4BF] hover:underline"
                  >
                    Prospects
                  </Link>
                  .
                </p>
              </div>
            ) : (
              queue.map((item, idx) => {
                const selected = idx === safeIdx;
                const itemCacheKey = `${item.id}::${channel}::${stage}::${angle}::${variationSeed}`;
                const hasGemini = aiCache[itemCacheKey]?.source === "gemini";

                return (
                  <div
                    key={item.id}
                    onClick={() => setLeadIdx(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setLeadIdx(idx);
                    }}
                    className={`rounded-xl p-3 border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#2DD4BF]/12 border-[#2DD4BF]/50"
                        : "bg-[#0B0D10] border-white/6 hover:border-white/15"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {hasGemini && (
                          <span
                            className="px-1.5 py-0.5 rounded bg-[#2DD4BF]/20 text-[#2DD4BF] font-mono text-[9px] font-bold"
                            title="Pre-cooked by Gemini 3.8 Flash"
                          >
                            AI
                          </span>
                        )}
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/6 text-slate-300">
                          {item.status}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                      <span className="truncate">{item.company}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveLeadDrawerId(item.id);
                        }}
                        className="text-[#2DD4BF] hover:underline font-semibold ml-2 shrink-0 cursor-pointer"
                      >
                        Card
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (8 cols): Live AI Message Cooker Studio */}
        <div className="lg:col-span-8 bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
          {!activeLead ? (
            <div className="py-20 text-center space-y-3">
              <p className="text-sm font-bold text-white">
                Queue empty for {channel.toUpperCase()}
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Select another channel tab above or add social handles / mobile
                numbers on your Lead Cards in Prospects.
              </p>
            </div>
          ) : (
            <>
              {/* Active Lead Strip + Open Lead Card Button */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/8">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-[#2DD4BF] font-bold">
                      #{safeIdx + 1} of {queue.length}
                    </span>
                    <h2 className="text-lg font-bold text-white">
                      {activeLead.name}
                    </h2>
                    <span className="text-xs text-slate-400">
                      · {activeLead.company}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/6 border border-white/10 font-mono text-[10px] uppercase text-slate-300">
                      {activeLead.lineType}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    {activeLead.phone && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-[#2DD4BF]" />
                        {activeLead.phone}
                      </span>
                    )}
                    {activeLead.email && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Mail className="w-3 h-3 text-[#2DD4BF]" />
                        {activeLead.email}
                      </span>
                    )}
                    {activeLead.socials?.instagram && (
                      <span className="font-mono text-slate-300">
                        IG: {activeLead.socials.instagram}
                      </span>
                    )}
                    {activeLead.socials?.tiktok && (
                      <span className="font-mono text-slate-300">
                        TT: {activeLead.socials.tiktok}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveLeadDrawerId(activeLead.id)}
                    className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3 py-2 rounded-xl cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Lead Card &amp; Files</span>
                  </button>

                  <div className="inline-flex items-center rounded-xl border border-white/10 bg-[#0B0D10] p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setLeadIdx(
                          (idx) => (idx - 1 + queue.length) % queue.length
                        )
                      }
                      className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      title="Previous lead"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLeadIdx((idx) => (idx + 1) % queue.length)
                      }
                      className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      title="Next lead"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Stage & Persuasion Angle Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Sequence Stage
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {STAGES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStage(st.id)}
                        className={`rounded-xl px-2.5 py-2 text-left border transition-colors cursor-pointer ${
                          stage === st.id
                            ? "bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]"
                            : "bg-[#0B0D10] border-white/8 text-slate-300 hover:border-white/20"
                        }`}
                      >
                        <div className="text-xs font-bold">{st.label}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {st.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Persuasion Angle
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ANGLES.map((ag) => (
                      <button
                        key={ag.id}
                        type="button"
                        onClick={() => setAngle(ag.id)}
                        className={`rounded-xl px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                          angle === ag.id
                            ? "bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]"
                            : "bg-[#0B0D10] border-white/8 text-slate-300 hover:border-white/20"
                        }`}
                      >
                        {ag.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cooked Message Editor Box */}
              <div className="bg-[#0B0D10] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span className="font-mono text-[11px] text-slate-300">
                      {baseCooked.platformHint}
                    </span>
                    {baseCooked.source === "gemini" && (
                      <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 text-[#2DD4BF] font-mono text-[10px] font-bold">
                        Gemini 3.8 Live 1-of-1
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isCookingSingle}
                      onClick={handleLiveCookCurrent}
                      className="inline-flex items-center gap-1.5 bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 text-[#2DD4BF] text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      {isCookingSingle ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isCookingSingle ? "Cooking..." : "Cook Live AI"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShortenBody}
                      className="px-2.5 py-1.5 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
                    >
                      Shorten
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyText}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>

                {channel === "email" && (
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                      Subject Line
                    </label>
                    <input
                      type="text"
                      value={displaySubject || ""}
                      onChange={(e) =>
                        setManualEdits((prev) => ({
                          ...prev,
                          [cacheKey]: {
                            subject: e.target.value,
                            body: displayBody,
                          },
                        }))
                      }
                      className="w-full bg-[#11151A] border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                )}

                <textarea
                  rows={channel === "email" ? 6 : 4}
                  value={displayBody}
                  onChange={(e) =>
                    setManualEdits((prev) => ({
                      ...prev,
                      [cacheKey]: {
                        subject: displaySubject,
                        body: e.target.value,
                      },
                    }))
                  }
                  className="w-full bg-[#11151A] border border-white/10 rounded-xl p-3.5 text-sm text-white leading-relaxed outline-none focus:border-[#2DD4BF]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span>
                    {displayBody.length} chars
                    {channel === "sms"
                      ? ` · ${Math.max(1, Math.ceil(displayBody.length / 160))} SMS segment(s)`
                      : ""}
                  </span>
                  {channel === "sms" && nextSimDevice && (
                    <span className="text-[#2DD4BF]">
                      Active Line: {nextSimDevice.label} ({nextSimDevice.sentToday}/
                      {nextSimDevice.dailyCap} today)
                    </span>
                  )}
                </div>
              </div>

              {/* QR Phone Handoff Drawer (for physical phone SMS / WhatsApp sending) */}
              {showQr && finalLaunchUrl !== "#" && (
                <div className="bg-[#0B0D10] border border-[#2DD4BF]/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=132x132&data=${encodeURIComponent(
                      finalLaunchUrl
                    )}`}
                    alt="Mobile Handoff QR"
                    width={112}
                    height={112}
                    className="rounded-xl bg-white p-1.5 shrink-0"
                  />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-white">
                      Scan with your phone camera to send from your native{" "}
                      {channel.toUpperCase()} app
                    </p>
                    <p className="text-slate-400">
                      Pre-fills recipient &amp; cooked 1-of-1 message
                      automatically—zero carrier A2P registration delay.
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Launch & Advance Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  {(channel === "sms" || channel === "whatsapp") && (
                    <button
                      type="button"
                      onClick={() => setShowQr((v) => !v)}
                      className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-slate-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl cursor-pointer"
                    >
                      <QrCode className="w-4 h-4 text-[#2DD4BF]" />
                      <span>{showQr ? "Hide QR" : "QR Phone Handoff"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      queue.length > 1 &&
                      setLeadIdx((idx) => (idx + 1) % queue.length)
                    }
                    className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-slate-300 text-xs font-semibold px-3.5 py-2.5 rounded-xl cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                    <span>Skip</span>
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      logBlitzTouch({
                        prospectId: activeLead.id,
                        channel,
                        message: displayBody,
                        simDeviceId:
                          channel === "sms" ? nextSimDevice?.id : undefined,
                      });
                      if (queue.length > 1) {
                        setLeadIdx((idx) => (idx + 1) % queue.length);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 bg-[#1A2027] hover:bg-[#232B35] border border-white/12 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                  >
                    <Check className="w-4 h-4 text-[#2DD4BF]" />
                    <span>Log Sent &amp; Next</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLaunchAndLog}
                    className="inline-flex items-center gap-2 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-lg transition-transform hover:scale-[1.01] cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      Copy, Launch {channel.toUpperCase()} &amp; Next
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Membrane Safety Strip */}
              <div className="flex items-center justify-between text-[11px] text-slate-400 bg-[#0B0D10] border border-white/6 rounded-xl px-3.5 py-2">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>
                    Cell Membrane Velocity:{" "}
                    <strong className="text-white">
                      {activeGuard?.sentToday ?? 0}/{activeGuard?.dailyCap ?? 50}
                    </strong>{" "}
                    {channel.toUpperCase()} touches today ({guardPct}%)
                  </span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  Auto-logs touch to Supabase Lead Card
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* SMS Multi-Line Rotation Strip (Visible when SMS tab is selected) */}
      {channel === "sms" && (
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
              Active Outbound SMS Cell Rotation
            </span>
            <Link
              href="/settings"
              className="text-xs text-[#2DD4BF] hover:underline font-semibold"
            >
              Manage Rented Cell Lines →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {smsDevices.map((dev) => (
              <div
                key={dev.id}
                className="bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-2.5 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-white">{dev.label}</div>
                  <div className="font-mono text-[10px] text-slate-400">
                    {dev.sentToday}/{dev.dailyCap} SMS today
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                    dev.active
                      ? "bg-[#2DD4BF]/15 text-[#2DD4BF]"
                      : "bg-white/6 text-slate-500"
                  }`}
                >
                  {dev.active ? "Healthy" : "Paused"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}