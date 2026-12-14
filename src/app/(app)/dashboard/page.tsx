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
  Smartphone,
  Sparkles,
  Copy,
  Check,
  Play,
  ShieldCheck,
  PhoneMissed,
  Megaphone,
  ListFilter,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";

type HomeTab = "smart_lists" | "campaigns" | "follow_up" | "missed_calls";

function formatDuration(totalSec: number): string {
  if (!totalSec || totalSec <= 0) return "0m 0s";
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = Math.floor(totalSec % 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${secs}s`;
}

export default function VoicelHomePage() {
  const router = useRouter();
  const {
    prospects,
    calls,
    campaigns,
    poolNumbers,
    smsDevices,
    goals,
    openDialModal,
    setNewCampaignModalOpen,
    setSelectedListFilter,
    setActiveDialerIndex,
    setDialerMode,
    showToast,
  } = useVoicel();

  const [activeTab, setActiveTab] = useState<HomeTab>("smart_lists");
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  const stats = useMemo(() => {
    const dialsToday = calls.length;
    const connects = calls.filter((c) => c.category === "Answered").length;
    const talkSec = calls.reduce((sum, c) => sum + (c.durationSec || 0), 0);
    const meetings = calls.filter(
      (c) => c.outcome === "Meeting booked"
    ).length;
    const connectRate =
      dialsToday > 0 ? ((connects / dialsToday) * 100).toFixed(1) : "0.0";

    const mobileReady = prospects.filter(
      (p) => p.lineType === "mobile" || p.smsEligible
    ).length;
    const callOnly = prospects.filter(
      (p) =>
        p.lineType === "landline" ||
        p.lineType === "voip" ||
        p.lineType === "toll_free"
    ).length;
    const unverified = prospects.filter(
      (p) => p.lineType === "unverified"
    ).length;

    const activePoolLines = poolNumbers.filter((n) => n.inPool).length;
    const smsSentToday = smsDevices.reduce((sum, d) => sum + d.sentToday, 0);
    const smsCapToday = smsDevices
      .filter((d) => d.active)
      .reduce((sum, d) => sum + d.dailyCap, 0);

    return {
      dialsToday,
      connects,
      talkSec,
      meetings,
      connectRate,
      mobileReady,
      callOnly,
      unverified,
      activePoolLines,
      smsSentToday,
      smsCapToday,
    };
  }, [calls, prospects, poolNumbers, smsDevices]);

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
        id: "all-valid",
        title: "All Reachable Prospects",
        subtitle: "Valid mobile, landline & VoIP leads ready for Power Dialer",
        count: prospects.filter(
          (p) => p.lineType !== "invalid" && p.status !== "Do not call"
        ).length,
        badge: "Power Dialer",
        actionLabel: "Launch Dialer",
        onClick: () => {
          setSelectedListFilter("All");
          setActiveDialerIndex(0);
          setDialerMode("voice");
          router.push("/dialer");
        },
      },
      {
        id: "sms-mobile",
        title: "Verified Mobile · SMS Blitz",
        subtitle: `Confirmed mobile lines routed for your 4-Phone Safe Launcher (${stats.smsSentToday}/${stats.smsCapToday} sent today)`,
        count: stats.mobileReady,
        badge: "4-Phone SMS",
        actionLabel: "Open SMS Blitz",
        onClick: () => {
          setSelectedListFilter("All");
          setActiveDialerIndex(0);
          setDialerMode("sms");
          router.push("/dialer");
        },
      },
      {
        id: "call-only",
        title: "Call-Only Lines (Landline & VoIP)",
        subtitle: "Zero wasted SMS sends — dial straight with local-presence rotation",
        count: stats.callOnly,
        badge: "Twilio BYOC",
        actionLabel: "Dial Queue",
        onClick: () => {
          setSelectedListFilter("All");
          setActiveDialerIndex(0);
          setDialerMode("voice");
          router.push("/dialer");
        },
      },
      {
        id: "unverified",
        title: "Unverified Numbers Queue",
        subtitle: "Run PhoneValidator ($0.004/new lookup, $0 on cached duplicates)",
        count: stats.unverified,
        badge: "Carrier Check",
        actionLabel: "Verify in CRM",
        onClick: () => {
          router.push("/prospects");
        },
      },
    ],
    [
      prospects,
      router,
      setActiveDialerIndex,
      setDialerMode,
      setSelectedListFilter,
      stats.callOnly,
      stats.mobileReady,
      stats.smsCapToday,
      stats.smsSentToday,
      stats.unverified,
    ]
  );

  function handleCopyReferral() {
    const link = "https://voicel.xyz/?ref=arnold";
    navigator.clipboard?.writeText(link);
    setCopiedRef(true);
    showToast("Copied referral link to clipboard");
    window.setTimeout(() => setCopiedRef(false), 1800);
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Welcome back, {goals.repName}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {stats.activePoolLines} active Twilio local-presence lines ·{" "}
            {prospects.length} prospects loaded · answer-only recording enabled
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openDialModal("")}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Dial a number</span>
          </button>

          <button
            type="button"
            onClick={() => setNewCampaignModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>New campaign</span>
          </button>

          <Link
            href="/dialer"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl transition-colors"
          >
            <span>Start Power Dialer</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI STAT CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Dials Today</span>
            <PhoneCall className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {stats.dialsToday}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              +{stats.smsSentToday} SMS
            </span>
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Live Connects</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {stats.connects}
            </span>
            <span className="text-xs font-semibold text-[#2DD4BF] tabular-nums">
              {stats.connectRate}% rate
            </span>
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Talk Time</span>
            <Clock className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {formatDuration(stats.talkSec)}
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Meetings Booked</span>
            <CalendarCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {stats.meetings}
          </div>
        </div>
      </div>

      {/* MAIN GRID: Workspace Tabs (8 cols) + Quick Actions & Referral (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-4">
          {/* Folder-style Workspace Tabs */}
          <div className="border-b border-white/8 flex items-end gap-1 overflow-x-auto no-scrollbar">
            {[
              {
                id: "smart_lists" as const,
                label: "Smart lists",
                icon: ListFilter,
                count: smartLists.length,
              },
              {
                id: "campaigns" as const,
                label: "Campaigns",
                icon: Megaphone,
                count: campaigns.length,
              },
              {
                id: "follow_up" as const,
                label: "Call follow-up",
                icon: Users,
                count: followUpProspects.length,
              },
              {
                id: "missed_calls" as const,
                label: "Missed calls",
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
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-slate-300 tabular-nums">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* TAB CONTENT */}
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
                        <span className="text-sm font-bold text-white tabular-nums">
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

            {activeTab === "campaigns" && (
              <div>
                {campaigns.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 flex items-center justify-center mx-auto">
                      <Megaphone className="w-5 h-5 text-[#2DD4BF]" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white">
                        Launch your first Voicel campaign
                      </h3>
                      <p className="text-xs text-slate-400 max-w-md mx-auto">
                        Combine Twilio local-presence calling, AI screener
                        bypass, and 4-Phone SMS follow-ups in one campaign.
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
                      <button
                        type="button"
                        onClick={() => setShowWalkthrough((v) => !v)}
                        className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 text-[#2DD4BF]" />
                        <span>Quick walkthrough</span>
                      </button>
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
                            Channel: {camp.channel.toUpperCase()}
                          </div>
                        </div>
                        <Link
                          href="/dialer"
                          className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-3.5 py-1.5 rounded-xl"
                        >
                          <span>Run Queue</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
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
                      Leads tagged as &ldquo;Call back&rdquo; or
                      &ldquo;Interested&rdquo; in the Power Dialer appear here
                      automatically.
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
                            {p.phone} · {p.lastCallOutcome}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openDialModal(p.phone)}
                          className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
                        >
                          <Phone className="w-3 h-3 text-[#2DD4BF]" />
                          <span>Call back</span>
                        </button>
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
                    No unanswered calls logged yet.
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
                        <button
                          type="button"
                          onClick={() => openDialModal(c.phone)}
                          className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
                        >
                          <Phone className="w-3 h-3 text-[#2DD4BF]" />
                          <span>Redial</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Optional Walkthrough Card */}
          {showWalkthrough && (
            <div className="bg-[#11151A] border border-[#2DD4BF]/35 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  3-Step Voicel Launch Flow
                </h3>
                <button
                  type="button"
                  onClick={() => setShowWalkthrough(false)}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Hide
                </button>
              </div>
              <ol className="space-y-2 text-xs text-slate-300 list-decimal list-inside">
                <li>
                  Import a CSV in{" "}
                  <Link href="/prospects" className="text-[#2DD4BF] underline">
                    Prospects
                  </Link>{" "}
                  and run Batch Verify ($0.004/new line, $0 cached) to split
                  Mobile vs. Call-Only leads.
                </li>
                <li>
                  Connect your Twilio local-presence lines and per-number daily
                  caps in{" "}
                  <Link href="/settings" className="text-[#2DD4BF] underline">
                    Settings
                  </Link>
                  .
                </li>
                <li>
                  Run your outbound block in{" "}
                  <Link href="/dialer" className="text-[#2DD4BF] underline">
                    Power Dialer
                  </Link>{" "}
                  or switch to 4-Phone SMS Blitz for verified cell lines.
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR: Channel Health + Referral Card */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2DD4BF]" />
                <span>Outbound Readiness</span>
              </h2>
              <Link
                href="/settings"
                className="text-xs font-semibold text-[#2DD4BF] hover:underline"
              >
                Configure →
              </Link>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400">Twilio Local Pool</span>
                <span className="font-bold text-[#2DD4BF] tabular-nums">
                  {stats.activePoolLines} Active Lines
                </span>
              </div>
              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>4-Phone SMS Blitz</span>
                </span>
                <span className="font-bold text-white tabular-nums">
                  {stats.smsSentToday} / {stats.smsCapToday} today
                </span>
              </div>
              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400">Unverified Numbers</span>
                <span className="font-bold text-white tabular-nums">
                  {stats.unverified} pending
                </span>
              </div>
            </div>
          </div>

          {/* Give a month, get a month referral card */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF] text-[11px] font-bold">
              <Sparkles className="w-3 h-3" />
              <span>Partner Perk</span>
            </div>
            <h3 className="text-sm font-bold text-white">
              Give a month, get a month
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Share Voicel with another sales rep or agency owner. When they
              activate a workspace, both accounts receive a free month of
              validation credits.
            </p>
            <button
              type="button"
              onClick={handleCopyReferral}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
            >
              {copiedRef ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Link Copied</span>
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
    </div>
  );
}