"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Phone,
  ShieldCheck,
  Sliders,
  Activity,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Dna,
  Wallet,
  X,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { BlitzChannel } from "@/lib/types";

type SettingsTab = "pool" | "membrane" | "goals" | "diagnostics";

interface RouteCheckResult {
  route: string;
  ok: boolean;
  detail: string;
}

export default function SettingsPage() {
  const {
    activeCell,
    activeNucleus,
    poolNumbers,
    socialGuards,
    wallet,
    goals,
    updatePoolNumber,
    provisionNumbers,
    resetDailyPoolCounts,
    updateSocialGuardCap,
    resetSocialGuardCounts,
    updateGoals,
    topUpWallet,
  } = useVoicel();

  const [tab, setTab] = useState<SettingsTab>("pool");

  // Rent Local Numbers Modal
  const [rentModalOpen, setRentModalOpen] = useState(false);
  const [rentCount, setRentCount] = useState(2);
  const [rentAreaCodes, setRentAreaCodes] = useState("210, 702, 713");
  const [rentGroup, setRentGroup] = useState("Local Presence Pool");
  const [rentDailyCap, setRentDailyCap] = useState(40);

  // Goals local form synced cleanly
  const [repName, setRepName] = useState(goals.repName);
  const [dialsGoal, setDialsGoal] = useState(goals.dailyDialsGoal);
  const [connectsGoal, setConnectsGoal] = useState(goals.dailyConnectsGoal);
  const [meetingsGoal, setMeetingsGoal] = useState(goals.dailyMeetingsGoal);
  const [talkGoal, setTalkGoal] = useState(goals.dailyTalkMinutesGoal);

  // Live API Diagnostics
  const [pinging, setPinging] = useState(false);
  const [routeResults, setRouteResults] = useState<RouteCheckResult[]>([]);

  const handleRentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const codes = rentAreaCodes
      .split(/[,\s]+/)
      .map((s) => s.replace(/\D/g, "").slice(0, 3))
      .filter((s) => s.length === 3);

    provisionNumbers({
      count: Math.min(10, Math.max(1, Number(rentCount) || 1)),
      country: "US",
      areaCodes: codes.length > 0 ? codes : ["210", "702"],
      group: rentGroup,
      dailyCap: Number(rentDailyCap) || 40,
    });
    setRentModalOpen(false);
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoals({
      repName: repName.trim() || "arnold lemuz",
      dailyDialsGoal: Number(dialsGoal) || 100,
      dailyConnectsGoal: Number(connectsGoal) || 18,
      dailyMeetingsGoal: Number(meetingsGoal) || 4,
      dailyTalkMinutesGoal: Number(talkGoal) || 60,
    });
  };

  const handlePingRoutes = async () => {
    setPinging(true);
    const checks: RouteCheckResult[] = [];

    for (const endpoint of ["/api/phone-lookup", "/api/twilio/call"]) {
      try {
        const res = await fetch(endpoint, { method: "GET", cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        checks.push({
          route: endpoint,
          ok: res.ok,
          detail: res.ok
            ? data?.status || data?.message || "Route reachable & ready"
            : data?.error || `HTTP ${res.status}`,
        });
      } catch {
        checks.push({
          route: endpoint,
          ok: false,
          detail: "Network / route check failed",
        });
      }
    }

    setRouteResults(checks);
    setPinging(false);
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.name} · Cell Infrastructure &amp; Guards
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            Settings &amp; Rented Cell Pool
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage rented local-presence phone lines, 6-channel daily Membrane
            rate caps, rep targets, and carrier API diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/nucleus"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl"
          >
            <Dna className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Edit Offer Nucleus ({activeNucleus.businessName})</span>
          </Link>

          <button
            type="button"
            onClick={() => setRentModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>
              Rent Local Cells (${wallet.rentedCellRatePerMoUsd.toFixed(2)}/mo)
            </span>
          </button>
        </div>
      </div>

      {/* SUB-NAVIGATION TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {[
          {
            id: "pool" as const,
            label: `Rented Cell Pool (${poolNumbers.length})`,
            icon: Phone,
          },
          {
            id: "membrane" as const,
            label: "6-Channel Membrane Rate Guards",
            icon: ShieldCheck,
          },
          {
            id: "goals" as const,
            label: "Rep Profile & Daily Quotas",
            icon: Sliders,
          },
          {
            id: "diagnostics" as const,
            label: "API & Carrier Setup",
            icon: Activity,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-[#1A2027] border-[#2DD4BF]/45 text-white"
                  : "bg-[#11151A] border-white/8 text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: RENTED LOCAL CELL POOL */}
      {tab === "pool" && (
        <div className="bg-[#11151A] border border-white/8 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white">
                Local-Presence Caller ID &amp; SMS Sender Pool
              </h2>
              <p className="text-xs text-slate-400">
                Voicel automatically matches area codes and rests numbers when
                they reach their daily call cap.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => topUpWallet(50)}
                className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs font-semibold text-white px-3 py-1.5 rounded-xl cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Wallet: ${wallet.balanceUsd.toFixed(2)} (+$50)</span>
              </button>

              <button
                type="button"
                onClick={resetDailyPoolCounts}
                className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs font-medium text-slate-300 hover:text-white px-3 py-1.5 rounded-xl cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Today&apos;s Counters</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0E1217] border-b border-white/8 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Local Cell Number</th>
                  <th className="py-3 px-3">Area</th>
                  <th className="py-3 px-3">Group</th>
                  <th className="py-3 px-3">7d Pickup</th>
                  <th className="py-3 px-3">Today / Daily Cap</th>
                  <th className="py-3 px-3">Health</th>
                  <th className="py-3 px-4 text-right">Active in Pool</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {poolNumbers.map((num) => (
                  <tr key={num.id} className="hover:bg-white/3">
                    <td className="py-3.5 px-4 font-mono font-bold text-white tabular-nums">
                      {num.phone}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[#2DD4BF]">
                      {num.areaCode}
                    </td>
                    <td className="py-3.5 px-3 text-slate-300">{num.group}</td>
                    <td className="py-3.5 px-3 font-mono text-slate-200 tabular-nums">
                      {num.connectRate7d}% ({num.connects7d}/{num.dials7d})
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-white tabular-nums">
                          {num.dialsToday} /
                        </span>
                        <input
                          type="number"
                          min={5}
                          max={250}
                          value={num.dailyCap}
                          onChange={(e) =>
                            updatePoolNumber(num.id, {
                              dailyCap: Math.max(5, Number(e.target.value) || 40),
                            })
                          }
                          className="w-16 bg-[#0B0D10] border border-white/10 rounded-lg px-2 py-1 font-mono text-xs text-white outline-none focus:border-[#2DD4BF]"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                        {num.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <input
                        type="checkbox"
                        checked={num.inPool}
                        onChange={(e) =>
                          updatePoolNumber(num.id, {
                            inPool: e.target.checked,
                          })
                        }
                        className="accent-[#2DD4BF] w-4 h-4 rounded cursor-pointer"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: 6-CHANNEL MEMBRANE DAILY RATE GUARDS */}
      {tab === "membrane" && (
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/8">
            <div>
              <h2 className="text-sm font-bold text-white">
                6-Channel AI Blitz Daily Deliverability Caps
              </h2>
              <p className="text-xs text-slate-400">
                Protects your SMS lines, social accounts, and sending domains
                from velocity restrictions.
              </p>
            </div>
            <button
              type="button"
              onClick={resetSocialGuardCounts}
              className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-xs font-semibold text-white px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Reset All 6 Channel Counters</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {socialGuards.map((guard) => {
              const pct = Math.min(
                100,
                Math.round(
                  (guard.sentToday / Math.max(1, guard.dailyCap)) * 100
                )
              );
              return (
                <div
                  key={guard.channel}
                  className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{guard.label}</span>
                    <span className="font-mono text-[#2DD4BF]">
                      {guard.sentToday} / {guard.dailyCap}
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-white/6 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2DD4BF] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 truncate">
                      {guard.handleOrSender}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] text-slate-400">Cap:</span>
                      <input
                        type="number"
                        min={5}
                        max={500}
                        value={guard.dailyCap}
                        onChange={(e) =>
                          updateSocialGuardCap(
                            guard.channel as BlitzChannel,
                            Math.max(5, Number(e.target.value) || 30)
                          )
                        }
                        className="w-16 bg-[#11151A] border border-white/10 rounded-lg px-2 py-1 font-mono text-xs text-white outline-none focus:border-[#2DD4BF]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: REP GOALS & PROFILE */}
      {tab === "goals" && (
        <form
          onSubmit={handleSaveGoals}
          className="bg-[#11151A] border border-white/8 rounded-2xl p-6 max-w-2xl space-y-4 text-xs"
        >
          <div>
            <h2 className="text-sm font-bold text-white">
              Rep Identity &amp; Daily Output Quotas
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Used across Dashboard pacing, AI Blitz signature merge tags, and
              Analytics scorecards.
            </p>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Rep Full Name</label>
            <input
              type="text"
              value={repName}
              onChange={(e) => setRepName(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              required
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Daily Dials</label>
              <input
                type="number"
                value={dialsGoal}
                onChange={(e) => setDialsGoal(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-[#2DD4BF]"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">
                Daily Connects
              </label>
              <input
                type="number"
                value={connectsGoal}
                onChange={(e) => setConnectsGoal(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-[#2DD4BF]"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">
                Daily Meetings
              </label>
              <input
                type="number"
                value={meetingsGoal}
                onChange={(e) => setMeetingsGoal(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-[#2DD4BF]"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Talk Minutes</label>
              <input
                type="number"
                value={talkGoal}
                onChange={(e) => setTalkGoal(Number(e.target.value))}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-[#2DD4BF]"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-5 py-2.5 rounded-xl cursor-pointer"
            >
              Save Workspace Goals
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: API & CARRIER DIAGNOSTICS */}
      {tab === "diagnostics" && (
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white">
                Carrier, PhoneValidator Cache &amp; Twilio Route Health
              </h2>
              <p className="text-xs text-slate-400">
                Verify live server routes (`/api/phone-lookup` and
                `/api/twilio/call`) on localhost or Vercel Production.
              </p>
            </div>

            <button
              type="button"
              disabled={pinging}
              onClick={handlePingRoutes}
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold px-4 py-2 rounded-xl cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{pinging ? "Pinging Routes..." : "Ping Routes"}</span>
            </button>
          </div>

          {routeResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {routeResults.map((r) => (
                <div
                  key={r.route}
                  className={`rounded-xl border p-4 flex items-start gap-3 ${
                    r.ok
                      ? "bg-emerald-500/8 border-emerald-500/30"
                      : "bg-amber-500/8 border-amber-500/30"
                  }`}
                >
                  {r.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-mono font-bold text-white">{r.route}</p>
                    <p className="text-slate-300 mt-0.5">{r.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 space-y-2">
            <p className="font-bold text-white">
              Production Vercel Environment Keys Checklist
            </p>
            <ul className="space-y-1 font-mono text-[11px] text-slate-300">
              <li>• NEXT_PUBLIC_SUPABASE_URL &amp; SUPABASE_SERVICE_ROLE_KEY</li>
              <li>
                • PHONEVALIDATOR_API_KEY &amp; PHONEVALIDATOR_API_URL
                (https://api.phonevalidator.com/v5/lookups)
              </li>
              <li>
                • TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN &amp; TWILIO_FROM_NUMBER
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* RENT LOCAL CELLS MODAL */}
      {rentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRentSubmit}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Rent Local Cell Lines · {activeCell.name}
              </h3>
              <button
                type="button"
                onClick={() => setRentModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">
                  Lines to Rent
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={rentCount}
                  onChange={(e) => setRentCount(Number(e.target.value))}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-[#2DD4BF]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">
                  Daily Call Cap / Line
                </label>
                <input
                  type="number"
                  min={10}
                  max={150}
                  value={rentDailyCap}
                  onChange={(e) => setRentDailyCap(Number(e.target.value))}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white font-mono outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Target Area Codes (comma-separated)
              </label>
              <input
                type="text"
                value={rentAreaCodes}
                onChange={(e) => setRentAreaCodes(e.target.value)}
                placeholder="210, 702, 713, 305"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white font-mono outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Pool Group</label>
              <input
                type="text"
                value={rentGroup}
                onChange={(e) => setRentGroup(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRentModalOpen(false)}
                className="px-4 py-2 text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 rounded-xl cursor-pointer"
              >
                Provision into Cell Pool →
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}