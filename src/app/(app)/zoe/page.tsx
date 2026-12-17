"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Copy,
  Check,
  PhoneCall,
  Wallet,
  Webhook,
  Play,
  Sliders,
  FileText,
  RefreshCw,
  Loader2,
  ShieldCheck,
  CalendarCheck,
  MessageSquare,
  Volume2,
  Plus,
  Trash2,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";
import type { ZoeConfig, ZoeLeadSource } from "@/lib/types";

interface CloudZoeRecord {
  id: string;
  source: string;
  lead_name: string;
  phone: string;
  email: string;
  company: string;
  inquiry_summary: string;
  status: string;
  ring_seconds: number;
  duration_seconds: number;
  cost_usd: number;
  booked_slot: string | null;
  recording_url: string | null;
  transcript: string | null;
  created_at: string;
}

const TOPUP_AMOUNTS = [25, 50, 100, 250];
const SOURCE_OPTIONS = [
  "Facebook Lead Ad",
  "Website Form",
  "Landing Page",
  "Webhook",
] as const;

const VOICE_PERSONAS = [
  "Zoe · Warm Executive Closer",
  "Zoe · High-Energy Appointment Setter",
  "Zoe · Calm Concierge Intake",
];

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    val || ""
  );
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

export default function ZoeSpeedToLeadPage() {
  const {
    activeCell,
    activeNucleus,
    zoeLeads,
    zoeConfig,
    wallet,
    isCloudSynced,
    refreshCloudWorkspace,
    updateZoeConfig,
    simulateZoeInbound,
    topUpWallet,
    updateWalletSettings,
    showToast,
  } = useVoicel();

  // Safely read flexible ZoeConfig properties across schema versions
  const zoeRecord = zoeConfig as unknown as Record<string, unknown>;
  const smsFallbackOn =
    typeof zoeRecord.smsFallbackEnabled === "boolean"
      ? Boolean(zoeRecord.smsFallbackEnabled)
      : typeof zoeRecord.autoSmsFallback === "boolean"
        ? Boolean(zoeRecord.autoSmsFallback)
        : true;
  const activeVoicePersona = String(
    zoeRecord.voicePersona ||
      zoeRecord.voiceStyle ||
      VOICE_PERSONAS[0]
  );
  const activeRingSeconds = Number(
    zoeRecord.ringTargetSeconds ?? zoeRecord.targetSpeedSec ?? 12
  );
  const qualifyingQuestions: string[] = Array.isArray(
    zoeRecord.qualifyingQuestions
  )
    ? (zoeRecord.qualifyingQuestions as string[])
    : [
        "What timeline are you aiming for right now?",
        "Does morning or afternoon work better for a quick 15-minute walkthrough?",
      ];

  const patchZoeSettings = (patch: Record<string, unknown>) => {
    updateZoeConfig(patch as unknown as Partial<ZoeConfig>);
  };

  const [cloudLeads, setCloudLeads] = useState<CloudZoeRecord[]>([]);
  const [loadingCloudLeads, setLoadingCloudLeads] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [topupLoadingAmount, setTopupLoadingAmount] = useState<number | null>(
    null
  );
  const [isDispatchingLive, setIsDispatchingLive] = useState(false);
  const [newQuestionDraft, setNewQuestionDraft] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "booked" | "live" | "missed"
  >("all");

  // Inbound test / live webhook trigger form
  const [simName, setSimName] = useState("Jordan Hayes");
  const [simCompany, setSimCompany] = useState("Desert Sun HVAC");
  const [simPhone, setSimPhone] = useState("(702) 644-8821");
  const [simSource, setSimSource] = useState<string>("Facebook Lead Ad");
  const [simNote, setSimNote] = useState(
    "Needs 2 AC replacements + quote before next week"
  );

  const isUuidCell = isUuid(activeCell.id);

  const webhookUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://voicel.xyz";
    return `${origin}/api/webhooks/inbound/${activeCell.id}`;
  }, [activeCell.id]);

  const loadCloudZoeLeads = useCallback(async () => {
    if (!isUuidCell) return;
    const sb = getBrowserSupabase();
    if (!sb) return;
    const { data: sessionData } = await sb.auth.getSession();
    if (!sessionData?.session?.access_token) return;

    setLoadingCloudLeads(true);
    try {
      const { data, error } = await sb
        .from("cell_zoe_leads")
        .select("*")
        .eq("workspace_id", activeCell.id)
        .order("created_at", { ascending: false })
        .limit(60);

      if (!error && Array.isArray(data)) {
        setCloudLeads(data as CloudZoeRecord[]);
      }
    } finally {
      setLoadingCloudLeads(false);
    }
  }, [activeCell.id, isUuidCell]);

  // Initial fetch + Stripe wallet top-up return check
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      void loadCloudZoeLeads();

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (params.get("wallet_topup") === "success") {
          const amt = params.get("amount") || "";
          showToast(
            amt
              ? `Stripe Wallet Top-Up (+$${amt}) confirmed!`
              : "Stripe Wallet Top-Up confirmed!"
          );
          void refreshCloudWorkspace();
          window.history.replaceState({}, "", "/zoe");
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadCloudZoeLeads, refreshCloudWorkspace, showToast]);

  // Auto-poll every 8s while any cloud lead is actively ringing/in-call ("Dialing Live")
  const hasLiveDialing = useMemo(
    () =>
      cloudLeads.some((r) =>
        (r.status || "").toLowerCase().includes("dialing")
      ),
    [cloudLeads]
  );

  useEffect(() => {
    if (!hasLiveDialing || !isUuidCell) return;
    const timer = setInterval(() => {
      void loadCloudZoeLeads();
      void refreshCloudWorkspace();
    }, 8000);
    return () => clearInterval(timer);
  }, [hasLiveDialing, isUuidCell, loadCloudZoeLeads, refreshCloudWorkspace]);

  // Merge cloud Supabase rows + local sandbox rows cleanly
  const unifiedFeed = useMemo(() => {
    const fromCloud = cloudLeads.map((row) => ({
      id: row.id,
      isCloud: true,
      name: row.lead_name,
      company: row.company || "Inbound Lead",
      phone: row.phone,
      email: row.email || "",
      source: row.source || "Webhook",
      inquiryNote: row.inquiry_summary || "",
      receivedAt: row.created_at
        ? new Date(row.created_at).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          })
        : "Just now",
      responseTimeSec: row.ring_seconds || 11,
      status: row.status,
      durationSec: row.duration_seconds || 0,
      appointmentSlot: row.booked_slot || undefined,
      recordingUrl: row.recording_url || undefined,
      transcriptText: row.transcript || "",
      transcriptLines: [] as Array<{ speaker: "Zoe AI" | "Lead"; text: string }>,
      costUsd: Number(row.cost_usd || 0),
    }));

    const seen = new Set(fromCloud.map((item) => item.id));
    const fromLocal = zoeLeads
      .filter((z) => !seen.has(z.id))
      .map((z) => ({
        id: z.id,
        isCloud: false,
        name: z.name,
        company: z.company,
        phone: z.phone,
        email: z.email,
        source: String(z.source),
        inquiryNote: z.inquiryNote,
        receivedAt: z.receivedAt,
        responseTimeSec: z.responseTimeSec,
        status: z.status,
        durationSec: z.durationSec,
        appointmentSlot: z.appointmentSlot,
        recordingUrl: undefined,
        transcriptText: z.summary,
        transcriptLines: z.transcript || [],
        costUsd: z.costUsd,
      }));

    return [...fromCloud, ...fromLocal];
  }, [cloudLeads, zoeLeads]);

  const filteredFeed = useMemo(() => {
    if (statusFilter === "all") return unifiedFeed;
    return unifiedFeed.filter((item) => {
      const st = item.status.toLowerCase();
      if (statusFilter === "booked") return st.includes("book");
      if (statusFilter === "live")
        return st.includes("dialing") || st.includes("queued");
      if (statusFilter === "missed")
        return (
          st.includes("voicemail") ||
          st.includes("unanswered") ||
          st.includes("sms")
        );
      return true;
    });
  }, [unifiedFeed, statusFilter]);

  const activeDetailItem = useMemo(() => {
    if (filteredFeed.length === 0) return unifiedFeed[0] || null;
    if (selectedLeadId) {
      return (
        filteredFeed.find((item) => item.id === selectedLeadId) ||
        unifiedFeed.find((item) => item.id === selectedLeadId) ||
        filteredFeed[0]
      );
    }
    return filteredFeed[0];
  }, [filteredFeed, unifiedFeed, selectedLeadId]);

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 1800);
      showToast("Copied Cell Inbound Webhook URL");
    } catch {
      showToast("Clipboard copy blocked by browser");
    }
  };

  const handleCopySampleJson = async () => {
    const sample = JSON.stringify(
      {
        name: simName,
        phone: simPhone,
        company: simCompany,
        source: simSource,
        inquiry: simNote,
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(sample);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
      showToast("Copied sample JSON webhook payload");
    } catch {
      showToast("Clipboard copy blocked by browser");
    }
  };

  const handleStripeTopUp = async (amountUsd: number) => {
    setTopupLoadingAmount(amountUsd);
    try {
      const sb = getBrowserSupabase();
      const sessionData = sb ? await sb.auth.getSession() : null;
      const token = sessionData?.data?.session?.access_token;

      if (token && isUuidCell) {
        const res = await fetch("/api/stripe/wallet-topup", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amountUsd,
            workspaceId: activeCell.id,
            enableAutoRecharge: wallet.autoRechargeEnabled,
            returnPath: "/zoe",
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) {
          window.location.href = String(data.url);
          return;
        }
      }

      // Fallback when running locally or before STRIPE_SECRET_KEY is configured
      topUpWallet(amountUsd);
    } finally {
      setTopupLoadingAmount(null);
    }
  };

  const handleSandboxSimulate = () => {
    const safeSource = (
      simSource === "Webhook" ? "Website Form" : simSource
    ) as ZoeLeadSource;
    const created = simulateZoeInbound({
      name: simName,
      company: simCompany,
      phone: simPhone,
      source: safeSource,
      inquiryNote: simNote,
    });
    setSelectedLeadId(created.id);
  };

  // Fires REAL inbound webhook (/api/webhooks/inbound/[workspaceId]) when signed into a Cloud Cell
  const handleDispatchLiveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isUuidCell || !isCloudSynced) {
      handleSandboxSimulate();
      return;
    }

    setIsDispatchingLive(true);
    try {
      const res = await fetch(
        `/api/webhooks/inbound/${encodeURIComponent(activeCell.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: simName,
            company: simCompany,
            phone: simPhone,
            source: simSource,
            inquiry: simNote,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showToast(
          data.error || "Webhook test failed — running sandbox preview"
        );
        handleSandboxSimulate();
        return;
      }

      await loadCloudZoeLeads();
      await refreshCloudWorkspace();
      if (data.zoeLeadId) {
        setSelectedLeadId(String(data.zoeLeadId));
      }

      showToast(
        data.mode === "vapi_live"
          ? `AI Zoe is dialing ${simName} LIVE via Vapi (<15s)!`
          : `Saved ${simName} to Cloud Zoe Queue (add VAPI_API_KEY to place live phone call)`
      );
    } finally {
      setIsDispatchingLive(false);
    }
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newQuestionDraft.trim();
    if (!clean) return;
    patchZoeSettings({
      qualifyingQuestions: [...qualifyingQuestions, clean],
    });
    setNewQuestionDraft("");
  };

  const handleRemoveQuestion = (idxToRemove: number) => {
    patchZoeSettings({
      qualifyingQuestions: qualifyingQuestions.filter(
        (_, i) => i !== idxToRemove
      ),
    });
  };

  const bookedCount = unifiedFeed.filter((i) =>
    i.status.toLowerCase().includes("book")
  ).length;
  const avgSpeedSec =
    unifiedFeed.length > 0
      ? Math.round(
          unifiedFeed.reduce((sum, i) => sum + (i.responseTimeSec || 11), 0) /
            unifiedFeed.length
        )
      : 11;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* =========================================================
          TOP HEADER + SUB-15S RECEPTOR URL + STRIPE USAGE WALLET
          ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 Cols: AI Zoe Status, Active Offer Nucleus & Webhook Receptor */}
        <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-mono text-[10px] font-bold uppercase tracking-wider">
                  <Bot className="w-3.5 h-3.5" />
                  AI Zoe Speed-to-Lead (&lt;15s)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/6 border border-white/10 font-mono text-[10px] text-slate-300">
                  Cell: {activeCell.name}
                </span>
                {hasLiveDialing && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold animate-pulse">
                    <PhoneCall className="w-3 h-3" />
                    Live Call in Progress
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  updateZoeConfig({ enabled: !zoeConfig.enabled })
                }
                className={`px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase border transition-colors cursor-pointer ${
                  zoeConfig.enabled
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : "bg-amber-500/15 border-amber-500/40 text-amber-300"
                }`}
              >
                {zoeConfig.enabled ? "Zoe Active · 24/7" : "Zoe Paused"}
              </button>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Dials inbound form &amp; ad inquiries in under 15 seconds and
              books your calendar
            </h1>

            <p className="text-xs text-slate-400 leading-relaxed">
              Powered dynamically by{" "}
              <Link
                href="/nucleus"
                className="text-[#2DD4BF] hover:underline font-semibold"
              >
                {activeNucleus.businessName}&apos;s Offer Nucleus
              </Link>{" "}
              ({activeNucleus.coreOffer}) · Booking link:{" "}
              <span className="font-mono text-slate-200">
                {activeNucleus.bookingLink}
              </span>
            </p>
          </div>

          {/* Per-Cell Webhook Receptor Box */}
          <div className="bg-[#0B0D10] border border-white/10 rounded-xl p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 text-[#2DD4BF] font-bold">
                <Webhook className="w-3.5 h-3.5" />
                Per-Cell Inbound Webhook (FB Lead Ads / Webflow / Zapier / Make)
              </span>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopySampleJson}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  {copiedCurl ? (
                    <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCurl ? "JSON Copied" : "Sample JSON"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyWebhook}
                  className="inline-flex items-center gap-1 text-[#2DD4BF] hover:underline font-bold cursor-pointer"
                >
                  {copiedWebhook ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedWebhook ? "Copied!" : "Copy URL"}</span>
                </button>
              </div>
            </div>

            <div className="font-mono text-xs text-slate-200 bg-[#11151A] border border-white/8 rounded-lg px-3 py-2 truncate">
              {webhookUrl}
            </div>
          </div>

          {/* Telemetry KPI Strip */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3">
              <div className="font-mono text-[10px] uppercase text-slate-400">
                Avg Ring Speed
              </div>
              <div className="text-lg font-bold text-[#2DD4BF] mt-0.5 tabular-nums">
                {avgSpeedSec}s
              </div>
            </div>
            <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3">
              <div className="font-mono text-[10px] uppercase text-slate-400">
                Calendar Bookings
              </div>
              <div className="text-lg font-bold text-white mt-0.5 tabular-nums">
                {bookedCount}
              </div>
            </div>
            <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3">
              <div className="font-mono text-[10px] uppercase text-slate-400">
                Raw Voice Rate
              </div>
              <div className="text-lg font-bold text-white mt-0.5 tabular-nums">
                ${wallet.zoeRatePerMinUsd.toFixed(2)}/min
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Minutes & Rented Cells Usage Wallet + Stripe Checkout */}
        <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Wallet className="w-3.5 h-3.5" />
                Minutes &amp; Rented Cells Wallet
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {wallet.minutesUsedThisMonth} mins this month
              </span>
            </div>

            <div className="flex items-baseline justify-between bg-[#0B0D10] border border-white/10 rounded-xl px-4 py-3.5">
              <div>
                <div className="font-mono text-[10px] uppercase text-slate-400">
                  Available Credit
                </div>
                <div className="text-3xl font-bold text-white tabular-nums mt-0.5">
                  ${wallet.balanceUsd.toFixed(2)}
                </div>
              </div>
              <div className="text-right font-mono text-[11px] text-slate-400 space-y-0.5">
                <div>
                  Est. Zoe Mins:{" "}
                  <strong className="text-[#2DD4BF]">
                    {Math.floor(
                      wallet.balanceUsd /
                        Math.max(wallet.zoeRatePerMinUsd, 0.01)
                    )}
                  </strong>
                </div>
                <div>Rented Lines: {wallet.rentedCellsCount}</div>
              </div>
            </div>

            {/* Stripe Top-Up Preset Buttons */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-400">
                <span>Instant Wallet Top-Up (Stripe)</span>
                <span className="text-[#2DD4BF]">
                  Included in Plan · $0 Markup Fee
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {TOPUP_AMOUNTS.map((amt) => {
                  const busy = topupLoadingAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      disabled={topupLoadingAmount !== null}
                      onClick={() => void handleStripeTopUp(amt)}
                      className="rounded-xl py-2.5 px-2 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 text-[#0B0D10] font-extrabold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <span>+${amt}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Off-Session Auto-Recharge Guard */}
            <label className="flex items-center justify-between bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                <span>
                  Auto-recharge +${wallet.autoRechargeAmountUsd} when balance
                  dips below ${wallet.autoRechargeThresholdUsd}
                </span>
              </span>
              <input
                type="checkbox"
                checked={wallet.autoRechargeEnabled}
                onChange={(e) =>
                  updateWalletSettings({
                    autoRechargeEnabled: e.target.checked,
                  })
                }
                className="accent-[#2DD4BF] w-4 h-4"
              />
            </label>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <span>
              {isCloudSynced
                ? "Cloud Wallet Synced (Supabase RLS)"
                : "Sandbox Wallet Preview"}
            </span>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1 text-[#2DD4BF] hover:underline font-semibold"
            >
              <span>Plans ($697 / $997 / $1,997)</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* =========================================================
          MAIN WORKBENCH: LEFT INBOUND DISPATCH & QUEUE | RIGHT CALL REPORT & BRAIN
          ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 Cols: Live Webhook Trigger + Segmented Inbound Queue */}
        <div className="lg:col-span-6 space-y-5">
          {/* Live Webhook / Sandbox Simulator Form */}
          <form
            onSubmit={handleDispatchLiveWebhook}
            className="bg-[#11151A] border border-white/8 rounded-2xl p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] inline-flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5" />
                Trigger Sub-15s Inbound Lead
              </span>

              <button
                type="button"
                onClick={() => void loadCloudZoeLeads()}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-white cursor-pointer"
              >
                {loadingCloudLeads ? (
                  <Loader2 className="w-3 h-3 animate-spin text-[#2DD4BF]" />
                ) : (
                  <RefreshCw className="w-3 h-3" />
                )}
                <span>Refresh Queue</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                placeholder="Lead Full Name"
                className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
              <input
                type="tel"
                value={simPhone}
                onChange={(e) => setSimPhone(e.target.value)}
                placeholder="(702) 555-0199"
                className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
              <input
                type="text"
                value={simCompany}
                onChange={(e) => setSimCompany(e.target.value)}
                placeholder="Company / Property"
                className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
              <select
                value={simSource}
                onChange={(e) => setSimSource(e.target.value)}
                className="bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              >
                {SOURCE_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    Source: {s}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={simNote}
              onChange={(e) => setSimNote(e.target.value)}
              placeholder="Form inquiry details (injected straight into Zoe's opening context)..."
              className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleSandboxSimulate}
                className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-slate-200 font-semibold text-xs px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Simulate Transcript Preview</span>
              </button>

              <button
                type="submit"
                disabled={isDispatchingLive}
                className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer"
              >
                {isDispatchingLive ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PhoneCall className="w-3.5 h-3.5" />
                )}
                <span>
                  {isCloudSynced && isUuidCell
                    ? "Fire Live Webhook & Vapi Call"
                    : "Fire AI Zoe Speed-to-Lead"}
                </span>
              </button>
            </div>
          </form>

          {/* Inbound Queue Card with Status Filter Pills */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-white">
                Inbound Speed-to-Lead Queue ({filteredFeed.length})
              </span>

              <div className="flex items-center gap-1">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "booked", label: "Booked" },
                    { id: "live", label: "Live / Queued" },
                    { id: "missed", label: "SMS Fallback" },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                      statusFilter === pill.id
                        ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35"
                        : "bg-[#0B0D10] text-slate-400 hover:text-white border border-white/6"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredFeed.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No inbound leads in this filter yet. Trigger a test lead above
                or point your form / Facebook Lead Ad webhook to this Cell.
              </div>
            ) : (
              <div className="space-y-2 max-h-105 overflow-y-auto pr-1">
                {filteredFeed.map((item) => {
                  const selected = activeDetailItem?.id === item.id;
                  const lowerStatus = item.status.toLowerCase();
                  const isBooked = lowerStatus.includes("book");
                  const isDialing = lowerStatus.includes("dialing");

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedLeadId(item.id)}
                      className={`w-full text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#2DD4BF]/12 border-[#2DD4BF]/50"
                          : "bg-[#0B0D10] border-white/8 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-white truncate">
                            {item.name}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/6 font-mono text-[10px] text-slate-300 shrink-0">
                            {item.source}
                          </span>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold shrink-0 ${
                            isBooked
                              ? "bg-[#2DD4BF]/20 text-[#2DD4BF]"
                              : isDialing
                                ? "bg-amber-500/20 text-amber-300 animate-pulse"
                                : "bg-white/8 text-slate-300"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                        <span className="truncate">
                          {item.company} ·{" "}
                          <span className="font-mono text-slate-300">
                            {item.phone}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-[#2DD4BF] shrink-0 ml-2">
                          {item.responseTimeSec}s ring · $
                          {item.costUsd.toFixed(2)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 6 Cols: Call Transcript & Audio Player + Qualifying Brain Editor */}
        <div className="lg:col-span-6 space-y-5">
          {activeDetailItem && (
            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/8">
                <div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#2DD4BF]" />
                    <h2 className="text-base font-bold text-white">
                      {activeDetailItem.name} — AI Zoe Call Report
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {activeDetailItem.source} · {activeDetailItem.phone} ·
                    Duration: {formatDuration(activeDetailItem.durationSec)} ·
                    Wallet Usage: ${activeDetailItem.costUsd.toFixed(2)}
                  </p>
                </div>

                {activeDetailItem.appointmentSlot && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-mono text-[10px] font-bold">
                    <CalendarCheck className="w-3.5 h-3.5" />
                    {activeDetailItem.appointmentSlot}
                  </span>
                )}
              </div>

              {activeDetailItem.inquiryNote && (
                <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3 text-xs text-slate-300">
                  <span className="font-mono text-[10px] uppercase text-slate-400 block mb-1">
                    Inbound Form Payload
                  </span>
                  {activeDetailItem.inquiryNote}
                </div>
              )}

              {/* Embedded MP3 Audio Player when Vapi Recording URL is available */}
              {activeDetailItem.recordingUrl && (
                <div className="bg-[#0B0D10] border border-[#2DD4BF]/30 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#2DD4BF]">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <Volume2 className="w-3.5 h-3.5" />
                      Vapi Dual-Channel Call Recording
                    </span>
                    <a
                      href={activeDetailItem.recordingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Open MP3 ↗
                    </a>
                  </div>
                  <audio
                    controls
                    src={activeDetailItem.recordingUrl}
                    className="w-full h-8"
                  />
                </div>
              )}

              {/* Turn-by-Turn Transcript or Vapi Summary */}
              {activeDetailItem.transcriptLines.length > 0 ? (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {activeDetailItem.transcriptLines.map((line, i) => (
                    <div
                      key={i}
                      className={`rounded-xl p-3 text-xs leading-relaxed ${
                        line.speaker === "Zoe AI"
                          ? "bg-[#2DD4BF]/10 border border-[#2DD4BF]/25 text-slate-100"
                          : "bg-[#0B0D10] border border-white/8 text-slate-300"
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-[#2DD4BF] block mb-0.5">
                        {line.speaker}
                      </span>
                      {line.text}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 text-xs text-slate-300 whitespace-pre-line leading-relaxed max-h-64 overflow-y-auto">
                  {activeDetailItem.transcriptText ||
                    "Live call dispatched — turn-by-turn transcript, outcome & MP3 recording will populate here automatically as soon as the call finishes."}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-400">
                <span>
                  {activeDetailItem.isCloud
                    ? "Stored in Supabase cell_zoe_leads"
                    : "Local Sandbox Simulation"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  Missed-Call SMS Fallback: {smsFallbackOn ? "Active" : "Paused"}
                </span>
              </div>
            </div>
          )}

          {/* Zoe Voice Persona, Ring Speed & Qualifying Questions Brain */}
          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Sliders className="w-3.5 h-3.5" />
                Zoe Voice Persona &amp; Qualifying Script
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                Synced per Cell
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Voice Persona
                </label>
                <select
                  value={activeVoicePersona}
                  onChange={(e) =>
                    patchZoeSettings({ voicePersona: e.target.value })
                  }
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                >
                  {VOICE_PERSONAS.map((vp) => (
                    <option key={vp} value={vp}>
                      {vp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Speed-to-Lead Ring Target
                </label>
                <select
                  value={String(activeRingSeconds)}
                  onChange={(e) =>
                    patchZoeSettings({
                      ringTargetSeconds: Number(e.target.value),
                    })
                  }
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                >
                  <option value="8">Instant (&lt;8 seconds)</option>
                  <option value="12">Natural Human (&lt;12 seconds)</option>
                  <option value="15">Standard (&lt;15 seconds)</option>
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer">
              <span>
                Auto-text calendar link via Twilio if inbound lead goes to
                voicemail
              </span>
              <input
                type="checkbox"
                checked={smsFallbackOn}
                onChange={(e) =>
                  patchZoeSettings({ smsFallbackEnabled: e.target.checked })
                }
                className="accent-[#2DD4BF] w-4 h-4"
              />
            </label>

            {/* Qualifying Questions List */}
            <div className="space-y-2">
              <div className="font-mono text-[10px] uppercase text-slate-400">
                Qualifying Questions Injected Into Vapi Prompt
              </div>

              <div className="space-y-1.5">
                {qualifyingQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2 text-xs text-slate-200"
                  >
                    <span className="truncate">
                      <strong className="text-[#2DD4BF] font-mono mr-1.5">
                        Q{idx + 1}.
                      </strong>
                      {q}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="text-slate-500 hover:text-rose-400 shrink-0 cursor-pointer"
                      title="Remove question"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddQuestion} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newQuestionDraft}
                  onChange={(e) => setNewQuestionDraft(e.target.value)}
                  placeholder="Add a custom qualifying question for this Cell..."
                  className="flex-1 bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                />
                <button
                  type="submit"
                  disabled={!newQuestionDraft.trim()}
                  className="inline-flex items-center gap-1 bg-[#1A2027] hover:bg-[#232B35] disabled:opacity-40 border border-white/10 text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>Add</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}