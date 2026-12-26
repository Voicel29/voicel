"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Building2,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Database,
  DollarSign,
  Download,
  EyeOff,
  Filter,
  Gift,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  Megaphone,
  MessageSquare,
  PauseCircle,
  Phone,
  PhoneCall,
  PlayCircle,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import {
  useVoicel,
  type SupportTicket,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";

const FOUNDER_EMAIL = "getvoicel@gmail.com";
const FOUNDER_EMAIL_SET = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

const THIRTY_DAYS_AGO_ISO = new Date(Date.now() - 30 * 86_400_000)
  .toISOString()
  .slice(0, 10);

type FounderSectionTab = "telemetry" | "tickets" | "messages";
type TimeWindow = "day" | "week" | "month" | "year" | "lifetime";
type PlanTier = "agency" | "scale" | "growth" | "lifetime" | "free";
type DataMode = "live" | "demo";
type LedgerFilter =
  | "all"
  | "subscription"
  | "wallet_load"
  | "auto_recharge"
  | "failed";

type SignupChannelKey =
  | "cold_call"
  | "six_channel_blitz"
  | "build_in_public"
  | "chrome_organic"
  | "referral"
  | "founder_sms";

type RosterFilterMode = "all" | "active" | "unread";

interface CloudChatMessage {
  id: string;
  ownerId?: string;
  threadEmail: string;
  workspaceId: string;
  workspaceName: string;
  senderName: string;
  senderEmail: string;
  senderRole: "client" | "founder";
  recipientEmail: string;
  memberCompany?: string;
  memberAvatarUrl?: string;
  body: string;
  createdAt: string;
  createdAtIso?: string;
  read: boolean;
}

interface CloudDirectoryMember {
  userId: string;
  email: string;
  fullName: string;
  companyName: string;
  avatarUrl: string;
  tier: string;
  workspaceId: string;
  joinedAt: string;
  lastSignInAt: string;
}

interface WindowUsageMetrics {
  subscriptionPaidUsd: number;
  walletLoadedUsd: number;
  zoeCalls: number;
  zoeMinutes: number;
  zoeSpendUsd: number;
  zoeWholesaleUsd: number;
  verificationsPaid: number;
  verificationsCached: number;
  mobileSmsReadyFound: number;
  verificationSpendUsd: number;
  verificationWholesaleUsd: number;
  outboundDials: number;
  liveConnects: number;
  outboundMinutes: number;
  twilioSpendUsd: number;
  twilioWholesaleUsd: number;
  blitzTotal: number;
  cookerRuns: number;
  blitzByChannel: {
    sms: number;
    whatsapp: number;
    instagram: number;
    facebook: number;
    tiktok: number;
    email: number;
  };
  meetingsBooked: number;
}

interface ClientSubCellSummary {
  id: string;
  name: string;
  niche: string;
  leadsCount: number;
  rentedLines: number;
  monthlyBlitzes: number;
  monthlyDials: number;
}

interface FounderMemberRecord {
  id: string;
  name: string;
  email: string;
  company: string;
  tier: PlanTier;
  lifetimeLicensePaidUsd: number;
  billingStatus: "active" | "past_due" | "paused";
  usagePaused: boolean;
  joinedAt: string;
  lastActiveLabel: string;
  daysInactive: number;
  signupSource: SignupChannelKey;
  signupDetail: string;
  walletBalanceUsd: number;
  autoRechargeEnabled: boolean;
  autoRechargeAmountUsd: number;
  autoRechargeFailed: boolean;
  clientCellsCount: number;
  clientSubCells: ClientSubCellSummary[];
  repSeatsCount: number;
  totalLeadsStored: number;
  rentedNumbersCount: number;
  atRiskNumbersCount: number;
  windows: Record<TimeWindow, WindowUsageMetrics>;
}

interface MoneyTrailEvent {
  id: string;
  memberId: string;
  memberName: string;
  company: string;
  category: "subscription" | "wallet_load" | "auto_recharge" | "failed" | "comp";
  label: string;
  grossUsd: number;
  stripeFeeUsd: number;
  netUsd: number;
  timestamp: string;
}

const TIME_WINDOWS: { key: TimeWindow; label: string; shortLabel: string }[] = [
  { key: "day", label: "Today (24h)", shortLabel: "Day" },
  { key: "week", label: "7D (Week)", shortLabel: "Week" },
  { key: "month", label: "30D (Month)", shortLabel: "Month" },
  { key: "year", label: "1Y (Year)", shortLabel: "Year" },
  { key: "lifetime", label: "Lifetime", shortLabel: "Lifetime" },
];

const PLAN_CONFIG: Record<
  PlanTier,
  {
    label: string;
    shortLabel: string;
    mrrUsd: number;
    badgeClass: string;
    barColor: string;
  }
> = {
  agency: {
    label: "Agency Multi-Cell ($1,997/mo)",
    shortLabel: "Agency · $1,997",
    mrrUsd: 1997,
    badgeClass:
      "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/40",
    barColor: "#2DD4BF",
  },
  scale: {
    label: "Scale ($997/mo)",
    shortLabel: "Scale · $997",
    mrrUsd: 997,
    badgeClass:
      "bg-sky-400/15 text-sky-300 border border-sky-400/40",
    barColor: "#38BDF8",
  },
  growth: {
    label: "Growth ($697/mo)",
    shortLabel: "Growth · $697",
    mrrUsd: 697,
    badgeClass:
      "bg-indigo-400/15 text-indigo-300 border border-indigo-400/40",
    barColor: "#818CF8",
  },
  lifetime: {
    label: "Founding Lifetime ($2,997 1x)",
    shortLabel: "Founding Lifetime",
    mrrUsd: 0,
    badgeClass:
      "bg-amber-400/15 text-amber-300 border border-amber-400/40",
    barColor: "#FBBF24",
  },
  free: {
    label: "Starter / Sandbox ($0)",
    shortLabel: "Free Sandbox",
    mrrUsd: 0,
    badgeClass: "bg-white/8 text-slate-300 border border-white/15",
    barColor: "#64748B",
  },
};

const SIGNUP_CHANNEL_META: Record<
  SignupChannelKey,
  { label: string; tagClass: string; demoTotalSignups: number }
> = {
  cold_call: {
    label: "Voicel Outbound Cold Call",
    tagClass: "bg-[#2DD4BF]/12 text-[#2DD4BF] border-[#2DD4BF]/30",
    demoTotalSignups: 11,
  },
  six_channel_blitz: {
    label: "6-Channel Blitz (IG / SMS / WA)",
    tagClass: "bg-sky-400/12 text-sky-300 border-sky-400/30",
    demoTotalSignups: 16,
  },
  build_in_public: {
    label: "Build-in-Public (X / YouTube)",
    tagClass: "bg-amber-400/12 text-amber-300 border-amber-400/30",
    demoTotalSignups: 19,
  },
  chrome_organic: {
    label: "Chrome Extension / Google SEO",
    tagClass: "bg-indigo-400/12 text-indigo-300 border-indigo-400/30",
    demoTotalSignups: 14,
  },
  referral: {
    label: "Member Referral (Give 1, Get 1)",
    tagClass: "bg-emerald-400/12 text-emerald-300 border-emerald-400/30",
    demoTotalSignups: 5,
  },
  founder_sms: {
    label: "Text the Founder (+17028612056)",
    tagClass: "bg-rose-400/12 text-rose-300 border-rose-400/30",
    demoTotalSignups: 6,
  },
};

const FOUNDER_QUICK_REPLIES = [
  "Got it! I just tuned your Offer Nucleus and enabled Pre-Verify Dedupe in your workspace.",
  "Your AI Zoe <15s inbound webhook is live and ready for Meta Lead Ads & website forms.",
  "Welcome to the Founding 25! Kickoff for your custom Sivectra website & AI commercials is queued.",
  "Added bonus Usage Wallet credit to your account so you can test carrier verification & Zoe calls right away.",
];

const AVATAR_GRADIENTS = [
  "from-[#2DD4BF]/30 to-emerald-500/20 text-[#2DD4BF] border-[#2DD4BF]/40",
  "from-sky-400/30 to-indigo-500/20 text-sky-300 border-sky-400/40",
  "from-amber-400/30 to-orange-500/20 text-amber-300 border-amber-400/40",
  "from-violet-400/30 to-fuchsia-500/20 text-violet-300 border-violet-400/40",
  "from-emerald-400/30 to-teal-500/20 text-emerald-300 border-emerald-400/40",
];

function avatarStyleForEmail(email: string): string {
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = (hash * 31 + email.charCodeAt(i)) | 0;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

function getInitials(company: string, fullName: string): string {
  const source = (company || fullName || "VM").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function MemberBusinessAvatar({
  avatarUrl,
  company,
  fullName,
  email,
  sizeClass = "w-11 h-11 text-xs",
}: {
  avatarUrl?: string;
  company: string;
  fullName: string;
  email: string;
  sizeClass?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (avatarUrl && failedUrl !== avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={company || fullName}
        onError={() => setFailedUrl(avatarUrl)}
        className={`${sizeClass} rounded-full object-cover border border-white/15 bg-[#0B0D10] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br border flex items-center justify-center font-mono font-extrabold shrink-0 select-none ${avatarStyleForEmail(
        email
      )}`}
    >
      {getInitials(company, fullName)}
    </div>
  );
}

function ticketStatusClass(status: SupportTicketStatus): string {
  if (status === "Open") {
    return "bg-amber-400/15 text-amber-300 border-amber-400/40";
  }
  if (status === "In Progress") {
    return "bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/40";
  }
  return "bg-emerald-400/15 text-emerald-300 border-emerald-400/35";
}

function ticketPriorityClass(priority: SupportTicketPriority): string {
  if (priority === "Urgent") {
    return "bg-rose-500/20 text-rose-300 border-rose-500/40";
  }
  if (priority === "High") {
    return "bg-amber-400/15 text-amber-300 border-amber-400/35";
  }
  return "bg-white/8 text-slate-300 border-white/12";
}

function toNum(val: unknown): number {
  const n = Number(val ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function sanitizeWindowMetrics(raw: unknown): WindowUsageMetrics {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const ch = (
    obj.blitzByChannel && typeof obj.blitzByChannel === "object"
      ? obj.blitzByChannel
      : {}
  ) as Record<string, unknown>;

  return {
    subscriptionPaidUsd: toNum(obj.subscriptionPaidUsd),
    walletLoadedUsd: toNum(obj.walletLoadedUsd),
    zoeCalls: toNum(obj.zoeCalls),
    zoeMinutes: toNum(obj.zoeMinutes),
    zoeSpendUsd: toNum(obj.zoeSpendUsd),
    zoeWholesaleUsd: toNum(obj.zoeWholesaleUsd),
    verificationsPaid: toNum(obj.verificationsPaid),
    verificationsCached: toNum(obj.verificationsCached),
    mobileSmsReadyFound: toNum(obj.mobileSmsReadyFound),
    verificationSpendUsd: toNum(obj.verificationSpendUsd),
    verificationWholesaleUsd: toNum(obj.verificationWholesaleUsd),
    outboundDials: toNum(obj.outboundDials),
    liveConnects: toNum(obj.liveConnects),
    outboundMinutes: toNum(obj.outboundMinutes),
    twilioSpendUsd: toNum(obj.twilioSpendUsd),
    twilioWholesaleUsd: toNum(obj.twilioWholesaleUsd),
    blitzTotal: toNum(obj.blitzTotal),
    cookerRuns: toNum(obj.cookerRuns),
    blitzByChannel: {
      sms: toNum(ch.sms),
      whatsapp: toNum(ch.whatsapp),
      instagram: toNum(ch.instagram),
      facebook: toNum(ch.facebook),
      tiktok: toNum(ch.tiktok),
      email: toNum(ch.email),
    },
    meetingsBooked: toNum(obj.meetingsBooked),
  };
}

function sanitizeMemberRecord(raw: unknown): FounderMemberRecord {
  const m = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const rawTier = String(m.tier || "free").toLowerCase();
  const tier: PlanTier =
    rawTier === "agency" ||
    rawTier === "scale" ||
    rawTier === "growth" ||
    rawTier === "lifetime"
      ? rawTier
      : "free";

  const rawStatus = String(m.billingStatus || "active").toLowerCase();
  const billingStatus: "active" | "past_due" | "paused" =
    rawStatus === "past_due" || rawStatus === "paused" ? rawStatus : "active";

  const rawSource = String(m.signupSource || "chrome_organic").toLowerCase();
  const signupSource: SignupChannelKey =
    rawSource === "cold_call" ||
    rawSource === "six_channel_blitz" ||
    rawSource === "build_in_public" ||
    rawSource === "referral" ||
    rawSource === "founder_sms"
      ? rawSource
      : "chrome_organic";

  const wins = (
    m.windows && typeof m.windows === "object" ? m.windows : {}
  ) as Record<string, unknown>;

  const rawSubCells = Array.isArray(m.clientSubCells) ? m.clientSubCells : [];
  const clientSubCells: ClientSubCellSummary[] = rawSubCells.map((sc, idx) => {
    const c = (sc && typeof sc === "object" ? sc : {}) as Record<
      string,
      unknown
    >;
    return {
      id: String(c.id || `cell-${idx}`),
      name: String(c.name || "Living Cell"),
      niche: String(c.niche || "Revenue Cell"),
      leadsCount: toNum(c.leadsCount),
      rentedLines: toNum(c.rentedLines),
      monthlyBlitzes: toNum(c.monthlyBlitzes),
      monthlyDials: toNum(c.monthlyDials),
    };
  });

  return {
    id: String(m.id || ""),
    name: String(m.name || "Member"),
    email: String(m.email || ""),
    company: String(m.company || "Voicel Cell"),
    tier,
    lifetimeLicensePaidUsd: toNum(m.lifetimeLicensePaidUsd),
    billingStatus,
    usagePaused: Boolean(m.usagePaused),
    joinedAt: String(m.joinedAt || ""),
    lastActiveLabel: String(m.lastActiveLabel || "Just now"),
    daysInactive: toNum(m.daysInactive),
    signupSource,
    signupDetail: String(m.signupDetail || "Direct Signup"),
    walletBalanceUsd: toNum(m.walletBalanceUsd),
    autoRechargeEnabled: Boolean(m.autoRechargeEnabled),
    autoRechargeAmountUsd: toNum(m.autoRechargeAmountUsd || 50),
    autoRechargeFailed: Boolean(m.autoRechargeFailed),
    clientCellsCount: Math.max(1, toNum(m.clientCellsCount)),
    clientSubCells,
    repSeatsCount: Math.max(1, toNum(m.repSeatsCount)),
    totalLeadsStored: toNum(m.totalLeadsStored),
    rentedNumbersCount: toNum(m.rentedNumbersCount),
    atRiskNumbersCount: toNum(m.atRiskNumbersCount),
    windows: {
      day: sanitizeWindowMetrics(wins.day),
      week: sanitizeWindowMetrics(wins.week),
      month: sanitizeWindowMetrics(wins.month),
      year: sanitizeWindowMetrics(wins.year),
      lifetime: sanitizeWindowMetrics(wins.lifetime),
    },
  };
}

function sanitizeLedgerEvent(raw: unknown, idx: number): MoneyTrailEvent {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const rawCat = String(obj.category || "wallet_load");
  const category: MoneyTrailEvent["category"] =
    rawCat === "subscription" ||
    rawCat === "wallet_load" ||
    rawCat === "auto_recharge" ||
    rawCat === "failed" ||
    rawCat === "comp"
      ? rawCat
      : "wallet_load";

  return {
    id: String(obj.id || `tx-${idx}`),
    memberId: String(obj.memberId || ""),
    memberName: String(obj.memberName || "Member"),
    company: String(obj.company || "Voicel Cell"),
    category,
    label: String(obj.label || "Transaction"),
    grossUsd: toNum(obj.grossUsd),
    stripeFeeUsd: toNum(obj.stripeFeeUsd),
    netUsd: toNum(obj.netUsd),
    timestamp: String(obj.timestamp || "Recent"),
  };
}

function buildScaledWindows(
  monthBase: WindowUsageMetrics,
  factors: { day: number; week: number; year: number; lifetime: number },
  lifetimeSubUsd: number,
  yearSubUsd: number
): Record<TimeWindow, WindowUsageMetrics> {
  const scaleMetric = (f: number, subOverride: number): WindowUsageMetrics => {
    const zoeCalls = Math.round(monthBase.zoeCalls * f);
    const zoeMinutes = Number((monthBase.zoeMinutes * f).toFixed(1));
    const zoeSpendUsd = Number((zoeMinutes * 0.24).toFixed(2));
    const zoeWholesaleUsd = Number((zoeMinutes * 0.1).toFixed(2));

    const verificationsPaid = Math.round(monthBase.verificationsPaid * f);
    const verificationsCached = Math.round(monthBase.verificationsCached * f);
    const mobileSmsReadyFound = Math.round(monthBase.mobileSmsReadyFound * f);
    const verificationSpendUsd = Number(
      (verificationsPaid * 0.015).toFixed(2)
    );
    const verificationWholesaleUsd = Number(
      (verificationsPaid * 0.004).toFixed(2)
    );

    const outboundDials = Math.round(monthBase.outboundDials * f);
    const liveConnects = Math.round(monthBase.liveConnects * f);
    const outboundMinutes = Number((monthBase.outboundMinutes * f).toFixed(1));
    const twilioSpendUsd = Number((monthBase.twilioSpendUsd * f).toFixed(2));
    const twilioWholesaleUsd = Number(
      (monthBase.twilioWholesaleUsd * f).toFixed(2)
    );

    const sms = Math.round(monthBase.blitzByChannel.sms * f);
    const whatsapp = Math.round(monthBase.blitzByChannel.whatsapp * f);
    const instagram = Math.round(monthBase.blitzByChannel.instagram * f);
    const facebook = Math.round(monthBase.blitzByChannel.facebook * f);
    const tiktok = Math.round(monthBase.blitzByChannel.tiktok * f);
    const email = Math.round(monthBase.blitzByChannel.email * f);
    const blitzTotal = sms + whatsapp + instagram + facebook + tiktok + email;

    return {
      subscriptionPaidUsd: subOverride,
      walletLoadedUsd: Number((monthBase.walletLoadedUsd * f).toFixed(2)),
      zoeCalls,
      zoeMinutes,
      zoeSpendUsd,
      zoeWholesaleUsd,
      verificationsPaid,
      verificationsCached,
      mobileSmsReadyFound,
      verificationSpendUsd,
      verificationWholesaleUsd,
      outboundDials,
      liveConnects,
      outboundMinutes,
      twilioSpendUsd,
      twilioWholesaleUsd,
      blitzTotal,
      cookerRuns: Math.round(monthBase.cookerRuns * f),
      blitzByChannel: {
        sms,
        whatsapp,
        instagram,
        facebook,
        tiktok,
        email,
      },
      meetingsBooked: Math.round(monthBase.meetingsBooked * f),
    };
  };

  return {
    day: scaleMetric(factors.day, 0),
    week: scaleMetric(factors.week, 0),
    month: { ...monthBase },
    year: scaleMetric(factors.year, yearSubUsd),
    lifetime: scaleMetric(factors.lifetime, lifetimeSubUsd),
  };
}

const DEMO_MEMBERS: FounderMemberRecord[] = [
  {
    id: "mem-apex-rev",
    name: "Marcus Vance",
    email: "marcus@apexrevpartners.com",
    company: "Apex Rev Partners",
    tier: "agency",
    lifetimeLicensePaidUsd: 0,
    billingStatus: "active",
    usagePaused: false,
    joinedAt: "2026-06-14",
    lastActiveLabel: "4 mins ago",
    daysInactive: 0,
    signupSource: "cold_call",
    signupDetail: "Closed off Southwest Agency Dialer sprint",
    walletBalanceUsd: 318.4,
    autoRechargeEnabled: true,
    autoRechargeAmountUsd: 100,
    autoRechargeFailed: false,
    clientCellsCount: 11,
    repSeatsCount: 9,
    totalLeadsStored: 28450,
    rentedNumbersCount: 24,
    atRiskNumbersCount: 0,
    clientSubCells: [
      {
        id: "sc-1",
        name: "Silver State Roofing",
        niche: "Commercial & Storm Roofing",
        leadsCount: 4200,
        rentedLines: 4,
        monthlyBlitzes: 1640,
        monthlyDials: 2890,
      },
      {
        id: "sc-2",
        name: "SunBelt Commercial Solar",
        niche: "C&I Solar EPC",
        leadsCount: 5180,
        rentedLines: 4,
        monthlyBlitzes: 1920,
        monthlyDials: 3110,
      },
      {
        id: "sc-3",
        name: "+ 9 More Active Client Cells",
        niche: "MedSpa, HVAC & Legal",
        leadsCount: 19070,
        rentedLines: 16,
        monthlyBlitzes: 5280,
        monthlyDials: 7920,
      },
    ],
    windows: buildScaledWindows(
      {
        subscriptionPaidUsd: 1997,
        walletLoadedUsd: 800,
        zoeCalls: 412,
        zoeMinutes: 1190.5,
        zoeSpendUsd: 285.72,
        zoeWholesaleUsd: 119.05,
        verificationsPaid: 9400,
        verificationsCached: 4120,
        mobileSmsReadyFound: 8190,
        verificationSpendUsd: 141.0,
        verificationWholesaleUsd: 37.6,
        outboundDials: 13920,
        liveConnects: 1642,
        outboundMinutes: 4280.0,
        twilioSpendUsd: 284.4,
        twilioWholesaleUsd: 92.8,
        blitzTotal: 8840,
        cookerRuns: 1420,
        blitzByChannel: {
          sms: 2940,
          whatsapp: 1180,
          instagram: 1960,
          facebook: 920,
          tiktok: 640,
          email: 1200,
        },
        meetingsBooked: 74,
      },
      { day: 0.048, week: 0.27, year: 6.1, lifetime: 6.4 },
      13979,
      11982
    ),
  },
  {
    id: "mem-velvet-med",
    name: "Priya Nair",
    email: "priya@velvetgrowthclinic.com",
    company: "Velvet Clinic Growth Lab",
    tier: "agency",
    lifetimeLicensePaidUsd: 0,
    billingStatus: "active",
    usagePaused: false,
    joinedAt: "2026-07-22",
    lastActiveLabel: "32 mins ago",
    daysInactive: 0,
    signupSource: "referral",
    signupDetail: "Referred by Marcus Vance (Apex Rev Partners)",
    walletBalanceUsd: 412.0,
    autoRechargeEnabled: true,
    autoRechargeAmountUsd: 100,
    autoRechargeFailed: false,
    clientCellsCount: 9,
    repSeatsCount: 7,
    totalLeadsStored: 22100,
    rentedNumbersCount: 18,
    atRiskNumbersCount: 0,
    clientSubCells: [
      {
        id: "sc-11",
        name: "Beverly Hills Longevity MD",
        niche: "Concierge Peptide & HRT",
        leadsCount: 6400,
        rentedLines: 5,
        monthlyBlitzes: 2450,
        monthlyDials: 2190,
      },
      {
        id: "sc-12",
        name: "+ 8 MedSpa & Dental Cells",
        niche: "Patient Speed-to-Lead <15s",
        leadsCount: 15700,
        rentedLines: 13,
        monthlyBlitzes: 5290,
        monthlyDials: 5700,
      },
    ],
    windows: buildScaledWindows(
      {
        subscriptionPaidUsd: 1997,
        walletLoadedUsd: 700,
        zoeCalls: 528,
        zoeMinutes: 1465.0,
        zoeSpendUsd: 351.6,
        zoeWholesaleUsd: 146.5,
        verificationsPaid: 6900,
        verificationsCached: 3650,
        mobileSmsReadyFound: 6180,
        verificationSpendUsd: 103.5,
        verificationWholesaleUsd: 27.6,
        outboundDials: 7890,
        liveConnects: 1120,
        outboundMinutes: 2740.0,
        twilioSpendUsd: 198.0,
        twilioWholesaleUsd: 64.9,
        blitzTotal: 7740,
        cookerRuns: 1310,
        blitzByChannel: {
          sms: 2620,
          whatsapp: 1340,
          instagram: 2180,
          facebook: 820,
          tiktok: 410,
          email: 370,
        },
        meetingsBooked: 89,
      },
      { day: 0.051, week: 0.28, year: 5.2, lifetime: 5.2 },
      11982,
      11982
    ),
  },
  {
    id: "mem-bexar-solar",
    name: "Devon Morales",
    email: "devon@alamogridsolar.com",
    company: "Alamo Grid Solar & Battery",
    tier: "scale",
    lifetimeLicensePaidUsd: 0,
    billingStatus: "active",
    usagePaused: false,
    joinedAt: "2026-09-11",
    lastActiveLabel: "1 hr ago",
    daysInactive: 0,
    signupSource: "founder_sms",
    signupDetail: "Texted Founder SMS widget",
    walletBalanceUsd: 129.8,
    autoRechargeEnabled: true,
    autoRechargeAmountUsd: 50,
    autoRechargeFailed: false,
    clientCellsCount: 3,
    repSeatsCount: 5,
    totalLeadsStored: 11400,
    rentedNumbersCount: 10,
    atRiskNumbersCount: 0,
    clientSubCells: [
      {
        id: "sc-8",
        name: "San Antonio Residential Battery",
        niche: "Powerwall Rebates",
        leadsCount: 11400,
        rentedLines: 10,
        monthlyBlitzes: 3100,
        monthlyDials: 5130,
      },
    ],
    windows: buildScaledWindows(
      {
        subscriptionPaidUsd: 997,
        walletLoadedUsd: 350,
        zoeCalls: 195,
        zoeMinutes: 534.0,
        zoeSpendUsd: 128.16,
        zoeWholesaleUsd: 53.4,
        verificationsPaid: 4300,
        verificationsCached: 1910,
        mobileSmsReadyFound: 3740,
        verificationSpendUsd: 64.5,
        verificationWholesaleUsd: 17.2,
        outboundDials: 5130,
        liveConnects: 618,
        outboundMinutes: 1680.0,
        twilioSpendUsd: 119.2,
        twilioWholesaleUsd: 38.9,
        blitzTotal: 3100,
        cookerRuns: 540,
        blitzByChannel: {
          sms: 1180,
          whatsapp: 380,
          instagram: 620,
          facebook: 490,
          tiktok: 140,
          email: 290,
        },
        meetingsBooked: 31,
      },
      { day: 0.039, week: 0.24, year: 3.6, lifetime: 3.6 },
      3988,
      3988
    ),
  },
  {
    id: "mem-harbor-recruit",
    name: "Hannah Cho",
    email: "hannah@harbortechstaffing.io",
    company: "Harbor Executive Search",
    tier: "growth",
    lifetimeLicensePaidUsd: 0,
    billingStatus: "active",
    usagePaused: false,
    joinedAt: "2026-11-29",
    lastActiveLabel: "45 mins ago",
    daysInactive: 0,
    signupSource: "six_channel_blitz",
    signupDetail: "Booked demo after WhatsApp + IG Blitz",
    walletBalanceUsd: 92.6,
    autoRechargeEnabled: true,
    autoRechargeAmountUsd: 25,
    autoRechargeFailed: false,
    clientCellsCount: 1,
    repSeatsCount: 3,
    totalLeadsStored: 4780,
    rentedNumbersCount: 5,
    atRiskNumbersCount: 0,
    clientSubCells: [
      {
        id: "sc-17",
        name: "AI & Defense Recruiting Cell",
        niche: "Engineering Placements",
        leadsCount: 4780,
        rentedLines: 5,
        monthlyBlitzes: 1890,
        monthlyDials: 2680,
      },
    ],
    windows: buildScaledWindows(
      {
        subscriptionPaidUsd: 697,
        walletLoadedUsd: 200,
        zoeCalls: 86,
        zoeMinutes: 234.0,
        zoeSpendUsd: 56.16,
        zoeWholesaleUsd: 23.4,
        verificationsPaid: 2450,
        verificationsCached: 890,
        mobileSmsReadyFound: 2140,
        verificationSpendUsd: 36.75,
        verificationWholesaleUsd: 9.8,
        outboundDials: 2680,
        liveConnects: 342,
        outboundMinutes: 970.0,
        twilioSpendUsd: 64.2,
        twilioWholesaleUsd: 20.8,
        blitzTotal: 1890,
        cookerRuns: 340,
        blitzByChannel: {
          sms: 640,
          whatsapp: 290,
          instagram: 210,
          facebook: 110,
          tiktok: 60,
          email: 580,
        },
        meetingsBooked: 22,
      },
      { day: 0.05, week: 0.29, year: 1.0, lifetime: 1.0 },
      697,
      697
    ),
  },
];

const DEMO_LEDGER: MoneyTrailEvent[] = [
  {
    id: "tx-1",
    memberId: "mem-apex-rev",
    memberName: "Marcus Vance",
    company: "Apex Rev Partners",
    category: "auto_recharge",
    label: "Usage Wallet Off-Session Auto-Recharge (+$100)",
    grossUsd: 100.0,
    stripeFeeUsd: 3.2,
    netUsd: 96.8,
    timestamp: "Today · 10:42 AM",
  },
  {
    id: "tx-2",
    memberId: "mem-velvet-med",
    memberName: "Priya Nair",
    company: "Velvet Clinic Growth Lab",
    category: "subscription",
    label: "Agency Multi-Cell Monthly Renewal ($1,997/mo)",
    grossUsd: 1997.0,
    stripeFeeUsd: 58.21,
    netUsd: 1938.79,
    timestamp: "Today · 8:15 AM",
  },
  {
    id: "tx-4",
    memberId: "mem-bexar-solar",
    memberName: "Devon Morales",
    company: "Alamo Grid Solar & Battery",
    category: "wallet_load",
    label: "Manual Usage Wallet Top-Up (+$100)",
    grossUsd: 100.0,
    stripeFeeUsd: 3.2,
    netUsd: 96.8,
    timestamp: "Yesterday · 2:08 PM",
  },
];

function fmtUsd(val: number, decimals = 0): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

function fmtNum(val: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(val));
}

export default function FounderHqPage() {
  const {
    userEmail,
    showToast,
    supportTickets: contextSupportTickets,
    replyToSupportTicket,
    updateSupportTicketStatus,
    directMessages,
    sendFounderBroadcast,
  } = useVoicel();

  const [activeSectionTab, setActiveSectionTab] =
    useState<FounderSectionTab>("telemetry");

  const [sessionEmail, setSessionEmail] = useState<string>("");
  const [accessToken, setAccessToken] = useState<string>("");
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [isLocalhostHost, setIsLocalhostHost] = useState<boolean>(false);
  const [localPreviewUnlocked, setLocalPreviewUnlocked] =
    useState<boolean>(false);

  const [dataMode, setDataMode] = useState<DataMode>("live");
  const [timeWindow, setTimeWindow] = useState<TimeWindow>("month");

  // Live Supabase + Stripe Data
  const [liveMembers, setLiveMembers] = useState<FounderMemberRecord[]>([]);
  const [liveLedger, setLiveLedger] = useState<MoneyTrailEvent[]>([]);
  const [liveChannelTotals, setLiveChannelTotals] = useState<
    Partial<Record<SignupChannelKey, number>>
  >({});
  const [liveStatus, setLiveStatus] = useState<{
    loaded: boolean;
    stripeConfigured: boolean;
    serviceRoleConfigured: boolean;
    generatedAt: string;
    error: string;
  }>({
    loaded: false,
    stripeConfigured: false,
    serviceRoleConfigured: false,
    generatedAt: "",
    error: "",
  });

  // Demo Mode State (for YouTube/X screen-shares)
  const [demoMembers, setDemoMembers] =
    useState<FounderMemberRecord[]>(DEMO_MEMBERS);
  const [demoLedger, setDemoLedger] = useState<MoneyTrailEvent[]>(DEMO_LEDGER);

  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [tierFilter, setTierFilter] = useState<
    "all" | PlanTier | "churn_risk" | "past_due" | "top_spenders"
  >("all");
  const [sortBy, setSortBy] = useState<
    "revenue" | "blitz" | "dials" | "cells" | "newest"
  >("revenue");

  // =========================================================
  // LIVE CLOUD SUPPORT TICKETS + iOS 1-ON-1 MEMBER MESSENGER STATE
  // =========================================================
  const [cloudTickets, setCloudTickets] = useState<SupportTicket[] | null>(
    null
  );
  const [founderTicketFilter, setFounderTicketFilter] = useState<
    "All" | SupportTicketStatus
  >("All");
  const [selectedFounderTicketId, setSelectedFounderTicketId] = useState<
    string | null
  >(null);
  const [founderTicketReply, setFounderTicketReply] = useState("");
  const [isUpdatingTicket, setIsUpdatingTicket] = useState<boolean>(false);

  const [cloudDirectory, setCloudDirectory] = useState<CloudDirectoryMember[]>(
    []
  );
  const [cloudMessages, setCloudMessages] = useState<CloudChatMessage[]>([]);
  const [selectedChatEmail, setSelectedChatEmail] = useState<string | null>(
    null
  );
  const [mobileChatThreadOpen, setMobileChatThreadOpen] =
    useState<boolean>(false);
  const [memberRosterSearch, setMemberRosterSearch] = useState<string>("");
  const [rosterFilterMode, setRosterFilterMode] =
    useState<RosterFilterMode>("all");
  const [founderChatDraft, setFounderChatDraft] = useState("");
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);
  const [isSyncingChat, setIsSyncingChat] = useState<boolean>(false);
  const chatScrollEndRef = useRef<HTMLDivElement | null>(null);

  // Slide-over Broadcast Megaphone Modal
  const [showBroadcastModal, setShowBroadcastModal] = useState<boolean>(false);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastBody, setBroadcastBody] = useState("");
  const [broadcastBadge, setBroadcastBadge] = useState("Founder Update");

  // Slide-over God-Mode Drawer & Live Action State
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [customCreditInput, setCustomCreditInput] = useState<string>("25");
  const [editCompany, setEditCompany] = useState<string>("");
  const [editSource, setEditSource] =
    useState<SignupChannelKey>("chrome_organic");
  const [editDetail, setEditDetail] = useState<string>("");

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const applyOverviewPayload = useCallback(
    (payload: Record<string, unknown>) => {
      const rawMembers = Array.isArray(payload.members) ? payload.members : [];
      const rawLedger = Array.isArray(payload.ledger) ? payload.ledger : [];
      const rawChTotals = (
        payload.channelSignupTotals &&
        typeof payload.channelSignupTotals === "object"
          ? payload.channelSignupTotals
          : {}
      ) as Record<string, unknown>;

      const parsedChTotals: Partial<Record<SignupChannelKey, number>> = {};
      for (const k of Object.keys(SIGNUP_CHANNEL_META) as SignupChannelKey[]) {
        parsedChTotals[k] = toNum(rawChTotals[k]);
      }

      setLiveMembers(rawMembers.map(sanitizeMemberRecord));
      setLiveLedger(rawLedger.map(sanitizeLedgerEvent));
      setLiveChannelTotals(parsedChTotals);
      setLiveStatus({
        loaded: true,
        stripeConfigured: Boolean(payload.stripeConfigured),
        serviceRoleConfigured: Boolean(payload.serviceRoleConfigured),
        generatedAt: String(payload.generatedAt || ""),
        error: "",
      });
    },
    []
  );

  const getFreshToken = useCallback(async (): Promise<string> => {
    const sb = getBrowserSupabase();
    if (sb) {
      const { data } = await sb.auth.getSession();
      if (data?.session?.access_token) {
        setAccessToken(data.session.access_token);
        return data.session.access_token;
      }
    }
    return accessToken;
  }, [accessToken]);

  // Fetch isolated 1-on-1 cloud messages + registered member directory + live cloud tickets
  const fetchFounderMessengerCloud = useCallback(
    async (opts?: { silent?: boolean }) => {
      const token = await getFreshToken();
      if (!token) return;
      if (!opts?.silent) setIsSyncingChat(true);
      try {
        const res = await fetch("/api/inbox", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        if (!res.ok || !data.ok) return;

        if (Array.isArray(data.directory)) {
          setCloudDirectory(data.directory as CloudDirectoryMember[]);
        }
        if (Array.isArray(data.messages)) {
          setCloudMessages(data.messages as CloudChatMessage[]);
        }
        if (Array.isArray(data.tickets)) {
          setCloudTickets(data.tickets as SupportTicket[]);
        }
      } catch {
        // Non-fatal background poll
      } finally {
        if (!opts?.silent) setIsSyncingChat(false);
      }
    },
    [getFreshToken]
  );

  // Check Supabase Session & Auto-Load Live Founder Telemetry + Messenger + Tickets
  useEffect(() => {
    let mounted = true;
    const host =
      typeof window !== "undefined" ? window.location.hostname : "";
    const local = host === "localhost" || host === "127.0.0.1";

    const sb = getBrowserSupabase();
    if (!sb) {
      Promise.resolve().then(() => {
        if (!mounted) return;
        setIsLocalhostHost(local);
        setDataMode("demo");
        setAuthChecked(true);
      });
      return () => {
        mounted = false;
      };
    }

    const loadInitialFounderData = async (token: string) => {
      try {
        const [overviewRes, inboxRes] = await Promise.all([
          fetch("/api/founder/overview?window=month", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
          fetch("/api/inbox", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
        ]);

        const payload = (await overviewRes.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        const inboxPayload = (await inboxRes.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;

        if (!mounted) return;

        if (inboxRes.ok && inboxPayload.ok) {
          if (Array.isArray(inboxPayload.directory)) {
            setCloudDirectory(inboxPayload.directory as CloudDirectoryMember[]);
          }
          if (Array.isArray(inboxPayload.messages)) {
            setCloudMessages(inboxPayload.messages as CloudChatMessage[]);
          }
          if (Array.isArray(inboxPayload.tickets)) {
            setCloudTickets(inboxPayload.tickets as SupportTicket[]);
          }
        }

        if (!overviewRes.ok || !payload.ok) {
          setLiveStatus((prev) => ({
            ...prev,
            loaded: true,
            error: String(
              payload.error || `HTTP ${overviewRes.status} loading Founder HQ`
            ),
          }));
          return;
        }
        applyOverviewPayload(payload);
      } catch (err) {
        if (!mounted) return;
        setLiveStatus((prev) => ({
          ...prev,
          loaded: true,
          error:
            err instanceof Error
              ? err.message
              : "Network error syncing telemetry",
        }));
      }
    };

    sb.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sess = data?.session;
      const email = (sess?.user?.email || "").trim().toLowerCase();
      const token = sess?.access_token || "";

      setIsLocalhostHost(local);
      setSessionEmail(email);
      setAccessToken(token);
      if (!FOUNDER_EMAIL_SET.has(email)) {
        setDataMode("demo");
      }
      setAuthChecked(true);

      if (FOUNDER_EMAIL_SET.has(email) && token) {
        void loadInitialFounderData(token);
      }
    });

    const { data: sub } = sb.auth.onAuthStateChange((_evt, sess) => {
      if (!mounted) return;
      const email = (sess?.user?.email || "").trim().toLowerCase();
      const token = sess?.access_token || "";
      setSessionEmail(email);
      setAccessToken(token);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [applyOverviewPayload]);

  const resolvedEmail = (userEmail || sessionEmail || "").trim().toLowerCase();
  const hasRealFounderSession =
    FOUNDER_EMAIL_SET.has(resolvedEmail) && Boolean(accessToken);
  const isAuthorizedFounder =
    FOUNDER_EMAIL_SET.has(resolvedEmail) ||
    (isLocalhostHost && localPreviewUnlocked);

  // Live 6-second polling while on Founder HQ so incoming member DMs & tickets pop in live!
  useEffect(() => {
    if (!hasRealFounderSession || dataMode !== "live") return;
    const id = window.setInterval(() => {
      void fetchFounderMessengerCloud({ silent: true });
    }, 6000);
    return () => window.clearInterval(id);
  }, [hasRealFounderSession, dataMode, fetchFounderMessengerCloud]);

  const fetchLiveFounderOverview = useCallback(
    async (opts?: { forceStripeSync?: boolean; silent?: boolean }) => {
      const token = await getFreshToken();
      if (!token) return;

      setIsRefreshing(true);
      try {
        const qs = new URLSearchParams({
          window: timeWindow,
          ...(opts?.forceStripeSync ? { syncStripe: "1" } : {}),
        });

        const [res] = await Promise.all([
          fetch(`/api/founder/overview?${qs.toString()}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }),
          fetchFounderMessengerCloud({ silent: true }),
        ]);

        const payload = (await res.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;

        if (!res.ok || !payload.ok) {
          const errMsg = String(
            payload.error || `HTTP ${res.status} loading Founder HQ`
          );
          setLiveStatus((prev) => ({
            ...prev,
            loaded: true,
            error: errMsg,
          }));
          if (!opts?.silent) {
            showToast(errMsg);
          }
          return;
        }

        applyOverviewPayload(payload);

        if (!opts?.silent) {
          showToast(
            opts?.forceStripeSync
              ? "Live Supabase + Stripe revenue & inbox synced"
              : "Live Founder HQ telemetry updated"
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Network error syncing telemetry";
        setLiveStatus((prev) => ({ ...prev, loaded: true, error: msg }));
      } finally {
        setIsRefreshing(false);
      }
    },
    [
      getFreshToken,
      timeWindow,
      showToast,
      applyOverviewPayload,
      fetchFounderMessengerCloud,
    ]
  );

  const members = dataMode === "live" ? liveMembers : demoMembers;
  const ledger = dataMode === "live" ? liveLedger : demoLedger;

  // Resolve active Support Tickets source (Cloud Supabase in Live Mode, Context in Demo Mode)
  const effectiveSupportTickets = useMemo<SupportTicket[]>(() => {
    if (dataMode === "live" && cloudTickets !== null) {
      return cloudTickets;
    }
    return contextSupportTickets;
  }, [dataMode, cloudTickets, contextSupportTickets]);

  const effectiveOpenTicketsCount = useMemo(
    () =>
      effectiveSupportTickets.filter(
        (t) => t.status === "Open" || t.status === "In Progress"
      ).length,
    [effectiveSupportTickets]
  );

  // =========================================================
  // UNIFIED 1-ON-1 MEMBER CONVERSATION ROSTER + THREAD MAP
  // =========================================================
  const normalizedMessages = useMemo<CloudChatMessage[]>(() => {
    if (dataMode === "live" && (cloudMessages.length > 0 || cloudDirectory.length > 0)) {
      return cloudMessages;
    }
    // Fallback / Demo Mode threads mapped cleanly by sender/recipient
    return directMessages
      .filter((m) => {
        const rec = (m.recipientEmail || "").toLowerCase();
        return rec !== "all-members";
      })
      .map((m) => {
        const sEmail = (m.senderEmail || "").trim().toLowerCase();
        const rEmail = (m.recipientEmail || "").trim().toLowerCase();
        const threadEmail =
          m.senderRole === "client" && !FOUNDER_EMAIL_SET.has(sEmail)
            ? sEmail
            : rEmail;
        return {
          id: m.id,
          threadEmail,
          workspaceId: m.workspaceId,
          workspaceName: m.workspaceName,
          senderName: m.senderName,
          senderEmail: m.senderEmail,
          senderRole: m.senderRole,
          recipientEmail: m.recipientEmail,
          body: m.body,
          createdAt: m.createdAt,
          read: m.read,
        };
      })
      .filter(
        (m) => Boolean(m.threadEmail) && !FOUNDER_EMAIL_SET.has(m.threadEmail)
      );
  }, [dataMode, cloudMessages, cloudDirectory.length, directMessages]);

  const memberThreads = useMemo(() => {
    const rosterByEmail = new Map<
      string,
      {
        userId: string;
        email: string;
        fullName: string;
        companyName: string;
        avatarUrl: string;
        tier: PlanTier;
        workspaceId: string;
        messages: CloudChatMessage[];
        unreadCount: number;
        lastMessage: CloudChatMessage | null;
      }
    >();

    const normalizeTier = (raw?: string): PlanTier => {
      const t = String(raw || "free").toLowerCase();
      return t === "agency" ||
        t === "scale" ||
        t === "growth" ||
        t === "lifetime"
        ? t
        : "free";
    };

    // 1. Seed from Telemetry Members (liveMembers or demoMembers)
    for (const m of members) {
      const email = m.email.trim().toLowerCase();
      if (!email || FOUNDER_EMAIL_SET.has(email)) continue;
      rosterByEmail.set(email, {
        userId: m.id,
        email,
        fullName: m.name.trim() || email.split("@")[0],
        companyName:
          m.company &&
          m.company.toLowerCase() !== "voicel house view" &&
          m.company.toLowerCase() !== "voicel cell"
            ? m.company
            : `${m.name.trim() || email.split("@")[0]}'s Workspace`,
        avatarUrl: "",
        tier: m.tier,
        workspaceId: "house",
        messages: [],
        unreadCount: 0,
        lastMessage: null,
      });
    }

    // 2. Overlay rich Auth + Offer Nucleus Directory from /api/inbox (includes brand-new signups!)
    if (dataMode === "live") {
      for (const dir of cloudDirectory) {
        const email = dir.email.trim().toLowerCase();
        if (!email || FOUNDER_EMAIL_SET.has(email)) continue;
        const existing = rosterByEmail.get(email);
        rosterByEmail.set(email, {
          userId: dir.userId || existing?.userId || "",
          email,
          fullName: dir.fullName || existing?.fullName || email.split("@")[0],
          companyName:
            dir.companyName ||
            existing?.companyName ||
            `${dir.fullName || email.split("@")[0]}'s Business`,
          avatarUrl: dir.avatarUrl || existing?.avatarUrl || "",
          tier: existing?.tier || normalizeTier(dir.tier),
          workspaceId: dir.workspaceId || existing?.workspaceId || "house",
          messages: existing?.messages || [],
          unreadCount: existing?.unreadCount || 0,
          lastMessage: existing?.lastMessage || null,
        });
      }
    }

    // 3. Bucket every 1-on-1 message strictly into its own member's thread
    for (const msg of normalizedMessages) {
      const email = (msg.threadEmail || "").trim().toLowerCase();
      if (!email || FOUNDER_EMAIL_SET.has(email) || email === "all-members") {
        continue;
      }

      let entry = rosterByEmail.get(email);
      if (!entry) {
        const fallbackName =
          msg.senderRole === "client"
            ? msg.senderName
            : email.split("@")[0] || "Member";
        entry = {
          userId: msg.ownerId || "",
          email,
          fullName: fallbackName,
          companyName:
            msg.memberCompany ||
            (msg.workspaceName &&
            msg.workspaceName.toLowerCase() !== "voicel house view"
              ? msg.workspaceName
              : `${fallbackName}'s Business`),
          avatarUrl: msg.memberAvatarUrl || "",
          tier: "free",
          workspaceId: msg.workspaceId || "house",
          messages: [],
          unreadCount: 0,
          lastMessage: null,
        };
        rosterByEmail.set(email, entry);
      }

      if (!entry.avatarUrl && msg.memberAvatarUrl) {
        entry.avatarUrl = msg.memberAvatarUrl;
      }
      entry.messages.push(msg);
      entry.lastMessage = msg;
      if (msg.senderRole === "client" && !msg.read) {
        entry.unreadCount += 1;
      }
    }

    return Array.from(rosterByEmail.values()).sort((a, b) => {
      if (b.unreadCount !== a.unreadCount) return b.unreadCount - a.unreadCount;
      const aTime = a.lastMessage?.createdAtIso || "";
      const bTime = b.lastMessage?.createdAtIso || "";
      if (aTime !== bTime) return bTime.localeCompare(aTime);
      if (Boolean(b.lastMessage) !== Boolean(a.lastMessage)) {
        return b.lastMessage ? 1 : -1;
      }
      return a.companyName.localeCompare(b.companyName);
    });
  }, [members, dataMode, cloudDirectory, normalizedMessages]);

  const totalUnreadThreadsMessages = useMemo(
    () => memberThreads.reduce((sum, t) => sum + t.unreadCount, 0),
    [memberThreads]
  );

  const filteredMemberThreads = useMemo(() => {
    const q = memberRosterSearch.trim().toLowerCase();
    return memberThreads.filter((t) => {
      if (rosterFilterMode === "active" && t.messages.length === 0)
        return false;
      if (rosterFilterMode === "unread" && t.unreadCount === 0) return false;
      if (q) {
        const hay = `${t.companyName} ${t.fullName} ${t.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [memberThreads, memberRosterSearch, rosterFilterMode]);

  const activeChatThread = useMemo(() => {
    if (memberThreads.length === 0) return null;
    if (selectedChatEmail) {
      const exact = memberThreads.find((t) => t.email === selectedChatEmail);
      if (exact) return exact;
    }
    return filteredMemberThreads[0] || memberThreads[0] || null;
  }, [memberThreads, filteredMemberThreads, selectedChatEmail]);

  const markThreadRead = useCallback(
    async (threadEmail: string) => {
      const cleanEmail = threadEmail.trim().toLowerCase();
      if (!cleanEmail) return;

      setCloudMessages((prev) =>
        prev.map((m) =>
          m.threadEmail === cleanEmail ? { ...m, read: true } : m
        )
      );

      if (dataMode !== "live") return;
      const token = await getFreshToken();
      if (!token) return;

      await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "mark_messages_read",
          threadEmail: cleanEmail,
        }),
      }).catch(() => {});
    },
    [dataMode, getFreshToken]
  );

  const handleSelectMemberChat = useCallback(
    (email: string) => {
      const clean = email.trim().toLowerCase();
      setSelectedChatEmail(clean);
      setMobileChatThreadOpen(true);
      const thread = memberThreads.find((t) => t.email === clean);
      if (thread && thread.unreadCount > 0) {
        void markThreadRead(clean);
      }
    },
    [memberThreads, markThreadRead]
  );

  // Jump directly into a 1-on-1 chat from any Ticket or Member Card
  const jumpToMemberChat = useCallback(
    (email: string) => {
      const clean = email.trim().toLowerCase();
      if (!clean) return;
      setMemberRosterSearch("");
      setRosterFilterMode("all");
      setSelectedChatEmail(clean);
      setMobileChatThreadOpen(true);
      setActiveSectionTab("messages");
      void markThreadRead(clean);
    },
    [markThreadRead]
  );

  // Auto-mark active thread read if a new message arrives while viewing that exact chat + auto-scroll
  useEffect(() => {
    if (activeSectionTab !== "messages" || !activeChatThread) return;
    if (activeChatThread.unreadCount > 0) {
      void markThreadRead(activeChatThread.email);
    }
    chatScrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [
    activeSectionTab,
    activeChatThread,
    activeChatThread?.email,
    activeChatThread?.messages.length,
    activeChatThread?.unreadCount,
    markThreadRead,
  ]);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const openMemberDrawer = (member: FounderMemberRecord) => {
    setSelectedMemberId(member.id);
    setEditCompany(member.company);
    setEditSource(member.signupSource);
    setEditDetail(member.signupDetail);
  };

  const filteredFounderTickets = useMemo(() => {
    if (founderTicketFilter === "All") return effectiveSupportTickets;
    return effectiveSupportTickets.filter(
      (t) => t.status === founderTicketFilter
    );
  }, [founderTicketFilter, effectiveSupportTickets]);

  const activeFounderTicket = useMemo(() => {
    if (filteredFounderTickets.length === 0) return null;
    return (
      filteredFounderTickets.find((t) => t.id === selectedFounderTicketId) ||
      filteredFounderTickets[0]
    );
  }, [filteredFounderTickets, selectedFounderTicketId]);

  // =========================================================
  // GLOBAL AGGREGATED FOUNDER KPIs (100% PURE RENDER MATH)
  // =========================================================
  const analytics = useMemo(() => {
    const activeRecurringMembers = members.filter(
      (m) =>
        (m.tier === "agency" || m.tier === "scale" || m.tier === "growth") &&
        m.billingStatus !== "paused"
    );

    const liveMrrUsd = activeRecurringMembers.reduce(
      (sum, m) => sum + PLAN_CONFIG[m.tier].mrrUsd,
      0
    );
    const projectedArrUsd = liveMrrUsd * 12;

    const tierCounts: Record<PlanTier, { count: number; mrrUsd: number }> = {
      agency: { count: 0, mrrUsd: 0 },
      scale: { count: 0, mrrUsd: 0 },
      growth: { count: 0, mrrUsd: 0 },
      lifetime: { count: 0, mrrUsd: 0 },
      free: { count: 0, mrrUsd: 0 },
    };

    let unspentWalletFloatUsd = 0;
    let failedRechargesCount = 0;
    let churnRiskCount = 0;
    let totalClientCellsUnderMembers = 0;
    let totalRentedLines = 0;
    let totalAtRiskLines = 0;

    let winSubCash = 0;
    let winWalletLoaded = 0;
    let winZoeCalls = 0;
    let winZoeMinutes = 0;
    let winZoeRetail = 0;
    let winZoeWholesale = 0;

    let winVerifPaid = 0;
    let winVerifCached = 0;
    let winVerifRetail = 0;
    let winVerifWholesale = 0;

    let winDials = 0;
    let winConnects = 0;
    let winTalkMinutes = 0;
    let winTwilioRetail = 0;
    let winTwilioWholesale = 0;

    let winBlitzTotal = 0;
    let winCookerRuns = 0;
    let winMeetings = 0;

    for (const m of members) {
      tierCounts[m.tier].count += 1;
      if (m.billingStatus !== "paused") {
        tierCounts[m.tier].mrrUsd += PLAN_CONFIG[m.tier].mrrUsd;
      }

      unspentWalletFloatUsd += m.walletBalanceUsd;
      if (m.autoRechargeFailed || m.billingStatus === "past_due") {
        failedRechargesCount += 1;
      }
      if (m.daysInactive >= 7 && m.tier !== "free") {
        churnRiskCount += 1;
      }

      totalClientCellsUnderMembers += m.clientCellsCount;
      totalRentedLines += m.rentedNumbersCount;
      totalAtRiskLines += m.atRiskNumbersCount;

      const w = m.windows[timeWindow];
      winSubCash += w.subscriptionPaidUsd;
      winWalletLoaded += w.walletLoadedUsd;

      winZoeCalls += w.zoeCalls;
      winZoeMinutes += w.zoeMinutes;
      winZoeRetail += w.zoeSpendUsd;
      winZoeWholesale += w.zoeWholesaleUsd;

      winVerifPaid += w.verificationsPaid;
      winVerifCached += w.verificationsCached;
      winVerifRetail += w.verificationSpendUsd;
      winVerifWholesale += w.verificationWholesaleUsd;

      winDials += w.outboundDials;
      winConnects += w.liveConnects;
      winTalkMinutes += w.outboundMinutes;
      winTwilioRetail += w.twilioSpendUsd;
      winTwilioWholesale += w.twilioWholesaleUsd;

      winBlitzTotal += w.blitzTotal;
      winCookerRuns += w.cookerRuns;
      winMeetings += w.meetingsBooked;
    }

    const grossCashCollectedUsd = winSubCash + winWalletLoaded;
    const estimatedStripeFeesUsd = Number(
      (grossCashCollectedUsd * 0.0295).toFixed(2)
    );
    const totalWalletRetailBurnUsd =
      winZoeRetail + winVerifRetail + winTwilioRetail;
    const totalWholesaleCogsUsd =
      winZoeWholesale + winVerifWholesale + winTwilioWholesale;

    const trueNetProfitUsd =
      grossCashCollectedUsd - estimatedStripeFeesUsd - totalWholesaleCogsUsd;
    const netMarginPct =
      grossCashCollectedUsd > 0
        ? (trueNetProfitUsd / grossCashCollectedUsd) * 100
        : 0;

    const usageSpreadProfitUsd =
      totalWalletRetailBurnUsd - totalWholesaleCogsUsd;
    const usageMarkupMarginPct =
      totalWalletRetailBurnUsd > 0
        ? (usageSpreadProfitUsd / totalWalletRetailBurnUsd) * 100
        : 0;

    const duplicateCacheSavedWholesaleUsd = winVerifCached * 0.004;
    const payingMembersCount = members.filter((m) => m.tier !== "free").length;
    const arpuUsd =
      activeRecurringMembers.length > 0
        ? liveMrrUsd / activeRecurringMembers.length
        : 0;

    let startingMrrUsd = 0;
    let newMrrUsd = 0;
    let expansionMrrUsd = 0;
    let churnedMrrUsd = 0;

    if (dataMode === "live") {
      for (const m of members) {
        const tierMrr = PLAN_CONFIG[m.tier].mrrUsd;
        if (tierMrr <= 0) continue;
        if (m.billingStatus === "paused") {
          churnedMrrUsd += tierMrr;
        } else if (m.joinedAt >= THIRTY_DAYS_AGO_ISO) {
          newMrrUsd += tierMrr;
        } else {
          startingMrrUsd += tierMrr;
        }
      }
    } else {
      startingMrrUsd = Math.max(0, liveMrrUsd - 1694);
      newMrrUsd = 1694;
      expansionMrrUsd = 1000;
      churnedMrrUsd = 0;
    }

    const nrrPct =
      startingMrrUsd > 0
        ? ((startingMrrUsd + expansionMrrUsd - churnedMrrUsd) /
            startingMrrUsd) *
          100
        : 100;

    const attributionRows = (
      Object.keys(SIGNUP_CHANNEL_META) as SignupChannelKey[]
    )
      .map((channelKey) => {
        const channelMembers = members.filter(
          (m) => m.signupSource === channelKey
        );
        const payingInChannel = channelMembers.filter((m) => m.tier !== "free");
        const channelMrr = payingInChannel.reduce(
          (s, m) => s + PLAN_CONFIG[m.tier].mrrUsd,
          0
        );
        const channelLifetimeCash = channelMembers.reduce(
          (s, m) =>
            s +
            m.windows.lifetime.subscriptionPaidUsd +
            m.windows.lifetime.walletLoadedUsd +
            m.lifetimeLicensePaidUsd,
          0
        );

        const totalSignups =
          dataMode === "live"
            ? Math.max(
                channelMembers.length,
                toNum(liveChannelTotals[channelKey])
              )
            : SIGNUP_CHANNEL_META[channelKey].demoTotalSignups;

        const paidConvPct =
          totalSignups > 0 ? (payingInChannel.length / totalSignups) * 100 : 0;

        return {
          key: channelKey,
          label: SIGNUP_CHANNEL_META[channelKey].label,
          tagClass: SIGNUP_CHANNEL_META[channelKey].tagClass,
          totalSignups,
          activePaying: payingInChannel.length,
          paidConvPct,
          mrrUsd: channelMrr,
          lifetimeCashUsd: channelLifetimeCash,
        };
      })
      .sort(
        (a, b) =>
          b.mrrUsd - a.mrrUsd ||
          b.lifetimeCashUsd - a.lifetimeCashUsd ||
          b.totalSignups - a.totalSignups
      );

    return {
      liveMrrUsd,
      projectedArrUsd,
      payingMembersCount,
      arpuUsd,
      tierCounts,
      unspentWalletFloatUsd,
      failedRechargesCount,
      churnRiskCount,
      totalClientCellsUnderMembers,
      totalRentedLines,
      totalAtRiskLines,
      grossCashCollectedUsd,
      winSubCash,
      winWalletLoaded,
      estimatedStripeFeesUsd,
      totalWalletRetailBurnUsd,
      totalWholesaleCogsUsd,
      trueNetProfitUsd,
      netMarginPct,
      usageSpreadProfitUsd,
      usageMarkupMarginPct,
      winZoeCalls,
      winZoeMinutes,
      winZoeRetail,
      winZoeWholesale,
      winVerifPaid,
      winVerifCached,
      winVerifRetail,
      winVerifWholesale,
      duplicateCacheSavedWholesaleUsd,
      winDials,
      winConnects,
      winTalkMinutes,
      winTwilioRetail,
      winTwilioWholesale,
      winBlitzTotal,
      winCookerRuns,
      winMeetings,
      newMrrUsd,
      expansionMrrUsd,
      churnedMrrUsd,
      nrrPct,
      attributionRows,
    };
  }, [members, timeWindow, dataMode, liveChannelTotals]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return members
      .filter((m) => {
        if (q) {
          const hay = `${m.name} ${m.email} ${m.company} ${
            SIGNUP_CHANNEL_META[m.signupSource].label
          }`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        if (tierFilter === "churn_risk") {
          return m.daysInactive >= 7 && m.tier !== "free";
        }
        if (tierFilter === "past_due") {
          return m.billingStatus === "past_due" || m.autoRechargeFailed;
        }
        if (tierFilter === "top_spenders") {
          const w = m.windows[timeWindow];
          return (
            w.zoeSpendUsd + w.verificationSpendUsd + w.twilioSpendUsd >= 100 ||
            PLAN_CONFIG[m.tier].mrrUsd >= 997
          );
        }
        if (tierFilter !== "all") {
          return m.tier === tierFilter;
        }
        return true;
      })
      .sort((a, b) => {
        const wa = a.windows[timeWindow];
        const wb = b.windows[timeWindow];

        if (sortBy === "blitz") return wb.blitzTotal - wa.blitzTotal;
        if (sortBy === "dials") return wb.outboundDials - wa.outboundDials;
        if (sortBy === "cells") return b.clientCellsCount - a.clientCellsCount;
        if (sortBy === "newest") return b.joinedAt.localeCompare(a.joinedAt);

        const revA =
          PLAN_CONFIG[a.tier].mrrUsd +
          wa.walletLoadedUsd +
          wa.subscriptionPaidUsd;
        const revB =
          PLAN_CONFIG[b.tier].mrrUsd +
          wb.walletLoadedUsd +
          wb.subscriptionPaidUsd;
        return revB - revA;
      });
  }, [members, searchQuery, tierFilter, sortBy, timeWindow]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === "all") return ledger;
    return ledger.filter((item) => item.category === ledgerFilter);
  }, [ledger, ledgerFilter]);

  // =========================================================
  // GOD-MODE FOUNDER ACTIONS (LIVE SUPABASE + DEMO FALLBACK)
  // =========================================================
  const callLiveMemberAction = async (
    payload: Record<string, unknown>
  ): Promise<Record<string, unknown> | null> => {
    const token = await getFreshToken();
    if (!token) {
      showToast("Sign in as getvoicel@gmail.com to run live God-Mode actions.");
      return null;
    }

    const res = await fetch("/api/founder/member-action", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    if (!res.ok || !data.ok) {
      showToast(String(data.error || `Action failed (HTTP ${res.status})`));
      return null;
    }
    return data;
  };

  const handleGrantWalletCredit = async (
    memberId: string,
    amountUsd: number
  ) => {
    if (!Number.isFinite(amountUsd) || amountUsd <= 0) return;
    const target = members.find((m) => m.id === memberId);
    if (!target) return;

    if (dataMode === "live") {
      setBusyAction(`grant-${memberId}`);
      try {
        const res = await callLiveMemberAction({
          action: "grant_credit",
          memberId,
          amountUsd,
        });
        if (!res) return;

        const updatedBalance = toNum(res.walletBalanceUsd);
        setLiveMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  walletBalanceUsd: updatedBalance,
                  autoRechargeFailed: false,
                }
              : m
          )
        );

        setLiveLedger((prev) => [
          {
            id: String(res.transactionId || `tx-comp-${Date.now()}`),
            memberId: target.id,
            memberName: target.name,
            company: target.company,
            category: "comp",
            label: `Founder Bonus Wallet Credit Granted (+$${amountUsd.toFixed(
              2
            )})`,
            grossUsd: amountUsd,
            stripeFeeUsd: 0,
            netUsd: amountUsd,
            timestamp: "Just now · Founder HQ",
          },
          ...prev,
        ]);

        showToast(
          `Granted +$${amountUsd.toFixed(2)} live wallet credit to ${
            target.company
          }`
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }

    setDemoMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              walletBalanceUsd: Number(
                (m.walletBalanceUsd + amountUsd).toFixed(2)
              ),
              autoRechargeFailed: false,
            }
          : m
      )
    );
    setDemoLedger((prev) => [
      {
        id: `tx-demo-${Date.now()}`,
        memberId: target.id,
        memberName: target.name,
        company: target.company,
        category: "comp",
        label: `Demo Bonus Wallet Credit (+$${amountUsd.toFixed(2)})`,
        grossUsd: 0,
        stripeFeeUsd: 0,
        netUsd: 0,
        timestamp: "Just now · Demo Preview",
      },
      ...prev,
    ]);
    showToast(`Demo: Granted +$${amountUsd.toFixed(2)} to ${target.company}`);
  };

  const handleOverrideMemberTier = async (
    memberId: string,
    nextTier: PlanTier
  ) => {
    const target = members.find((m) => m.id === memberId);
    if (!target || target.tier === nextTier) return;

    if (dataMode === "live") {
      setBusyAction(`tier-${memberId}`);
      try {
        const res = await callLiveMemberAction({
          action: "override_tier",
          memberId,
          tier: nextTier,
        });
        if (!res) return;

        setLiveMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  tier: nextTier,
                  billingStatus: "active",
                  usagePaused: false,
                  lifetimeLicensePaidUsd: toNum(res.lifetimeLicensePaidUsd),
                }
              : m
          )
        );
        showToast(
          `Updated ${target.company} to ${PLAN_CONFIG[nextTier].shortLabel} in Supabase`
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }

    setDemoMembers((prev) =>
      prev.map((m) =>
        m.id === memberId ? { ...m, tier: nextTier, billingStatus: "active" } : m
      )
    );
    showToast(
      `Demo: Updated ${target.company} to ${PLAN_CONFIG[nextTier].shortLabel}`
    );
  };

  const handleTogglePauseMember = async (memberId: string) => {
    const target = members.find((m) => m.id === memberId);
    if (!target) return;
    const nextPaused = !target.usagePaused;

    if (dataMode === "live") {
      setBusyAction(`pause-${memberId}`);
      try {
        const res = await callLiveMemberAction({
          action: "toggle_pause",
          memberId,
          paused: nextPaused,
        });
        if (!res) return;

        setLiveMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  usagePaused: nextPaused,
                  billingStatus: nextPaused ? "paused" : "active",
                }
              : m
          )
        );
        showToast(
          nextPaused
            ? `Paused live Twilio & Vapi wallet burn for ${target.company}`
            : `Resumed live outreach & wallet usage for ${target.company}`
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }

    setDemoMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              usagePaused: nextPaused,
              billingStatus: nextPaused ? "paused" : "active",
            }
          : m
      )
    );
    showToast(
      nextPaused
        ? `Demo: Paused ${target.company}`
        : `Demo: Resumed ${target.company}`
    );
  };

  const handleSaveAttributionProfile = async (memberId: string) => {
    const target = members.find((m) => m.id === memberId);
    if (!target) return;

    if (dataMode === "live") {
      setBusyAction(`attr-${memberId}`);
      try {
        const res = await callLiveMemberAction({
          action: "update_attribution",
          memberId,
          companyName: editCompany.trim(),
          signupSource: editSource,
          signupDetail: editDetail.trim(),
        });
        if (!res) return;

        setLiveMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  company: editCompany.trim() || m.company,
                  signupSource: editSource,
                  signupDetail: editDetail.trim() || m.signupDetail,
                }
              : m
          )
        );
        showToast(
          `Saved company & attribution tag for ${editCompany || target.company}`
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }

    setDemoMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              company: editCompany.trim() || m.company,
              signupSource: editSource,
              signupDetail: editDetail.trim() || m.signupDetail,
            }
          : m
      )
    );
    showToast("Demo: Updated attribution tag");
  };

  const handleExportFounderCsv = () => {
    const headers = [
      "Member Name",
      "Email",
      "Company",
      "Plan Tier",
      "Monthly MRR ($)",
      "Signup Source",
      "Client Cells Underneath",
      "Rep Seats",
      "Leads Stored",
      "Rented Twilio Lines",
      "Wallet Balance ($)",
      `${timeWindow.toUpperCase()} Wallet Loaded ($)`,
      `${timeWindow.toUpperCase()} AI Zoe Spend ($)`,
      `${timeWindow.toUpperCase()} AI Zoe Minutes`,
      `${timeWindow.toUpperCase()} Phone Verifications (Paid)`,
      `${timeWindow.toUpperCase()} Phone Verifications ($0 Cache)`,
      `${timeWindow.toUpperCase()} Outbound Dials`,
      `${timeWindow.toUpperCase()} Outbound Talk Minutes`,
      `${timeWindow.toUpperCase()} 6-Ch Blitz Touches`,
      `${timeWindow.toUpperCase()} Meetings Booked`,
    ];

    const rows = members.map((m) => {
      const w = m.windows[timeWindow];
      return [
        m.name.trim(),
        m.email,
        m.company,
        PLAN_CONFIG[m.tier].shortLabel,
        PLAN_CONFIG[m.tier].mrrUsd,
        SIGNUP_CHANNEL_META[m.signupSource].label,
        m.clientCellsCount,
        m.repSeatsCount,
        m.totalLeadsStored,
        m.rentedNumbersCount,
        m.walletBalanceUsd.toFixed(2),
        w.walletLoadedUsd.toFixed(2),
        w.zoeSpendUsd.toFixed(2),
        w.zoeMinutes,
        w.verificationsPaid,
        w.verificationsCached,
        w.outboundDials,
        w.outboundMinutes,
        w.blitzTotal,
        w.meetingsBooked,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `voicel-founder-hq-${dataMode}-${timeWindow}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported voicel-founder-hq-${dataMode}-${timeWindow}.csv`);
  };

  // =========================================================
  // CLOUD + CONTEXT SUPPORT TICKET ACTIONS (REPLY & STATUS)
  // =========================================================
  const handleFounderTicketStatusChange = async (
    ticketId: string,
    status: SupportTicketStatus
  ) => {
    updateSupportTicketStatus(ticketId, status);

    if (dataMode !== "live") return;

    setCloudTickets((prev) =>
      prev
        ? prev.map((t) =>
            t.id === ticketId ? { ...t, status, updatedAt: "Just now" } : t
          )
        : prev
    );

    const token = await getFreshToken();
    if (!token) return;

    setIsUpdatingTicket(true);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "update_ticket_status",
          ticketId,
          status,
        }),
      });
      const saved = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !saved.ok) {
        showToast(String(saved.error || "Failed to update ticket status"));
        void fetchFounderMessengerCloud({ silent: true });
        return;
      }
      showToast(`Ticket marked ${status}`);
    } finally {
      setIsUpdatingTicket(false);
    }
  };

  const handleFounderTicketReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReply = founderTicketReply.trim();
    if (!activeFounderTicket || !cleanReply || isUpdatingTicket) return;

    const ticketId = activeFounderTicket.id;
    setFounderTicketReply("");
    replyToSupportTicket(ticketId, cleanReply, "founder");

    if (dataMode !== "live") return;

    const nowLabel = `Today · ${new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })}`;

    setCloudTickets((prev) =>
      prev
        ? prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: t.status === "Open" ? "In Progress" : t.status,
                  updatedAt: nowLabel,
                  replies: [
                    ...t.replies,
                    {
                      id: `rep-opt-${Date.now()}`,
                      authorName: "Arnold · Founder (Voicel)",
                      authorEmail: resolvedEmail || FOUNDER_EMAIL,
                      authorRole: "founder" as const,
                      body: cleanReply,
                      createdAt: nowLabel,
                    },
                  ],
                }
              : t
          )
        : prev
    );

    const token = await getFreshToken();
    if (!token) return;

    setIsUpdatingTicket(true);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "reply_ticket",
          ticketId,
          body: cleanReply,
        }),
      });
      const saved = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !saved.ok) {
        showToast(String(saved.error || "Failed to send ticket reply"));
        void fetchFounderMessengerCloud({ silent: true });
        return;
      }
      void fetchFounderMessengerCloud({ silent: true });
    } finally {
      setIsUpdatingTicket(false);
    }
  };

  // =========================================================
  // LOCKED 1-ON-1 FOUNDER -> MEMBER MESSAGE SENDER
  // =========================================================
  const submitFounder1on1Message = async () => {
    const clean = founderChatDraft.trim();
    if (!clean || !activeChatThread || isSendingChat) return;

    const targetEmail = activeChatThread.email;
    const targetUserId = activeChatThread.userId;
    const tempId = `dm-opt-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });

    const optimistic: CloudChatMessage = {
      id: tempId,
      ownerId: targetUserId || undefined,
      threadEmail: targetEmail,
      workspaceId: activeChatThread.workspaceId || "house",
      workspaceName: "Voicel Founder Desk",
      senderName: "Arnold · Founder (Voicel)",
      senderEmail: resolvedEmail || FOUNDER_EMAIL,
      senderRole: "founder",
      recipientEmail: targetEmail,
      memberCompany: activeChatThread.companyName,
      memberAvatarUrl: activeChatThread.avatarUrl,
      body: clean,
      createdAt: `Today · ${nowTime}`,
      createdAtIso: new Date().toISOString(),
      read: true,
    };

    setFounderChatDraft("");
    setCloudMessages((prev) => [...prev, optimistic]);

    if (dataMode !== "live") {
      showToast(`Demo message sent to ${activeChatThread.fullName}`);
      return;
    }

    setIsSendingChat(true);
    try {
      const token = await getFreshToken();
      if (!token) {
        showToast("Missing Founder session token — refresh and try again.");
        return;
      }

      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "send_message",
          body: clean,
          recipientEmail: targetEmail,
          recipientUserId: targetUserId,
          workspaceId: activeChatThread.workspaceId || "house",
          workspaceName: activeChatThread.companyName,
        }),
      });

      const saved = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;

      if (!res.ok || !saved.ok) {
        showToast(
          String(
            saved.error || `Failed to deliver message (HTTP ${res.status})`
          )
        );
        setCloudMessages((prev) => prev.filter((m) => m.id !== tempId));
        setFounderChatDraft(clean);
        return;
      }

      if (saved.message && typeof saved.message === "object") {
        const realMsg = saved.message as CloudChatMessage;
        setCloudMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? { ...realMsg, threadEmail: targetEmail } : m
          )
        );
      }
    } catch {
      showToast("Network error delivering 1-on-1 message.");
      setCloudMessages((prev) => prev.filter((m) => m.id !== tempId));
      setFounderChatDraft(clean);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleFounderSendDirectMessage = (e: React.FormEvent) => {
    e.preventDefault();
    void submitFounder1on1Message();
  };

  const handleFounderBroadcastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastBody.trim()) return;
    sendFounderBroadcast({
      title: broadcastTitle,
      body: broadcastBody,
      badge: broadcastBadge,
    });
    setBroadcastTitle("");
    setBroadcastBody("");
    setShowBroadcastModal(false);
  };

  // =========================================================
  // HARD FOUNDER ACCESS GATE (403 FOR ALL NON-FOUNDER USERS)
  // =========================================================
  if (!authChecked) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#11151A] px-5 py-3.5 text-xs font-mono text-slate-300">
          <RefreshCw className="w-4 h-4 animate-spin text-[#2DD4BF]" />
          <span>Verifying Founder JWT identity...</span>
        </div>
      </div>
    );
  }

  if (!isAuthorizedFounder) {
    return (
      <div className="max-w-lg mx-auto my-14 rounded-3xl border border-rose-500/30 bg-[#11151A] p-7 space-y-5 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center">
          <Lock className="w-5 h-5 text-rose-400" />
        </div>

        <div className="space-y-1.5">
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-400">
            403 · Founder Access Restricted
          </div>
          <h1 className="text-xl font-extrabold text-white">
            Locked exclusively to {FOUNDER_EMAIL}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            This telemetry route exposes master Stripe recurring revenue,
            wholesale Twilio/Vapi/PhoneValidator margins, support ticket desks,
            and customer God-Mode wallet controls. Sign in with{" "}
            <strong className="text-white">{FOUNDER_EMAIL}</strong> to unlock
            Founder HQ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] px-4 py-2.5 text-xs font-extrabold text-[#0B0D10]"
          >
            <span>Sign in as Founder</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0B0D10] hover:border-white/25 px-4 py-2.5 text-xs font-semibold text-slate-300"
          >
            <span>Back to Command</span>
          </Link>

          {isLocalhostHost && (
            <button
              type="button"
              onClick={() => {
                setLocalPreviewUnlocked(true);
                setDataMode("demo");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/12 hover:bg-amber-400/20 px-3.5 py-2.5 font-mono text-[11px] font-bold text-amber-300 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Unlock Localhost Demo Preview</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* TOP EXECUTIVE HEADER + LIVE CLOUD / DEMO MODE + TIME-WINDOW SWITCHER */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-3 border-b border-white/10">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-amber-300">
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            <span>Founder HQ · {FOUNDER_EMAIL}</span>

            {dataMode === "live" ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-400/15 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <CheckCircle2 className="w-3 h-3" />
                <span>
                  Live Supabase
                  {liveStatus.stripeConfigured ? " + Stripe Synced" : ""}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                <EyeOff className="w-3 h-3" />
                <span>Build-in-Public Demo Mode (Customer Emails Hidden)</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Founder Command, Tickets, Messages &amp; Telemetry
          </h1>
          <p className="text-xs text-slate-400">
            Master subscription MRR/ARR, wholesale Vapi · Twilio ·
            PhoneValidator spread, dedicated Support Ticket Desk, and 1-on-1
            iOS Member Messenger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-white/12 bg-[#11151A] p-1">
            <button
              type="button"
              onClick={() => {
                if (!hasRealFounderSession) {
                  showToast(
                    "Sign in as getvoicel@gmail.com to view Live Cloud data."
                  );
                  return;
                }
                setDataMode("live");
                void fetchLiveFounderOverview({ silent: true });
              }}
              className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                dataMode === "live"
                  ? "bg-emerald-400 text-[#0B0D10]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Live Cloud
            </button>
            <button
              type="button"
              onClick={() => setDataMode("demo")}
              title="Safe sample cohort for X / YouTube videos"
              className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                dataMode === "demo"
                  ? "bg-amber-300 text-[#0B0D10]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Demo Mode
            </button>
          </div>

          <div className="inline-flex items-center rounded-xl border border-white/12 bg-[#11151A] p-1">
            {TIME_WINDOWS.map((win) => {
              const active = timeWindow === win.key;
              return (
                <button
                  key={win.key}
                  type="button"
                  onClick={() => setTimeWindow(win.key)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#2DD4BF] text-[#0B0D10]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {win.shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => {
              if (dataMode === "live") {
                void fetchLiveFounderOverview({ forceStripeSync: true });
              } else {
                showToast("Demo cohort refreshed");
              }
            }}
            title="Reconcile live Stripe subscriptions & charges with Supabase"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 px-3 py-2 text-xs font-semibold text-slate-200 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#2DD4BF] ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span className="hidden sm:inline">Sync Stripe &amp; DB</span>
          </button>

          <button
            type="button"
            onClick={handleExportFounderCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/40 px-3 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* =========================================================
          3-TAB FOUNDER COMMAND SWITCHER
          ========================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setActiveSectionTab("telemetry")}
          className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer flex items-center justify-between ${
            activeSectionTab === "telemetry"
              ? "bg-[#2DD4BF]/12 border-[#2DD4BF]"
              : "bg-[#11151A] border-white/8 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0D10] border border-white/10 flex items-center justify-center text-[#2DD4BF]">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                1. Revenue &amp; Member Telemetry
              </div>
              <div className="text-[11px] text-slate-400">
                MRR/ARR, Money Trail &amp; God-Mode Cards
              </div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-white/8 font-mono text-[10px] font-bold text-slate-200">
            {members.length} members
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSectionTab("tickets");
            void fetchFounderMessengerCloud();
          }}
          className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer flex items-center justify-between ${
            activeSectionTab === "tickets"
              ? "bg-amber-400/12 border-amber-400"
              : "bg-[#11151A] border-white/8 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0D10] border border-white/10 flex items-center justify-center text-amber-300">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                2. Founder Support Tickets Desk
              </div>
              <div className="text-[11px] text-slate-400">
                Reply, escalate &amp; 1-click close tickets
              </div>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-extrabold ${
              effectiveOpenTicketsCount > 0
                ? "bg-amber-300 text-[#0B0D10]"
                : "bg-white/8 text-slate-300"
            }`}
          >
            {effectiveOpenTicketsCount} open
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSectionTab("messages");
            void fetchFounderMessengerCloud();
          }}
          className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer flex items-center justify-between ${
            activeSectionTab === "messages"
              ? "bg-[#2DD4BF]/12 border-[#2DD4BF]"
              : "bg-[#11151A] border-white/8 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0D10] border border-white/10 flex items-center justify-center text-[#2DD4BF]">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                3. Direct Messages &amp; Broadcasts
              </div>
              <div className="text-[11px] text-slate-400">
                iOS 1-on-1 member chats &amp; Bell alerts
              </div>
            </div>
          </div>
          {totalUnreadThreadsMessages > 0 ? (
            <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF] text-[#0B0D10] font-mono text-[10px] font-extrabold">
              {totalUnreadThreadsMessages} new
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-white/8 font-mono text-[10px] font-bold text-slate-300">
              {memberThreads.length} members
            </span>
          )}
        </button>
      </div>

      {/* =========================================================
          SECTION TAB 2: DEDICATED FOUNDER SUPPORT TICKETS DESK
          ========================================================= */}
      {activeSectionTab === "tickets" && (
        <div className="space-y-4">
          <div className="bg-[#11151A] border border-white/10 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                ["All", "Open", "In Progress", "Closed"] as (
                  | "All"
                  | SupportTicketStatus
                )[]
              ).map((st) => {
                const active = founderTicketFilter === st;
                const cnt =
                  st === "All"
                    ? effectiveSupportTickets.length
                    : effectiveSupportTickets.filter((t) => t.status === st)
                        .length;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFounderTicketFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? "bg-amber-400/15 border-amber-400 text-amber-300"
                        : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                    }`}
                  >
                    {st} ({cnt})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-slate-400 hidden sm:inline">
                Founder Ticket Controls · Live Cloud Sync
              </span>
              <button
                type="button"
                disabled={isSyncingChat}
                onClick={() => void fetchFounderMessengerCloud()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0B0D10] hover:border-amber-400/40 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 text-amber-300 ${
                    isSyncingChat ? "animate-spin" : ""
                  }`}
                />
                <span>Refresh Tickets</span>
              </button>
            </div>
          </div>

          {filteredFounderTickets.length === 0 ? (
            <div className="bg-[#11151A] border border-white/10 rounded-2xl p-12 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-white">
                Zero {founderTicketFilter === "All" ? "" : founderTicketFilter}{" "}
                tickets in the queue
              </div>
              <p className="text-xs text-slate-400">
                Any ticket opened by a member inside{" "}
                <Link
                  href="/inbox?tab=tickets"
                  className="text-[#2DD4BF] underline"
                >
                  /inbox
                </Link>{" "}
                appears right here for you to reply and close.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Ticket Queue List */}
              <div className="lg:col-span-5 bg-[#11151A] border border-white/10 rounded-2xl p-3 space-y-2 max-h-128 overflow-y-auto">
                {filteredFounderTickets.map((tkt) => {
                  const selected = activeFounderTicket?.id === tkt.id;
                  return (
                    <div
                      key={tkt.id}
                      onClick={() => setSelectedFounderTicketId(tkt.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter")
                          setSelectedFounderTicketId(tkt.id);
                      }}
                      className={`rounded-xl p-3.5 border transition-colors cursor-pointer space-y-1.5 ${
                        selected
                          ? "bg-amber-400/10 border-amber-400/60"
                          : "bg-[#0B0D10] border-white/8 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-extrabold text-amber-300">
                          {tkt.ticketNumber}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${ticketPriorityClass(
                              tkt.priority
                            )}`}
                          >
                            {tkt.priority}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${ticketStatusClass(
                              tkt.status
                            )}`}
                          >
                            {tkt.status}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-bold text-white line-clamp-1">
                        {tkt.subject}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="truncate">
                          {tkt.clientName} ({tkt.workspaceName})
                        </span>
                        <span className="font-mono text-[10px] shrink-0 ml-2">
                          {tkt.updatedAt}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Active Ticket Inspector + 1-Click Close / Status Controls */}
              {activeFounderTicket && (
                <div className="lg:col-span-7 bg-[#11151A] border border-white/10 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-white/8">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-amber-300">
                            {activeFounderTicket.ticketNumber}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${ticketStatusClass(
                              activeFounderTicket.status
                            )}`}
                          >
                            {activeFounderTicket.status}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${ticketPriorityClass(
                              activeFounderTicket.priority
                            )}`}
                          >
                            {activeFounderTicket.priority}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/6 font-mono text-[10px] text-slate-300">
                            {activeFounderTicket.category}
                          </span>
                        </div>

                        <h2 className="text-base font-bold text-white">
                          {activeFounderTicket.subject}
                        </h2>
                        <p className="text-[11px] text-slate-400">
                          Member:{" "}
                          <strong className="text-white">
                            {activeFounderTicket.clientName}
                          </strong>{" "}
                          ({activeFounderTicket.clientEmail}) · Cell:{" "}
                          <span className="text-[#2DD4BF]">
                            {activeFounderTicket.workspaceName}
                          </span>
                        </p>
                      </div>

                      {/* Founder 1-Click Status Actions */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            jumpToMemberChat(activeFounderTicket.clientEmail)
                          }
                          className="rounded-xl bg-[#0B0D10] hover:bg-white/8 border border-white/12 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
                        >
                          Message 1-on-1 →
                        </button>

                        {(() => {
                          const matchedMember = members.find(
                            (m) =>
                              m.email.toLowerCase() ===
                              activeFounderTicket.clientEmail.toLowerCase()
                          );
                          return matchedMember ? (
                            <button
                              type="button"
                              onClick={() => openMemberDrawer(matchedMember)}
                              className="rounded-xl bg-[#0B0D10] hover:bg-white/8 border border-white/12 px-2.5 py-1.5 text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
                            >
                              Member God-Mode ↗
                            </button>
                          ) : null;
                        })()}

                        {activeFounderTicket.status !== "In Progress" &&
                          activeFounderTicket.status !== "Closed" && (
                            <button
                              type="button"
                              disabled={isUpdatingTicket}
                              onClick={() =>
                                void handleFounderTicketStatusChange(
                                  activeFounderTicket.id,
                                  "In Progress"
                                )
                              }
                              className="rounded-xl bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/40 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-[#2DD4BF] cursor-pointer"
                            >
                              Mark In Progress
                            </button>
                          )}

                        {activeFounderTicket.status !== "Closed" ? (
                          <button
                            type="button"
                            disabled={isUpdatingTicket}
                            onClick={() =>
                              void handleFounderTicketStatusChange(
                                activeFounderTicket.id,
                                "Closed"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-[#0B0D10] px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Close Ticket</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isUpdatingTicket}
                            onClick={() =>
                              void handleFounderTicketStatusChange(
                                activeFounderTicket.id,
                                "Open"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Reopen Ticket</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Original Description */}
                    <div className="rounded-xl bg-[#0B0D10] border border-white/10 p-4 space-y-1 text-xs">
                      <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                        <span>
                          MEMBER SUBMISSION · {activeFounderTicket.clientName}
                        </span>
                        <span>{activeFounderTicket.createdAt}</span>
                      </div>
                      <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                        {activeFounderTicket.description}
                      </p>
                    </div>

                    {/* Thread Replies */}
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {activeFounderTicket.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={`rounded-xl p-3.5 border text-xs space-y-1 ${
                            rep.authorRole === "founder"
                              ? "bg-[#101C1F] border-[#2DD4BF]/40"
                              : "bg-[#0B0D10] border-white/8"
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span
                              className={
                                rep.authorRole === "founder"
                                  ? "text-[#2DD4BF] font-bold"
                                  : "text-white font-bold"
                              }
                            >
                              {rep.authorName}
                            </span>
                            <span className="text-slate-500">
                              {rep.createdAt}
                            </span>
                          </div>
                          <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                            {rep.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Reply Templates + Founder Reply Form */}
                  <div className="space-y-2 pt-3 border-t border-white/8">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {FOUNDER_QUICK_REPLIES.map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => setFounderTicketReply(tpl)}
                          className="px-2.5 py-1 rounded-lg bg-[#0B0D10] hover:bg-white/8 border border-white/10 text-[10px] text-slate-300 whitespace-nowrap cursor-pointer"
                        >
                          {tpl.slice(0, 48)}...
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => void handleFounderTicketReplySubmit(e)}
                      className="flex items-end gap-2"
                    >
                      <textarea
                        rows={2}
                        value={founderTicketReply}
                        onChange={(e) => setFounderTicketReply(e.target.value)}
                        placeholder="Send official Founder reply (auto-marks Open tickets as In Progress)..."
                        className="flex-1 bg-[#0B0D10] border border-white/12 rounded-xl p-3 text-xs text-white outline-none focus:border-[#2DD4BF] resize-none"
                      />
                      <button
                        type="submit"
                        disabled={!founderTicketReply.trim() || isUpdatingTicket}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-4 py-3 cursor-pointer"
                      >
                        {isUpdatingTicket ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Send Reply</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          SECTION TAB 3: FULL-WIDTH 2-PANE iOS 1-ON-1 MEMBER MESSENGER
          ========================================================= */}
      {activeSectionTab === "messages" && (
        <div className="space-y-3">
          {/* Top Messenger Action Bar */}
          <div className="rounded-2xl border border-white/10 bg-[#11151A] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 flex items-center justify-center text-[#2DD4BF]">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-white flex items-center gap-2">
                  <span>1-on-1 Member Messenger</span>
                  <span className="rounded-full bg-emerald-400/15 border border-emerald-400/35 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    Isolated Per-Account Threads
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Search any member by business name, account holder, or email
                  and message them 1-on-1 privately.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSyncingChat}
                onClick={() => void fetchFounderMessengerCloud()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0B0D10] hover:border-[#2DD4BF]/40 px-3 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#2DD4BF] ${
                    isSyncingChat ? "animate-spin" : ""
                  }`}
                />
                <span>Refresh Chats</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBroadcastModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#0B0D10] px-3.5 py-2 text-xs font-extrabold cursor-pointer shadow-lg shadow-amber-400/10"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Send Broadcast Alert</span>
              </button>
            </div>
          </div>

          {/* Full-Width 2-Pane Split iMessage Shell */}
          <div className="rounded-3xl border border-white/12 bg-[#11151A] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px] shadow-2xl">
            {/* LEFT PANE (4 Cols): Searchable Member Directory & Conversations */}
            <div
              className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#0E1217] flex-col h-[620px] ${
                mobileChatThreadOpen ? "hidden lg:flex" : "flex"
              }`}
            >
              {/* Search & Filter Header */}
              <div className="p-3.5 border-b border-white/8 space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberRosterSearch}
                    onChange={(e) => setMemberRosterSearch(e.target.value)}
                    placeholder="Search company, member name, email..."
                    className="w-full rounded-2xl border border-white/10 bg-[#0B0D10] pl-8 pr-8 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                  {memberRosterSearch && (
                    <button
                      type="button"
                      onClick={() => setMemberRosterSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {(
                    [
                      {
                        key: "all",
                        label: `All Members (${memberThreads.length})`,
                      },
                      {
                        key: "active",
                        label: `Active (${
                          memberThreads.filter((t) => t.messages.length > 0)
                            .length
                        })`,
                      },
                      {
                        key: "unread",
                        label: `Unread (${
                          memberThreads.filter((t) => t.unreadCount > 0).length
                        })`,
                      },
                    ] as { key: RosterFilterMode; label: string }[]
                  ).map((tab) => {
                    const active = rosterFilterMode === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setRosterFilterMode(tab.key)}
                        className={`flex-1 rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                          active
                            ? "bg-[#2DD4BF] text-[#0B0D10]"
                            : "bg-[#0B0D10] border border-white/8 text-slate-400 hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable iOS Contact List */}
              <div className="flex-1 overflow-y-auto divide-y divide-white/6">
                {filteredMemberThreads.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <Users className="w-6 h-6 text-slate-500 mx-auto" />
                    <div className="text-xs font-bold text-white">
                      No matching members found
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Try clearing your search or switching back to All Members.
                    </p>
                  </div>
                ) : (
                  filteredMemberThreads.map((thread) => {
                    const isSelected = activeChatThread?.email === thread.email;
                    const plan = PLAN_CONFIG[thread.tier];
                    const lastMsg = thread.lastMessage;

                    return (
                      <button
                        key={thread.email}
                        type="button"
                        onClick={() => handleSelectMemberChat(thread.email)}
                        className={`w-full px-3.5 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#2DD4BF]/14 border-l-2 border-l-[#2DD4BF]"
                            : "hover:bg-white/4"
                        }`}
                      >
                        <div className="relative">
                          <MemberBusinessAvatar
                            avatarUrl={thread.avatarUrl}
                            company={thread.companyName}
                            fullName={thread.fullName}
                            email={thread.email}
                            sizeClass="w-11 h-11 text-xs"
                          />
                          {thread.unreadCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#2DD4BF] text-[#0B0D10] font-mono text-[10px] font-extrabold flex items-center justify-center shadow">
                              {thread.unreadCount}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-white truncate">
                              {thread.companyName}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500 shrink-0">
                              {lastMsg
                                ? lastMsg.createdAt.replace("Today · ", "")
                                : "New"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 truncate">
                            <span className="font-semibold truncate">
                              {thread.fullName}
                            </span>
                            <span className="text-slate-600">·</span>
                            <span
                              className={`rounded px-1.5 py-0.2 font-mono text-[9px] font-bold ${plan.badgeClass}`}
                            >
                              {thread.tier === "free"
                                ? "Free"
                                : thread.tier.toUpperCase()}
                            </span>
                          </div>

                          <p
                            className={`text-[11px] truncate ${
                              thread.unreadCount > 0
                                ? "text-white font-semibold"
                                : "text-slate-400"
                            }`}
                          >
                            {lastMsg
                              ? `${
                                  lastMsg.senderRole === "founder" ? "You: " : ""
                                }${lastMsg.body}`
                              : `Start 1-on-1 chat with ${thread.fullName}`}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* RIGHT PANE (8 Cols): Isolated 1-on-1 iOS Bubble Thread */}
            <div
              className={`lg:col-span-8 flex-col h-[620px] bg-[#0B0D10] ${
                mobileChatThreadOpen ? "flex" : "hidden lg:flex"
              }`}
            >
              {activeChatThread ? (
                <>
                  {/* Sticky iOS Contact Header */}
                  <div className="px-4 sm:px-5 py-3.5 bg-[#11151A]/95 backdrop-blur-md border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setMobileChatThreadOpen(false)}
                        className="lg:hidden p-1.5 rounded-xl bg-[#0B0D10] border border-white/10 text-slate-300 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>

                      <MemberBusinessAvatar
                        avatarUrl={activeChatThread.avatarUrl}
                        company={activeChatThread.companyName}
                        fullName={activeChatThread.fullName}
                        email={activeChatThread.email}
                        sizeClass="w-10 h-10 text-xs"
                      />

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-white truncate">
                            {activeChatThread.companyName}
                          </h3>
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                              PLAN_CONFIG[activeChatThread.tier].badgeClass
                            }`}
                          >
                            {PLAN_CONFIG[activeChatThread.tier].shortLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          Account Holder:{" "}
                          <strong className="text-slate-200">
                            {activeChatThread.fullName}
                          </strong>{" "}
                          ·{" "}
                          <span className="font-mono text-slate-400">
                            {activeChatThread.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(() => {
                        const memberTicketCount =
                          effectiveSupportTickets.filter(
                            (t) =>
                              t.clientEmail.trim().toLowerCase() ===
                              activeChatThread.email
                          ).length;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              const firstTkt = effectiveSupportTickets.find(
                                (t) =>
                                  t.clientEmail.trim().toLowerCase() ===
                                  activeChatThread.email
                              );
                              if (firstTkt) {
                                setFounderTicketFilter("All");
                                setSelectedFounderTicketId(firstTkt.id);
                              }
                              setActiveSectionTab("tickets");
                            }}
                            className="rounded-xl border border-white/12 bg-[#0B0D10] hover:border-amber-400/40 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 cursor-pointer"
                          >
                            Tickets ({memberTicketCount})
                          </button>
                        );
                      })()}

                      {(() => {
                        const matchedTelemetry = members.find(
                          (m) =>
                            m.email.trim().toLowerCase() ===
                            activeChatThread.email
                        );
                        return matchedTelemetry ? (
                          <button
                            type="button"
                            onClick={() => openMemberDrawer(matchedTelemetry)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 hover:bg-[#2DD4BF]/20 px-2.5 py-1.5 text-[11px] font-bold text-[#2DD4BF] cursor-pointer"
                          >
                            <span>God-Mode</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        ) : null;
                      })()}
                    </div>
                  </div>

                  {/* Scrollable iMessage Bubble Stream */}
                  <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3">
                    {activeChatThread.messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-3 py-10">
                        <MemberBusinessAvatar
                          avatarUrl={activeChatThread.avatarUrl}
                          company={activeChatThread.companyName}
                          fullName={activeChatThread.fullName}
                          email={activeChatThread.email}
                          sizeClass="w-16 h-16 text-base"
                        />
                        <div className="space-y-1">
                          <div className="text-sm font-extrabold text-white">
                            {activeChatThread.companyName}
                          </div>
                          <div className="text-xs text-slate-300">
                            {activeChatThread.fullName} ·{" "}
                            <span className="font-mono text-slate-400">
                              {activeChatThread.email}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 pt-1">
                            No messages in this 1-on-1 conversation yet. Send a
                            direct message below and it will land straight in{" "}
                            {activeChatThread.fullName}&apos;s /inbox.
                          </p>
                        </div>
                      </div>
                    ) : (
                      activeChatThread.messages.map((msg) => {
                        const isFromFounder = msg.senderRole === "founder";
                        return (
                          <div
                            key={msg.id}
                            className={`flex items-end gap-2.5 ${
                              isFromFounder ? "justify-end" : "justify-start"
                            }`}
                          >
                            {!isFromFounder && (
                              <MemberBusinessAvatar
                                avatarUrl={activeChatThread.avatarUrl}
                                company={activeChatThread.companyName}
                                fullName={activeChatThread.fullName}
                                email={activeChatThread.email}
                                sizeClass="w-7 h-7 text-[10px]"
                              />
                            )}

                            <div
                              className={`max-w-[78%] sm:max-w-md flex flex-col ${
                                isFromFounder ? "items-end" : "items-start"
                              }`}
                            >
                              <div
                                className={`px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-sm ${
                                  isFromFounder
                                    ? "rounded-2xl rounded-br-sm bg-gradient-to-br from-[#2DD4BF] to-emerald-400 text-[#071312] font-semibold"
                                    : "rounded-2xl rounded-bl-sm bg-[#1A2029] border border-white/10 text-slate-100"
                                }`}
                              >
                                {msg.body}
                              </div>

                              <div className="flex items-center gap-1 mt-1 px-1 font-mono text-[10px] text-slate-500">
                                <span>{msg.createdAt}</span>
                                {isFromFounder && (
                                  <CheckCheck className="w-3 h-3 text-[#2DD4BF]" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatScrollEndRef} />
                  </div>

                  {/* Quick Replies Bar + iOS Pill Composer */}
                  <div className="bg-[#11151A] border-t border-white/10 p-3 space-y-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {FOUNDER_QUICK_REPLIES.map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => setFounderChatDraft(tpl)}
                          className="px-2.5 py-1 rounded-full bg-[#0B0D10] hover:bg-white/8 border border-white/10 text-[10px] text-slate-300 whitespace-nowrap cursor-pointer"
                        >
                          {tpl.slice(0, 46)}...
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={handleFounderSendDirectMessage}
                      className="flex items-end gap-2"
                    >
                      <textarea
                        rows={2}
                        value={founderChatDraft}
                        onChange={(e) => setFounderChatDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void submitFounder1on1Message();
                          }
                        }}
                        placeholder={`Message ${activeChatThread.fullName} (${activeChatThread.companyName})...`}
                        className="flex-1 bg-[#0B0D10] border border-white/12 rounded-2xl px-4 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF] resize-none"
                      />
                      <button
                        type="submit"
                        disabled={!founderChatDraft.trim() || isSendingChat}
                        className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-4 py-3 cursor-pointer shrink-0"
                      >
                        {isSendingChat ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-center text-xs text-slate-400">
                  Select a member from the left directory to start a 1-on-1
                  conversation.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SLIDE-OVER FOUNDER BROADCAST MEGAPHONE MODAL
          ========================================================= */}
      {showBroadcastModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl border border-amber-400/40 bg-[#11151A] p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Platform Notification Bell Megaphone</span>
                </div>
                <h3 className="text-lg font-extrabold text-white">
                  Send Founder Broadcast Alert
                </h3>
                <p className="text-slate-400 leading-relaxed">
                  Pushes an official announcement to every member&apos;s top-bar
                  Notification Bell without mixing into your 1-on-1 chats.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBroadcastModal(false)}
                className="p-2 rounded-xl bg-[#0B0D10] border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFounderBroadcastSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">Badge Pill</label>
                <input
                  type="text"
                  value={broadcastBadge}
                  onChange={(e) => setBroadcastBadge(e.target.value)}
                  placeholder="Founder Update"
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Broadcast Headline
                </label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="e.g. AI Chloe Autonomous Operator + Pre-Verify Dedupe Now Live!"
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Announcement Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  placeholder="Write your announcement or Founding 25 spot update..."
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  className="rounded-xl border border-white/12 bg-[#0B0D10] px-4 py-2.5 font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#0B0D10] font-extrabold px-5 py-2.5 cursor-pointer"
                >
                  <Megaphone className="w-4 h-4" />
                  <span>Push Broadcast to All Members</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          SECTION TAB 1: EXISTING REVENUE, MONEY TRAIL & MEMBER TELEMETRY
          ========================================================= */}
      {activeSectionTab === "telemetry" && (
        <>
          {dataMode === "live" && liveStatus.error && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
                <span>{liveStatus.error}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  void fetchLiveFounderOverview({ forceStripeSync: true })
                }
                className="rounded-xl bg-rose-500/25 hover:bg-rose-500/35 px-3 py-1.5 font-mono text-[11px] font-bold text-white cursor-pointer"
              >
                Retry Live Sync
              </button>
            </div>
          )}

          {/* ZONE 1: EXECUTIVE REVENUE, TIER HEADCOUNT & NET MARGIN STRIP */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Live MRR &amp; Projected ARR
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                  <TrendingUp className="w-3 h-3" />
                  {dataMode === "live" ? "Live Recurring" : "+23.4% MoM"}
                </span>
              </div>

              <div>
                <div className="font-mono text-3xl font-extrabold text-white tabular-nums">
                  {fmtUsd(analytics.liveMrrUsd)}
                  <span className="text-xs font-normal text-slate-400">
                    /mo
                  </span>
                </div>
                <div className="font-mono text-xs text-[#2DD4BF] font-bold mt-1 tabular-nums">
                  Projected ARR: {fmtUsd(analytics.projectedArrUsd)}/yr
                </div>
              </div>

              <div className="pt-2 border-t border-white/8 flex items-center justify-between text-[11px] text-slate-400">
                <span>ARPU (Recurring):</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {fmtUsd(analytics.arpuUsd)}/mo
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Active Members By Tier
                </span>
                <Users className="w-4 h-4 text-[#2DD4BF]" />
              </div>

              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-3xl font-extrabold text-white tabular-nums">
                    {analytics.payingMembersCount}
                  </span>
                  <span className="text-xs text-slate-400 ml-1.5">
                    paying (+{analytics.tierCounts.free.count} free)
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-300">
                  {analytics.totalClientCellsUnderMembers} client cells
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setTierFilter((t) => (t === "agency" ? "all" : "agency"))
                  }
                  className="flex items-center justify-between rounded-lg border border-white/8 bg-[#0B0D10] hover:border-[#2DD4BF]/40 px-2.5 py-1 text-left cursor-pointer"
                >
                  <span className="text-[#2DD4BF] font-bold">
                    Agency $1,997
                  </span>
                  <span className="font-mono font-bold text-white">
                    {analytics.tierCounts.agency.count}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTierFilter((t) => (t === "scale" ? "all" : "scale"))
                  }
                  className="flex items-center justify-between rounded-lg border border-white/8 bg-[#0B0D10] hover:border-sky-400/40 px-2.5 py-1 text-left cursor-pointer"
                >
                  <span className="text-sky-300 font-bold">Scale $997</span>
                  <span className="font-mono font-bold text-white">
                    {analytics.tierCounts.scale.count}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTierFilter((t) => (t === "growth" ? "all" : "growth"))
                  }
                  className="flex items-center justify-between rounded-lg border border-white/8 bg-[#0B0D10] hover:border-indigo-400/40 px-2.5 py-1 text-left cursor-pointer"
                >
                  <span className="text-indigo-300 font-bold">Growth $697</span>
                  <span className="font-mono font-bold text-white">
                    {analytics.tierCounts.growth.count}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTierFilter((t) =>
                      t === "lifetime" ? "all" : "lifetime"
                    )
                  }
                  className="flex items-center justify-between rounded-lg border border-white/8 bg-[#0B0D10] hover:border-amber-400/40 px-2.5 py-1 text-left cursor-pointer"
                >
                  <span className="text-amber-300 font-bold">Lifetime 1x</span>
                  <span className="font-mono font-bold text-white">
                    {analytics.tierCounts.lifetime.count}
                  </span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  True Net Profit ({timeWindow.toUpperCase()})
                </span>
                <span className="rounded-lg bg-emerald-400/15 border border-emerald-400/35 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  {analytics.netMarginPct.toFixed(1)}% Net
                </span>
              </div>

              <div>
                <div className="font-mono text-3xl font-extrabold text-emerald-300 tabular-nums">
                  {fmtUsd(analytics.trueNetProfitUsd, 0)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Gross Cash:{" "}
                  <strong className="text-white font-mono">
                    {fmtUsd(analytics.grossCashCollectedUsd, 0)}
                  </strong>{" "}
                  (Sub {fmtUsd(analytics.winSubCash, 0)} + Wallet{" "}
                  {fmtUsd(analytics.winWalletLoaded, 0)})
                </div>
              </div>

              <div className="pt-2 border-t border-white/8 flex items-center justify-between text-[11px] text-slate-400">
                <span>Wholesale COGS + Stripe:</span>
                <span className="font-mono font-bold text-rose-300 tabular-nums">
                  -
                  {fmtUsd(
                    analytics.totalWholesaleCogsUsd +
                      analytics.estimatedStripeFeesUsd,
                    0
                  )}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  NRR &amp; Risk Watchdog
                </span>
                <span className="rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                  {analytics.nrrPct.toFixed(1)}% NRR
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
                <div className="rounded-lg bg-[#0B0D10] border border-white/8 p-2">
                  <div className="text-[9px] uppercase text-slate-400">
                    New 30D
                  </div>
                  <div className="text-emerald-300 font-bold">
                    +{fmtUsd(analytics.newMrrUsd)}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0B0D10] border border-white/8 p-2">
                  <div className="text-[9px] uppercase text-slate-400">
                    Expand
                  </div>
                  <div className="text-[#2DD4BF] font-bold">
                    +{fmtUsd(analytics.expansionMrrUsd)}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0B0D10] border border-white/8 p-2">
                  <div className="text-[9px] uppercase text-slate-400">
                    Paused
                  </div>
                  <div className="text-rose-300 font-bold">
                    -{fmtUsd(analytics.churnedMrrUsd)}
                  </div>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setTierFilter((t) =>
                      t === "churn_risk" ? "all" : "churn_risk"
                    )
                  }
                  className="inline-flex items-center gap-1 text-amber-300 hover:underline cursor-pointer font-semibold"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{analytics.churnRiskCount} Idle &gt;7D</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setTierFilter((t) =>
                      t === "past_due" ? "all" : "past_due"
                    )
                  }
                  className="inline-flex items-center gap-1 text-rose-300 hover:underline cursor-pointer font-semibold"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{analytics.failedRechargesCount} Failed Charge</span>
                </button>
              </div>
            </div>
          </div>

          {/* ZONE 2: THE MONEY TRAIL, WHOLESALE MARGIN ENGINE & FLOAT */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    Wholesale Usage Margin Engine ({timeWindow.toUpperCase()})
                  </div>
                  <h2 className="text-base font-extrabold text-white">
                    Customer Wallet Burn vs. Your Raw Carrier &amp; AI Cost
                  </h2>
                </div>

                <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 font-mono text-xs font-bold text-emerald-300">
                  Usage Spread: +{fmtUsd(analytics.usageSpreadProfitUsd, 2)} (
                  {analytics.usageMarkupMarginPct.toFixed(1)}%)
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-[#2DD4BF]" />
                      <span className="text-xs font-bold text-white">
                        AI Zoe &lt;15s Speed-to-Lead (Vapi Engine)
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-400">
                      {fmtNum(analytics.winZoeCalls)} calls handled ·{" "}
                      {fmtNum(analytics.winZoeMinutes)} talk mins ·{" "}
                      {fmtNum(analytics.winMeetings)} meetings booked
                    </p>
                  </div>

                  <div className="flex items-center gap-4 font-mono text-xs shrink-0">
                    <div>
                      <div className="text-[10px] text-slate-400">
                        WALLET BILLED
                      </div>
                      <div className="font-bold text-white">
                        {fmtUsd(analytics.winZoeRetail, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">RAW VAPI</div>
                      <div className="font-bold text-rose-300">
                        -{fmtUsd(analytics.winZoeWholesale, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">
                        YOUR SPREAD
                      </div>
                      <div className="font-bold text-emerald-300">
                        +
                        {fmtUsd(
                          analytics.winZoeRetail - analytics.winZoeWholesale,
                          2
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-sky-300" />
                      <span className="text-xs font-bold text-white">
                        Phone Verifications + $0 Duplicate Supabase Cache
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-400">
                      {fmtNum(analytics.winVerifPaid)} paid lookups ($0.004) +{" "}
                      <strong className="text-[#2DD4BF]">
                        {fmtNum(analytics.winVerifCached)} cached at $0
                      </strong>{" "}
                      (saved{" "}
                      {fmtUsd(analytics.duplicateCacheSavedWholesaleUsd, 2)})
                    </p>
                  </div>

                  <div className="flex items-center gap-4 font-mono text-xs shrink-0">
                    <div>
                      <div className="text-[10px] text-slate-400">
                        WALLET BILLED
                      </div>
                      <div className="font-bold text-white">
                        {fmtUsd(analytics.winVerifRetail, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">RAW API</div>
                      <div className="font-bold text-rose-300">
                        -{fmtUsd(analytics.winVerifWholesale, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">
                        YOUR SPREAD
                      </div>
                      <div className="font-bold text-emerald-300">
                        +
                        {fmtUsd(
                          analytics.winVerifRetail -
                            analytics.winVerifWholesale,
                          2
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <PhoneCall className="w-4 h-4 text-indigo-300" />
                      <span className="text-xs font-bold text-white">
                        Twilio Power Dialer, SMS &amp;{" "}
                        {analytics.totalRentedLines} Rented Local Lines
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-400">
                      {fmtNum(analytics.winDials)} outbound dials ·{" "}
                      {fmtNum(analytics.winConnects)} connects ·{" "}
                      {fmtNum(analytics.winTalkMinutes)} talk mins ·{" "}
                      {fmtNum(analytics.winBlitzTotal)} blitzes
                    </p>
                  </div>

                  <div className="flex items-center gap-4 font-mono text-xs shrink-0">
                    <div>
                      <div className="text-[10px] text-slate-400">
                        WALLET BILLED
                      </div>
                      <div className="font-bold text-white">
                        {fmtUsd(analytics.winTwilioRetail, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">
                        RAW TWILIO
                      </div>
                      <div className="font-bold text-rose-300">
                        -{fmtUsd(analytics.winTwilioWholesale, 2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">
                        YOUR SPREAD
                      </div>
                      <div className="font-bold text-emerald-300">
                        +
                        {fmtUsd(
                          analytics.winTwilioRetail -
                            analytics.winTwilioWholesale,
                          2
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-amber-400/30 bg-amber-400/8 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-amber-300">
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Unspent Customer Wallet Float Watchdog</span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Customers currently hold{" "}
                    <strong className="font-mono text-white">
                      {fmtUsd(analytics.unspentWalletFloatUsd, 2)}
                    </strong>{" "}
                    in prepaid wallet credits. Keep at least{" "}
                    <strong className="font-mono text-amber-300">
                      {fmtUsd(analytics.unspentWalletFloatUsd * 0.45, 0)}
                    </strong>{" "}
                    funded across master Twilio + Vapi + PhoneValidator
                    balances.
                  </p>
                </div>

                <div className="font-mono text-[11px] text-right shrink-0">
                  <div className="text-slate-400">CALLER ID POOL HEALTH</div>
                  <div className="font-bold text-white">
                    {analytics.totalRentedLines - analytics.totalAtRiskLines}/
                    {analytics.totalRentedLines} Healthy{" "}
                    {analytics.totalAtRiskLines > 0 && (
                      <span className="text-amber-300">
                        ({analytics.totalAtRiskLines} Flagged)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#11151A] p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                      Live Money Trail
                    </div>
                    <h2 className="text-base font-extrabold text-white">
                      Stripe Subscriptions &amp; Wallet Loads
                    </h2>
                  </div>
                  <DollarSign className="w-4 h-4 text-[#2DD4BF]" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "subscription", label: "Subscriptions" },
                      { key: "wallet_load", label: "Wallet Loads" },
                      { key: "auto_recharge", label: "Auto-Recharges" },
                      { key: "failed", label: "Failed" },
                    ] as { key: LedgerFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setLedgerFilter(tab.key)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                        ledgerFilter === tab.key
                          ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35"
                          : "bg-[#0B0D10] text-slate-400 hover:text-white border border-white/8"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {filteredLedger.length === 0 ? (
                    <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4 text-xs text-slate-400 text-center">
                      No cash events recorded in this filter yet. Click{" "}
                      <strong className="text-white">
                        Sync Stripe &amp; DB
                      </strong>{" "}
                      or grant a wallet credit to test live logging.
                    </div>
                  ) : (
                    filteredLedger.map((tx) => {
                      const isFailed = tx.category === "failed";
                      const isComp = tx.category === "comp";
                      return (
                        <div
                          key={tx.id}
                          onClick={() => {
                            const found = members.find(
                              (m) => m.id === tx.memberId
                            );
                            if (found) openMemberDrawer(found);
                          }}
                          className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                            isFailed
                              ? "border-rose-500/35 bg-rose-500/8 hover:border-rose-500/60"
                              : "border-white/8 bg-[#0B0D10] hover:border-[#2DD4BF]/35"
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-bold text-white truncate">
                              {tx.company}{" "}
                              <span className="font-normal text-slate-400">
                                ({tx.memberName})
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-300 truncate">
                              {tx.label}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500">
                              {tx.timestamp}
                            </div>
                          </div>

                          <div className="text-right font-mono shrink-0">
                            {isFailed ? (
                              <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                                DECLINED
                              </span>
                            ) : isComp ? (
                              <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                COMP +${tx.grossUsd.toFixed(0)}
                              </span>
                            ) : (
                              <>
                                <div className="font-extrabold text-emerald-300">
                                  +{fmtUsd(tx.netUsd, 2)}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  Gross {fmtUsd(tx.grossUsd, 0)} · Fee $
                                  {tx.stripeFeeUsd.toFixed(2)}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-white/8 flex items-center justify-between text-[11px] text-slate-400">
                <span>Click any event to open Member God-Mode</span>
                <span className="font-mono text-[#2DD4BF]">
                  {dataMode === "live"
                    ? liveStatus.stripeConfigured
                      ? "Stripe Live Sync ON"
                      : "Supabase Ledger Active"
                    : "Demo Mode"}
                </span>
              </div>
            </div>
          </div>

          {/* ZONE 3: WHERE MEMBERS MAINLY SIGN UP FROM (ATTRIBUTION) */}
          <div className="rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Signup Attribution &amp; Conversion Engine
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Where Paying Members Actually Come From (Signups vs. Paid MRR)
                </h2>
              </div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                <Globe className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>
                  Top Channel:{" "}
                  <strong className="text-white">
                    {analytics.attributionRows[0]?.label}
                  </strong>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-4">Acquisition Channel</th>
                    <th className="py-2.5 px-3 text-right">Total Signups</th>
                    <th className="py-2.5 px-3 text-right">Active Paying</th>
                    <th className="py-2.5 px-3 text-right">Paid Conv %</th>
                    <th className="py-2.5 px-3 text-right">Active MRR</th>
                    <th className="py-2.5 pl-3 text-right">
                      Lifetime Cash Collected
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {analytics.attributionRows.map((row) => (
                    <tr key={row.key} className="hover:bg-white/4">
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-flex items-center rounded-lg border px-2.5 py-1 font-semibold ${row.tagClass}`}
                        >
                          {row.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-300 tabular-nums">
                        {row.totalSignups}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-white tabular-nums">
                        {row.activePaying}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#2DD4BF] font-bold tabular-nums">
                        {row.paidConvPct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-extrabold text-white tabular-nums">
                        {fmtUsd(row.mrrUsd)}/mo
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono font-bold text-emerald-300 tabular-nums">
                        {fmtUsd(row.lifetimeCashUsd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ZONE 4: MEMBER DIRECTORY CARDS (USAGE, MONEY & FOOTPRINT) */}
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Member Cards · Window:{" "}
                  {TIME_WINDOWS.find((w) => w.key === timeWindow)?.label}
                </div>
                <h2 className="text-lg font-extrabold text-white">
                  Individual Member Spend, Blitzes, Dials, Minutes &amp; Client
                  Cells ({filteredMembers.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, company, source..."
                    className="w-64 rounded-xl border border-white/12 bg-[#11151A] pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] px-2.5 py-1.5 text-xs">
                  <Filter className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(
                        e.target.value as
                          | "revenue"
                          | "blitz"
                          | "dials"
                          | "cells"
                          | "newest"
                      )
                    }
                    className="bg-transparent text-white font-semibold outline-none cursor-pointer"
                  >
                    <option value="revenue" className="bg-[#11151A]">
                      Sort: Highest Revenue &amp; Spend
                    </option>
                    <option value="blitz" className="bg-[#11151A]">
                      Sort: Most 6-Ch Blitzes Run
                    </option>
                    <option value="dials" className="bg-[#11151A]">
                      Sort: Most Outbound Dials
                    </option>
                    <option value="cells" className="bg-[#11151A]">
                      Sort: Most Client Cells Underneath
                    </option>
                    <option value="newest" className="bg-[#11151A]">
                      Sort: Newest Signups
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: "all", label: `All (${members.length})` },
                  {
                    key: "agency",
                    label: `Agency $1,997 (${analytics.tierCounts.agency.count})`,
                  },
                  {
                    key: "scale",
                    label: `Scale $997 (${analytics.tierCounts.scale.count})`,
                  },
                  {
                    key: "growth",
                    label: `Growth $697 (${analytics.tierCounts.growth.count})`,
                  },
                  {
                    key: "lifetime",
                    label: `Lifetime (${analytics.tierCounts.lifetime.count})`,
                  },
                  {
                    key: "free",
                    label: `Free Sandbox (${analytics.tierCounts.free.count})`,
                  },
                  { key: "top_spenders", label: "Heavy Wallet Spenders" },
                  {
                    key: "churn_risk",
                    label: `Churn Risk · 0 Activity 7D (${analytics.churnRiskCount})`,
                  },
                  {
                    key: "past_due",
                    label: `Failed Recharge / Past Due (${analytics.failedRechargesCount})`,
                  },
                ] as const
              ).map((pill) => {
                const active = tierFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setTierFilter(pill.key)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#2DD4BF] text-[#0B0D10]"
                        : "border border-white/10 bg-[#11151A] text-slate-300 hover:border-[#2DD4BF]/40"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {isRefreshing && members.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#11151A] p-10 flex items-center justify-center gap-2.5 font-mono text-xs text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#2DD4BF]" />
                <span>Loading live member directory from Supabase...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredMembers.map((member) => {
                  const w = member.windows[timeWindow];
                  const plan = PLAN_CONFIG[member.tier];
                  const sourceMeta = SIGNUP_CHANNEL_META[member.signupSource];
                  const totalWalletSpentWin =
                    w.zoeSpendUsd + w.verificationSpendUsd + w.twilioSpendUsd;
                  const totalWholesaleWin =
                    w.zoeWholesaleUsd +
                    w.verificationWholesaleUsd +
                    w.twilioWholesaleUsd;
                  const memberProfitWin =
                    w.subscriptionPaidUsd +
                    totalWalletSpentWin -
                    totalWholesaleWin -
                    (w.subscriptionPaidUsd + w.walletLoadedUsd) * 0.029;
                  const connectRatePct =
                    w.outboundDials > 0
                      ? ((w.liveConnects / w.outboundDials) * 100).toFixed(1)
                      : "0.0";
                  const isGrantBusy = busyAction === `grant-${member.id}`;
                  const dirMatch = cloudDirectory.find(
                    (d) => d.email === member.email.toLowerCase()
                  );

                  return (
                    <div
                      key={member.id}
                      className={`rounded-2xl border bg-[#11151A] p-5 space-y-4 transition-colors ${
                        member.usagePaused
                          ? "border-rose-500/40 opacity-85"
                          : member.autoRechargeFailed ||
                              member.billingStatus === "past_due"
                            ? "border-rose-500/45"
                            : member.daysInactive >= 7 && member.tier !== "free"
                              ? "border-amber-400/40"
                              : "border-white/10 hover:border-[#2DD4BF]/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <MemberBusinessAvatar
                            avatarUrl={dirMatch?.avatarUrl}
                            company={dirMatch?.companyName || member.company}
                            fullName={member.name}
                            email={member.email}
                            sizeClass="w-10 h-10 text-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-extrabold text-white truncate">
                                {dirMatch?.companyName || member.company}
                              </h3>
                              <span
                                className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold ${plan.badgeClass}`}
                              >
                                {plan.shortLabel}
                              </span>
                              {member.usagePaused && (
                                <span className="rounded-lg bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                                  USAGE PAUSED
                                </span>
                              )}
                              {member.autoRechargeFailed && (
                                <span className="rounded-lg bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                                  RECHARGE FAILED
                                </span>
                              )}
                              {member.daysInactive >= 7 &&
                                member.tier !== "free" && (
                                  <span className="rounded-lg bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                    IDLE {member.daysInactive}D
                                  </span>
                                )}
                            </div>

                            <div className="text-xs text-slate-400 truncate mt-0.5">
                              {member.name.trim()} ·{" "}
                              <span className="font-mono text-slate-300">
                                {member.email}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                              <span
                                className={`rounded-md border px-2 py-0.5 font-semibold ${sourceMeta.tagClass}`}
                              >
                                Via: {sourceMeta.label}
                              </span>
                              <span className="font-mono text-slate-500">
                                Joined {member.joinedAt} · Active{" "}
                                {member.lastActiveLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 rounded-xl border border-white/8 bg-[#0B0D10] p-3 font-mono">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase">
                            Client Cells
                          </div>
                          <div className="text-sm font-extrabold text-[#2DD4BF] tabular-nums">
                            {member.clientCellsCount}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase">
                            Rep Seats
                          </div>
                          <div className="text-sm font-extrabold text-white tabular-nums">
                            {member.repSeatsCount}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase">
                            Leads Stored
                          </div>
                          <div className="text-sm font-extrabold text-white tabular-nums">
                            {fmtNum(member.totalLeadsStored)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase">
                            Twilio Lines
                          </div>
                          <div className="text-sm font-extrabold text-white tabular-nums">
                            {member.rentedNumbersCount}
                            {member.atRiskNumbersCount > 0 && (
                              <span className="text-[10px] text-amber-300 ml-1">
                                ({member.atRiskNumbersCount} risk)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5 text-[#2DD4BF]" />
                            <span className="font-bold text-white">
                              Wallet Balance:{" "}
                              <span className="font-mono text-[#2DD4BF]">
                                {fmtUsd(member.walletBalanceUsd, 2)}
                              </span>
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              (
                              {member.autoRechargeEnabled
                                ? `Auto +$${member.autoRechargeAmountUsd} ON`
                                : "Auto-Recharge OFF"}
                              )
                            </span>
                          </div>

                          <span className="font-mono text-[11px] font-bold text-emerald-300">
                            Net Margin ({timeWindow}): +
                            {fmtUsd(memberProfitWin, 0)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 border-t border-white/8 font-mono text-[11px]">
                          <div>
                            <div className="text-[9px] text-slate-400 uppercase">
                              Lifetime Sub
                            </div>
                            <div className="font-bold text-white">
                              {fmtUsd(
                                member.windows.lifetime.subscriptionPaidUsd +
                                  member.lifetimeLicensePaidUsd
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] text-slate-400 uppercase">
                              Loaded ({timeWindow})
                            </div>
                            <div className="font-bold text-white">
                              {fmtUsd(w.walletLoadedUsd, 0)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] text-slate-400 uppercase">
                              AI Zoe $
                            </div>
                            <div className="font-bold text-[#2DD4BF]">
                              {fmtUsd(w.zoeSpendUsd, 2)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] text-slate-400 uppercase">
                              Phone Verif $
                            </div>
                            <div className="font-bold text-sky-300">
                              {fmtUsd(w.verificationSpendUsd, 2)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] text-slate-400 uppercase">
                              Dialer/Lines $
                            </div>
                            <div className="font-bold text-indigo-300">
                              {fmtUsd(w.twilioSpendUsd, 2)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-2.5 space-y-1">
                          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                            <span>6-CH BLITZES</span>
                            <Zap className="w-3 h-3 text-[#2DD4BF]" />
                          </div>
                          <div className="font-mono text-base font-extrabold text-white tabular-nums">
                            {fmtNum(w.blitzTotal)}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {fmtNum(w.cookerRuns)} AI Cooker runs
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-2.5 space-y-1">
                          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                            <span>DIALS MADE</span>
                            <Phone className="w-3 h-3 text-indigo-300" />
                          </div>
                          <div className="font-mono text-base font-extrabold text-white tabular-nums">
                            {fmtNum(w.outboundDials)}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {fmtNum(w.outboundMinutes)}m · {connectRatePct}%
                            conn
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-2.5 space-y-1">
                          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                            <span>AI ZOE MINS</span>
                            <Bot className="w-3 h-3 text-[#2DD4BF]" />
                          </div>
                          <div className="font-mono text-base font-extrabold text-white tabular-nums">
                            {fmtNum(w.zoeMinutes)}m
                          </div>
                          <div className="font-mono text-[10px] text-emerald-300">
                            {w.zoeCalls} calls · {w.meetingsBooked} booked
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-2.5 space-y-1">
                          <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                            <span>PHONE VERIF</span>
                            <ShieldCheck className="w-3 h-3 text-sky-300" />
                          </div>
                          <div className="font-mono text-base font-extrabold text-white tabular-nums">
                            {fmtNum(w.verificationsPaid + w.verificationsCached)}
                          </div>
                          <div className="font-mono text-[10px] text-[#2DD4BF]">
                            {fmtNum(w.verificationsCached)} free $0 cache
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-1 font-mono text-[10px] text-slate-400">
                          <span className="rounded-md bg-[#0B0D10] border border-white/8 px-2 py-0.5">
                            SMS {fmtNum(w.blitzByChannel.sms)}
                          </span>
                          <span className="rounded-md bg-[#0B0D10] border border-white/8 px-2 py-0.5">
                            IG {fmtNum(w.blitzByChannel.instagram)}
                          </span>
                          <span className="rounded-md bg-[#0B0D10] border border-white/8 px-2 py-0.5">
                            WA {fmtNum(w.blitzByChannel.whatsapp)}
                          </span>
                          <span className="rounded-md bg-[#0B0D10] border border-white/8 px-2 py-0.5">
                            FB {fmtNum(w.blitzByChannel.facebook)}
                          </span>
                          <span className="rounded-md bg-[#0B0D10] border border-white/8 px-2 py-0.5">
                            TT {fmtNum(w.blitzByChannel.tiktok)}
                          </span>
                          <span className="rounded-md bg-[#0B0D10] border border-white/8 px-2 py-0.5">
                            Email {fmtNum(w.blitzByChannel.email)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {!FOUNDER_EMAIL_SET.has(
                            member.email.trim().toLowerCase()
                          ) && (
                            <button
                              type="button"
                              onClick={() => jumpToMemberChat(member.email)}
                              title="Open 1-on-1 chat with this member"
                              className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#0B0D10] hover:border-[#2DD4BF]/40 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3 text-[#2DD4BF]" />
                              <span>Chat</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isGrantBusy}
                            onClick={() =>
                              void handleGrantWalletCredit(member.id, 25)
                            }
                            title="Grant +$25 bonus wallet credit"
                            className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#0B0D10] hover:border-[#2DD4BF]/40 disabled:opacity-50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-200 cursor-pointer"
                          >
                            {isGrantBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin text-[#2DD4BF]" />
                            ) : (
                              <Gift className="w-3 h-3 text-[#2DD4BF]" />
                            )}
                            <span>+$25</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openMemberDrawer(member)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] px-3 py-1.5 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
                          >
                            <span>Full Drilldown</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* =========================================================
          SLIDE-OVER MEMBER "GOD-MODE" DRILLDOWN DRAWER
          ========================================================= */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end">
          <div className="flex-1" onClick={() => setSelectedMemberId(null)} />
          <div className="w-full max-w-2xl bg-[#11151A] border-l border-white/12 h-full overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-amber-300">
                  <Crown className="w-3.5 h-3.5" />
                  <span>
                    Founder God-Mode ·{" "}
                    {dataMode === "live"
                      ? "Live Supabase Account"
                      : "Demo Account"}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-white">
                  {selectedMember.company}
                </h2>
                <p className="text-xs text-slate-400">
                  {selectedMember.name.trim()} ·{" "}
                  <span className="font-mono text-slate-200">
                    {selectedMember.email}
                  </span>{" "}
                  · Joined {selectedMember.joinedAt}
                </p>
                <p className="text-[11px] text-[#2DD4BF]">
                  Attribution:{" "}
                  {SIGNUP_CHANNEL_META[selectedMember.signupSource].label} (
                  {selectedMember.signupDetail})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMemberId(null)}
                className="p-2 rounded-xl bg-[#0B0D10] border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Complete Day · Week · Month · Year · Lifetime Matrix
                </span>
                <Clock className="w-3.5 h-3.5 text-slate-400" />
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0B0D10]">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] uppercase text-slate-400">
                      <th className="py-2.5 px-3">Telemetry Metric</th>
                      <th className="py-2.5 px-2.5 text-right">Day</th>
                      <th className="py-2.5 px-2.5 text-right">Week</th>
                      <th className="py-2.5 px-2.5 text-right text-[#2DD4BF]">
                        Month
                      </th>
                      <th className="py-2.5 px-2.5 text-right">Year</th>
                      <th className="py-2.5 px-3 text-right text-amber-300">
                        Lifetime
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8 text-[11px]">
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        6-Channel Blitzes Run
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-white"
                          >
                            {fmtNum(selectedMember.windows[k].blitzTotal)}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        Outbound Dials Made
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-white"
                          >
                            {fmtNum(selectedMember.windows[k].outboundDials)}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        Outbound Talk Minutes
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-slate-300"
                          >
                            {fmtNum(selectedMember.windows[k].outboundMinutes)}m
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        AI Zoe Calls / Talk Mins
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-[#2DD4BF]"
                          >
                            {fmtNum(selectedMember.windows[k].zoeCalls)} /{" "}
                            {fmtNum(selectedMember.windows[k].zoeMinutes)}m
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        AI Zoe Wallet Spend ($)
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-white"
                          >
                            {fmtUsd(selectedMember.windows[k].zoeSpendUsd, 2)}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        Phone Verifications (Paid)
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-sky-300"
                          >
                            {fmtNum(selectedMember.windows[k].verificationsPaid)}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        $0 Duplicate Cache Hits
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-emerald-300"
                          >
                            {fmtNum(
                              selectedMember.windows[k].verificationsCached
                            )}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        Phone Verif Spend ($)
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-white"
                          >
                            {fmtUsd(
                              selectedMember.windows[k].verificationSpendUsd,
                              2
                            )}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        Wallet Top-Ups Loaded ($)
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-emerald-300 font-bold"
                          >
                            {fmtUsd(selectedMember.windows[k].walletLoadedUsd, 0)}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        Subscription Cash Paid ($)
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-amber-300 font-bold"
                          >
                            {fmtUsd(
                              selectedMember.windows[k].subscriptionPaidUsd,
                              0
                            )}
                          </td>
                        )
                      )}
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-200">
                        Meetings / Demos Booked
                      </td>
                      {(["day", "week", "month", "year", "lifetime"] as const).map(
                        (k) => (
                          <td
                            key={k}
                            className="py-2 px-2.5 text-right text-white font-bold"
                          >
                            {fmtNum(selectedMember.windows[k].meetingsBooked)}
                          </td>
                        )
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Client Cells Underneath {selectedMember.company} (
                  {selectedMember.clientCellsCount} Total)
                </span>
                <Building2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
              </div>

              <div className="space-y-2">
                {selectedMember.clientSubCells.length === 0 ? (
                  <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3 text-xs text-slate-400">
                    No Living Cells created under this user yet.
                  </div>
                ) : (
                  selectedMember.clientSubCells.map((cell) => (
                    <div
                      key={cell.id}
                      className="rounded-xl border border-white/8 bg-[#0B0D10] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">{cell.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {cell.niche}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 font-mono text-[11px] text-slate-300">
                        <span>{fmtNum(cell.leadsCount)} leads</span>
                        <span>{cell.rentedLines} lines</span>
                        <span className="text-[#2DD4BF]">
                          {fmtNum(cell.monthlyBlitzes)} blitz/mo
                        </span>
                        <span className="text-indigo-300">
                          {fmtNum(cell.monthlyDials)} dials/mo
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-400/30 bg-[#0B0D10] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Founder God-Mode Account Controls</span>
                </span>
                <span className="font-mono text-xs text-white">
                  Wallet:{" "}
                  <strong className="text-[#2DD4BF]">
                    {fmtUsd(selectedMember.walletBalanceUsd, 2)}
                  </strong>
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] uppercase text-slate-400">
                  1-Click Grant Bonus Usage Wallet Credit
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[10, 25, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void handleGrantWalletCredit(selectedMember.id, amt)
                      }
                      className="rounded-xl border border-white/12 bg-[#11151A] hover:border-[#2DD4BF]/50 disabled:opacity-50 px-3 py-1.5 font-mono text-xs font-bold text-white cursor-pointer"
                    >
                      +${amt}
                    </button>
                  ))}

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      value={customCreditInput}
                      onChange={(e) => setCustomCreditInput(e.target.value)}
                      className="w-20 rounded-xl border border-white/12 bg-[#11151A] px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void handleGrantWalletCredit(
                          selectedMember.id,
                          Number(customCreditInput)
                        )
                      }
                      className="rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 px-3 py-1.5 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
                    >
                      Grant Custom
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] uppercase text-slate-400">
                  Instant Plan Tier Override (Persists to Supabase &amp;
                  Recalculates MRR)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      "free",
                      "growth",
                      "scale",
                      "agency",
                      "lifetime",
                    ] as PlanTier[]
                  ).map((tierKey) => {
                    const active = selectedMember.tier === tierKey;
                    return (
                      <button
                        key={tierKey}
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void handleOverrideMemberTier(
                            selectedMember.id,
                            tierKey
                          )
                        }
                        className={`rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                          active
                            ? "bg-[#2DD4BF] text-[#0B0D10]"
                            : "border border-white/12 bg-[#11151A] text-slate-300 hover:border-[#2DD4BF]/40"
                        }`}
                      >
                        {PLAN_CONFIG[tierKey].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/8">
                <label className="block font-mono text-[10px] uppercase text-slate-400">
                  Company Name &amp; Signup Attribution Tag
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editCompany}
                    onChange={(e) => setEditCompany(e.target.value)}
                    placeholder="Company / Agency Name"
                    className="rounded-xl border border-white/12 bg-[#11151A] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                  <select
                    value={editSource}
                    onChange={(e) =>
                      setEditSource(e.target.value as SignupChannelKey)
                    }
                    className="rounded-xl border border-white/12 bg-[#11151A] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  >
                    {(
                      Object.keys(SIGNUP_CHANNEL_META) as SignupChannelKey[]
                    ).map((k) => (
                      <option key={k} value={k} className="bg-[#11151A]">
                        {SIGNUP_CHANNEL_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editDetail}
                    onChange={(e) => setEditDetail(e.target.value)}
                    placeholder="Attribution note (e.g. Closed off IG Blitz)"
                    className="flex-1 rounded-xl border border-white/12 bg-[#11151A] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void handleSaveAttributionProfile(selectedMember.id)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-[#2DD4BF] cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Tag</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  Emergency Carrier Protection (freezes Twilio &amp; Vapi burn)
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    void handleTogglePauseMember(selectedMember.id)
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50 ${
                    selectedMember.usagePaused
                      ? "bg-emerald-400 text-[#0B0D10]"
                      : "bg-rose-500/20 border border-rose-500/45 text-rose-200 hover:bg-rose-500/30"
                  }`}
                >
                  {selectedMember.usagePaused ? (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span>Resume Member Usage</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-4 h-4" />
                      <span>Pause Outbound &amp; Wallet Burn</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}