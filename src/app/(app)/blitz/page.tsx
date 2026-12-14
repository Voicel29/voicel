"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Zap,
  Sparkles,
  Smartphone,
  MessageSquare,
  AtSign,
  Mail,
  Send,
  Copy,
  Check,
  RefreshCw,
  Scissors,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Dna,
  Phone,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import LeadDetailDrawer from "@/components/LeadDetailDrawer";
import type {
  BlitzChannel,
  BlitzStage,
  BlitzAngle,
  Prospect,
} from "@/lib/types";

const CHANNEL_CARDS: {
  id: BlitzChannel;
  label: string;
  short: string;
  sub: string;
  accent: string;
}[] = [
  {
    id: "sms",
    label: "Direct Mobile SMS",
    short: "SMS",
    sub: "Verified Mobile · Local Cell",
    accent: "border-emerald-500/35 text-emerald-300 bg-emerald-500/10",
  },
  {
    id: "whatsapp",
    label: "WhatsApp Direct",
    short: "WA",
    sub: "Instant Thread · wa.me",
    accent: "border-teal-400/35 text-teal-200 bg-teal-500/10",
  },
  {
    id: "instagram",
    label: "Instagram DM",
    short: "IG",
    sub: "Auto-Copy + Direct Chat",
    accent: "border-pink-500/35 text-pink-300 bg-pink-500/10",
  },
  {
    id: "facebook",
    label: "Facebook DM",
    short: "FB",
    sub: "Auto-Copy + Messenger",
    accent: "border-blue-500/35 text-blue-300 bg-blue-500/10",
  },
  {
    id: "tiktok",
    label: "TikTok DM",
    short: "TT",
    sub: "Creator Hook + Profile",
    accent: "border-cyan-400/35 text-cyan-200 bg-cyan-400/10",
  },
  {
    id: "email",
    label: "Direct Email",
    short: "MAIL",
    sub: "Subject + 1-of-1 Body",
    accent: "border-sky-400/35 text-sky-300 bg-sky-500/10",
  },
];

const STAGES: { id: BlitzStage; label: string; desc: string }[] = [
  { id: "opener", label: "1. Opener", desc: "Low-friction hook (0 spam links)" },
  { id: "followup", label: "2. Follow-Up", desc: "Value bump + proof point" },
  { id: "closer", label: "3. Closer", desc: "Direct calendar / final loop" },
];

const ANGLES: { id: BlitzAngle; label: string }[] = [
  { id: "curiosity", label: "Curiosity Hook" },
  { id: "pain_value", label: "Pain → Value" },
  { id: "social_proof", label: "Social Proof" },
  { id: "direct_ask", label: "Direct Offer" },
];

function hasTargetForChannel(p: Prospect, ch: BlitzChannel): boolean {
  const s = p.socials || {};
  const hasDigits = (p.phone || "").replace(/\D/g, "").length >= 10;
  if (ch === "sms") {
    if (!hasDigits) return false;
    if (p.lineType === "landline" || p.lineType === "invalid") return false;
    return true;
  }
  if (ch === "whatsapp") return Boolean(s.whatsapp?.trim()) || hasDigits;
  if (ch === "instagram") return Boolean(s.instagram?.trim());
  if (ch === "facebook") return Boolean(s.facebook?.trim());
  if (ch === "tiktok") return Boolean(s.tiktok?.trim());
  if (ch === "email") return Boolean(p.email?.trim());
  return true;
}

function getLeadChannelTarget(p: Prospect | null, ch: BlitzChannel): string {
  if (!p) return "—";
  const s = p.socials || {};
  if (ch === "sms") return p.phone || "No mobile #";
  if (ch === "whatsapp") return s.whatsapp || p.phone || "No WhatsApp #";
  if (ch === "instagram") return s.instagram || "No @instagram on card";
  if (ch === "facebook") return s.facebook || "No Facebook page on card";
  if (ch === "tiktok") return s.tiktok || "No @tiktok on card";
  return p.email || "No email on card";
}

function shortenCopy(text: string): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  if (oneLine.length <= 135) return oneLine;
  const first = oneLine.split(/(?<=[.!?])\s+/)[0] || oneLine;
  if (first.length >= 45 && first.length <= 155) return first;
  return `${oneLine.slice(0, 132).trim()}...`;
}

function BlitzStudioInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    activeCell,
    activeNucleus,
    prospects,
    poolNumbers,
    socialGuards,
    selectedListFilter,
    setSelectedListFilter,
    pickOutboundNumber,
    cookBlitzMessage,
    logBlitzTouch,
    resetSocialGuardCounts,
    setActiveLeadDrawerId,
    setActiveDialerIndex,
    showToast,
  } = useVoicel();

  const paramChannel = searchParams.get("channel") as BlitzChannel | null;
  const paramList = searchParams.get("list");
  const paramLeadId = searchParams.get("leadId");

  const initialChannel: BlitzChannel =
    paramChannel &&
    ["sms", "whatsapp", "instagram", "facebook", "tiktok", "email"].includes(
      paramChannel
    )
      ? paramChannel
      : "sms";

  const [channel, setChannel] = useState<BlitzChannel>(initialChannel);
  const [listName, setListName] = useState<string>(
    paramList || selectedListFilter || "All"
  );
  const [strictEligibleOnly, setStrictEligibleOnly] = useState<boolean>(true);
  const [stage, setStage] = useState<BlitzStage>("opener");
  const [angle, setAngle] = useState<BlitzAngle>("curiosity");
  const [variationSeed, setVariationSeed] = useState<number>(0);
  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [selectedSenderLineId, setSelectedSenderLineId] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  const [draftOverrides, setDraftOverrides] = useState<Record<string, string>>(
    {}
  );
  const [subjectOverrides, setSubjectOverrides] = useState<
    Record<string, string>
  >({});

  const availableLists = useMemo(() => {
    const set = new Set<string>();
    prospects.forEach((p) => {
      if (p.listName?.trim()) set.add(p.listName.trim());
    });
    return ["All", ...Array.from(set)];
  }, [prospects]);

  const queueLeads = useMemo(() => {
    return prospects.filter((p) => {
      if (listName !== "All" && p.listName !== listName) return false;
      if (strictEligibleOnly && !hasTargetForChannel(p, channel)) return false;
      return true;
    });
  }, [prospects, listName, strictEligibleOnly, channel]);

  const resolvedIndex = useMemo(() => {
    if (queueLeads.length === 0) return 0;
    if (paramLeadId && queueIndex === 0) {
      const idx = queueLeads.findIndex((p) => p.id === paramLeadId);
      if (idx >= 0) return idx;
    }
    return Math.min(queueIndex, queueLeads.length - 1);
  }, [queueLeads, paramLeadId, queueIndex]);

  const currentLead = queueLeads[resolvedIndex] || null;

  const matchedLocalLine = useMemo(
    () =>
      pickOutboundNumber(
        currentLead?.phone || "",
        selectedSenderLineId || undefined
      ),
    [pickOutboundNumber, currentLead?.phone, selectedSenderLineId]
  );

  const activeGuard = useMemo(
    () =>
      socialGuards.find((g) => g.channel === channel) || {
        channel,
        label: channel.toUpperCase(),
        sentToday: 0,
        dailyCap: 60,
        handleOrSender: activeCell.name,
        active: true,
      },
    [socialGuards, channel, activeCell.name]
  );

  const draftKey = `${currentLead?.id || "none"}:${channel}:${stage}:${angle}:${variationSeed}`;

  const cooked = useMemo(
    () =>
      cookBlitzMessage({
        prospect: currentLead,
        channel,
        stage,
        angle,
        variationSeed,
      }),
    [cookBlitzMessage, currentLead, channel, stage, angle, variationSeed]
  );

  const activeBody =
    draftOverrides[draftKey] !== undefined
      ? draftOverrides[draftKey]
      : cooked.body;

  const activeSubject =
    subjectOverrides[draftKey] !== undefined
      ? subjectOverrides[draftKey]
      : cooked.subject || "";

  const dynamicLaunchUrl = useMemo(() => {
    if (!currentLead) return "#";
    const digits = (currentLead.phone || "").replace(/\D/g, "");
    if (channel === "sms") {
      return digits
        ? `sms:${digits}?body=${encodeURIComponent(activeBody)}`
        : "#";
    }
    if (channel === "whatsapp") {
      const wa =
        (currentLead.socials?.whatsapp || "").replace(/\D/g, "") || digits;
      return wa
        ? `https://wa.me/${wa}?text=${encodeURIComponent(activeBody)}`
        : "#";
    }
    if (channel === "email") {
      return currentLead.email
        ? `mailto:${currentLead.email}?subject=${encodeURIComponent(
            activeSubject
          )}&body=${encodeURIComponent(activeBody)}`
        : "#";
    }
    return cooked.launchUrl;
  }, [currentLead, channel, activeBody, activeSubject, cooked.launchUrl]);

  const handleCopyText = () => {
    if (!activeBody.trim()) return;
    navigator.clipboard?.writeText(activeBody);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
    showToast("Copied AI-cooked message to clipboard");
  };

  const handleLaunchPlatform = () => {
    if (!currentLead) return;
    if (
      channel === "instagram" ||
      channel === "facebook" ||
      channel === "tiktok"
    ) {
      navigator.clipboard?.writeText(activeBody);
      showToast(
        `Copied ${channel.toUpperCase()} DM to clipboard — paste (Ctrl+V) in chat!`
      );
    }
    if (dynamicLaunchUrl && dynamicLaunchUrl !== "#") {
      if (channel === "sms" || channel === "email") {
        window.location.href = dynamicLaunchUrl;
      } else {
        window.open(dynamicLaunchUrl, "_blank", "noopener,noreferrer");
      }
    }
  };

  const handleLogAndAdvance = () => {
    if (!currentLead || !activeBody.trim()) return;
    logBlitzTouch({
      prospectId: currentLead.id,
      channel,
      message:
        channel === "email" && activeSubject
          ? `Subject: ${activeSubject}\n${activeBody}`
          : activeBody,
    });
    if (resolvedIndex + 1 < queueLeads.length) {
      setQueueIndex(resolvedIndex + 1);
    }
  };

  const handleShorten = () => {
    setDraftOverrides((prev) => ({
      ...prev,
      [draftKey]: shortenCopy(activeBody),
    }));
  };

  const handleWaterfallNextChannel = (nextCh: BlitzChannel) => {
    setChannel(nextCh);
    showToast(`Switched waterfall to ${nextCh.toUpperCase()} & cooked fresh copy`);
  };

  return (
    <div className="space-y-5">
      {/* HEADER BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.name} · 6-Channel AI Message Cooker
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            AI Blitz Studio
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Pick any segmented list and channel — Voicel cooks platform-native
            Openers, Follow-Ups &amp; Closers directly from your Offer Nucleus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/nucleus"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
          >
            <Dna className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Nucleus: {activeNucleus.businessName}</span>
          </Link>

          <button
            type="button"
            onClick={resetSocialGuardCounts}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-300 hover:text-white text-xs font-medium px-3 py-2 rounded-xl cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Daily Caps</span>
          </button>
        </div>
      </div>

      {/* 6-CHANNEL SELECTOR GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {CHANNEL_CARDS.map((card) => {
          const active = channel === card.id;
          const guard = socialGuards.find((g) => g.channel === card.id);
          const sent = guard?.sentToday ?? 0;
          const cap = guard?.dailyCap ?? 50;
          const eligibleCount = prospects.filter((p) => {
            if (listName !== "All" && p.listName !== listName) return false;
            return hasTargetForChannel(p, card.id);
          }).length;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setChannel(card.id);
                setQueueIndex(0);
              }}
              className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer space-y-2 ${
                active
                  ? `${card.accent} shadow-md`
                  : "bg-[#11151A] border-white/8 hover:border-white/18 text-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/35">
                  {card.short}
                </span>
                <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                  {sent}/{cap}
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-white truncate">
                  {card.label}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {eligibleCount} ready in list
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* LIST PICKER + SENDER LINE + MEMBRANE RATE GUARD BAR */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Target List / Segment
            </label>
            <select
              value={listName}
              onChange={(e) => {
                setListName(e.target.value);
                setSelectedListFilter(e.target.value);
                setQueueIndex(0);
              }}
              className="bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
            >
              {availableLists.map((ln) => (
                <option key={ln} value={ln}>
                  {ln === "All"
                    ? `All Cell Prospects (${prospects.length})`
                    : `List: ${ln}`}
                </option>
              ))}
            </select>
          </div>

          {channel === "sms" && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Rented Local Sender Line
              </label>
              <select
                value={selectedSenderLineId}
                onChange={(e) => setSelectedSenderLineId(e.target.value)}
                className="bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
              >
                <option value="">
                  Auto Local Presence ({matchedLocalLine?.phone || "Pool Line"})
                </option>
                {poolNumbers.map((line) => (
                  <option key={line.id} value={line.id}>
                    {line.phone} · Area {line.areaCode} ({line.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-slate-300 pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={strictEligibleOnly}
              onChange={(e) => {
                setStrictEligibleOnly(e.target.checked);
                setQueueIndex(0);
              }}
              className="accent-[#2DD4BF] w-4 h-4 rounded"
            />
            <span>
              Only show verified{" "}
              <strong className="text-white">{channel.toUpperCase()}</strong>{" "}
              targets ({queueLeads.length})
            </span>
          </label>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <ShieldCheck className="w-4 h-4 text-[#2DD4BF] shrink-0" />
          <span className="text-slate-300">
            Cell Membrane Guard:{" "}
            <strong className="text-white font-mono">
              {activeGuard.sentToday} / {activeGuard.dailyCap}
            </strong>{" "}
            today ·{" "}
            <span className="text-[#2DD4BF]">
              {channel === "sms"
                ? matchedLocalLine?.phone || "Local Rented Cell"
                : activeGuard.handleOrSender}
            </span>
          </span>
        </div>
      </div>

      {/* MAIN 2-COLUMN BLITZ RUNNER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: ACTIVE LEAD CARD + WATERFALL */}
        <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 flex flex-col justify-between gap-4">
          {currentLead ? (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-[#2DD4BF]/15 text-[#2DD4BF] font-mono text-xs font-bold">
                    Lead {resolvedIndex + 1} of {queueLeads.length}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={resolvedIndex === 0}
                      onClick={() =>
                        setQueueIndex(Math.max(0, resolvedIndex - 1))
                      }
                      className="p-1.5 rounded-lg bg-[#0B0D10] border border-white/10 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={resolvedIndex + 1 >= queueLeads.length}
                      onClick={() =>
                        setQueueIndex(
                          Math.min(queueLeads.length - 1, resolvedIndex + 1)
                        )
                      }
                      className="p-1.5 rounded-lg bg-[#0B0D10] border border-white/10 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white truncate">
                      {currentLead.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveLeadDrawerId(currentLead.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-semibold text-[#2DD4BF] cursor-pointer shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Open Lead Card</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {currentLead.company} ·{" "}
                    <span className="text-slate-200">
                      {currentLead.listName}
                    </span>
                  </p>
                </div>

                <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Active Destination:</span>
                    <span className="font-mono font-bold text-[#2DD4BF]">
                      {getLeadChannelTarget(currentLead, channel)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Carrier Line Check:</span>
                    <span className="text-slate-200 capitalize flex items-center gap-1">
                      <Smartphone className="w-3 h-3 text-[#2DD4BF]" />
                      {currentLead.lineType}{" "}
                      {currentLead.carrier ? `(${currentLead.carrier})` : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Last Touch:</span>
                    <span className="text-slate-300">
                      {currentLead.lastCallOutcome}
                    </span>
                  </div>
                </div>

                {currentLead.notes && (
                  <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Lead Notes &amp; Context
                    </span>
                    <p className="text-xs text-slate-300 line-clamp-3 whitespace-pre-line leading-relaxed">
                      {currentLead.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* 1-CLICK CHANNEL WATERFALL FOOTER */}
              <div className="pt-3 border-t border-white/7 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  1-Click Channel Waterfall (Zero Dead Leads)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentLead.phone && (
                    <button
                      type="button"
                      onClick={() => {
                        const masterIdx = prospects.findIndex(
                          (p) => p.id === currentLead.id
                        );
                        if (masterIdx >= 0) setActiveDialerIndex(masterIdx);
                        router.push("/dialer");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A2027] hover:bg-[#232B35] border border-white/8 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <Phone className="w-3 h-3 text-[#2DD4BF]" />
                      <span>Power Dial</span>
                    </button>
                  )}
                  {currentLead.socials?.instagram && channel !== "instagram" && (
                    <button
                      type="button"
                      onClick={() => handleWaterfallNextChannel("instagram")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-500/15 text-pink-300 text-[11px] font-semibold cursor-pointer"
                    >
                      <AtSign className="w-3 h-3" />
                      <span>Drop to IG</span>
                    </button>
                  )}
                  {(currentLead.socials?.whatsapp || currentLead.smsEligible) &&
                    channel !== "whatsapp" && (
                      <button
                        type="button"
                        onClick={() => handleWaterfallNextChannel("whatsapp")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-200 text-[11px] font-semibold cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Drop to WA</span>
                      </button>
                    )}
                  {currentLead.email && channel !== "email" && (
                    <button
                      type="button"
                      onClick={() => handleWaterfallNextChannel("email")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 text-[11px] font-semibold cursor-pointer"
                    >
                      <Mail className="w-3 h-3" />
                      <span>Drop to Email</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="py-14 text-center space-y-3">
              <Zap className="w-7 h-7 text-[#2DD4BF] mx-auto" />
              <p className="text-sm font-bold text-white">
                No leads in this {channel.toUpperCase()} segment yet
              </p>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Uncheck &ldquo;Only show verified targets&rdquo; above, switch
                channels, or import a multi-channel CSV in Prospects.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: AI MESSAGE COOKER STUDIO */}
        <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/7">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2DD4BF]" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                AI Message Cooker · Tailored for {channel.toUpperCase()}
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#2DD4BF]">
              Synced to {activeNucleus.businessName} Nucleus
            </span>
          </div>

          {/* STAGE SELECTOR */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Sequence Stage
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {STAGES.map((st) => {
                const selected = stage === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStage(st.id)}
                    className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? "bg-[#1A2027] border-[#2DD4BF]/50 text-white"
                        : "bg-[#0B0D10] border-white/7 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{st.label}</p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {st.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ANGLE SELECTOR + RE-COOK / SHORTEN */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {ANGLES.map((ag) => {
                const selected = angle === ag.id;
                return (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => setAngle(ag.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/45 text-[#2DD4BF]"
                        : "bg-[#0B0D10] border-white/8 text-slate-300 hover:text-white"
                    }`}
                  >
                    {ag.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShorten}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Shorten</span>
              </button>
              <button
                type="button"
                onClick={() => setVariationSeed((s) => s + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Re-Cook AI</span>
              </button>
            </div>
          </div>

          {channel === "email" && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Cooked Subject Line
              </label>
              <input
                type="text"
                value={activeSubject}
                onChange={(e) =>
                  setSubjectOverrides((prev) => ({
                    ...prev,
                    [draftKey]: e.target.value,
                  }))
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-semibold">
                Live Cooked Output (Editable before sending)
              </span>
              <span className="font-mono text-slate-400">
                {activeBody.length} chars
              </span>
            </div>

            <textarea
              rows={channel === "email" ? 7 : 5}
              value={activeBody}
              onChange={(e) =>
                setDraftOverrides((prev) => ({
                  ...prev,
                  [draftKey]: e.target.value,
                }))
              }
              className="w-full bg-[#0B0D10] border border-[#2DD4BF]/30 focus:border-[#2DD4BF] rounded-xl p-4 text-xs sm:text-sm text-white leading-relaxed outline-none resize-none"
            />
          </div>

          {/* BOTTOM LAUNCH & LOG ACTION BAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!currentLead}
                onClick={handleLaunchPlatform}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 text-[#0B0D10] text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
              >
                <span>
                  {channel === "sms"
                    ? "1. Dispatch SMS Message"
                    : channel === "whatsapp"
                      ? "1. Open WhatsApp Thread"
                      : channel === "email"
                        ? "1. Open Email Client"
                        : `1. Copy & Open ${channel.toUpperCase()} DM`}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!currentLead}
              onClick={handleLogAndAdvance}
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] text-xs font-extrabold px-5 py-2.5 rounded-xl cursor-pointer shadow-md"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {resolvedIndex + 1 < queueLeads.length
                  ? "2. Log Sent & Next Lead →"
                  : "2. Log Sent & Finish List ✓"}
              </span>
            </button>
          </div>
        </div>
      </div>

      <LeadDetailDrawer />
    </div>
  );
}

export default function BlitzPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs text-slate-400">
          Loading 6-Channel AI Blitz Studio...
        </div>
      }
    >
      <BlitzStudioInner />
    </Suspense>
  );
}