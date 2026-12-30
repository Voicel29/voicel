"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BellRing,
  Bot,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquare,
  QrCode,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Unlink,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";

const FALLBACK_BOT_USERNAME = "VoicelOSbot";

interface ClientTelegramSettings {
  connected: boolean;
  chatId: string;
  telegramUsername: string;
  linkCode: string;
  linkUrl: string;
  botUsername: string;
  botConfigured: boolean;
  enabled: boolean;
  notifyScrapes: boolean;
  notifyVerifications: boolean;
  notifyChloe: boolean;
  notifyZoe: boolean;
  notifyDmsTickets: boolean;
  notifyBilling: boolean;
  reportDaily: boolean;
  reportWeekly: boolean;
  reportMonthly: boolean;
}

type BooleanSettingKey =
  | "enabled"
  | "notifyScrapes"
  | "notifyVerifications"
  | "notifyChloe"
  | "notifyZoe"
  | "notifyDmsTickets"
  | "notifyBilling"
  | "reportDaily"
  | "reportWeekly"
  | "reportMonthly";

interface EventToggleMeta {
  key: BooleanSettingKey;
  label: string;
  sub: string;
  icon: React.ReactNode;
}

interface ReportToggleMeta {
  key: BooleanSettingKey;
  label: string;
}

const DEFAULT_SETTINGS: ClientTelegramSettings = {
  connected: false,
  chatId: "",
  telegramUsername: "",
  linkCode: "",
  linkUrl: `https://t.me/${FALLBACK_BOT_USERNAME}`,
  botUsername: FALLBACK_BOT_USERNAME,
  botConfigured: true,
  enabled: true,
  notifyScrapes: true,
  notifyVerifications: true,
  notifyChloe: true,
  notifyZoe: true,
  notifyDmsTickets: true,
  notifyBilling: true,
  reportDaily: true,
  reportWeekly: true,
  reportMonthly: true,
};

