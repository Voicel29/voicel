"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  Target,
  PhoneCall,
  CheckCircle2,
  Clock,
  CalendarCheck,
  Sliders,
  ArrowUpRight,
  Smartphone,
  ShieldCheck,
  X,
  Check,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { CallOutcome, WorkspaceGoals } from "@/lib/types";

type DateWindow = "today" | "7d" | "30d" | "all";
type ChartMetric = "activity" | "talkTime";

const WINDOW_OPTIONS: { id: DateWindow; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "all", label: "All time" },
];

const POSITIVE_OUTCOMES: CallOutcome[] = [
  "Meeting booked",
  "Interested",
  "Customer",
];

const DIAL_GOAL_KEYS = [
  "dailyDials",
  "dailyDialGoal",
  "dialsGoal",
  "dailyCallsGoal",
];
const CONNECT_GOAL_KEYS = [
  "dailyConnects",
  "dailyConnectGoal",
  "connectsGoal",
];
const TALK_GOAL_KEYS = [
  "dailyTalkMinutes",
  "dailyTalkGoalMin",
  "talkMinutesGoal",
  "talkTimeGoal",
];
const MEETING_GOAL_KEYS = [
  "weeklyMeetings",
  "meetingsGoal",
  "dailyMeetings",
  "weeklyMeetingGoal",
];

function resolveGoalKey(
  record: Record<string, unknown>,
  candidates: string[]
): string {
  for (const key of candidates) {
    if (key in record) return key;
  }
  return candidates[0];
}

function readGoalValue(
  record: Record<string, unknown>,
  candidates: string[],
  fallback: number
): number {
  for (const key of candidates) {
    const val = record[key];
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      return val;
    }
  }
  return fallback;
}

