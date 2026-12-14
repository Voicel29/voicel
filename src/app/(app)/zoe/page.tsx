"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Zap,
  Clock,
  CalendarCheck,
  Wallet,
  PhoneCall,
  Copy,
  Check,
  Plus,
  Play,
  Sliders,
  Sparkles,
  Dna,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { ZoeLeadSource, ZoeConfig } from "@/lib/types";

const LEAD_SOURCES: ZoeLeadSource[] = [
  "Facebook Lead Ad",
  "Website Form",
  "Landing Page",
  "Missed Call",
  "Zapier Webhook",
];

export default function AiZoePage() {
  const {
    activeCell,
    activeNucleus,
    zoeLeads,
    zoeConfig,
    wallet,
    poolNumbers,
    updateZoeConfig,
    simulateZoeInbound,
    topUpWallet,
    updateWalletSettings,
    provisionNumbers,
    showToast,
  } = useVoicel();

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Live Inbound Webhook Simulator state
  const [simName, setSimName] = useState("Brandon Garza");
  const [simCompany, setSimCompany] = useState("Garza Roofing & Solar");
  const [simPhone, setSimPhone] = useState("(210) 745-8821");
  const [simSource, setSimSource] = useState<ZoeLeadSource>("Facebook Lead Ad");
  const [simModalOpen, setSimModalOpen] = useState(false);

  const selectedLead = useMemo(() => {
    if (zoeLeads.length === 0) return null;
    if (selectedLeadId) {
      const hit = zoeLeads.find((l) => l.id === selectedLeadId);
      if (hit) return hit;
    }
    return zoeLeads[0];
  }, [zoeLeads, selectedLeadId]);

  const stats = useMemo(() => {
    const total = zoeLeads.length;
    const booked = zoeLeads.filter(
      (l) => l.status === "Booked Appointment"
    ).length;
    const avgSec =
      total > 0
        ? Math.round(
            zoeLeads.reduce((sum, l) => sum + l.responseTimeSec, 0) / total
          )
        : 11;
    const totalCost = zoeLeads.reduce((sum, l) => sum + l.costUsd, 0);
    return { total, booked, avgSec, totalCost };
  }, [zoeLeads]);

  const webhookUrl = `https://voicel.xyz/api/webhooks/inbound/${activeCell.id}`;

  const handleCopyWebhook = () => {
    navigator.clipboard?.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 1800);
    showToast("Copied Cell Inbound Webhook URL");
  };

  const handleSimulateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = simulateZoeInbound({
      name: simName,
      company: simCompany,
      phone: simPhone,
      source: simSource,
    });
    setSelectedLeadId(created.id);
    setSimModalOpen(false);
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${String(s).padStart(2, "0")}s`;
  };

  return (
    <div className="space-y-5">
      {/* TOP HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.name} · Sub-15-Second Inbound Receptor
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            AI Zoe Speed-to-Lead Hub
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Included in your plan — Facebook Lead Ads, web forms & missed calls
            populate here and Zoe calls in seconds to qualify, schedule & book
            your calendar. You only cover raw minutes & rented cells.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/nucleus"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
          >
            <Dna className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Synced Nucleus: {activeNucleus.businessName}</span>
          </Link>

          <button
            type="button"
            onClick={() => setSimModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Simulate Live Form Lead</span>
          </button>
        </div>
      </div>

      {/* KPI + USAGE WALLET TOP STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg Ring Speed</span>
            <Clock className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {stats.avgSec}s
          </p>
          <p className="text-[11px] text-[#2DD4BF]">
            Target &lt; {zoeConfig.maxRingDelaySec}s off Meta & Webhooks
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Zoe Appointments Booked</span>
            <CalendarCheck className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {stats.booked}{" "}
            <span className="text-xs font-normal text-slate-400">
              / {stats.total} leads
            </span>
          </p>
          <p className="text-[11px] text-slate-400">
            Calendar: {activeNucleus.bookingLink}
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Rented Local Cells</span>
            <Smartphone className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-extrabold text-white font-mono">
              {poolNumbers.length}
            </p>
            <button
              type="button"
              onClick={() =>
                provisionNumbers({
                  count: 1,
                  country: "US",
                  areaCodes: ["210", "702", "713"],
                  group: `${activeCell.name} Zoe Pool`,
                })
              }
              className="text-[11px] font-bold text-[#2DD4BF] hover:underline cursor-pointer"
            >
              + Rent Cell (${wallet.rentedCellRatePerMoUsd.toFixed(2)}/mo)
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Local area-code caller ID matching active
          </p>
        </div>

        {/* MINUTES & RENTED CELLS WALLET CARD */}
        <div className="bg-[#11151A] border border-[#2DD4BF]/35 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#2DD4BF] flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              Minutes & Cells Wallet
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] font-bold">
              $0 Plan Seat Fee
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-extrabold text-white font-mono">
              ${wallet.balanceUsd.toFixed(2)}
            </p>
            <div className="flex items-center gap-1">
              {[25, 100].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => topUpWallet(amt)}
                  className="px-2 py-1 rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-bold text-[11px] cursor-pointer"
                >
                  +${amt}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              ${wallet.zoeRatePerMinUsd.toFixed(2)}/min ·{" "}
              {wallet.minutesUsedThisMonth}m used
            </span>
            <label className="flex items-center gap-1 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={wallet.autoRechargeEnabled}
                onChange={(e) =>
                  updateWalletSettings({
                    autoRechargeEnabled: e.target.checked,
                  })
                }
                className="accent-[#2DD4BF]"
              />
              <span>Auto-topup</span>
            </label>
          </div>
        </div>
      </div>

      {/* INBOUND WEBHOOK CONNECTOR BAR (FB ADS / WEBSITE FORMS / ZAPIER) */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">
              Cell Inbound Webhook Endpoint (Facebook Lead Ads · Typeform ·
              Webflow · GoHighLevel · Zapier)
            </p>
            <p className="font-mono text-[11px] text-[#2DD4BF] truncate">
              {webhookUrl}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyWebhook}
            className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
          >
            {copiedWebhook ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Copied URL</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Webhook</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => updateZoeConfig({ enabled: !zoeConfig.enabled })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              zoeConfig.enabled
                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                : "bg-rose-500/15 border-rose-500/35 text-rose-300"
            }`}
          >
            {zoeConfig.enabled ? "● AI Zoe Live: ON" : "○ AI Zoe Paused"}
          </button>
        </div>
      </div>

      {/* MAIN 3-PANEL COMMAND DECK */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT: INBOUND SPEED-TO-LEAD QUEUE */}
        <div className="lg:col-span-4 bg-[#11151A] border border-white/8 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-white/8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#2DD4BF]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Inbound Speed-to-Lead Queue
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {zoeLeads.length} captured
            </span>
          </div>

          <div className="divide-y divide-white/6 max-h-135 overflow-y-auto">
            {zoeLeads.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <Bot className="w-7 h-7 text-[#2DD4BF] mx-auto" />
                <p className="text-xs font-semibold text-white">
                  Waiting for first inbound inquiry in {activeCell.name}
                </p>
                <button
                  type="button"
                  onClick={() => simulateZoeInbound()}
                  className="inline-flex items-center gap-1.5 bg-[#2DD4BF] text-[#0B0D10] font-bold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Fire Test Lead Now</span>
                </button>
              </div>
            ) : (
              zoeLeads.map((item) => {
                const active = selectedLead?.id === item.id;
                const isBooked = item.status === "Booked Appointment";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedLeadId(item.id)}
                    className={`w-full p-4 text-left transition-colors cursor-pointer space-y-2 ${
                      active ? "bg-[#1A2027]" : "hover:bg-white/3"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-white/6 text-[10px] font-bold text-[#2DD4BF]">
                        {item.source}
                      </span>
                      <span className="font-mono text-[10px] text-emerald-300 font-bold">
                        ⚡ Rang in {item.responseTimeSec}s
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {item.company} · {item.phone}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          isBooked
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-sky-500/15 text-sky-300"
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="text-slate-400 font-mono">
                        ${item.costUsd.toFixed(2)} · {item.receivedAt}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* CENTER: CALL TRANSCRIPT, SUMMARY & APPOINTMENT SLOT */}
        <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          {selectedLead ? (
            <>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/8">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white">
                      {selectedLead.name}
                    </h2>
                    <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] font-mono text-[11px] font-bold">
                      Fit Score {selectedLead.qualificationScore}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedLead.phone} · {selectedLead.email}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    showToast("Playing dual-channel AI Zoe call recording...")
                  }
                  className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer shrink-0"
                >
                  <Play className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>{formatDuration(selectedLead.durationSec)}</span>
                </button>
              </div>

              {/* Booked Calendar Slot Banner */}
              {selectedLead.appointmentSlot && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="text-xs">
                      <p className="font-bold text-white">
                        {selectedLead.status}: {selectedLead.appointmentSlot}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        Calendar invite + SMS confirmation dispatched
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-300">
                    -${selectedLead.costUsd.toFixed(2)}
                  </span>
                </div>
              )}

              {/* Form Inquiry + AI Summary */}
              <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 space-y-2 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Original Inquiry Payload ({selectedLead.source})
                  </span>
                  <p className="text-slate-200 mt-0.5">
                    {selectedLead.inquiryNote}
                  </p>
                </div>
                <div className="pt-2 border-t border-white/6">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF] block">
                    AI Zoe Executive Summary
                  </span>
                  <p className="text-slate-300 mt-0.5 leading-relaxed">
                    {selectedLead.summary}
                  </p>
                </div>
              </div>

              {/* Live Turn-by-Turn Transcript */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Live Voice Transcript
                </span>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {selectedLead.transcript.map((turn, i) => {
                    const isZoe = turn.speaker === "Zoe AI";
                    return (
                      <div
                        key={i}
                        className={`rounded-xl p-3 text-xs leading-relaxed ${
                          isZoe
                            ? "bg-[#0E191B] border border-[#2DD4BF]/25 text-slate-100"
                            : "bg-[#0B0D10] border border-white/8 text-slate-300"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider block mb-0.5 ${
                            isZoe ? "text-[#2DD4BF]" : "text-slate-400"
                          }`}
                        >
                          {turn.speaker}
                        </span>
                        {turn.text}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="py-16 text-center text-xs text-slate-400">
              Select an inbound call on the left or click{" "}
              <strong className="text-white">Simulate Live Form Lead</strong>.
            </div>
          )}
        </div>

        {/* RIGHT: ZOE VOICE BRAIN & BOOKING RULES */}
        <div className="lg:col-span-3 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/8">
            <Sliders className="w-4 h-4 text-[#2DD4BF]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Zoe Qualification Rules
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Primary Objective
              </label>
              <select
                value={zoeConfig.primaryGoal}
                onChange={(e) =>
                  updateZoeConfig({
                    primaryGoal: e.target.value as ZoeConfig["primaryGoal"],
                  })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              >
                <option value="Qualify & Book Calendar">
                  Qualify & Book Calendar
                </option>
                <option value="Live Transfer to Rep">
                  Qualify & Live Transfer to Rep
                </option>
                <option value="Confirm Form & Set Callback">
                  Confirm Form & Set Callback
                </option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Voice Persona
              </label>
              <select
                value={zoeConfig.voiceStyle}
                onChange={(e) =>
                  updateZoeConfig({
                    voiceStyle: e.target.value as ZoeConfig["voiceStyle"],
                  })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              >
                <option value="Warm & Consultative">
                  Warm & Consultative
                </option>
                <option value="Fast & Direct">Fast & Direct Closer</option>
                <option value="Executive Concierge">
                  Executive Concierge
                </option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Max Speed-to-Lead Delay ({zoeConfig.maxRingDelaySec}s)
              </label>
              <input
                type="range"
                min={5}
                max={45}
                value={zoeConfig.maxRingDelaySec}
                onChange={(e) =>
                  updateZoeConfig({
                    maxRingDelaySec: Number(e.target.value),
                  })
                }
                className="w-full accent-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">
                Booking Calendar URL
              </label>
              <input
                type="text"
                value={activeNucleus.bookingLink}
                readOnly
                className="w-full bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2 text-[11px] text-slate-300 outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={zoeConfig.autoSmsOnMissed}
                onChange={(e) =>
                  updateZoeConfig({ autoSmsOnMissed: e.target.checked })
                }
                className="accent-[#2DD4BF] w-4 h-4 rounded"
              />
              <span>Auto-send SMS booking link if lead misses call</span>
            </label>

            <div className="pt-2 border-t border-white/8 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Active Offer Pitch (From Nucleus)
              </span>
              <p className="text-[11px] text-slate-300 bg-[#0B0D10] border border-white/8 rounded-xl p-3 leading-relaxed">
                {activeNucleus.coreOffer}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SIMULATE INBOUND LEAD MODAL */}
      {simModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSimulateSubmit}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Simulate Inbound Speed-to-Lead ({activeCell.name})
              </h3>
              <button
                type="button"
                onClick={() => setSimModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">
                  Inbound Trigger Source
                </label>
                <select
                  value={simSource}
                  onChange={(e) =>
                    setSimSource(e.target.value as ZoeLeadSource)
                  }
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                >
                  {LEAD_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Lead Name</label>
                <input
                  type="text"
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">
                    Company / Ad Form
                  </label>
                  <input
                    type="text"
                    value={simCompany}
                    onChange={(e) => setSimCompany(e.target.value)}
                    className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={simPhone}
                    onChange={(e) => setSimPhone(e.target.value)}
                    className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSimModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Dispatch AI Zoe (&lt;15s)</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}