export default function TelegramAlertsCard() {
  const { showToast, isFounderUser, isFounder } = useVoicel();
  const founderFlag = isFounderUser || isFounder;

  const [settings, setSettings] =
    useState<ClientTelegramSettings>(DEFAULT_SETTINGS);
  const [isWaitingForBotStart, setIsWaitingForBotStart] =
    useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const getAccessToken = useCallback(async (): Promise<string> => {
    const sb = getBrowserSupabase();
    if (!sb) return "";
    const { data } = await sb.auth.getSession();
    return data?.session?.access_token || "";
  }, []);

  const loadSettings = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) return;

    try {
      const res = await fetch("/api/telegram", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (res.ok && data.ok && data.settings) {
        const s = data.settings as ClientTelegramSettings;
        setSettings(s);
        if (s.connected) {
          setIsWaitingForBotStart(false);
          setShowQrModal(false);
        }
      }
    } catch {
      // Non-fatal
    }
  }, [getAccessToken]);

  useEffect(() => {
    let active = true;
    const t = window.setTimeout(() => {
      if (active) void loadSettings();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [loadSettings]);

  const pollBotLink = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) return;

    try {
      const res = await fetch("/api/telegram", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: "poll_bot_link" }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !data.ok) return;

      if (data.settings) {
        setSettings(data.settings as ClientTelegramSettings);
      }

      if (data.linked) {
        setIsWaitingForBotStart(false);
        setShowQrModal(false);
        showToast("Telegram connected! Check your phone for confirmation.");
      }
    } catch {
      // Non-fatal background check
    }
  }, [getAccessToken, showToast]);

  // Automatically detect the moment the user taps "Start" in @VoicelOSbot (every 2.5s!)
  useEffect(() => {
    if ((!isWaitingForBotStart && !showQrModal) || settings.connected) return;
    const intervalId = window.setInterval(() => {
      void pollBotLink();
    }, 2500);
    const stopTimer = window.setTimeout(() => {
      setIsWaitingForBotStart(false);
    }, 90_000);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(stopTimer);
    };
  }, [isWaitingForBotStart, showQrModal, settings.connected, pollBotLink]);

  const handleToggleBoolean = async (key: BooleanSettingKey) => {
    const nextVal = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextVal }));

    const token = await getAccessToken();
    if (!token) return;

    try {
      const res = await fetch("/api/telegram", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "save_settings",
          [key]: nextVal,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (res.ok && data.ok && data.settings) {
        setSettings(data.settings as ClientTelegramSettings);
      }
    } catch {
      setSettings((prev) => ({ ...prev, [key]: !nextVal }));
    }
  };

  const handleDisconnect = async () => {
    const token = await getAccessToken();
    if (!token) return;

    setBusyKey("disconnect");
    try {
      const res = await fetch("/api/telegram", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: "disconnect" }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (res.ok && data.ok && data.settings) {
        setSettings(data.settings as ClientTelegramSettings);
        showToast("Disconnected Telegram from this account.");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleSendTestPing = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast("Sign in first to send a live Telegram test ping.");
      return;
    }

    setBusyKey("test");
    try {
      const res = await fetch("/api/telegram", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: "send_test" }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !data.ok) {
        showToast(String(data.error || "Telegram test ping failed"));
        return;
      }
      showToast("Test ping delivered! Check Telegram on your phone.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleSendExecutiveReport = async (
    period: "daily" | "weekly" | "monthly"
  ) => {
    const token = await getAccessToken();
    if (!token) {
      showToast("Sign in first to send an executive report.");
      return;
    }

    setBusyKey(`report-${period}`);
    try {
      const res = await fetch("/api/telegram", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "send_report",
          period,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !data.ok) {
        showToast(String(data.error || "Could not send report"));
        return;
      }
      showToast(
        `Delivered ${period.toUpperCase()} Executive Report to your Telegram!`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const activeDeepLink =
    settings.linkUrl || `https://t.me/${FALLBACK_BOT_USERNAME}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(
    activeDeepLink
  )}`;

  const eventToggles: EventToggleMeta[] = [
    {
      key: "notifyChloe",
      label: "AI Chloe Autonomous Missions",
      sub: "Hands-free scrape, dedupe & verify completions",
      icon: <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />,
    },
    {
      key: "notifyScrapes",
      label: "Leads Scraped & Imported",
      sub: "Chrome Extractor & CSV lead batches pushed to Cells",
      icon: <Zap className="w-3.5 h-3.5 text-sky-300" />,
    },
    {
      key: "notifyVerifications",
      label: "Carrier Verification & Dedupe",
      sub: "SMS-ready mobiles found + $0 cache savings",
      icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />,
    },
    {
      key: "notifyZoe",
      label: "AI Zoe (<15s Speed-to-Lead)",
      sub: "Live form calls answered, summaries & booked demos",
      icon: <Bot className="w-3.5 h-3.5 text-[#2DD4BF]" />,
    },
    {
      key: "notifyDmsTickets",
      label: "1-on-1 DMs & Support Tickets",
      sub: founderFlag
        ? "Client DMs, new tickets & replies across all members"
        : "Direct replies from Arnold & ticket status updates",
      icon: <MessageSquare className="w-3.5 h-3.5 text-amber-300" />,
    },
    {
      key: "notifyBilling",
      label: "Usage Wallet & Billing Alerts",
      sub: founderFlag
        ? "Stripe subscriptions, wallet loads & low-balance alerts"
        : "Wallet top-ups, auto-recharges & low-balance warnings",
      icon: <Wallet className="w-3.5 h-3.5 text-indigo-300" />,
    },
  ];

  const reportToggles: ReportToggleMeta[] = [
    { key: "reportDaily", label: "Daily (8 PM)" },
    { key: "reportWeekly", label: "Weekly (Mon)" },
    { key: "reportMonthly", label: "Monthly (1st)" },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-4 text-xs">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/8">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-400/15 border border-sky-400/35 flex items-center justify-center text-sky-300 shrink-0">
            <BellRing className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold text-white">
                Telegram Mobile Alerts &amp; Executive Digests
              </h3>
              {settings.connected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 border border-emerald-400/35 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    Connected
                    {settings.telegramUsername
                      ? ` · @${settings.telegramUsername.replace(/^@/, "")}`
                      : ""}
                  </span>
                </span>
              ) : (
                <span className="rounded-full bg-white/8 border border-white/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-300">
                  $0.00/mo · 1-Tap Phone Connection
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              {settings.connected
                ? "Your phone is linked! Toggle which alerts and scheduled reports you want delivered below."
                : "Click Connect Telegram (or scan on your phone) and tap 'Start' in @VoicelOSbot — links automatically in 2 seconds!"}
            </p>
          </div>
        </div>

        {/* Simple 1-Click Connect + Phone QR (Zero Chat ID Confusion!) */}
        <div className="flex flex-wrap items-center gap-2">
          {!settings.connected ? (
            <>
              <a
                href={activeDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setIsWaitingForBotStart(true);
                  void pollBotLink();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 cursor-pointer shadow-sm"
              >
                {isWaitingForBotStart ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  {isWaitingForBotStart
                    ? "Tap 'Start' in Telegram..."
                    : "Connect Telegram in 1 Click"}
                </span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setShowQrModal(true);
                  setIsWaitingForBotStart(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0B0D10] hover:border-[#2DD4BF]/40 px-3 py-2 font-bold text-slate-200 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Scan on Phone</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void handleToggleBoolean("enabled")}
                className={`rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold border cursor-pointer ${
                  settings.enabled
                    ? "bg-emerald-400/15 border-emerald-400/40 text-emerald-300"
                    : "bg-amber-400/15 border-amber-400/40 text-amber-300"
                }`}
              >
                {settings.enabled ? "Alerts ON" : "Alerts Paused"}
              </button>

              <button
                type="button"
                disabled={busyKey === "test"}
                onClick={() => void handleSendTestPing()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 text-[#0B0D10] font-extrabold px-3 py-1.5 cursor-pointer"
              >
                {busyKey === "test" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Send Test Ping</span>
              </button>

              <button
                type="button"
                disabled={busyKey === "disconnect"}
                onClick={() => void handleDisconnect()}
                title="Disconnect Telegram"
                className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#0B0D10] hover:border-rose-500/40 hover:text-rose-300 px-2.5 py-1.5 text-slate-400 cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* 6 Real-Time Event Toggles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {eventToggles.map((item) => {
          const active = Boolean(settings[item.key]);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => void handleToggleBoolean(item.key)}
              className={`rounded-xl border p-3 text-left flex items-start justify-between gap-2.5 transition-colors cursor-pointer ${
                active
                  ? "bg-[#0B0D10] border-[#2DD4BF]/35"
                  : "bg-[#0B0D10]/60 border-white/8 opacity-65"
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="mt-0.5 shrink-0">{item.icon}</div>
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">
                    {item.label}
                  </div>
                  <div className="text-[10.5px] text-slate-400 leading-snug mt-0.5">
                    {item.sub}
                  </div>
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-extrabold shrink-0 ${
                  active
                    ? "bg-[#2DD4BF]/18 text-[#2DD4BF]"
                    : "bg-white/8 text-slate-400"
                }`}
              >
                {active ? "ON" : "OFF"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Scheduled + On-Demand Daily / Weekly / Monthly Executive Reports Bar */}
      <div className="rounded-xl border border-white/10 bg-[#0B0D10] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Automated Scheduled Executive Reports</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {reportToggles.map((rep) => {
              const on = Boolean(settings[rep.key]);
              return (
                <button
                  key={rep.key}
                  type="button"
                  onClick={() => void handleToggleBoolean(rep.key)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                    on
                      ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
                      : "bg-[#11151A] border-white/10 text-slate-400"
                  }`}
                >
                  {rep.label}: {on ? "ON" : "OFF"}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="font-mono text-[10px] uppercase text-slate-400 mr-1">
            Send Now:
          </span>
          {(["daily", "weekly", "monthly"] as const).map((period) => {
            const isBusy = busyKey === `report-${period}`;
            return (
              <button
                key={period}
                type="button"
                disabled={!settings.connected || busyKey !== null}
                onClick={() => void handleSendExecutiveReport(period)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/45 disabled:opacity-40 px-2.5 py-1.5 font-mono text-[11px] font-bold text-white capitalize cursor-pointer"
              >
                {isBusy && (
                  <Loader2 className="w-3 h-3 animate-spin text-[#2DD4BF]" />
                )}
                <span>{period}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scan-on-Phone QR Modal (Connect from iPhone/Android Camera in 2 Seconds!) */}
      {showQrModal && !settings.connected && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border border-white/12 bg-[#11151A] p-6 space-y-4 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Scan with Phone Camera</span>
              </span>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-xl bg-[#0B0D10] text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-extrabold text-white">
                Connect @VoicelOSbot in 1 Tap
              </h4>
              <p className="text-xs text-slate-400">
                Point your iPhone or Android camera at this QR code and tap{" "}
                <strong className="text-white">Start</strong> inside Telegram.
              </p>
            </div>

            <div className="mx-auto w-56 h-56 rounded-2xl bg-white p-2.5 flex items-center justify-center shadow-inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrImageUrl}
                alt="Scan to Connect @VoicelOSbot"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="inline-flex items-center gap-2 rounded-full bg-[#0B0D10] border border-white/10 px-3.5 py-1.5 font-mono text-[11px] text-[#2DD4BF]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Listening for your /start tap...</span>
            </div>

            <div className="pt-1">
              <a
                href={activeDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-slate-300 hover:text-white underline"
              >
                Or open Telegram Desktop directly ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}