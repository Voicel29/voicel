"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  PhoneCall,
  Smartphone,
  Mail,
  Globe,
  MessageSquare,
  ExternalLink,
  Loader2,
  BrainCircuit,
  RotateCcw,
} from "lucide-react";
import {
  useVoicel,
  hasRealBusinessWebsite,
  NO_WEBSITE_PITCH_LIST_NAME,
  DEFAULT_NUCLEUS_PLAYBOOKS,
  type CookedMessageResult,
} from "@/context/VoicelContext";
import type {
  BlitzChannel,
  BlitzStage,
  BlitzAngle,
  CallOutcome,
  Prospect,
} from "@/lib/types";

const QUEUE_WINDOW_SIZE = 80;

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
    hint: "My Phone ($0) or Twilio",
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

const QUICK_BLITZ_CALL_OUTCOMES: CallOutcome[] = [
  "Meeting booked",
  "Interested",
  "Call back",
  "Left message",
  "No answer",
];

const VALID_CHANNELS: BlitzChannel[] = [
  "sms",
  "whatsapp",
  "instagram",
  "facebook",
  "tiktok",
  "email",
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

function matchesSelectedList(lead: Prospect, listFilter: string): boolean {
  if (!listFilter || listFilter === "All") return true;
  if (listFilter === NO_WEBSITE_PITCH_LIST_NAME) {
    return (
      !hasRealBusinessWebsite(lead.website) ||
      (Array.isArray(lead.channelLists) &&
        lead.channelLists.includes(listFilter))
    );
  }
  if (lead.listName === listFilter) return true;
  return (
    Array.isArray(lead.channelLists) && lead.channelLists.includes(listFilter)
  );
}

function BlitzStudioInner() {
  const searchParams = useSearchParams();
  const ctx = useVoicel();

  const {
    prospects,
    availableLists,
    noWebsiteCount,
    selectedListFilter,
    setSelectedListFilter,
    activeCell,
    activeNucleus,
    updateActiveNucleus,
    socialGuards,
    smsDevices,
    cookBlitzMessage,
    cookBlitzMessageLive,
    batchCookBlitzMessages,
    logBlitzTouch,
    logDirectChannelLaunch,
    placeOutboundCall,
    launchPersonalPhoneCall,
    logCallDisposition,
    pickNextSmsDevice,
    setActiveLeadDrawerId,
    resetSocialGuardCounts,
    showToast,
  } = ctx;

  const urlChannel = searchParams.get("channel") as BlitzChannel | null;
  const urlList = searchParams.get("list");
  const urlLeadId = searchParams.get("leadId");

  const [channel, setChannel] = useState<BlitzChannel>(() =>
    urlChannel && VALID_CHANNELS.includes(urlChannel) ? urlChannel : "sms"
  );
  const [stage, setStage] = useState<BlitzStage>("opener");
  const [angle, setAngle] = useState<BlitzAngle>("curiosity");
  const [selectedList, setSelectedList] = useState<string>(() =>
    urlLeadId ? "All" : urlList || selectedListFilter || "All"
  );
  const [eligibleOnly, setEligibleOnly] = useState<boolean>(() =>
    urlLeadId ? false : true
  );
  const [noWebsiteOnly, setNoWebsiteOnly] = useState<boolean>(
    () => urlList === NO_WEBSITE_PITCH_LIST_NAME
  );
  const [leadIdx, setLeadIdx] = useState<number>(() => {
    if (!urlLeadId) return 0;
    const foundIdx = prospects.findIndex(
      (p) =>
        p.status !== "Do not call" &&
        p.status !== "Bad number" &&
        p.id === urlLeadId
    );
    return foundIdx >= 0 ? foundIdx : 0;
  });
  const [extraVisibleCount, setExtraVisibleCount] = useState<number>(0);
  const [variationSeed, setVariationSeed] = useState<number>(0);

  const [aiCache, setAiCache] = useState<Record<string, CookedMessageResult>>(
    {}
  );
  const [manualEdits, setManualEdits] = useState<
    Record<string, { subject?: string; body: string }>
  >({});

  const [isCookingSingle, setIsCookingSingle] = useState(false);
  const [isBatchCooking, setIsBatchCooking] = useState(false);
  const [isDialingTwilio, setIsDialingTwilio] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [showCallQr, setShowCallQr] = useState(false);
  const [activeCallOutcomeBar, setActiveCallOutcomeBar] = useState<
    "personal_phone" | "twilio" | null
  >(null);

  const noWebsitePlaybook = useMemo(() => {
    const list =
      ctx.nucleusPlaybooks && ctx.nucleusPlaybooks.length > 0
        ? ctx.nucleusPlaybooks
        : DEFAULT_NUCLEUS_PLAYBOOKS;
    return (
      list.find((p) => p.id === "house_no_website_pitch") ||
      DEFAULT_NUCLEUS_PLAYBOOKS.find((p) => p.id === "house_no_website_pitch")
    );
  }, [ctx.nucleusPlaybooks]);

  const isNoWebsiteNucleusActive = Boolean(
    noWebsitePlaybook &&
      activeNucleus.coreOffer.trim() ===
        noWebsitePlaybook.nucleus.coreOffer.trim()
  );

  // Single-pass base list + 6-channel eligibility counter (replaces 7 separate full-array scans)
  const { baseScopedLeads, channelEligibleCounts } = useMemo(() => {
    const scoped: Prospect[] = [];
    const counts: Record<BlitzChannel, number> = {
      sms: 0,
      whatsapp: 0,
      instagram: 0,
      facebook: 0,
      tiktok: 0,
      email: 0,
    };

    for (let i = 0; i < prospects.length; i++) {
      const p = prospects[i];
      if (p.status === "Do not call" || p.status === "Bad number") continue;
      if (!matchesSelectedList(p, selectedList)) continue;
      if (noWebsiteOnly && hasRealBusinessWebsite(p.website)) continue;

      scoped.push(p);
      if (
        p.phone &&
        p.lineType !== "landline" &&
        p.lineType !== "invalid"
      ) {
        counts.sms++;
      }
      if (p.socials?.whatsapp || p.phone) counts.whatsapp++;
      if (p.socials?.instagram) counts.instagram++;
      if (p.socials?.facebook) counts.facebook++;
      if (p.socials?.tiktok) counts.tiktok++;
      if (p.email) counts.email++;
    }

    return { baseScopedLeads: scoped, channelEligibleCounts: counts };
  }, [prospects, selectedList, noWebsiteOnly]);

  const queue = useMemo(() => {
    if (!eligibleOnly) return baseScopedLeads;
    return baseScopedLeads.filter((p) => isLeadEligibleForChannel(p, channel));
  }, [baseScopedLeads, eligibleOnly, channel]);

  const safeIdx = queue.length > 0 ? leadIdx % queue.length : 0;
  const activeLead = queue[safeIdx] || null;

  // Windowed DOM slice around safeIdx so 5,000+ leads never mount 5,000 DOM cards simultaneously
  const { visibleQueueSlice, windowStartIdx, hasMoreBelow } = useMemo(() => {
    const maxToShow = QUEUE_WINDOW_SIZE + extraVisibleCount;
    if (queue.length <= maxToShow) {
      return {
        visibleQueueSlice: queue,
        windowStartIdx: 0,
        hasMoreBelow: false,
      };
    }
    const start = Math.max(0, Math.min(safeIdx - 12, queue.length - maxToShow));
    const end = Math.min(queue.length, start + maxToShow);
    return {
      visibleQueueSlice: queue.slice(start, end),
      windowStartIdx: start,
      hasMoreBelow: end < queue.length,
    };
  }, [queue, safeIdx, extraVisibleCount]);

  const activeHasWebsite = useMemo(
    () => (activeLead ? hasRealBusinessWebsite(activeLead.website) : true),
    [activeLead]
  );

  const activePhoneDigits = (activeLead?.phone || "").replace(/\D/g, "");
  const activeE164 =
    activePhoneDigits.length === 10
      ? `+1${activePhoneDigits}`
      : activePhoneDigits
        ? `+${activePhoneDigits}`
        : "";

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

  const finalLaunchUrl = useMemo(() => {
    if (!activeLead) return "#";
    const digits = (activeLead.phone || "").replace(/\D/g, "");
    if (channel === "sms") {
      return digits
        ? `sms:${digits}?&body=${encodeURIComponent(displayBody)}`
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

  const handleActivateNoWebsitePlaybook = () => {
    if (!noWebsitePlaybook) return;
    updateActiveNucleus(noWebsitePlaybook.nucleus);
    setAiCache({});
    setManualEdits({});
    showToast("Loaded $1.5k No-Website + AI Zoe Pitch Playbook into Blitz!");
  };

  const handleBlitzCallViaMyPhone = () => {
    if (!activeLead?.phone) {
      showToast("This lead has no phone number on file");
      return;
    }
    launchPersonalPhoneCall({
      prospectId: activeLead.id,
      phone: activeLead.phone,
      prospectName: activeLead.name,
      company: activeLead.company,
    });
    setActiveCallOutcomeBar("personal_phone");
  };

  const handleBlitzCallViaTwilio = async () => {
    if (!activeLead?.phone) {
      showToast("This lead has no phone number on file");
      return;
    }
    setIsDialingTwilio(true);
    try {
      const res = await placeOutboundCall({ toPhone: activeLead.phone });
      logDirectChannelLaunch({
        prospectId: activeLead.id,
        kind: "call_twilio",
        label: `Blitz Twilio Call (${res.fromNumber})`,
        destination: activeLead.phone,
      });
      showToast(
        res.mode === "twilio"
          ? `Dialing ${activeLead.name} via Twilio (${res.fromNumber})`
          : `Dialing ${activeLead.name} (${res.fromNumber} Softphone Preview)`
      );
      setActiveCallOutcomeBar("twilio");
    } finally {
      setIsDialingTwilio(false);
    }
  };

  const handleLogBlitzCallAndAdvance = (outcome: CallOutcome) => {
    if (!activeLead) return;
    logCallDisposition({
      prospectId: activeLead.id,
      phone: activeLead.phone,
      prospectName: activeLead.name,
      company: activeLead.company,
      fromNumber:
        activeCallOutcomeBar === "personal_phone"
          ? "My Personal Phone"
          : "(Local Cell Pool)",
      outcome,
      durationSec: outcome === "No answer" ? 18 : 95,
      callMode: activeCallOutcomeBar || "personal_phone",
      notes: `Called directly inside AI Blitz (${
        activeCallOutcomeBar === "personal_phone" ? "My Phone $0" : "Twilio"
      })`,
    });
    setActiveCallOutcomeBar(null);
    setShowCallQr(false);
    if (queue.length > 1) {
      setLeadIdx((idx) => (idx + 1) % queue.length);
    }
  };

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
        body:
          trimmed.endsWith("?") || trimmed.endsWith(".")
            ? trimmed
            : `${trimmed}?`,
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

    try {
      await navigator.clipboard.writeText(displayBody);
    } catch {
      // Ignore clipboard restriction
    }

    if (finalLaunchUrl && finalLaunchUrl !== "#") {
      if (
        finalLaunchUrl.startsWith("sms:") ||
        finalLaunchUrl.startsWith("mailto:")
      ) {
        window.location.href = finalLaunchUrl;
      } else {
        window.open(finalLaunchUrl, "_blank", "noopener,noreferrer");
      }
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
    const cacheKeys = Object.keys(aiCache);
    if (cacheKeys.length === 0) return 0;
    const suffix = `::${channel}::${stage}::${angle}::${variationSeed}`;
    let total = 0;
    for (let i = 0; i < queue.length; i++) {
      if (aiCache[`${queue[i].id}${suffix}`]?.source === "gemini") total++;
    }
    return total;
  }, [queue, channel, stage, angle, variationSeed, aiCache]);

  const guardPct = activeGuard
    ? Math.min(
        100,
        Math.round(
          (activeGuard.sentToday / Math.max(activeGuard.dailyCap, 1)) * 100
        )
      )
    : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* TOP HEADER + ACTIVE CELL OFFER NUCLEUS PILL + PRE-COOK 25 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#11151A] border border-white/8 rounded-2xl p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-mono text-[10px] font-bold uppercase tracking-wider">
              <Zap className="w-3 h-3" />
              6-Channel AI Blitz + Direct Phone Runner
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/6 border border-white/10 text-slate-300 font-mono text-[10px]">
              <BrainCircuit className="w-3 h-3 text-[#2DD4BF]" />
              Nucleus: {activeNucleus.businessName}
            </span>
            {noWebsiteOnly && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/15 border border-orange-400/40 text-orange-200 font-mono text-[10px] font-bold">
                🌐 No-Website Filter Active
              </span>
            )}
            {preCookedCountInQueue > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px] font-bold">
                <Sparkles className="w-3 h-3" />
                {preCookedCountInQueue} Gemini Pre-Cooked
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Blitz Calls (My Phone $0 or Twilio), SMS, WhatsApp, Social DMs &amp;
            Email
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

      {/* 6-CHANNEL SELECTOR BAR WITH LIVE DAILY MEMBRANE METERS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {CHANNELS.map((ch) => {
          const isActive = channel === ch.id;
          const guard = socialGuards.find((g) => g.channel === ch.id);
          const sent = guard?.sentToday ?? 0;
          const cap = guard?.dailyCap ?? 50;
          const eligibleCount = channelEligibleCounts[ch.id] ?? 0;

          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setChannel(ch.id);
                setLeadIdx(0);
                setExtraVisibleCount(0);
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
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0B0D10] border border-white/10 text-slate-300 tabular-nums">
                  {eligibleCount.toLocaleString()}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 truncate">
                {ch.hint}
              </p>
              <div className="mt-2.5 space-y-1">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>Membrane</span>
                  <span className="text-slate-200 tabular-nums">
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
                      width: `${Math.min(
                        100,
                        Math.round((sent / Math.max(cap, 1)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* MAIN BLITZ WORKBENCH */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (4 cols): Windowed Queue List */}
        <div className="lg:col-span-4 bg-[#11151A] border border-white/8 rounded-2xl p-4 flex flex-col space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                List &amp; Auto-Segment Filter
              </span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {queue.length.toLocaleString()} eligible
              </span>
            </div>

            <select
              value={selectedList}
              onChange={(e) => {
                setSelectedList(e.target.value);
                setSelectedListFilter(e.target.value);
                setLeadIdx(0);
                setExtraVisibleCount(0);
              }}
              className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
            >
              <option value="All">
                All Segmented Lists ({prospects.length.toLocaleString()})
              </option>
              {availableLists.masterLists.length > 0 && (
                <optgroup label="Master Uploaded Lists">
                  {availableLists.masterLists.map((name) => (
                    <option key={name} value={name}>
                      List: {name}
                    </option>
                  ))}
                </optgroup>
              )}
              {availableLists.channelSubLists.length > 0 && (
                <optgroup label="Auto-Segmented Channel & No-Website Lists">
                  {availableLists.channelSubLists.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <label className="flex items-center justify-between text-xs text-slate-300 bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2 cursor-pointer">
              <span>Only show leads valid for {channel.toUpperCase()}</span>
              <input
                type="checkbox"
                checked={eligibleOnly}
                onChange={(e) => {
                  setEligibleOnly(e.target.checked);
                  setLeadIdx(0);
                  setExtraVisibleCount(0);
                }}
                className="accent-[#2DD4BF] w-4 h-4"
              />
            </label>

            <label
              className={`flex items-center justify-between text-xs rounded-xl px-3 py-2 border cursor-pointer transition-colors ${
                noWebsiteOnly
                  ? "bg-orange-500/15 border-orange-400/45 text-orange-200 font-bold"
                  : "bg-[#0B0D10] border-white/8 text-slate-300"
              }`}
            >
              <span>
                🌐 No Website Only ({noWebsiteCount.toLocaleString()} in cell)
              </span>
              <input
                type="checkbox"
                checked={noWebsiteOnly}
                onChange={(e) => {
                  setNoWebsiteOnly(e.target.checked);
                  setLeadIdx(0);
                  setExtraVisibleCount(0);
                }}
                className="accent-[#2DD4BF] w-4 h-4"
              />
            </label>
          </div>

          {/* Windowed Queue List */}
          <div className="flex-1 max-h-115 overflow-y-auto space-y-2 pr-1">
            {queue.length === 0 ? (
              <div className="text-center py-10 px-3 space-y-2">
                <p className="text-xs font-semibold text-slate-300">
                  No leads match {channel.toUpperCase()} in this segment.
                </p>
                <p className="text-[11px] text-slate-500">
                  Switch channels above, uncheck a filter toggle, or import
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
              <>
                {windowStartIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeadIdx(0);
                      setExtraVisibleCount(0);
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#0B0D10] hover:bg-white/6 border border-white/10 font-mono text-[10px] text-[#2DD4BF] cursor-pointer"
                  >
                    ↑ Jump back to #1 of {queue.length.toLocaleString()}
                  </button>
                )}

                {visibleQueueSlice.map((item, localOffset) => {
                  const idx = windowStartIdx + localOffset;
                  const selected = idx === safeIdx;
                  const itemCacheKey = `${item.id}::${channel}::${stage}::${angle}::${variationSeed}`;
                  const hasGemini = aiCache[itemCacheKey]?.source === "gemini";
                  const itemHasSite = hasRealBusinessWebsite(item.website);

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setLeadIdx(idx);
                        setActiveCallOutcomeBar(null);
                      }}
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
                          <span className="font-mono text-[10px] text-slate-500 mr-1.5">
                            #{idx + 1}
                          </span>
                          {item.company && item.company !== "Imported Lead"
                            ? item.company
                            : item.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {!itemHasSite && (
                            <span className="px-1.5 py-0.5 rounded bg-orange-500/18 border border-orange-400/35 text-orange-200 font-mono text-[9px] font-extrabold">
                              NO WEB
                            </span>
                          )}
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
                        <span className="truncate">
                          {item.name} ·{" "}
                          {item.phone || item.email || item.listName}
                        </span>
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
                })}

                {hasMoreBelow && (
                  <button
                    type="button"
                    onClick={() =>
                      setExtraVisibleCount((c) => c + QUEUE_WINDOW_SIZE)
                    }
                    className="w-full py-2 rounded-xl bg-[#0B0D10] hover:bg-white/6 border border-white/10 font-mono text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
                  >
                    Show {QUEUE_WINDOW_SIZE} More Leads (
                    {(
                      queue.length -
                      (windowStartIdx + visibleQueueSlice.length)
                    ).toLocaleString()}{" "}
                    remaining) ↓
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (8 cols): Live AI Message Cooker + Dual Phone Call Runner */}
        <div className="lg:col-span-8 bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
          {!activeLead ? (
            <div className="py-20 text-center space-y-3">
              <p className="text-sm font-bold text-white">
                Queue empty for {channel.toUpperCase()}
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Select another channel tab above, switch to &ldquo;All Segmented
                Lists&rdquo;, or import a CSV in Prospects.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3 pb-4 border-b border-white/8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-[#2DD4BF] font-bold">
                        #{safeIdx + 1} of {queue.length.toLocaleString()}
                      </span>
                      <h2 className="text-lg font-bold text-white">
                        {activeLead.company &&
                        activeLead.company !== "Imported Lead"
                          ? activeLead.company
                          : activeLead.name}
                      </h2>
                      {activeLead.name !== activeLead.company && (
                        <span className="text-xs text-slate-400">
                          · {activeLead.name}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-white/6 border border-white/10 font-mono text-[10px] uppercase text-slate-300">
                        {activeLead.lineType}
                      </span>
                      {!activeHasWebsite && (
                        <span className="px-2 py-0.5 rounded-full bg-orange-500/18 border border-orange-400/40 font-mono text-[10px] font-extrabold text-orange-200">
                          🌐 NO WEBSITE · PITCH READY
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400 pt-0.5">
                      {activeLead.phone && (
                        <button
                          type="button"
                          onClick={handleBlitzCallViaMyPhone}
                          title="Click to dial via your device phone ($0)"
                          className="inline-flex items-center gap-1 font-mono text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          <Phone className="w-3 h-3" />
                          {activeLead.phone}
                        </button>
                      )}
                      {activeLead.email && (
                        <a
                          href={`mailto:${activeLead.email}`}
                          className="inline-flex items-center gap-1 font-mono text-slate-300 hover:text-white hover:underline"
                        >
                          <Mail className="w-3 h-3 text-[#2DD4BF]" />
                          {activeLead.email}
                        </a>
                      )}
                      {activeHasWebsite && activeLead.website && (
                        <a
                          href={
                            /^https?:\/\//i.test(activeLead.website)
                              ? activeLead.website
                              : `https://${activeLead.website}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-sky-300 hover:underline"
                        >
                          <Globe className="w-3 h-3" />
                          Website
                        </a>
                      )}
                      {activeLead.socials?.instagram && (
                        <span className="font-mono text-pink-300">
                          IG: {activeLead.socials.instagram}
                        </span>
                      )}
                      {activeLead.socials?.facebook && (
                        <span className="font-mono text-blue-300">FB ✓</span>
                      )}
                      {activeLead.socials?.tiktok && (
                        <span className="font-mono text-cyan-200">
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
                      <span>Unicorn Card</span>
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

                {!activeHasWebsite &&
                  noWebsitePlaybook &&
                  !isNoWebsiteNucleusActive && (
                    <div className="rounded-xl bg-orange-500/10 border border-orange-400/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-orange-100">
                        <strong>🌐 No Website Detected:</strong> Switch Offer
                        Nucleus to pitch your{" "}
                        <strong>$1.5k Speed-to-Lead Website + AI Zoe</strong>{" "}
                        bundle?
                      </span>
                      <button
                        type="button"
                        onClick={handleActivateNoWebsitePlaybook}
                        className="rounded-lg bg-orange-400 hover:bg-orange-300 text-[#0B0D10] font-extrabold text-[11px] px-3 py-1 cursor-pointer shrink-0"
                      >
                        Load No-Website Pitch Playbook →
                      </button>
                    </div>
                  )}

                {activeLead.phone && (
                  <div className="rounded-xl bg-[#0B0D10] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-slate-300">
                      <strong className="text-white">
                        Instant Voice Blitz:
                      </strong>{" "}
                      <span className="text-slate-400">
                        Call from your own phone ($0 credits / no 10DLC) or via
                        Twilio
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleBlitzCallViaMyPhone}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-extrabold px-3 py-1.5 cursor-pointer"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Call via My Phone ($0)</span>
                      </button>

                      {activeE164 && (
                        <button
                          type="button"
                          onClick={() => setShowCallQr((v) => !v)}
                          title="Scan QR with your phone camera to dial via your SIM"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                            showCallQr
                              ? "bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]"
                              : "bg-[#11151A] border-white/12 text-slate-300 hover:text-white"
                          }`}
                        >
                          <QrCode className="w-3.5 h-3.5 text-[#2DD4BF]" />
                          <span>Call QR</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isDialingTwilio}
                        onClick={() => void handleBlitzCallViaTwilio()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-[#2DD4BF]/40 text-[#2DD4BF] text-xs font-bold px-3 py-1.5 cursor-pointer"
                      >
                        {isDialingTwilio ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5" />
                        )}
                        <span>Call via Twilio</span>
                      </button>
                    </div>
                  </div>
                )}

                {showCallQr && activeE164 && (
                  <div className="rounded-xl border border-[#2DD4BF]/35 bg-[#0B0D10] p-3 flex flex-col sm:flex-row items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(
                        `tel:${activeE164}`
                      )}`}
                      alt={`Scan to call ${activeLead.phone}`}
                      className="w-16 h-16 rounded-lg bg-white p-1 shrink-0"
                    />
                    <div className="space-y-1 text-xs flex-1">
                      <p className="font-bold text-white">
                        Scan with your phone camera to dial {activeLead.phone}{" "}
                        from your personal cell ($0 credits)
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {QUICK_BLITZ_CALL_OUTCOMES.map((out) => (
                          <button
                            key={out}
                            type="button"
                            onClick={() => {
                              setActiveCallOutcomeBar("personal_phone");
                              handleLogBlitzCallAndAdvance(out);
                            }}
                            className="px-2.5 py-1 rounded-md bg-white/8 hover:bg-[#2DD4BF] text-[11px] font-bold text-white hover:text-[#0B0D10] cursor-pointer"
                          >
                            Log {out} &amp; Next →
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeCallOutcomeBar && (
                  <div className="rounded-xl border border-[#2DD4BF]/40 bg-[#0E191B] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[11px] font-bold text-[#2DD4BF]">
                      Log Call &amp; Advance (
                      {activeCallOutcomeBar === "personal_phone"
                        ? "My Phone"
                        : "Twilio"}
                      ):
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {QUICK_BLITZ_CALL_OUTCOMES.map((out) => (
                        <button
                          key={out}
                          type="button"
                          onClick={() => handleLogBlitzCallAndAdvance(out)}
                          className="px-2.5 py-1 rounded-lg bg-[#11151A] hover:bg-[#2DD4BF] border border-white/10 text-[11px] font-bold text-white hover:text-[#0B0D10] cursor-pointer"
                        >
                          {out} →
                        </button>
                      ))}
                    </div>
                  </div>
                )}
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
                      ? ` · ${Math.max(
                          1,
                          Math.ceil(displayBody.length / 160)
                        )} SMS segment(s)`
                      : ""}
                  </span>
                  {channel === "sms" && nextSimDevice && (
                    <span className="text-[#2DD4BF]">
                      Active Line: {nextSimDevice.label} (
                      {nextSimDevice.sentToday}/{nextSimDevice.dailyCap} today)
                    </span>
                  )}
                </div>
              </div>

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
                      {channel.toUpperCase()} app ($0 Twilio credits)
                    </p>
                    <p className="text-slate-400">
                      Pre-fills recipient &amp; cooked 1-of-1 message
                      automatically—zero carrier A2P / 10DLC registration delay.
                    </p>
                  </div>
                </div>
              )}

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

              <div className="flex items-center justify-between text-[11px] text-slate-400 bg-[#0B0D10] border border-white/6 rounded-xl px-3.5 py-2">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>
                    Cell Membrane Velocity:{" "}
                    <strong className="text-white">
                      {activeGuard?.sentToday ?? 0}/
                      {activeGuard?.dailyCap ?? 50}
                    </strong>{" "}
                    {channel.toUpperCase()} touches today ({guardPct}%)
                  </span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  Auto-logs touch to Unicorn Lead Card
                </span>
              </div>
            </>
          )}
        </div>
      </div>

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
                  <div className="text-xs font-bold text-white">
                    {dev.label}
                  </div>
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

export default function BlitzStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs font-mono text-slate-400">
          Loading 6-Channel AI Blitz Studio...
        </div>
      }
    >
      <BlitzStudioInner />
    </Suspense>
  );
}