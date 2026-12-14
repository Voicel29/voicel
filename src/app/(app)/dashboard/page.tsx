"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Phone,
  PhoneCall,
  CheckCircle2,
  Clock,
  CalendarCheck,
  Plus,
  ArrowUpRight,
  Users,
  Sparkles,
  Copy,
  Check,
  ShieldCheck,
  PhoneMissed,
  Megaphone,
  ListFilter,
  Zap,
  Bot,
  Dna,
  Building2,
  Wallet,
  FileText,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import LeadDetailDrawer from "@/components/LeadDetailDrawer";

type HomeTab =
  | "smart_lists"
  | "zoe_feed"
  | "campaigns"
  | "follow_up"
  | "missed_calls";

function formatDuration(totalSec: number): string {
  if (!totalSec || totalSec <= 0) return "0m 0s";
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = Math.floor(totalSec % 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${secs}s`;
}

export default function VoicelDashboardPage() {
  const router = useRouter();
  const {
    activeCell,
    activeNucleus,
    prospects,
    calls,
    campaigns,
    poolNumbers,
    socialGuards,
    zoeLeads,
    wallet,
    goals,
    openDialModal,
    setNewCampaignModalOpen,
    setSelectedListFilter,
    setActiveDialerIndex,
    setActiveLeadDrawerId,
    showToast,
  } = useVoicel();

  const [activeTab, setActiveTab] = useState<HomeTab>("smart_lists");
  const [copiedRef, setCopiedRef] = useState(false);

  const stats = useMemo(() => {
    const dialsToday = calls.length;
    const connects = calls.filter((c) => c.category === "Answered").length;
    const talkSec = calls.reduce((sum, c) => sum + (c.durationSec || 0), 0);
    const dialerMeetings = calls.filter(
      (c) => c.outcome === "Meeting booked"
    ).length;
    const zoeBookings = zoeLeads.filter(
      (z) => z.status === "Booked Appointment"
    ).length;
    const totalBookings = dialerMeetings + zoeBookings;

    const connectRate =
      dialsToday > 0 ? ((connects / dialsToday) * 100).toFixed(1) : "0.0";

    const mobileReady = prospects.filter(
      (p) => p.lineType === "mobile" || p.smsEligible
    ).length;
    const socialReady = prospects.filter((p) => {
      const s = p.socials || {};
      return Boolean(
        s.instagram || s.facebook || s.tiktok || s.whatsapp || p.email
      );
    }).length;
    const callOnly = prospects.filter(
      (p) =>
        p.lineType === "landline" ||
        p.lineType === "voip" ||
        p.lineType === "toll_free"
    ).length;
    const unverified = prospects.filter(
      (p) => p.phone && p.lineType === "unverified" && !p.validatedAt
    ).length;

    const activePoolLines = poolNumbers.filter((n) => n.inPool).length;
    const blitzTouchesToday = socialGuards.reduce(
      (sum, g) => sum + g.sentToday,
      0
    );
    const blitzCapToday = socialGuards.reduce((sum, g) => sum + g.dailyCap, 0);

    return {
      dialsToday,
      connects,
      talkSec,
      totalBookings,
      zoeBookings,
      connectRate,
      mobileReady,
      socialReady,
      callOnly,
      unverified,
      activePoolLines,
      blitzTouchesToday,
      blitzCapToday,
    };
  }, [calls, zoeLeads, prospects, poolNumbers, socialGuards]);

  const followUpProspects = useMemo(
    () =>
      prospects.filter(
        (p) =>
          p.status === "Call back" ||
          p.lastCallOutcome === "Call back" ||
          p.lastCallOutcome === "Interested"
      ),
    [prospects]
  );

  const missedCalls = useMemo(
    () =>
      calls.filter(
        (c) => c.category === "No answer" || c.category === "Voicemail"
      ),
    [calls]
  );

  const smartLists = useMemo(
    () => [
      {
        id: "blitz-multi",
        title: "6-Channel AI Blitz Ready",
        subtitle:
          "Segmented leads with Instagram, Facebook, TikTok, WhatsApp, SMS or Email ready for AI Message Cooker",
        count: Math.max(stats.socialReady, stats.mobileReady),
        badge: "6-Channel AI Blitz",
        actionLabel: "Open Blitz Studio",
        onClick: () => {
          setSelectedListFilter("All");
          router.push("/blitz");
        },
      },
      {
        id: "all-voice",
        title: "Power Dialer Voice Queue",
        subtitle:
          "Reachable mobile, landline & VoIP lines paired with local-presence Caller ID rotation",
        count: prospects.filter(
          (p) =>
            p.phone &&
            p.lineType !== "invalid" &&
            p.status !== "Do not call"
        ).length,
        badge: "Power Dialer",
        actionLabel: "Launch Dialer",
        onClick: () => {
          setSelectedListFilter("All");
          setActiveDialerIndex(0);
          router.push("/dialer");
        },
      },
      {
        id: "zoe-speed",
        title: "AI Zoe Inbound Speed-to-Lead",
        subtitle:
          "Facebook Lead Ads & web form inquiries dialed in <15s to qualify and book appointments",
        count: zoeLeads.length,
        badge: "AI Zoe <15s",
        actionLabel: "Open AI Zoe Hub",
        onClick: () => {
          router.push("/zoe");
        },
      },
      {
        id: "unverified",
        title: "Unverified Carrier Queue",
        subtitle:
          "Run PhoneValidator ($0.004/new lookup · $0.000 forever on cached repeats) to separate Mobile vs Landline",
        count: stats.unverified,
        badge: "$0 Cache Guard",
        actionLabel: "Verify in Prospects",
        onClick: () => {
          router.push("/prospects");
        },
      },
    ],
    [
      prospects,
      router,
      setActiveDialerIndex,
      setSelectedListFilter,
      stats.mobileReady,
      stats.socialReady,
      stats.unverified,
      zoeLeads.length,
    ]
  );

  const handleCopyReferral = () => {
    const link = "https://voicel.xyz/?ref=arnold";
    navigator.clipboard?.writeText(link);
    setCopiedRef(true);
    showToast("Copied referral link to clipboard");
    window.setTimeout(() => setCopiedRef(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* TOP CELL COMMAND HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.type === "house"
                ? "House Master Cell"
                : `Client Cell · ${activeCell.niche}`}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">
            {activeCell.type === "house"
              ? `Welcome back, ${goals.repName}`
              : activeCell.name}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {stats.activePoolLines} rented local cell lines ·{" "}
            {prospects.length} segmented leads · Nucleus synced to{" "}
            <span className="text-slate-200 font-medium">
              {activeNucleus.businessName}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/nucleus"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
          >
            <Dna className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Offer Nucleus</span>
          </Link>

          <Link
            href="/blitz"
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-extrabold px-4 py-2 rounded-xl transition-colors shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>6-Channel AI Blitz</span>
          </Link>

          <Link
            href="/dialer"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Power Dialer</span>
          </Link>
        </div>
      </div>

      {/* 4 PRIMARY KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Outbound Velocity</span>
            <PhoneCall className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-white tabular-nums font-mono">
              {stats.dialsToday}
            </span>
            <span className="text-[11px] text-[#2DD4BF] font-semibold tabular-nums">
              +{stats.blitzTouchesToday} Blitz touches
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Goal: {goals.dailyDialsGoal} daily dials
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Live Connects</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-white tabular-nums font-mono">
              {stats.connects}
            </span>
            <span className="text-xs font-semibold text-[#2DD4BF] tabular-nums">
              {stats.connectRate}% pickup
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Talk time: {formatDuration(stats.talkSec)}
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Appointments Booked</span>
            <CalendarCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-white tabular-nums font-mono">
              {stats.totalBookings}
            </span>
            <span className="text-[11px] text-emerald-300 font-semibold">
              ({stats.zoeBookings} by AI Zoe)
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate">
            {activeNucleus.bookingLink}
          </p>
        </div>

        <Link
          href="/zoe"
          className="bg-[#11151A] hover:bg-[#161B22] border border-[#2DD4BF]/30 rounded-2xl p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#2DD4BF] font-semibold">
            <span>Minutes &amp; Cells Wallet</span>
            <Wallet className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-white tabular-nums font-mono">
              ${wallet.balanceUsd.toFixed(2)}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] font-bold">
              AI Zoe Included
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {poolNumbers.length} rented lines · {wallet.minutesUsedThisMonth}m
            used
          </p>
        </Link>
      </div>

      {/* MAIN WORKSPACE GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT 8 COLS: FOLDER TABS */}
        <div className="lg:col-span-8 space-y-4">
          <div className="border-b border-white/8 flex items-end gap-1 overflow-x-auto no-scrollbar">
            {[
              {
                id: "smart_lists" as const,
                label: "Smart Lists",
                icon: ListFilter,
                count: smartLists.length,
              },
              {
                id: "zoe_feed" as const,
                label: "AI Zoe (<15s)",
                icon: Bot,
                count: zoeLeads.length,
              },
              {
                id: "campaigns" as const,
                label: "Campaigns",
                icon: Megaphone,
                count: campaigns.length,
              },
              {
                id: "follow_up" as const,
                label: "Follow-Ups",
                icon: Users,
                count: followUpProspects.length,
              },
              {
                id: "missed_calls" as const,
                label: "Missed / VM",
                icon: PhoneMissed,
                count: missedCalls.length,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-t-xl border-t border-x transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#11151A] text-white border-white/8 -mb-px font-semibold"
                      : "bg-transparent text-slate-400 hover:text-slate-200 border-transparent font-medium"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>{tab.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/6 text-slate-300 tabular-nums">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5">
            {activeTab === "smart_lists" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {smartLists.map((list) => (
                  <div
                    key={list.id}
                    className="bg-[#0B0D10] border border-white/8 hover:border-[#2DD4BF]/35 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                          {list.badge}
                        </span>
                        <span className="text-sm font-extrabold font-mono text-white tabular-nums">
                          {list.count}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white">
                        {list.title}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {list.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={list.onClick}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-white text-xs font-semibold py-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <span>{list.actionLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "zoe_feed" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Recent AI Zoe Inbound Speed-to-Lead Calls
                  </span>
                  <Link
                    href="/zoe"
                    className="text-xs font-semibold text-[#2DD4BF] hover:underline"
                  >
                    Open Full Zoe Hub →
                  </Link>
                </div>

                {zoeLeads.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-xs text-slate-400">
                      No inbound form inquiries captured in {activeCell.name}{" "}
                      yet.
                    </p>
                    <Link
                      href="/zoe"
                      className="inline-flex items-center gap-1.5 bg-[#2DD4BF] text-[#0B0D10] font-bold text-xs px-4 py-2 rounded-xl"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Simulate Form Lead in AI Zoe</span>
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-white/6">
                    {zoeLeads.map((z) => (
                      <div
                        key={z.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">
                            {z.name} ·{" "}
                            <span className="text-slate-400 font-normal">
                              {z.company}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {z.source} · Rang in{" "}
                            <span className="text-[#2DD4BF] font-mono font-bold">
                              {z.responseTimeSec}s
                            </span>{" "}
                            {z.appointmentSlot ? `· ${z.appointmentSlot}` : ""}
                          </p>
                        </div>
                        <Link
                          href="/zoe"
                          className="px-3 py-1.5 rounded-lg bg-[#0B0D10] border border-white/10 text-xs font-semibold text-[#2DD4BF]"
                        >
                          {z.status}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "campaigns" && (
              <div>
                {campaigns.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 flex items-center justify-center mx-auto">
                      <Megaphone className="w-5 h-5 text-[#2DD4BF]" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white">
                        Launch a campaign in {activeCell.name}
                      </h3>
                      <p className="text-xs text-slate-400 max-w-md mx-auto">
                        Combine local-presence voice calling, voicemail drops,
                        and 6-Channel AI Blitz outreach out of one Offer
                        Nucleus.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setNewCampaignModalOpen(true)}
                        className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New campaign</span>
                      </button>
                      <Link
                        href="/blitz"
                        className="inline-flex items-center gap-1.5 bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] text-xs font-bold px-4 py-2 rounded-xl"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Quick Blitz</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {campaigns.map((camp) => (
                      <div
                        key={camp.id}
                        className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-white">
                            {camp.name}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            Pool: {camp.callerGroup} · {camp.leadsCount} leads ·
                            Mode: {camp.channel.toUpperCase()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            href="/blitz"
                            className="px-3 py-1.5 rounded-xl bg-[#2DD4BF]/15 text-[#2DD4BF] text-xs font-bold"
                          >
                            AI Blitz
                          </Link>
                          <Link
                            href="/dialer"
                            className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-3.5 py-1.5 rounded-xl"
                          >
                            <span>Dial Queue</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "follow_up" && (
              <div>
                {followUpProspects.length === 0 ? (
                  <div className="py-10 text-center space-y-1">
                    <p className="text-sm font-semibold text-white">
                      No pending callbacks right now
                    </p>
                    <p className="text-xs text-slate-400">
                      Leads dispositioned as &ldquo;Call back&rdquo; or
                      &ldquo;Interested&rdquo; populate here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/6">
                    {followUpProspects.map((p) => (
                      <div
                        key={p.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">
                            {p.company} — {p.name}
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {p.phone} · Next: {p.nextStep}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveLeadDrawerId(p.id)}
                            className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-2.5 py-1.5 rounded-xl cursor-pointer"
                          >
                            <FileText className="w-3 h-3 text-[#2DD4BF]" />
                            <span>Card</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDialModal(p.phone)}
                            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] text-[#0B0D10] text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Call</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "missed_calls" && (
              <div>
                {missedCalls.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    No unanswered calls logged in this Cell yet.
                  </div>
                ) : (
                  <div className="divide-y divide-white/6">
                    {missedCalls.slice(0, 6).map((c) => (
                      <div
                        key={c.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">
                            {c.company} ({c.prospectName})
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {c.phone} · {c.outcome}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {c.prospectId && (
                            <Link
                              href={`/blitz?leadId=${c.prospectId}&channel=instagram`}
                              className="px-2.5 py-1.5 rounded-xl bg-[#2DD4BF]/15 text-[#2DD4BF] text-xs font-bold"
                            >
                              Drop to Blitz
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => openDialModal(c.phone)}
                            className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
                          >
                            <Phone className="w-3 h-3 text-[#2DD4BF]" />
                            <span>Redial</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 4 COLS: NUCLEUS SNAPSHOT + MEMBRANE HEALTH + AGENCY SHORTCUT */}
        <div className="lg:col-span-4 space-y-4">
          {/* Active Offer Nucleus Card */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
                <Dna className="w-3.5 h-3.5" />
                Active Cell Nucleus
              </span>
              <Link
                href="/nucleus"
                className="text-xs font-semibold text-slate-300 hover:text-white"
              >
                Edit DNA →
              </Link>
            </div>
            <p className="text-sm font-bold text-white">
              {activeNucleus.businessName}
            </p>
            <p className="text-xs text-slate-300 bg-[#0B0D10] border border-white/8 rounded-xl p-3 leading-relaxed">
              {activeNucleus.coreOffer}
            </p>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Tone: {activeNucleus.brandTone}</span>
              <Link
                href="/agency"
                className="inline-flex items-center gap-1 text-[#2DD4BF] font-semibold hover:underline"
              >
                <Building2 className="w-3 h-3" />
                <span>Swap Cell</span>
              </Link>
            </div>
          </div>

          {/* Cell Membrane & Rate Health */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2DD4BF]" />
                <span>Cell Membrane Health</span>
              </h2>
              <Link
                href="/settings"
                className="text-xs font-semibold text-[#2DD4BF] hover:underline"
              >
                Pool →
              </Link>
            </div>

            <div className="space-y-2 text-xs">
              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400">Rented Local Lines</span>
                <span className="font-bold text-[#2DD4BF] tabular-nums">
                  {stats.activePoolLines} Healthy
                </span>
              </div>
              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400">6-Channel Blitz Guard</span>
                <span className="font-bold text-white tabular-nums font-mono">
                  {stats.blitzTouchesToday} / {stats.blitzCapToday} today
                </span>
              </div>
              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400">Unverified Carrier Lines</span>
                <span className="font-bold text-white tabular-nums">
                  {stats.unverified} pending
                </span>
              </div>
            </div>
          </div>

          {/* Referral Card */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF] text-[11px] font-bold">
              <Sparkles className="w-3 h-3" />
              <span>Partner Credit</span>
            </div>
            <h3 className="text-sm font-bold text-white">
              Give a month, get $100 wallet credit
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Refer another agency or sales team to Voicel. Both workspaces
              receive $100 in AI Zoe minutes &amp; rented cell line credits.
            </p>
            <button
              type="button"
              onClick={handleCopyReferral}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
            >
              {copiedRef ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Referral Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Referral Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <LeadDetailDrawer />
    </div>
  );
}