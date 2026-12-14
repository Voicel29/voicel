"use client";

import React, { useMemo, useState } from "react";
import {
  Phone,
  Plus,
  ShieldCheck,
  RefreshCw,
  Smartphone,
  FileText,
  KeyRound,
  CheckCircle2,
  Search,
  X,
  Check,
  Copy,
  Activity,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { OutreachAngle } from "@/lib/types";

type SettingsTab = "numbers" | "sms_devices" | "scripts" | "integrations";

const METRO_AREA_PRESETS = [
  { code: "702", city: "Las Vegas" },
  { code: "725", city: "Henderson / NV" },
  { code: "210", city: "San Antonio" },
  { code: "214", city: "Dallas" },
  { code: "713", city: "Houston" },
  { code: "512", city: "Austin" },
  { code: "602", city: "Phoenix" },
  { code: "305", city: "Miami" },
];

const SMS_ANGLE_LABELS: { id: OutreachAngle; label: string; hint: string }[] = [
  {
    id: "direct",
    label: "Direct Ask",
    hint: "Short, conversational opener with zero spam links",
  },
  {
    id: "curiosity",
    label: "Curiosity Hook",
    hint: "Quick question tailored to local business owners",
  },
  {
    id: "value",
    label: "Speed-to-Lead Value",
    hint: "Highlights missed-call recovery & AI Zoe speed-to-lead",
  },
  {
    id: "referral",
    label: "Partner / Overflow",
    hint: "Positions outreach around local overflow demand",
  },
];

const ENV_TEMPLATE = `# Supabase Workspace & $0 Phone Lookup Cache
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# PhoneValidator v5 ($0.004/lookup — cached numbers cost $0)
PHONEVALIDATOR_API_KEY=your_phonevalidator_api_key
PHONEVALIDATOR_API_URL=https://api.phonevalidator.com/v5/lookups

# Twilio BYOC Outbound Voice (record-from-answer enabled)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_DEFAULT_FROM=+17028005963`;

export default function SettingsPage() {
  const {
    poolNumbers,
    updatePoolNumber,
    provisionNumbers,
    resetDailyPoolCounts,
    smsDevices,
    updateSmsDevice,
    resetDailySmsCounts,
    goals,
    updateGoals,
    campaigns,
    showToast,
  } = useVoicel();

  const [activeTab, setActiveTab] = useState<SettingsTab>("numbers");

  // Number Pool filters
  const [poolSearch, setPoolSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("All");

  // "Get Numbers" Provisioner Modal state
  const [provisionOpen, setProvisionOpen] = useState(false);
  const [provCountry, setProvCountry] = useState("US");
  const [provCount, setProvCount] = useState(4);
  const [provAreaCodes, setProvAreaCodes] = useState("702, 210, 214, 602");
  const [provGroup, setProvGroup] = useState("Southwest Local");
  const [provCampaign, setProvCampaign] = useState("All Campaigns");
  const [provDailyCap, setProvDailyCap] = useState(40);

  // Scripts & Workspace Identity form state
  const [repNameDraft, setRepNameDraft] = useState(goals.repName);
  const [companyNameDraft, setCompanyNameDraft] = useState(goals.companyName);
  const [scriptDraft, setScriptDraft] = useState(goals.defaultScript);
  const [smsTemplatesDraft, setSmsTemplatesDraft] = useState<
    Record<OutreachAngle, string>
  >(goals.smsTemplates);

  // API & Carrier Diagnostics state
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [apiStatus, setApiStatus] = useState<{
    lookup: string;
    twilio: string;
    checking: boolean;
  }>({
    lookup: "Not tested yet",
    twilio: "Not tested yet",
    checking: false,
  });

  const groups = useMemo(() => {
    const set = new Set<string>();
    for (const n of poolNumbers) {
      if (n.group?.trim()) set.add(n.group.trim());
    }
    return ["All", ...Array.from(set)];
  }, [poolNumbers]);

  const filteredPool = useMemo(() => {
    const q = poolSearch.trim().toLowerCase();
    return poolNumbers.filter((n) => {
      if (groupFilter !== "All" && n.group !== groupFilter) return false;
      if (q) {
        const hay = `${n.phone} ${n.e164} ${n.areaCode} ${n.group} ${n.rep}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [poolNumbers, groupFilter, poolSearch]);

  const poolStats = useMemo(() => {
    const active = poolNumbers.filter((n) => n.inPool);
    const healthy = poolNumbers.filter((n) => n.status === "Healthy").length;
    const usedToday = active.reduce((sum, n) => sum + n.dialsToday, 0);
    const capToday = active.reduce((sum, n) => sum + n.dailyCap, 0);
    return {
      total: poolNumbers.length,
      active: active.length,
      healthy,
      usedToday,
      capToday,
    };
  }, [poolNumbers]);

  function handleTogglePresetAreaCode(code: string) {
    const existing = provAreaCodes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (existing.includes(code)) {
      setProvAreaCodes(existing.filter((c) => c !== code).join(", "));
    } else {
      setProvAreaCodes([...existing, code].join(", "));
    }
  }

  function handleProvisionSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedCodes = provAreaCodes
      .split(",")
      .map((c) => c.replace(/\D/g, "").slice(0, 3))
      .filter((c) => c.length === 3);

    provisionNumbers({
      count: Math.min(25, Math.max(1, Number(provCount) || 1)),
      country: provCountry,
      areaCodes: parsedCodes.length > 0 ? parsedCodes : undefined,
      group: provGroup.trim() || "Local Presence Pool",
      campaign: provCampaign,
      dailyCap: Math.max(5, Number(provDailyCap) || 40),
    });
    setProvisionOpen(false);
  }

  function handleSaveScripts(e: React.FormEvent) {
    e.preventDefault();
    updateGoals({
      repName: repNameDraft.trim() || goals.repName,
      companyName: companyNameDraft.trim() || goals.companyName,
      defaultScript: scriptDraft,
      smsTemplates: smsTemplatesDraft,
    });
  }

  function handleCopyEnvTemplate() {
    navigator.clipboard?.writeText(ENV_TEMPLATE);
    setCopiedEnv(true);
    showToast("Copied .env.local template to clipboard");
    window.setTimeout(() => setCopiedEnv(false), 1800);
  }

  async function handleTestCarrierRoutes() {
    setApiStatus((prev) => ({ ...prev, checking: true }));
    let lookupMsg = "Route ready (awaiting File 13)";
    let twilioMsg = "Route ready (awaiting File 14)";

    try {
      const lookupRes = await fetch("/api/phone-lookup", { method: "GET" });
      if (lookupRes.ok) {
        const data = await lookupRes.json();
        lookupMsg = data.configured
          ? "Live PhoneValidator + Cache Active"
          : "Connected (Add PHONEVALIDATOR_API_KEY)";
      }
    } catch {
      lookupMsg = "Pending /api/phone-lookup setup";
    }

    try {
      const twilioRes = await fetch("/api/twilio/call", { method: "GET" });
      if (twilioRes.ok) {
        const data = await twilioRes.json();
        twilioMsg = data.configured
          ? "Live Twilio BYOC Voice Active"
          : "Connected (Add TWILIO_ACCOUNT_SID)";
      }
    } catch {
      twilioMsg = "Pending /api/twilio/call setup";
    }

    setApiStatus({
      lookup: lookupMsg,
      twilio: twilioMsg,
      checking: false,
    });
    showToast("Completed backend route health check");
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Settings & Number Pool
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Twilio BYOC local-presence rotation, per-number spam guards, 4-Phone
            SMS Blitz caps, and outreach scripts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetDailyPoolCounts}
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Reset Daily Caps</span>
          </button>

          <button
            type="button"
            onClick={() => setProvisionOpen(true)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Get numbers</span>
          </button>
        </div>
      </div>

      {/* SEGMENTED SETTINGS TABS */}
      <div className="border-b border-white/8 flex items-end gap-1 overflow-x-auto no-scrollbar">
        {[
          {
            id: "numbers" as const,
            label: `Twilio Number Pool (${poolNumbers.length})`,
            icon: Phone,
          },
          {
            id: "sms_devices" as const,
            label: `4-Phone SMS SIMs (${smsDevices.length})`,
            icon: Smartphone,
          },
          {
            id: "scripts" as const,
            label: "Scripts & SMS Angles",
            icon: FileText,
          },
          {
            id: "integrations" as const,
            label: "API & Carrier Setup",
            icon: KeyRound,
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
            </button>
          );
        })}
      </div>

      {/* =========================================================
          TAB 1: TWILIO BYOC NUMBER POOL
          ========================================================= */}
      {activeTab === "numbers" && (
        <div className="space-y-4">
          {/* Pool Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
              <div className="text-xs text-slate-400">Active Pool Lines</div>
              <div className="text-2xl font-bold text-white tabular-nums">
                {poolStats.active}{" "}
                <span className="text-xs font-normal text-slate-500">
                  / {poolStats.total} total
                </span>
              </div>
            </div>

            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Caller ID Reputation</span>
                <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
              </div>
              <div className="text-2xl font-bold text-[#2DD4BF] tabular-nums">
                {poolStats.healthy} Healthy
              </div>
            </div>

            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
              <div className="text-xs text-slate-400">
                Pool Dials Used Today
              </div>
              <div className="text-2xl font-bold text-white tabular-nums">
                {poolStats.usedToday}{" "}
                <span className="text-xs font-normal text-slate-500">
                  / {poolStats.capToday} cap
                </span>
              </div>
            </div>

            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
              <div className="text-xs text-slate-400">Recording Billing</div>
              <div className="text-sm font-bold text-white pt-1">
                Answer-Only Mode
              </div>
              <div className="text-[11px] text-[#2DD4BF]">
                $0 on unanswered rings
              </div>
            </div>
          </div>

          {/* Search & Group Filter Bar */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {groups.map((grp) => {
                const active = groupFilter === grp;
                return (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setGroupFilter(grp)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                        : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {grp === "All" ? "All groups" : grp}
                  </button>
                );
              })}
            </div>

            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                placeholder="Filter area code, phone, group..."
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
              />
            </div>
          </div>

          {/* Numbers Table */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/7 bg-[#0B0D10]/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Number & Area Code</th>
                    <th className="py-3 px-4">Group</th>
                    <th className="py-3 px-4">Health</th>
                    <th className="py-3 px-4">7d Pickup</th>
                    <th className="py-3 px-4">Today / Daily Cap</th>
                    <th className="py-3 px-4">Auto-Cycle</th>
                    <th className="py-3 px-4 text-right">In Rotation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {filteredPool.map((num) => {
                    const atCap = num.dialsToday >= num.dailyCap;
                    return (
                      <tr
                        key={num.id}
                        className="hover:bg-white/2 transition-colors"
                      >
                        <td className="py-3.5 px-4 tabular-nums">
                          <div className="font-bold text-white">{num.phone}</div>
                          <div className="text-[11px] text-slate-400">
                            Area ({num.areaCode}) · {num.e164}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <input
                            type="text"
                            value={num.group}
                            onChange={(e) =>
                              updatePoolNumber(num.id, {
                                group: e.target.value,
                              })
                            }
                            className="bg-[#0B0D10] border border-white/8 rounded-lg px-2.5 py-1 text-xs text-slate-200 outline-none focus:border-[#2DD4BF] w-36"
                          />
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                              num.status === "Healthy"
                                ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/35 text-[#2DD4BF]"
                                : "bg-amber-500/15 border-amber-500/35 text-amber-300"
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{num.status}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 tabular-nums">
                          <div className="font-semibold text-white">
                            {num.connectRate7d}%
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {num.connects7d}/{num.dials7d} connects
                          </div>
                        </td>

                        <td className="py-3.5 px-4 tabular-nums">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-bold ${
                                atCap ? "text-amber-300" : "text-white"
                              }`}
                            >
                              {num.dialsToday}
                            </span>
                            <span className="text-slate-500">/</span>
                            <input
                              type="number"
                              min={5}
                              max={500}
                              value={num.dailyCap}
                              onChange={(e) =>
                                updatePoolNumber(num.id, {
                                  dailyCap: Math.max(
                                    5,
                                    Number(e.target.value) || 35
                                  ),
                                })
                              }
                              className="w-16 bg-[#0B0D10] border border-white/10 rounded-lg px-2 py-1 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={num.cycleMonthly}
                              onChange={(e) =>
                                updatePoolNumber(num.id, {
                                  cycleMonthly: e.target.checked,
                                })
                              }
                              className="accent-[#2DD4BF] rounded"
                            />
                            <span className="text-[11px]">30d refresh</span>
                          </label>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              updatePoolNumber(num.id, { inPool: !num.inPool })
                            }
                            className={`px-3 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                              num.inPool
                                ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                                : "bg-[#0B0D10] border-white/10 text-slate-400"
                            }`}
                          >
                            {num.inPool ? "Active in Pool" : "Paused"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 2: 4-PHONE SMS BLITZ SIM CAPS
          ========================================================= */}
      {activeTab === "sms_devices" && (
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white">
                4-Phone Safe Launcher SIM Pool
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Keep 1-of-1 human-paced SMS outreach under carrier thresholds
                without waiting on A2P 10DLC registration.
              </p>
            </div>
            <button
              type="button"
              onClick={resetDailySmsCounts}
              className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Reset All 4 SIM Counters</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {smsDevices.map((sim, idx) => (
              <div
                key={sim.id}
                className="bg-[#0B0D10] border border-white/8 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    Device #{idx + 1}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sim.active}
                      onChange={(e) =>
                        updateSmsDevice(sim.id, { active: e.target.checked })
                      }
                      className="accent-[#2DD4BF] rounded"
                    />
                    <span>{sim.active ? "Active in rotation" : "Paused"}</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="space-y-1 sm:col-span-1">
                    <span className="text-[11px] text-slate-400">
                      Phone Label
                    </span>
                    <input
                      type="text"
                      value={sim.label}
                      onChange={(e) =>
                        updateSmsDevice(sim.id, { label: e.target.value })
                      }
                      className="w-full bg-[#11151A] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-1">
                    <span className="text-[11px] text-slate-400">
                      SIM Number Hint
                    </span>
                    <input
                      type="text"
                      value={sim.phoneHint}
                      onChange={(e) =>
                        updateSmsDevice(sim.id, { phoneHint: e.target.value })
                      }
                      placeholder="••• 4812"
                      className="w-full bg-[#11151A] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-1">
                    <span className="text-[11px] text-slate-400">
                      Daily SMS Cap ({sim.sentToday} sent)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={150}
                      value={sim.dailyCap}
                      onChange={(e) =>
                        updateSmsDevice(sim.id, {
                          dailyCap: Math.max(1, Number(e.target.value) || 20),
                        })
                      }
                      className="w-full bg-[#11151A] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 3: SCRIPTS & 1-OF-1 SMS ANGLES
          ========================================================= */}
      {activeTab === "scripts" && (
        <form
          onSubmit={handleSaveScripts}
          className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">
                Workspace Identity, Call Script & SMS Templates
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Merge tags supported:{" "}
                <code className="text-[#2DD4BF]">{"{{firstName}}"}</code>,{" "}
                <code className="text-[#2DD4BF]">{"{{company}}"}</code>,{" "}
                <code className="text-[#2DD4BF]">{"{{repName}}"}</code>,{" "}
                <code className="text-[#2DD4BF]">{"{{ourCompany}}"}</code>
              </p>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save All Scripts</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-300">
                Rep Display Name
              </span>
              <input
                type="text"
                value={repNameDraft}
                onChange={(e) => setRepNameDraft(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-300">
                Your Brand / Company Name
              </span>
              <input
                type="text"
                value={companyNameDraft}
                onChange={(e) => setCompanyNameDraft(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-white">
              Power Dialer Live Call Script
            </span>
            <textarea
              rows={3}
              value={scriptDraft}
              onChange={(e) => setScriptDraft(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3.5 text-xs text-slate-100 leading-relaxed outline-none focus:border-[#2DD4BF]"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {SMS_ANGLE_LABELS.map((angle) => (
              <label
                key={angle.id}
                className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 space-y-2 block"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#2DD4BF]">
                    {angle.label}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {smsTemplatesDraft[angle.id]?.length || 0} chars
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{angle.hint}</p>
                <textarea
                  rows={3}
                  value={smsTemplatesDraft[angle.id] || ""}
                  onChange={(e) =>
                    setSmsTemplatesDraft((prev) => ({
                      ...prev,
                      [angle.id]: e.target.value,
                    }))
                  }
                  className="w-full bg-[#11151A] border border-white/9 rounded-xl p-2.5 text-xs text-white leading-relaxed outline-none focus:border-[#2DD4BF]"
                />
              </label>
            ))}
          </div>
        </form>
      )}

      {/* =========================================================
          TAB 4: API & CARRIER CONNECTIONS (.env.local)
          ========================================================= */}
      {activeTab === "integrations" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">
                Backend Route Diagnostics
              </h2>
              <button
                type="button"
                onClick={handleTestCarrierRoutes}
                disabled={apiStatus.checking}
                className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer disabled:opacity-60"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>
                  {apiStatus.checking ? "Checking..." : "Ping Routes"}
                </span>
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3.5 space-y-1">
                <div className="font-semibold text-white">
                  /api/phone-lookup (PhoneValidator v5 + $0 Cache)
                </div>
                <div className="text-[#2DD4BF]">{apiStatus.lookup}</div>
              </div>

              <div className="bg-[#0B0D10] border border-white/7 rounded-xl p-3.5 space-y-1">
                <div className="font-semibold text-white">
                  /api/twilio/call (BYOC Outbound + Answer-Only Audio)
                </div>
                <div className="text-[#2DD4BF]">{apiStatus.twilio}</div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Add your keys to <code className="text-white">.env.local</code>{" "}
              locally and in Vercel Project Settings → Environment Variables
              before cutover. Remember to rotate any previously exposed API
              keys.
            </p>
          </div>

          <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">
                .env.local Configuration Template
              </span>
              <button
                type="button"
                onClick={handleCopyEnvTemplate}
                className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
              >
                {copiedEnv ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Copy Template</span>
                  </>
                )}
              </button>
            </div>

            <pre className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
              {ENV_TEMPLATE}
            </pre>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: "GET NUMBERS" LOCAL-PRESENCE PROVISIONER
          ========================================================= */}
      {provisionOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleProvisionSubmit}
            className="w-full max-w-lg bg-[#11151A] border border-white/12 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">
                  Get Local-Presence Caller IDs
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Add Twilio BYOC lines to match prospect area codes & protect
                  reputation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProvisionOpen(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Country
                </span>
                <select
                  value={provCountry}
                  onChange={(e) => setProvCountry(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                >
                  <option value="US">United States (+1)</option>
                  <option value="CA">Canada (+1)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Quantity
                </span>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={provCount}
                  onChange={(e) => setProvCount(Number(e.target.value))}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Daily Call Cap / Line
                </span>
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={provDailyCap}
                  onChange={(e) => setProvDailyCap(Number(e.target.value))}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Target Area Codes (comma-separated)
                </span>
                <input
                  type="text"
                  value={provAreaCodes}
                  onChange={(e) => setProvAreaCodes(e.target.value)}
                  placeholder="702, 210, 214, 713"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white tabular-nums outline-none focus:border-[#2DD4BF]"
                />
              </label>

              <div className="flex flex-wrap gap-1.5">
                {METRO_AREA_PRESETS.map((item) => {
                  const selected = provAreaCodes.includes(item.code);
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => handleTogglePresetAreaCode(item.code)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                          : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                      }`}
                    >
                      {item.code} · {item.city}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Pool Rotation Group
                </span>
                <input
                  type="text"
                  value={provGroup}
                  onChange={(e) => setProvGroup(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Assign Campaign
                </span>
                <select
                  value={provCampaign}
                  onChange={(e) => setProvCampaign(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                >
                  <option value="All Campaigns">All Campaigns</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/8">
              <button
                type="button"
                onClick={() => setProvisionOpen(false)}
                className="bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-300 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add {provCount} Numbers to Pool</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}