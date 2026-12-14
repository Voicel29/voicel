"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Phone,
  PhoneCall,
  Play,
  Pause,
  Search,
  Download,
  Volume2,
  Clock,
  CheckCircle2,
  Mic,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { CallCategory, CallOutcome, CallRecord } from "@/lib/types";

const CATEGORY_TABS: { id: "All" | CallCategory; label: string }[] = [
  { id: "All", label: "All calls" },
  { id: "Answered", label: "Answered" },
  { id: "Voicemail", label: "Voicemail" },
  { id: "No answer", label: "No answer" },
  { id: "AI Screener", label: "AI Screener" },
];

const OUTCOME_PILLS: ("All" | CallOutcome)[] = [
  "All",
  "Meeting booked",
  "Interested",
  "Customer",
  "Call back",
  "Left message",
  "No answer",
  "Not interested",
  "Wrong person",
  "Do not call",
];

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatTotalTalkTime(totalSec: number): string {
  if (totalSec <= 0) return "0m 0s";
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${secs}s`;
}

function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Today";
    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "Today";
  }
}

function getOutcomeBadgeClass(outcome: CallOutcome): string {
  switch (outcome) {
    case "Meeting booked":
    case "Interested":
    case "Customer":
      return "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]";
    case "Call back":
      return "bg-amber-500/15 border-amber-500/35 text-amber-300";
    case "Left message":
      return "bg-sky-500/15 border-sky-500/35 text-sky-300";
    case "AI Screener":
      return "bg-violet-500/15 border-violet-500/35 text-violet-300";
    case "Do not call":
    case "Wrong person":
      return "bg-rose-500/15 border-rose-500/35 text-rose-300";
    default:
      return "bg-white/4 border-white/10 text-slate-300";
  }
}

export default function CallsPage() {
  const router = useRouter();
  const {
    calls,
    prospects,
    openDialModal,
    setSelectedListFilter,
    setActiveDialerIndex,
    setDialerMode,
    showToast,
  } = useVoicel();

  const [categoryFilter, setCategoryFilter] = useState<"All" | CallCategory>(
    "All"
  );
  const [outcomeFilter, setOutcomeFilter] = useState<"All" | CallOutcome>(
    "All"
  );
  const [recordingsOnly, setRecordingsOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Interactive recording scrubber state
  const [playingCallId, setPlayingCallId] = useState<string | null>(null);
  const [playProgressSec, setPlayProgressSec] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5 | 2>(1);

  const activePlayingCall = useMemo(
    () => calls.find((c) => c.id === playingCallId) || null,
    [calls, playingCallId]
  );

  const activeClipDuration = useMemo(() => {
    if (!activePlayingCall) return 0;
    return Math.max(activePlayingCall.durationSec, 18);
  }, [activePlayingCall]);

  useEffect(() => {
    if (!activePlayingCall) return;
    const timer = window.setInterval(() => {
      setPlayProgressSec((prev) => {
        const next = prev + 0.25 * playbackRate;
        if (next >= activeClipDuration) {
          setPlayingCallId(null);
          return 0;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [activePlayingCall, activeClipDuration, playbackRate]);

  const stats = useMemo(() => {
    const total = calls.length;
    const connected = calls.filter((c) => c.category === "Answered").length;
    const talkSec = calls.reduce((sum, c) => sum + (c.durationSec || 0), 0);
    const recordings = calls.filter((c) => c.hasRecording).length;
    const connectRate =
      total > 0 ? ((connected / total) * 100).toFixed(1) : "0.0";
    return { total, connected, talkSec, recordings, connectRate };
  }, [calls]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: calls.length };
    for (const c of calls) {
      counts[c.category] = (counts[c.category] || 0) + 1;
    }
    return counts;
  }, [calls]);

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return calls.filter((c) => {
      if (categoryFilter !== "All" && c.category !== categoryFilter) {
        return false;
      }
      if (outcomeFilter !== "All" && c.outcome !== outcomeFilter) {
        return false;
      }
      if (recordingsOnly && !c.hasRecording) {
        return false;
      }
      if (q) {
        const haystack = [
          c.prospectName,
          c.company,
          c.phone,
          c.fromNumber,
          c.outcome,
          c.notes,
          c.rep,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [calls, categoryFilter, outcomeFilter, recordingsOnly, searchQuery]);

  function handleToggleRecording(call: CallRecord) {
    if (!call.hasRecording) return;
    if (playingCallId === call.id) {
      setPlayingCallId(null);
    } else {
      setPlayingCallId(call.id);
      setPlayProgressSec(0);
    }
  }

  function handleOpenInDialer(call: CallRecord) {
    if (call.prospectId) {
      const validQueue = prospects.filter(
        (p) => p.lineType !== "invalid" && p.status !== "Do not call"
      );
      const idx = validQueue.findIndex((p) => p.id === call.prospectId);
      if (idx >= 0) {
        setSelectedListFilter("All");
        setActiveDialerIndex(idx);
        setDialerMode("voice");
        router.push("/dialer");
        return;
      }
    }
    openDialModal(call.phone);
  }

  function handleExportCsv() {
    if (filteredCalls.length === 0) {
      showToast("No call rows match your current filters");
      return;
    }
    const headers = [
      "Timestamp",
      "Prospect",
      "Company",
      "To Phone",
      "From Caller ID",
      "Category",
      "Outcome",
      "Duration (sec)",
      "Has Recording",
      "Rep",
      "Notes",
    ];
    const escapeCell = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = filteredCalls.map((c) =>
      [
        c.createdAt,
        c.prospectName,
        c.company,
        c.phone,
        c.fromNumber,
        c.category,
        c.outcome,
        c.durationSec,
        c.hasRecording ? "Yes" : "No",
        c.rep,
        c.notes,
      ]
        .map(escapeCell)
        .join(",")
    );

    const csv = [headers.map(escapeCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `voicel-calls-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredCalls.length} call logs to CSV`);
  }

  function handleResetFilters() {
    setCategoryFilter("All");
    setOutcomeFilter("All");
    setRecordingsOnly(false);
    setSearchQuery("");
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Calls & Recordings
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Live outbound call history, segmented dispositions, and
            record-from-answer audio ($0 billed on unanswered rings).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => openDialModal("")}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Dial a number</span>
          </button>

          <Link
            href="/dialer"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl transition-colors"
          >
            <span>Power Dialer</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Dials</span>
            <PhoneCall className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {stats.total}
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Answered Connects</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {stats.connected}
            </span>
            <span className="text-xs font-semibold text-[#2DD4BF] tabular-nums">
              {stats.connectRate}% rate
            </span>
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Talk Time</span>
            <Clock className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {formatTotalTalkTime(stats.talkSec)}
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Saved Recordings</span>
            <Mic className="w-3.5 h-3.5 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">
              {stats.recordings}
            </span>
            <span className="text-[11px] text-slate-400">
              answer-only clips
            </span>
          </div>
        </div>
      </div>

      {/* FILTER PANEL: Segmented Category Tabs + Outcome Pills + Search */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Category Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-[#0B0D10] border border-white/8 rounded-xl p-1">
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.id;
              const count = categoryCounts[tab.id] || 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1A2027] text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      active
                        ? "bg-[#2DD4BF]/20 text-[#2DD4BF]"
                        : "bg-white/4 text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input + Recordings-Only Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search business, phone, notes..."
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <button
              type="button"
              onClick={() => setRecordingsOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                recordingsOnly
                  ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                  : "bg-[#0B0D10] border-white/10 text-slate-300 hover:text-white"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Recordings only</span>
            </button>
          </div>
        </div>

        {/* Segmented Outcome Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/6">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">
            Outcome:
          </span>
          {OUTCOME_PILLS.map((pill) => {
            const active = outcomeFilter === pill;
            return (
              <button
                key={pill}
                type="button"
                onClick={() => setOutcomeFilter(pill)}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/45 text-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-slate-200"
                }`}
              >
                {pill === "All" ? "All outcomes" : pill}
              </button>
            );
          })}

          {(categoryFilter !== "All" ||
            outcomeFilter !== "All" ||
            recordingsOnly ||
            searchQuery.trim() !== "") && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* ACTIVE RECORDING PLAYER BAR */}
      {activePlayingCall && (
        <div className="bg-[#11151A] border border-[#2DD4BF]/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setPlayingCallId(null)}
              className="w-9 h-9 rounded-xl bg-[#2DD4BF] text-[#0B0D10] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Pause recording"
            >
              <Pause className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                Recording · {activePlayingCall.company} (
                {activePlayingCall.prospectName})
              </div>
              <div className="text-[11px] text-slate-400 truncate tabular-nums">
                {activePlayingCall.phone} · Outcome: {activePlayingCall.outcome}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-1 max-w-md">
            <span className="text-xs font-mono text-[#2DD4BF] tabular-nums">
              {formatDuration(playProgressSec)}
            </span>
            <input
              type="range"
              min={0}
              max={activeClipDuration}
              step={0.25}
              value={playProgressSec}
              onChange={(e) => setPlayProgressSec(Number(e.target.value))}
              className="w-full accent-[#2DD4BF] cursor-pointer"
            />
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {formatDuration(activeClipDuration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {([1, 1.25, 1.5, 2] as const).map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setPlaybackRate(rate)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold tabular-nums cursor-pointer ${
                  playbackRate === rate
                    ? "bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/40"
                    : "bg-[#0B0D10] text-slate-400 border border-white/8"
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>
      )}

      {/* CALLS TABLE */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl overflow-hidden">
        {filteredCalls.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-white">
              No calls match these filters
            </p>
            <p className="text-xs text-slate-400">
              Try clearing an outcome pill above or place an outbound call from
              the{" "}
              <Link href="/dialer" className="text-[#2DD4BF] hover:underline">
                Power Dialer
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/7 bg-[#0B0D10]/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Prospect & Business</th>
                  <th className="py-3 px-4">To / Caller ID</th>
                  <th className="py-3 px-4">Outcome</th>
                  <th className="py-3 px-4">Duration & Audio</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Time & Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs">
                {filteredCalls.map((call) => {
                  const isPlaying = playingCallId === call.id;
                  return (
                    <tr
                      key={call.id}
                      className="hover:bg-white/2 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleOpenInDialer(call)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="font-semibold text-white group-hover:text-[#2DD4BF] transition-colors">
                            {call.company}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {call.prospectName} · Rep: {call.rep}
                          </div>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 tabular-nums">
                        <div className="font-semibold text-slate-100">
                          {call.phone}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          From {call.fromNumber}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-semibold ${getOutcomeBadgeClass(
                            call.outcome
                          )}`}
                        >
                          {call.outcome}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 tabular-nums">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-200">
                            {formatDuration(call.durationSec)}
                          </span>
                          {call.hasRecording ? (
                            <button
                              type="button"
                              onClick={() => handleToggleRecording(call)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                isPlaying
                                  ? "bg-[#2DD4BF] text-[#0B0D10] border-[#2DD4BF]"
                                  : "bg-[#0B0D10] hover:bg-[#1A2027] border-white/10 text-[#2DD4BF]"
                              }`}
                            >
                              {isPlaying ? (
                                <>
                                  <Pause className="w-3 h-3" />
                                  <span>Playing</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3" />
                                  <span>Recording</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              No audio ($0)
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-slate-300 truncate">
                          {call.notes || "—"}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {formatTimestamp(call.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openDialModal(call.phone)}
                            className="inline-flex items-center gap-1 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <Phone className="w-3 h-3 text-[#2DD4BF]" />
                            <span>Redial</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}