"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Phone,
  Plus,
  Search,
  Trash2,
  ShieldCheck,
  Wallet,
  RefreshCw,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Sliders,
  User,
  ExternalLink,
  RotateCcw,
  CreditCard,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";
import TelegramAlertsCard from "@/components/TelegramAlertsCard";
import type { BlitzChannel, WorkspaceGoals } from "@/lib/types";

type SettingsTab = "overview" | "diagnostics" | "telegram";

interface AvailableTwilioNumber {
  phoneNumber: string;
  friendlyName: string;
  locality: string;
  region: string;
  areaCode: string;
  monthlyRentUsd: number;
}

interface EndpointDiag {
  label: string;
  path: string;
  ok: boolean;
  detail: string;
}

const TOPUP_PRESETS = [25, 50, 100, 250];

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const {
    activeCell,
    poolNumbers,
    socialGuards,
    wallet,
    goals,
    isCloudSynced,
    userEmail,
    refreshCloudWorkspace,
    updatePoolNumber,
    provisionNumbers,
    resetDailyPoolCounts,
    updateSocialGuardCap,
    resetSocialGuardCounts,
    topUpWallet,
    updateWalletSettings,
    updateGoals,
    showToast,
  } = useVoicel();

  // Safely read existing WorkspaceGoals fields (dailyDialsGoal, dailyConnectsGoal, dailyMeetingsGoal)
  const goalsRecord = goals as unknown as Record<string, unknown>;

  const [repNameDraft, setRepNameDraft] = useState<string>(
    goals.repName || "arnold lemuz"
  );
  const [dailyDialsGoalDraft, setDailyDialsGoalDraft] = useState<number>(
    Number(goalsRecord.dailyDialsGoal ?? 80)
  );
  const [dailyConnectsGoalDraft, setDailyConnectsGoalDraft] = useState<number>(
    Number(goalsRecord.dailyConnectsGoal ?? 15)
  );
  const [dailyMeetingsGoalDraft, setDailyMeetingsGoalDraft] = useState<number>(
    Number(goals.dailyMeetingsGoal ?? 4)
  );

  // Live Twilio Area-Code Search & Rental state
  const [searchAreaCode, setSearchAreaCode] = useState("702");
  const [searchGroupLabel, setSearchGroupLabel] = useState(
    "Local Presence Pool"
  );
  const [searchDailyCap, setSearchDailyCap] = useState(40);
  const [availableNumbers, setAvailableNumbers] = useState<
    AvailableTwilioNumber[]
  >([]);
  const [searchMode, setSearchMode] = useState<"twilio" | "simulated" | null>(
    null
  );
  const [isSearchingNumbers, setIsSearchingNumbers] = useState(false);
  const [rentingPhone, setRentingPhone] = useState<string | null>(null);
  const [releasingId, setReleasingId] = useState<string | null>(null);

  // Stripe Wallet Top-Up & Billing Portal state
  const [topupBusyAmt, setTopupBusyAmt] = useState<number | null>(null);
  const [openingPortal, setOpeningPortal] = useState(false);

  // Full-stack API diagnostic pings
  const [isPinging, setIsPinging] = useState(false);
  const [diagnostics, setDiagnostics] = useState<EndpointDiag[]>([]);
  const [tab, setTab] = useState<SettingsTab>(() => {
    if (typeof window === "undefined") return "overview";
    const requestedTab = new URLSearchParams(window.location.search).get("tab");
    return requestedTab === "diagnostics" || requestedTab === "telegram"
      ? requestedTab
      : "overview";
  });

  const isUuidCell = isUuid(activeCell.id);

  // Handle Stripe return query params (?wallet_topup=success)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      if (params.get("wallet_topup") === "success") {
        const amt = params.get("amount") || "";
        showToast(
          amt
            ? `Stripe Wallet Top-Up (+$${amt}) credited!`
            : "Stripe Wallet Top-Up credited!"
        );
        void refreshCloudWorkspace();
        window.history.replaceState({}, "", "/settings");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [refreshCloudWorkspace, showToast]);

  const handleSettingsTab = (nextTab: SettingsTab) => {
    setTab(nextTab);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (nextTab === "overview") {
      url.searchParams.delete("tab");
    } else {
      url.searchParams.set("tab", nextTab);
    }
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  };

  const handleSaveRepGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const patch: Record<string, unknown> = {
      repName: repNameDraft.trim() || "arnold lemuz",
      dailyMeetingsGoal: Math.max(1, Number(dailyMeetingsGoalDraft || 4)),
    };
    if ("dailyDialsGoal" in goalsRecord) {
      patch.dailyDialsGoal = Math.max(1, Number(dailyDialsGoalDraft || 80));
    }
    if ("dailyConnectsGoal" in goalsRecord) {
      patch.dailyConnectsGoal = Math.max(
        1,
        Number(dailyConnectsGoalDraft || 15)
      );
    }
    updateGoals(patch as Partial<WorkspaceGoals>);
  };

  // Search available Twilio local numbers by 3-digit area code
  const handleSearchTwilioNumbers = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanArea = searchAreaCode.replace(/\D/g, "").slice(0, 3) || "702";
    setSearchAreaCode(cleanArea);
    setIsSearchingNumbers(true);

    try {
      const res = await fetch(
        `/api/twilio/numbers?areaCode=${encodeURIComponent(cleanArea)}&limit=6`
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.numbers)) {
        setAvailableNumbers(data.numbers as AvailableTwilioNumber[]);
        setSearchMode(data.mode === "twilio" ? "twilio" : "simulated");
      } else {
        showToast(data.error || "Unable to search local numbers");
      }
    } catch {
      showToast("Network error searching numbers");
    } finally {
      setIsSearchingNumbers(false);
    }
  };

  // Rent a specific number via POST /api/twilio/numbers (or sandbox fallback)
  const handleRentNumber = async (item: AvailableTwilioNumber) => {
    setRentingPhone(item.phoneNumber);
    try {
      const sb = getBrowserSupabase();
      const sessionData = sb ? await sb.auth.getSession() : null;
      const token = sessionData?.data?.session?.access_token;

      if (token && isUuidCell) {
        const res = await fetch("/api/twilio/numbers", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            workspaceId: activeCell.id,
            phoneNumber: item.phoneNumber,
            areaCode: item.areaCode,
            friendlyLabel: searchGroupLabel,
            dailyCap: searchDailyCap,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(data.error || "Line rental failed");
          return;
        }

        provisionNumbers({
          count: 1,
          country: "US",
          areaCodes: [item.areaCode],
          group: searchGroupLabel,
          dailyCap: searchDailyCap,
        });
        await refreshCloudWorkspace();
        setAvailableNumbers((prev) =>
          prev.filter((n) => n.phoneNumber !== item.phoneNumber)
        );
        showToast(
          data.mode === "twilio"
            ? `Purchased real Twilio line ${item.friendlyName} into ${activeCell.name}`
            : `Provisioned ${item.friendlyName} into ${activeCell.name}`
        );
        return;
      }

      // Local sandbox provisioning fallback
      provisionNumbers({
        count: 1,
        country: "US",
        areaCodes: [item.areaCode],
        group: searchGroupLabel,
        dailyCap: searchDailyCap,
      });
      setAvailableNumbers((prev) =>
        prev.filter((n) => n.phoneNumber !== item.phoneNumber)
      );
    } finally {
      setRentingPhone(null);
    }
  };

  const handleReleaseLine = async (lineId: string) => {
    setReleasingId(lineId);
    try {
      if (isUuid(lineId)) {
        const sb = getBrowserSupabase();
        const sessionData = sb ? await sb.auth.getSession() : null;
        const token = sessionData?.data?.session?.access_token;
        if (token) {
          await fetch(
            `/api/twilio/numbers?id=${encodeURIComponent(lineId)}`,
            {
              method: "DELETE",
              headers: { Authorization: `Bearer ${token}` },
            }
          );
        }
      }
      updatePoolNumber(lineId, { inPool: false });
      showToast("Removed line from active rotation pool");
    } finally {
      setReleasingId(null);
    }
  };

  // Stripe Usage Wallet Top-Up
  const handleStripeTopUp = async (amountUsd: number) => {
    setTopupBusyAmt(amountUsd);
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
            returnPath: "/settings",
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) {
          window.location.href = String(data.url);
          return;
        }
      }

      topUpWallet(amountUsd);
    } finally {
      setTopupBusyAmt(null);
    }
  };

  // Open Hosted Stripe Customer Billing Portal (Manage Subscription, Payment Methods & PDF Invoices)
  const handleOpenStripePortal = async () => {
    setOpeningPortal(true);
    try {
      const sb = getBrowserSupabase();
      const sessionData = sb ? await sb.auth.getSession() : null;
      const token = sessionData?.data?.session?.access_token;

      if (!token) {
        showToast("Sign in or select a plan on Pricing to manage Stripe billing");
        router.push("/pricing");
        return;
      }

      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workspaceId: activeCell.id,
          returnPath: "/settings",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.href = String(data.url);
        return;
      }

      showToast(
        data.error ||
          "Complete your first plan checkout or wallet top-up to activate your Stripe Billing Portal"
      );
      if (res.status === 404) {
        router.push("/pricing");
      }
    } catch {
      showToast("Unable to connect to Stripe Billing Portal right now");
    } finally {
      setOpeningPortal(false);
    }
  };

  // 1-Click Full Stack Health Diagnostics
  const handleRunSystemDiagnostics = async () => {
    setIsPinging(true);
    const checks: Array<{ label: string; path: string }> = [
      { label: "Twilio WebRTC Softphone Token", path: "/api/twilio/token" },
      {
        label: "Twilio Voice TwiML & Answer-Only Record",
        path: "/api/twilio/voice",
      },
      {
        label: "Twilio Inbound SMS & STOP Guard",
        path: "/api/webhooks/twilio/sms",
      },
      {
        label: "AI Zoe <15s Inbound Receptor",
        path: `/api/webhooks/inbound/${encodeURIComponent(activeCell.id)}`,
      },
      { label: "Vapi Voice AI End-of-Call Webhook", path: "/api/webhooks/vapi" },
      { label: "Stripe Checkout & Wallet Webhook", path: "/api/webhooks/stripe" },
      { label: "Daily Video Consult Room API", path: "/api/video/room" },
    ];

    const results: EndpointDiag[] = [];
    for (const c of checks) {
      try {
        const res = await fetch(c.path, { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        const configuredFlag =
          json.configured === false ||
          json.ready === false ||
          json.vapiConfigured === false;
        results.push({
          label: c.label,
          path: c.path,
          ok: res.ok,
          detail: !res.ok
            ? `HTTP ${res.status}`
            : configuredFlag
              ? "Route Online (Env keys optional/sandbox)"
              : "Live & Ready (200 OK)",
        });
      } catch {
        results.push({
          label: c.label,
          path: c.path,
          ok: false,
          detail: "Unreachable",
        });
      }
    }

    setDiagnostics(results);
    setIsPinging(false);
    showToast("Completed 6-engine system diagnostics");
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* =========================================================
          TOP HEADER: ACTIVE CELL + CLOUD AUTH STATUS + STRIPE PORTAL
          ========================================================= */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-mono text-[10px] font-bold uppercase tracking-wider">
              <Sliders className="w-3 h-3" />
              Living Cell Settings &amp; Billing
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                isCloudSynced
                  ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                  : "bg-white/6 border-white/10 text-slate-300"
              }`}
            >
              {isCloudSynced
                ? `Cloud Synced · ${userEmail || "Authenticated"}`
                : "Local Sandbox Mode"}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {activeCell.name} — Rented Lines, Membrane Caps &amp; Stripe Billing
          </h1>
          <p className="text-xs text-slate-400">
            Rent real local area-code Twilio numbers ($4.50/mo), manage your
            Stripe subscription &amp; invoices, and fund your Usage Wallet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refreshCloudWorkspace()}
            className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Sync Cloud Cell</span>
          </button>

          <button
            type="button"
            disabled={openingPortal}
            onClick={() => void handleOpenStripePortal()}
            className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-[#2DD4BF]/40 text-[#2DD4BF] font-bold text-xs px-3.5 py-2 rounded-xl cursor-pointer disabled:opacity-50"
          >
            {openingPortal ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CreditCard className="w-3.5 h-3.5" />
            )}
            <span>Manage Stripe Billing</span>
          </button>

          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl"
          >
            <span>Plans ($697 / $997 / $1,997)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar rounded-2xl border border-white/8 bg-[#11151A] p-1.5">
        {(
          [
            { id: "overview", label: "All Settings" },
            { id: "diagnostics", label: "API & Carrier Setup" },
            { id: "telegram", label: "Telegram Mobile Alerts" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSettingsTab(item.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === item.id
                ? "bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF]"
                : "border border-transparent text-slate-400 hover:text-white"
            }`}
          >
            {item.id === "telegram" && <BellRing className="w-3.5 h-3.5" />}
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
      {/* =========================================================
          ROW 1: TWILIO RENTED LOCAL CELL PROVISIONER (7 COLS) + WALLET & BILLING PORTAL (5 COLS)
          ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Search & Rent Local Area-Code Numbers + Active Pool */}
        <div className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" />
                Twilio Local-Presence Cell Pool
              </span>
              <h2 className="text-base font-bold text-white mt-0.5">
                Search &amp; Rent Real Area-Code Lines ($4.50/mo)
              </h2>
            </div>

            <button
              type="button"
              onClick={resetDailyPoolCounts}
              className="inline-flex items-center gap-1 text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Reset Today&apos;s Dials</span>
            </button>
          </div>

          {/* Search Area Code Form */}
          <form
            onSubmit={handleSearchTwilioNumbers}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-[#0B0D10] border border-white/10 rounded-xl p-3.5"
          >
            <div className="sm:col-span-3">
              <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                Area Code
              </label>
              <input
                type="text"
                maxLength={3}
                value={searchAreaCode}
                onChange={(e) => setSearchAreaCode(e.target.value)}
                placeholder="702"
                className="w-full bg-[#11151A] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono font-bold text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                Pool Group Label
              </label>
              <input
                type="text"
                value={searchGroupLabel}
                onChange={(e) => setSearchGroupLabel(e.target.value)}
                placeholder="Southwest Metro"
                className="w-full bg-[#11151A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                Daily Cap
              </label>
              <input
                type="number"
                min={5}
                max={200}
                value={searchDailyCap}
                onChange={(e) => setSearchDailyCap(Number(e.target.value))}
                className="w-full bg-[#11151A] border border-white/10 rounded-lg px-2.5 py-2 text-xs font-mono text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={isSearchingNumbers}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 text-[#0B0D10] font-extrabold text-xs py-2.5 px-3 rounded-lg cursor-pointer"
              >
                {isSearchingNumbers ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                <span>Find Lines</span>
              </button>
            </div>
          </form>

          {/* Search Results Drawer */}
          {availableNumbers.length > 0 && (
            <div className="bg-[#0B0D10] border border-[#2DD4BF]/35 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#2DD4BF] font-bold uppercase">
                  Available ({searchAreaCode}) Local Lines ·{" "}
                  {searchMode === "twilio"
                    ? "Live Twilio Inventory"
                    : "Preview Inventory"}
                </span>
                <button
                  type="button"
                  onClick={() => setAvailableNumbers([])}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {availableNumbers.map((num) => {
                  const busy = rentingPhone === num.phoneNumber;
                  return (
                    <div
                      key={num.phoneNumber}
                      className="flex items-center justify-between bg-[#11151A] border border-white/8 rounded-lg px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-mono font-bold text-white">
                          {num.friendlyName}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {num.locality}, {num.region} · $
                          {num.monthlyRentUsd.toFixed(2)}/mo
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={rentingPhone !== null}
                        onClick={() => void handleRentNumber(num)}
                        className="inline-flex items-center gap-1 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 text-[#0B0D10] font-extrabold text-[11px] px-2.5 py-1.5 rounded-lg cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Plus className="w-3 h-3" />
                        )}
                        <span>Rent</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Rented Cell Pool Table */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {poolNumbers.map((line) => (
              <div
                key={line.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={line.inPool}
                    onChange={(e) =>
                      updatePoolNumber(line.id, { inPool: e.target.checked })
                    }
                    className="accent-[#2DD4BF] w-4 h-4 cursor-pointer"
                    title="Include in active rotation pool"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">
                        {line.phone}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px] font-bold">
                        {line.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Group: {line.group} · Today: {line.dialsToday}/
                      {line.dailyCap} dials
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={5}
                    max={250}
                    value={line.dailyCap}
                    onChange={(e) =>
                      updatePoolNumber(line.id, {
                        dailyCap: Math.max(5, Number(e.target.value || 40)),
                      })
                    }
                    className="w-16 bg-[#11151A] border border-white/10 rounded-lg px-2 py-1 text-center font-mono text-xs text-white"
                    title="Daily call cap"
                  />

                  <button
                    type="button"
                    disabled={releasingId === line.id}
                    onClick={() => void handleReleaseLine(line.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                    title="Release / remove from pool"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 Cols: Stripe Subscription Portal + Usage Wallet & Auto-Recharge */}
        <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Wallet className="w-3.5 h-3.5" />
                Stripe Billing &amp; Usage Wallet
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                ${wallet.zoeRatePerMinUsd.toFixed(2)}/min Zoe · $
                {wallet.rentedCellRatePerMoUsd.toFixed(2)}/line
              </span>
            </div>

            <div className="bg-[#0B0D10] border border-white/10 rounded-xl p-4 flex items-baseline justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase text-slate-400">
                  Current Cell Balance
                </div>
                <div className="text-3xl font-bold text-white tabular-nums mt-0.5">
                  ${wallet.balanceUsd.toFixed(2)}
                </div>
              </div>
              <div className="text-right font-mono text-[11px] text-slate-400">
                <div>{wallet.minutesUsedThisMonth} mins used</div>
                <div>
                  {poolNumbers.filter((n) => n.inPool).length} active lines
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-mono text-[10px] uppercase text-slate-400">
                Add Prepaid Credits via Stripe Checkout
              </div>
              <div className="grid grid-cols-4 gap-2">
                {TOPUP_PRESETS.map((amt) => {
                  const busy = topupBusyAmt === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      disabled={topupBusyAmt !== null}
                      onClick={() => void handleStripeTopUp(amt)}
                      className="py-2.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 text-[#0B0D10] font-extrabold text-xs flex items-center justify-center cursor-pointer"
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

            {/* Hosted Stripe Customer Portal Card */}
            <div className="bg-[#0B0D10] border border-[#2DD4BF]/25 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">
                  Subscription, Payment Cards &amp; Invoices
                </div>
                <div className="text-[11px] text-slate-400">
                  Update saved cards, download PDF receipts, or switch plans in
                  Stripe.
                </div>
              </div>
              <button
                type="button"
                disabled={openingPortal}
                onClick={() => void handleOpenStripePortal()}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#11151A] hover:border-[#2DD4BF] hover:text-[#2DD4BF] px-3 py-2 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {openingPortal ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CreditCard className="w-3.5 h-3.5 text-[#2DD4BF]" />
                )}
                <span>Billing Portal</span>
              </button>
            </div>

            {/* Auto-Recharge Controls */}
            <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 space-y-3 text-xs">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-white">
                  Off-Session Stripe Auto-Recharge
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

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Trigger Below ($)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={wallet.autoRechargeThresholdUsd}
                    onChange={(e) =>
                      updateWalletSettings({
                        autoRechargeThresholdUsd: Math.max(
                          10,
                          Number(e.target.value || 25)
                        ),
                      })
                    }
                    className="w-full bg-[#11151A] border border-white/10 rounded-lg px-3 py-1.5 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Recharge Amount ($)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={1000}
                    value={wallet.autoRechargeAmountUsd}
                    onChange={(e) =>
                      updateWalletSettings({
                        autoRechargeAmountUsd: Math.max(
                          20,
                          Number(e.target.value || 50)
                        ),
                      })
                    }
                    className="w-full bg-[#11151A] border border-white/10 rounded-lg px-3 py-1.5 font-mono text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          ROW 2: 6-CHANNEL MEMBRANE DAILY CAPS + REP QUOTAS + SYSTEM HEALTH PING
          ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 5 Cols: 6-Channel Membrane Rate Guards */}
        <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
              <ShieldCheck className="w-3.5 h-3.5" />
              6-Channel Membrane Daily Caps
            </span>
            <button
              type="button"
              onClick={resetSocialGuardCounts}
              className="text-[11px] font-mono text-slate-400 hover:text-white cursor-pointer"
            >
              Reset Counters
            </button>
          </div>

          <div className="space-y-2">
            {socialGuards.map((g) => (
              <div
                key={g.channel}
                className="flex items-center justify-between bg-[#0B0D10] border border-white/8 rounded-xl px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-bold uppercase text-white">
                    {g.label || g.channel}
                  </span>
                  <span className="ml-2 text-slate-400 font-mono text-[11px]">
                    {g.sentToday} / {g.dailyCap} today
                  </span>
                </div>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={g.dailyCap}
                  onChange={(e) =>
                    updateSocialGuardCap(
                      g.channel as BlitzChannel,
                      Math.max(5, Number(e.target.value || 40))
                    )
                  }
                  className="w-20 bg-[#11151A] border border-white/10 rounded-lg px-2.5 py-1 text-center font-mono text-white"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Middle 3 Cols: Operator Identity & Daily Rep Quotas */}
        <form
          onSubmit={handleSaveRepGoals}
          className="lg:col-span-3 bg-[#11151A] border border-white/8 rounded-2xl p-5 flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
              <User className="w-3.5 h-3.5" />
              Operator &amp; Daily Quotas
            </span>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Rep Signature Name
                </label>
                <input
                  type="text"
                  value={repNameDraft}
                  onChange={(e) => setRepNameDraft(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                  Daily Dials Target
                </label>
                <input
                  type="number"
                  value={dailyDialsGoalDraft}
                  onChange={(e) =>
                    setDailyDialsGoalDraft(Number(e.target.value))
                  }
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 font-mono text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Connects
                  </label>
                  <input
                    type="number"
                    value={dailyConnectsGoalDraft}
                    onChange={(e) =>
                      setDailyConnectsGoalDraft(Number(e.target.value))
                    }
                    className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-2.5 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Meetings
                  </label>
                  <input
                    type="number"
                    value={dailyMeetingsGoalDraft}
                    onChange={(e) =>
                      setDailyMeetingsGoalDraft(Number(e.target.value))
                    }
                    className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-2.5 py-2 font-mono text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-white hover:bg-slate-100 text-[#0B0D10] font-extrabold text-xs py-2.5 cursor-pointer"
          >
            Save Operator Quotas
          </button>
        </form>

        {/* Right 4 Cols: 1-Click Full-Stack Route Diagnostics */}
        <div className="lg:col-span-4 bg-[#11151A] border border-white/8 rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Activity className="w-3.5 h-3.5" />
                6-Engine API Health Check
              </span>

              <button
                type="button"
                disabled={isPinging}
                onClick={() => void handleRunSystemDiagnostics()}
                className="inline-flex items-center gap-1 bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 text-[#2DD4BF] font-mono text-[10px] font-bold px-2.5 py-1 rounded-lg cursor-pointer"
              >
                {isPinging ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RefreshCw className="w-3 h-3" />
                )}
                <span>Ping All Routes</span>
              </button>
            </div>

            {diagnostics.length === 0 ? (
              <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 text-xs text-slate-400 leading-relaxed">
                Click <strong className="text-white">Ping All Routes</strong> to
                verify live responsiveness across Twilio WebRTC, Voice TwiML,
                SMS Compliance, AI Zoe Inbound Receptor, Vapi Voice, and Stripe
                Webhooks.
              </div>
            ) : (
              <div className="space-y-2">
                {diagnostics.map((d) => (
                  <div
                    key={d.path}
                    className="flex items-center justify-between gap-2 bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">
                        {d.label}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 truncate">
                        {d.detail}
                      </div>
                    </div>
                    {d.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] font-mono text-slate-500">
            All 16 backend endpoints run dynamically on Vercel Serverless.
          </p>
        </div>
      </div>
        </>
      )}

      {tab === "telegram" && (
        <TelegramAlertsCard />
      )}

      {tab === "diagnostics" && (
        <div className="space-y-6">
          <TelegramAlertsCard />

          <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Activity className="w-3.5 h-3.5" />
                API &amp; Carrier Route Health
              </span>
              <button
                type="button"
                disabled={isPinging}
                onClick={() => void handleRunSystemDiagnostics()}
                className="inline-flex items-center gap-1 bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 text-[#2DD4BF] font-mono text-[10px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
              >
                {isPinging ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RefreshCw className="w-3 h-3" />
                )}
                <span>Ping All Routes</span>
              </button>
            </div>

            {diagnostics.length === 0 ? (
              <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 text-xs text-slate-400 leading-relaxed">
                Verify Twilio, Voice TwiML, SMS Compliance, AI Zoe, Vapi, and
                Stripe webhook routes before going live.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {diagnostics.map((d) => (
                  <div
                    key={d.path}
                    className="flex items-center justify-between gap-2 bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{d.label}</div>
                      <div className="font-mono text-[10px] text-slate-400 truncate">
                        {d.detail}
                      </div>
                    </div>
                    {d.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}