function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTalkDuration(totalSec: number): string {
  if (totalSec <= 0) return "0m 0s";
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = Math.floor(totalSec % 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${secs}s`;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(100, Math.round(value));
}

export default function AnalyticsPage() {
  const {
    prospects,
    calls,
    poolNumbers,
    smsDevices,
    goals,
    updateGoals,
  } = useVoicel();

  const [dateWindow, setDateWindow] = useState<DateWindow>("7d");
  const [chartMetric, setChartMetric] = useState<ChartMetric>("activity");
  const [editingGoals, setEditingGoals] = useState(false);

  const goalsRecord = goals as unknown as Record<string, unknown>;
  const targetDailyDials = readGoalValue(goalsRecord, DIAL_GOAL_KEYS, 100);
  const targetDailyConnects = readGoalValue(
    goalsRecord,
    CONNECT_GOAL_KEYS,
    15
  );
  const targetDailyTalkMin = readGoalValue(goalsRecord, TALK_GOAL_KEYS, 45);
  const targetMeetings = readGoalValue(goalsRecord, MEETING_GOAL_KEYS, 5);

  // Draft inputs for the Rep Goals modal/drawer
  const [draftRepName, setDraftRepName] = useState(goals.repName);
  const [draftDials, setDraftDials] = useState(targetDailyDials);
  const [draftConnects, setDraftConnects] = useState(targetDailyConnects);
  const [draftTalkMin, setDraftTalkMin] = useState(targetDailyTalkMin);
  const [draftMeetings, setDraftMeetings] = useState(targetMeetings);

  function handleOpenGoalsEditor() {
    setDraftRepName(goals.repName);
    setDraftDials(targetDailyDials);
    setDraftConnects(targetDailyConnects);
    setDraftTalkMin(targetDailyTalkMin);
    setDraftMeetings(targetMeetings);
    setEditingGoals(true);
  }

  function handleSaveGoals(e: React.FormEvent) {
    e.preventDefault();
    const dialKey = resolveGoalKey(goalsRecord, DIAL_GOAL_KEYS);
    const connectKey = resolveGoalKey(goalsRecord, CONNECT_GOAL_KEYS);
    const talkKey = resolveGoalKey(goalsRecord, TALK_GOAL_KEYS);
    const meetingKey = resolveGoalKey(goalsRecord, MEETING_GOAL_KEYS);

    const patch: Record<string, unknown> = {
      repName: draftRepName.trim() || goals.repName,
      [dialKey]: Math.max(1, Number(draftDials) || 100),
      [connectKey]: Math.max(1, Number(draftConnects) || 15),
      [talkKey]: Math.max(1, Number(draftTalkMin) || 45),
      [meetingKey]: Math.max(1, Number(draftMeetings) || 5),
    };

    updateGoals(patch as unknown as Partial<WorkspaceGoals>);
    setEditingGoals(false);
  }

  // Calls filtered by selected time window
  const windowedCalls = useMemo(() => {
    if (dateWindow === "all") return calls;
    const now = new Date();
    const todayKey = toDayKey(now);
    const maxAgeMs =
      dateWindow === "7d" ? 7 * 86400000 : 30 * 86400000;

    return calls.filter((c) => {
      const parsed = new Date(c.createdAt);
      if (Number.isNaN(parsed.getTime())) return dateWindow !== "today";
      if (dateWindow === "today") {
        return toDayKey(parsed) === todayKey;
      }
      return now.getTime() - parsed.getTime() <= maxAgeMs;
    });
  }, [calls, dateWindow]);

  // Today-specific metrics for daily rep goal meters
  const todayStats = useMemo(() => {
    const todayKey = toDayKey(new Date());
    const todaysCalls = calls.filter((c) => {
      const parsed = new Date(c.createdAt);
      return !Number.isNaN(parsed.getTime()) && toDayKey(parsed) === todayKey;
    });

    const dials = todaysCalls.length;
    const connects = todaysCalls.filter(
      (c) => c.category === "Answered"
    ).length;
    const talkMin = Math.round(
      todaysCalls.reduce((sum, c) => sum + (c.durationSec || 0), 0) / 60
    );
    const meetingsAllWindow = windowedCalls.filter(
      (c) => c.outcome === "Meeting booked"
    ).length;
    const smsSent = smsDevices.reduce((sum, d) => sum + d.sentToday, 0);
    const smsCap = smsDevices
      .filter((d) => d.active)
      .reduce((sum, d) => sum + d.dailyCap, 0);

    return { dials, connects, talkMin, meetingsAllWindow, smsSent, smsCap };
  }, [calls, windowedCalls, smsDevices]);

  // Window KPI metrics
  const kpis = useMemo(() => {
    const totalDials = windowedCalls.length;
    const answeredCalls = windowedCalls.filter(
      (c) => c.category === "Answered"
    );
    const connects = answeredCalls.length;
    const positive = windowedCalls.filter((c) =>
      POSITIVE_OUTCOMES.includes(c.outcome)
    ).length;
    const meetings = windowedCalls.filter(
      (c) => c.outcome === "Meeting booked"
    ).length;
    const totalTalkSec = windowedCalls.reduce(
      (sum, c) => sum + (c.durationSec || 0),
      0
    );
    const avgHandleSec =
      connects > 0 ? Math.round(totalTalkSec / connects) : 0;

    const connectRate =
      totalDials > 0 ? ((connects / totalDials) * 100).toFixed(1) : "0.0";
    const positiveRate =
      connects > 0 ? ((positive / connects) * 100).toFixed(1) : "0.0";

    return {
      totalDials,
      connects,
      positive,
      meetings,
      totalTalkSec,
      avgHandleSec,
      connectRate,
      positiveRate,
    };
  }, [windowedCalls]);

  // Prospects & Carrier Hygiene metrics for Funnel
  const leadHygiene = useMemo(() => {
    const total = prospects.length;
    const verified = prospects.filter(
      (p) => p.lineType !== "unverified" || Boolean(p.validatedAt)
    ).length;
    const reachable = prospects.filter(
      (p) => p.lineType !== "invalid" && p.status !== "Do not call"
    ).length;
    const mobileSms = prospects.filter(
      (p) => p.lineType === "mobile" || p.smsEligible
    ).length;
    const callOnly = prospects.filter(
      (p) =>
        p.lineType === "landline" ||
        p.lineType === "voip" ||
        p.lineType === "toll_free"
    ).length;

    return { total, verified, reachable, mobileSms, callOnly };
  }, [prospects]);

  // 5-Stage Conversion Funnel
  const funnelStages = useMemo(() => {
    const base = Math.max(leadHygiene.total, kpis.totalDials, 1);
    return [
      {
        step: "01",
        label: "Total Prospects Loaded",
        count: leadHygiene.total,
        sub: `${leadHygiene.verified} carrier-verified`,
        pct: clampPct((leadHygiene.total / base) * 100),
      },
      {
        step: "02",
        label: "Reachable Valid Numbers",
        count: leadHygiene.reachable,
        sub: `${leadHygiene.mobileSms} SMS-ready · ${leadHygiene.callOnly} call-only`,
        pct: clampPct((leadHygiene.reachable / base) * 100),
      },
      {
        step: "03",
        label: "Outbound Dials Placed",
        count: kpis.totalDials,
        sub: `Across ${poolNumbers.filter((n) => n.inPool).length} active Twilio lines`,
        pct: clampPct((kpis.totalDials / base) * 100),
      },
      {
        step: "04",
        label: "Answered Live Connects",
        count: kpis.connects,
        sub: `${kpis.connectRate}% connect rate`,
        pct:
          kpis.connects > 0
            ? Math.max(8, clampPct((kpis.connects / base) * 100))
            : 0,
      },
      {
        step: "05",
        label: "Meetings & Interested",
        count: kpis.positive,
        sub: `${kpis.meetings} meetings · ${kpis.positiveRate}% of connects`,
        pct:
          kpis.positive > 0
            ? Math.max(6, clampPct((kpis.positive / base) * 100))
            : 0,
      },
    ];
  }, [leadHygiene, kpis, poolNumbers]);

  // 7-Day Daily Bar Chart Data
  const dailySeries = useMemo(() => {
    const days: {
      key: string;
      shortLabel: string;
      dateLabel: string;
      isToday: boolean;
      dials: number;
      connects: number;
      talkMin: number;
    }[] = [];

    const now = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      days.push({
        key: toDayKey(d),
        shortLabel: d.toLocaleDateString([], { weekday: "short" }),
        dateLabel: d.toLocaleDateString([], {
          month: "short",
          day: "numeric",
        }),
        isToday: offset === 0,
        dials: 0,
        connects: 0,
        talkMin: 0,
      });
    }

    const byKey = new Map(days.map((item) => [item.key, item]));
    for (const c of calls) {
      const parsed = new Date(c.createdAt);
      if (Number.isNaN(parsed.getTime())) continue;
      const bucket = byKey.get(toDayKey(parsed));
      if (!bucket) continue;
      bucket.dials += 1;
      if (c.category === "Answered") bucket.connects += 1;
      bucket.talkMin += (c.durationSec || 0) / 60;
    }

    return days.map((d) => ({
      ...d,
      talkMin: Number(d.talkMin.toFixed(1)),
    }));
  }, [calls]);

  const maxChartValue = useMemo(() => {
    if (chartMetric === "talkTime") {
      return Math.max(...dailySeries.map((d) => d.talkMin), 10);
    }
    return Math.max(...dailySeries.map((d) => d.dials), 5);
  }, [dailySeries, chartMetric]);

  // Outcome Distribution
  const outcomeRows = useMemo(() => {
    const counts = new Map<CallOutcome, number>();
    for (const c of windowedCalls) {
      counts.set(c.outcome, (counts.get(c.outcome) || 0) + 1);
    }
    const total = Math.max(windowedCalls.length, 1);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([outcome, count]) => ({
        outcome,
        count,
        pct: Math.round((count / total) * 100),
      }));
  }, [windowedCalls]);

  // Twilio Pool Capacity Summary
  const poolHealth = useMemo(() => {
    const activeLines = poolNumbers.filter((n) => n.inPool);
    const dialsToday = activeLines.reduce((sum, n) => sum + n.dialsToday, 0);
    const capToday = activeLines.reduce((sum, n) => sum + n.dailyCap, 0);
    const healthyCount = poolNumbers.filter(
      (n) => n.status === "Healthy"
    ).length;
    const topLine =
      [...poolNumbers].sort((a, b) => b.connectRate7d - a.connectRate7d)[0] ||
      null;

    return {
      activeCount: activeLines.length,
      totalCount: poolNumbers.length,
      dialsToday,
      capToday,
      healthyCount,
      topLine,
    };
  }, [poolNumbers]);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Analytics & Rep Goals
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Outbound funnel velocity, daily call volume, carrier hygiene, and
            quota pacing for{" "}
            <span className="text-slate-200 font-semibold">
              {goals.repName}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date Window Switcher */}
          <div className="inline-flex items-center bg-[#11151A] border border-white/8 rounded-xl p-1">
            {WINDOW_OPTIONS.map((opt) => {
              const active = dateWindow === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDateWindow(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1A2027] text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleOpenGoalsEditor}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Edit Goals</span>
          </button>

          <Link
            href="/dialer"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl transition-colors"
          >
            <span>Start Session</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* EDIT GOALS DRAWER */}
      {editingGoals && (
        <form
          onSubmit={handleSaveGoals}
          className="bg-[#11151A] border border-[#2DD4BF]/40 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#2DD4BF]" />
              <h2 className="text-sm font-bold text-white">
                Configure Rep Quotas & Daily Targets
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setEditingGoals(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close goals editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">
                Rep Display Name
              </span>
              <input
                type="text"
                value={draftRepName}
                onChange={(e) => setDraftRepName(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">
                Daily Dials Goal
              </span>
              <input
                type="number"
                min={1}
                max={2000}
                value={draftDials}
                onChange={(e) => setDraftDials(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">
                Daily Connects Goal
              </span>
              <input
                type="number"
                min={1}
                max={500}
                value={draftConnects}
                onChange={(e) => setDraftConnects(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">
                Daily Talk Time (min)
              </span>
              <input
                type="number"
                min={1}
                max={600}
                value={draftTalkMin}
                onChange={(e) => setDraftTalkMin(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">
                Meetings Target
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={draftMeetings}
                onChange={(e) => setDraftMeetings(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditingGoals(false)}
              className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-300 text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Goals</span>
            </button>
          </div>
        </form>
      )}

      {/* TOP KPI STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Outbound Dials</span>
            <PhoneCall className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {kpis.totalDials}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              +{todayStats.smsSent} SMS today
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
              {kpis.connects}
            </span>
            <span className="text-xs font-semibold text-[#2DD4BF] tabular-nums">
              {kpis.connectRate}% pickup
            </span>
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Meetings & Interested</span>
            <CalendarCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {kpis.positive}
            </span>
            <span className="text-xs font-semibold text-[#2DD4BF] tabular-nums">
              {kpis.meetings} booked
            </span>
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Talk Time</span>
            <Clock className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {formatTalkDuration(kpis.totalTalkSec)}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              avg {formatTalkDuration(kpis.avgHandleSec)}
            </span>
          </div>
        </div>
      </div>

      {/* MAIN GRID: Conversion Funnel (Left 5) + 7-Day Daily Bar Chart (Right 7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* OUTBOUND CONVERSION FUNNEL */}
        <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#2DD4BF]" />
                <span>Outbound Funnel Overview</span>
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                List hygiene through live conversation conversion
              </p>
            </div>
            <Link
              href="/prospects"
              className="text-xs font-semibold text-[#2DD4BF] hover:underline"
            >
              Verify list →
            </Link>
          </div>

          <div className="space-y-3">
            {funnelStages.map((stage) => (
              <div
                key={stage.step}
                className="bg-[#0B0D10] border border-white/6 rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      {stage.step}
                    </span>
                    <span className="text-xs font-semibold text-white truncate">
                      {stage.label}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-white tabular-nums shrink-0">
                    {stage.count}
                  </span>
                </div>

                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-linear-to-r from-[#2DD4BF]/70 to-[#2DD4BF] rounded-full transition-all duration-500"
                    style={{ width: `${stage.pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{stage.sub}</span>
                  <span className="tabular-nums font-mono">{stage.pct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 7-DAY DAILY BAR CHART */}
        <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#2DD4BF]" />
                <span>7-Day Outbound Velocity</span>
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Daily call execution & live pickup trend over the past 7 days
              </p>
            </div>

            <div className="inline-flex items-center bg-[#0B0D10] border border-white/8 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setChartMetric("activity")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  chartMetric === "activity"
                    ? "bg-[#1A2027] text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Dials & Connects
              </button>
              <button
                type="button"
                onClick={() => setChartMetric("talkTime")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  chartMetric === "talkTime"
                    ? "bg-[#1A2027] text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Talk Minutes
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            {chartMetric === "activity" ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-600" />
                  <span>Total Dials</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#2DD4BF]" />
                  <span>Answered Connects</span>
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#2DD4BF]" />
                <span>Connected Talk Time (minutes)</span>
              </span>
            )}
          </div>

          {/* Bar Columns */}
          <div className="bg-[#0B0D10] border border-white/6 rounded-2xl p-4 pt-6">
            <div className="grid grid-cols-7 gap-2.5 items-end h-52">
              {dailySeries.map((day) => {
                const primaryVal =
                  chartMetric === "activity" ? day.dials : day.talkMin;
                const primaryHeightPct =
                  primaryVal > 0
                    ? Math.max(8, Math.round((primaryVal / maxChartValue) * 100))
                    : 3;
                const connectHeightPct =
                  chartMetric === "activity" && day.connects > 0
                    ? Math.max(
                        6,
                        Math.round((day.connects / maxChartValue) * 100)
                      )
                    : 0;

                return (
                  <div
                    key={day.key}
                    className="flex flex-col items-center h-full justify-end group"
                  >
                    {/* Value Pill Above Bar */}
                    <span className="text-[10px] font-mono text-slate-400 group-hover:text-white mb-1.5 tabular-nums">
                      {chartMetric === "activity"
                        ? day.dials
                        : `${day.talkMin}m`}
                    </span>

                    {/* Track & Bars */}
                    <div className="w-full max-w-10.5 h-36 bg-white/3 rounded-xl relative flex items-end justify-center overflow-hidden border border-white/5">
                      {chartMetric === "activity" ? (
                        <>
                          <div
                            className={`w-full rounded-t-lg transition-all duration-500 ${
                              day.dials > 0
                                ? "bg-slate-600/75 group-hover:bg-slate-500/85"
                                : "bg-white/4"
                            }`}
                            style={{ height: `${primaryHeightPct}%` }}
                          />
                          {connectHeightPct > 0 && (
                            <div
                              className="w-full bg-[#2DD4BF] rounded-t-lg absolute bottom-0 left-0 right-0 transition-all duration-500"
                              style={{ height: `${connectHeightPct}%` }}
                            />
                          )}
                        </>
                      ) : (
                        <div
                          className={`w-full rounded-t-lg transition-all duration-500 ${
                            day.talkMin > 0
                              ? "bg-[#2DD4BF]"
                              : "bg-white/4"
                          }`}
                          style={{ height: `${primaryHeightPct}%` }}
                        />
                      )}
                    </div>

                    {/* Day Label */}
                    <div className="mt-2 text-center">
                      <div
                        className={`text-[11px] font-semibold ${
                          day.isToday ? "text-[#2DD4BF]" : "text-slate-300"
                        }`}
                      >
                        {day.isToday ? "Today" : day.shortLabel}
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {day.dateLabel}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* REP GOALS PACING BAR */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#2DD4BF]" />
            <h2 className="text-sm font-bold text-white">
              Rep Goal Pacing — {goals.repName}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleOpenGoalsEditor}
            className="text-xs font-semibold text-[#2DD4BF] hover:underline cursor-pointer"
          >
            Adjust quotas →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              label: "Daily Dials",
              current: todayStats.dials,
              target: targetDailyDials,
              unit: "",
            },
            {
              label: "Daily Connects",
              current: todayStats.connects,
              target: targetDailyConnects,
              unit: "",
            },
            {
              label: "Daily Talk Time",
              current: todayStats.talkMin,
              target: targetDailyTalkMin,
              unit: "m",
            },
            {
              label: "Meetings Booked",
              current: todayStats.meetingsAllWindow,
              target: targetMeetings,
              unit: "",
            },
            {
              label: "6-Channel AI Blitz",
              current: todayStats.smsSent,
              target: Math.max(todayStats.smsCap, 1),
              unit: "",
            },
          ].map((goal) => {
            const pct = clampPct((goal.current / Math.max(goal.target, 1)) * 100);
            return (
              <div
                key={goal.label}
                className="bg-[#0B0D10] border border-white/7 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">
                    {goal.label}
                  </span>
                  <span className="font-mono font-bold text-[#2DD4BF] tabular-nums">
                    {pct}%
                  </span>
                </div>

                <div className="text-lg font-bold text-white tabular-nums">
                  {goal.current}
                  {goal.unit}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    / {goal.target}
                    {goal.unit}
                  </span>
                </div>

                <div className="w-full h-1.5 bg-white/6 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2DD4BF] rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM GRID: Dispositions Breakdown + Caller ID & Reputation Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Outcome Distribution */}
        <div className="lg:col-span-6 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">
              Disposition Breakdown
            </h2>
            <Link
              href="/calls"
              className="text-xs font-semibold text-[#2DD4BF] hover:underline"
            >
              View call logs →
            </Link>
          </div>

          {outcomeRows.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No call dispositions logged in this time window yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {outcomeRows.map((row) => (
                <div key={row.outcome} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">
                      {row.outcome}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#0B0D10] border border-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        POSITIVE_OUTCOMES.includes(row.outcome)
                          ? "bg-[#2DD4BF]"
                          : "bg-slate-500"
                      }`}
                      style={{ width: `${Math.max(4, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Caller ID Pool & Multi-Channel Capacity */}
        <div className="lg:col-span-6 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2DD4BF]" />
              <span>Caller ID Reputation & Channel Capacity</span>
            </h2>
            <Link
              href="/settings"
              className="text-xs font-semibold text-[#2DD4BF] hover:underline"
            >
              Manage numbers →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3.5 space-y-1.5">
              <div className="text-[11px] text-slate-400">
                Twilio BYOC Pool Health
              </div>
              <div className="text-base font-bold text-white tabular-nums">
                {poolHealth.healthyCount} / {poolHealth.totalCount} Healthy
              </div>
              <div className="text-[11px] text-[#2DD4BF] tabular-nums">
                {poolHealth.dialsToday} / {poolHealth.capToday} daily cap used
              </div>
            </div>

            <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3.5 space-y-1.5">
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Direct Mobile SMS Safe Launcher</span>
                <Smartphone className="w-3.5 h-3.5 text-[#2DD4BF]" />
              </div>
              <div className="text-base font-bold text-white tabular-nums">
                {smsDevices.filter((d) => d.active).length} Active SIMs
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                {todayStats.smsSent} / {todayStats.smsCap} texts sent today
              </div>
            </div>
          </div>

          {poolHealth.topLine && (
            <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-400">
                  Top Local Presence Caller ID
                </div>
                <div className="text-xs font-bold text-white mt-0.5 tabular-nums">
                  {poolHealth.topLine.phone} · Area Code (
                  {poolHealth.topLine.areaCode})
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] text-xs font-bold tabular-nums">
                {poolHealth.topLine.connectRate7d}% 7d pickup
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}