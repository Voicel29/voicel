"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import {
  type LineType,
  type Prospect,
  type ProspectStatus,
  type ProspectAttachment,
  type CallRecord,
  type CallOutcome,
  type CallCategory,
  type TwilioPoolNumber,
  type SmsDevice,
  type Campaign,
  type WorkspaceGoals,
  type BlitzChannel,
  type BlitzStage,
  type BlitzAngle,
  type SocialChannelGuard,
  type OfferNucleus,
  type ZoeInboundLead,
  type ZoeLeadSource,
  type ZoeConfig,
  type UsageWallet,
  type ClientCell,
  INITIAL_PROSPECTS,
  INITIAL_POOL_NUMBERS,
  INITIAL_SMS_DEVICES,
  INITIAL_SOCIAL_GUARDS,
  INITIAL_CLIENT_CELLS,
  INITIAL_ZOE_LEADS,
  INITIAL_ZOE_CONFIG,
  INITIAL_WALLET,
  INITIAL_GOALS,
  INITIAL_HOUSE_NUCLEUS,
} from "@/lib/types";
import {
  getBrowserSupabase,
  formatUsPhone,
  extractAreaCode,
} from "@/lib/supabase";

export interface BatchVerifySummary {
  totalProcessed: number;
  cacheHits: number;
  liveLookups: number;
  estimatedCostUsd: number;
  mode: "live" | "local";
}

interface ProvisionNumbersInput {
  count: number;
  country: string;
  areaCodes?: string[];
  group?: string;
  campaign?: string;
  dailyCap?: number;
}

interface LogCallInput {
  prospectId: string | null;
  phone: string;
  prospectName?: string;
  company?: string;
  fromNumber: string;
  outcome: CallOutcome;
  category?: CallCategory;
  durationSec: number;
  notes?: string;
  hasRecording?: boolean;
}

export interface CookedMessageResult {
  subject?: string;
  body: string;
  launchUrl: string;
  platformHint: string;
  source?: "gemini" | "fallback";
}

interface PersistedWorkspaceState {
  clientCells: ClientCell[];
  activeCellId: string;
  allProspects: Prospect[];
  allCalls: CallRecord[];
  allPoolNumbers: TwilioPoolNumber[];
  smsDevices: SmsDevice[];
  socialGuards: SocialChannelGuard[];
  allCampaigns: Campaign[];
  allZoeLeads: ZoeInboundLead[];
  zoeConfig: ZoeConfig;
  wallet: UsageWallet;
  goals: WorkspaceGoals;
  bannerVisible: boolean;
}

interface VoicelContextValue {
  isCloudSynced: boolean;
  isSyncingCloud: boolean;
  userEmail: string | null;
  refreshCloudWorkspace: () => Promise<void>;

  clientCells: ClientCell[];
  activeCellId: string;
  activeCell: ClientCell;
  activeNucleus: OfferNucleus;
  switchCell: (cellId: string) => void;
  updateActiveNucleus: (patch: Partial<OfferNucleus>) => void;
  createClientCell: (input: {
    name: string;
    niche: string;
    monthlyRetainerUsd: number;
    coreOffer: string;
    icpSummary?: string;
    bookingLink?: string;
  }) => ClientCell;
  cloneClientCell: (sourceCellId: string, newName: string) => ClientCell;

  prospects: Prospect[];
  allProspects: Prospect[];
  calls: CallRecord[];
  poolNumbers: TwilioPoolNumber[];
  smsDevices: SmsDevice[];
  socialGuards: SocialChannelGuard[];
  campaigns: Campaign[];
  goals: WorkspaceGoals;

  activeLeadDrawerId: string | null;
  setActiveLeadDrawerId: (leadId: string | null) => void;
  addProspectNote: (
    prospectId: string,
    text: string,
    channel?: string
  ) => void;
  addProspectAttachment: (
    prospectId: string,
    file: Omit<ProspectAttachment, "id" | "uploadedAt">
  ) => void;
  uploadProspectFile: (prospectId: string, rawFile: File) => Promise<boolean>;
  removeProspectAttachment: (prospectId: string, attachmentId: string) => void;

  bannerVisible: boolean;
  dialModalOpen: boolean;
  dialModalNumber: string;
  newCampaignModalOpen: boolean;
  activeDialerIndex: number;
  selectedListFilter: string;
  dialerMode: "voice" | "sms";
  isVerifyingBatch: boolean;
  lastBatchSummary: BatchVerifySummary | null;
  toastMessage: string | null;
  setBannerVisible: (visible: boolean) => void;
  openDialModal: (prefillPhone?: string) => void;
  closeDialModal: () => void;
  setNewCampaignModalOpen: (open: boolean) => void;
  setActiveDialerIndex: (idx: number) => void;
  setSelectedListFilter: (list: string) => void;
  setDialerMode: (mode: "voice" | "sms") => void;
  showToast: (msg: string) => void;

  addProspect: (input: Partial<Prospect> & { phone: string }) => Prospect;
  updateProspect: (id: string, patch: Partial<Prospect>) => void;
  deleteProspects: (ids: string[]) => void;
  importCsvText: (csvText: string, listName?: string) => number;
  verifyProspectsBatch: (options?: {
    ids?: string[];
    maxCount?: number;
  }) => Promise<BatchVerifySummary>;

  pickOutboundNumber: (
    targetPhone: string,
    preferredId?: string
  ) => TwilioPoolNumber | null;
  updatePoolNumber: (id: string, patch: Partial<TwilioPoolNumber>) => void;
  provisionNumbers: (input: ProvisionNumbersInput) => TwilioPoolNumber[];
  resetDailyPoolCounts: () => void;
  placeOutboundCall: (params: {
    toPhone: string;
    fromNumber?: string;
  }) => Promise<{
    ok: boolean;
    sid?: string;
    mode: "twilio" | "simulated";
    fromNumber: string;
  }>;
  logCallDisposition: (input: LogCallInput) => void;

  pickNextSmsDevice: () => SmsDevice | null;
  updateSmsDevice: (id: string, patch: Partial<SmsDevice>) => void;
  logSmsSent: (params: {
    prospectId: string;
    deviceId: string;
    message: string;
  }) => void;
  resetDailySmsCounts: () => void;
  cookBlitzMessage: (params: {
    prospect: Prospect | null;
    channel: BlitzChannel;
    stage: BlitzStage;
    angle: BlitzAngle;
    variationSeed?: number;
  }) => CookedMessageResult;
  cookBlitzMessageLive: (params: {
    prospect: Prospect;
    channel: BlitzChannel;
    stage: BlitzStage;
    angle: BlitzAngle;
    variationSeed?: number;
  }) => Promise<CookedMessageResult>;
  batchCookBlitzMessages: (params: {
    prospects: Prospect[];
    channel: BlitzChannel;
    stage: BlitzStage;
    angle: BlitzAngle;
    variationSeed?: number;
  }) => Promise<Record<string, CookedMessageResult>>;
  logBlitzTouch: (params: {
    prospectId: string;
    channel: BlitzChannel;
    message: string;
    simDeviceId?: string;
  }) => void;
  updateSocialGuardCap: (channel: BlitzChannel, dailyCap: number) => void;
  resetSocialGuardCounts: () => void;

  zoeLeads: ZoeInboundLead[];
  zoeConfig: ZoeConfig;
  wallet: UsageWallet;
  updateZoeConfig: (patch: Partial<ZoeConfig>) => void;
  simulateZoeInbound: (input?: {
    name?: string;
    company?: string;
    phone?: string;
    source?: ZoeLeadSource;
    inquiryNote?: string;
  }) => ZoeInboundLead;
  topUpWallet: (amountUsd: number) => void;
  updateWalletSettings: (patch: Partial<UsageWallet>) => void;

  createCampaign: (input: {
    name: string;
    channel: "voice" | "sms" | "multi";
    callerGroup: string;
    voicemailDrop: boolean;
    aiScreenerBypass: boolean;
  }) => Campaign;
  updateGoals: (patch: Partial<WorkspaceGoals>) => void;
}

const STORAGE_KEY = "voicel_v3_unicorn_workspace";
const CELL_PALETTE = [
  "#2DD4BF",
  "#38BDF8",
  "#A78BFA",
  "#F59E0B",
  "#34D399",
  "#FB7185",
];

const INITIAL_CALLS: CallRecord[] = [
  {
    id: "call-seed-1",
    workspaceId: "house",
    prospectId: "lead-1",
    prospectName: "Marcus Vance",
    company: "Vegas Desert Home Buyers",
    phone: "(702) 861-2056",
    fromNumber: "(702) 800-5963",
    rep: "arnold lemuz",
    campaign: "Southwest Acquisitions",
    category: "Answered",
    outcome: "Meeting booked",
    durationSec: 184,
    hasRecording: true,
    notes:
      "Wants AI Zoe speed-to-lead + Direct Mobile SMS rotation for FB seller leads.",
    createdAt: "2026-12-13T18:00:00.000Z",
  },
  {
    id: "call-seed-2",
    workspaceId: "house",
    prospectId: "lead-2",
    prospectName: "Elena Rostova",
    company: "Silver State Roofing & Solar",
    phone: "(725) 278-1138",
    fromNumber: "(702) 800-5963",
    rep: "arnold lemuz",
    campaign: "Roofing & Solar",
    category: "Voicemail",
    outcome: "Left message",
    durationSec: 41,
    hasRecording: false,
    notes: "Office line is landline — queued IG DM opener.",
    createdAt: "2026-12-13T16:30:00.000Z",
  },
];

const DEFAULT_WORKSPACE_STATE: PersistedWorkspaceState = {
  clientCells: INITIAL_CLIENT_CELLS,
  activeCellId: "house",
  allProspects: INITIAL_PROSPECTS,
  allCalls: INITIAL_CALLS,
  allPoolNumbers: INITIAL_POOL_NUMBERS,
  smsDevices: INITIAL_SMS_DEVICES,
  socialGuards: INITIAL_SOCIAL_GUARDS,
  allCampaigns: [],
  allZoeLeads: INITIAL_ZOE_LEADS,
  zoeConfig: INITIAL_ZOE_CONFIG,
  wallet: INITIAL_WALLET,
  goals: INITIAL_GOALS,
  bannerVisible: true,
};

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    val || ""
  );
}

async function getAccessToken(): Promise<string | null> {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data?.session?.access_token || null;
}

function mapDbNucleusToUi(
  raw: Record<string, unknown> | null | undefined,
  cellName: string,
  industry: string
): OfferNucleus {
  const n = raw || {};
  return {
    businessName: String(
      n.businessName || cellName || INITIAL_HOUSE_NUCLEUS.businessName
    ),
    niche: String(n.niche || industry || INITIAL_HOUSE_NUCLEUS.niche),
    icpSummary: String(
      n.icpSummary || n.icp || INITIAL_HOUSE_NUCLEUS.icpSummary
    ),
    coreOffer: String(
      n.coreOffer ||
        n.valueProp ||
        n.offerName ||
        INITIAL_HOUSE_NUCLEUS.coreOffer
    ),
    painPointSolved: String(
      n.painPointSolved || n.painPoint || INITIAL_HOUSE_NUCLEUS.painPointSolved
    ),
    proofPoint: String(n.proofPoint || INITIAL_HOUSE_NUCLEUS.proofPoint),
    bookingLink: String(
      n.bookingLink || n.bookingUrl || INITIAL_HOUSE_NUCLEUS.bookingLink
    ),
    ctaQuestion: String(
      n.ctaQuestion ||
        "Do mornings or afternoons work better for a quick 15-minute walkthrough?"
    ),
    brandTone: (
      ["Casual Peer", "Direct Executive", "High-Energy Closer"].includes(
        String(n.brandTone || "")
      )
        ? String(n.brandTone)
        : "Casual Peer"
    ) as OfferNucleus["brandTone"],
  };
}

function mapUiNucleusToDbPayload(nuc: OfferNucleus, repName: string) {
  return {
    ...nuc,
    offerName: nuc.coreOffer,
    icp: nuc.icpSummary,
    painPoint: nuc.painPointSolved,
    valueProp: nuc.coreOffer,
    bookingUrl: nuc.bookingLink,
    tone: nuc.brandTone,
    repName,
  };
}

function readInitialWorkspace(): PersistedWorkspaceState {
  if (typeof window === "undefined") return DEFAULT_WORKSPACE_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_STATE;
    const parsed = JSON.parse(raw);
    return {
      clientCells:
        Array.isArray(parsed.clientCells) && parsed.clientCells.length > 0
          ? parsed.clientCells
          : DEFAULT_WORKSPACE_STATE.clientCells,
      activeCellId:
        typeof parsed.activeCellId === "string"
          ? parsed.activeCellId
          : DEFAULT_WORKSPACE_STATE.activeCellId,
      allProspects:
        Array.isArray(parsed.allProspects) && parsed.allProspects.length > 0
          ? parsed.allProspects
          : DEFAULT_WORKSPACE_STATE.allProspects,
      allCalls: Array.isArray(parsed.allCalls)
        ? parsed.allCalls
        : DEFAULT_WORKSPACE_STATE.allCalls,
      allPoolNumbers:
        Array.isArray(parsed.allPoolNumbers) &&
        parsed.allPoolNumbers.length > 0
          ? parsed.allPoolNumbers
          : DEFAULT_WORKSPACE_STATE.allPoolNumbers,
      smsDevices:
        Array.isArray(parsed.smsDevices) && parsed.smsDevices.length > 0
          ? parsed.smsDevices
          : DEFAULT_WORKSPACE_STATE.smsDevices,
      socialGuards:
        Array.isArray(parsed.socialGuards) && parsed.socialGuards.length > 0
          ? parsed.socialGuards
          : DEFAULT_WORKSPACE_STATE.socialGuards,
      allCampaigns: Array.isArray(parsed.allCampaigns)
        ? parsed.allCampaigns
        : DEFAULT_WORKSPACE_STATE.allCampaigns,
      allZoeLeads: Array.isArray(parsed.allZoeLeads)
        ? parsed.allZoeLeads
        : DEFAULT_WORKSPACE_STATE.allZoeLeads,
      zoeConfig: parsed.zoeConfig
        ? { ...DEFAULT_WORKSPACE_STATE.zoeConfig, ...parsed.zoeConfig }
        : DEFAULT_WORKSPACE_STATE.zoeConfig,
      wallet: parsed.wallet
        ? { ...DEFAULT_WORKSPACE_STATE.wallet, ...parsed.wallet }
        : DEFAULT_WORKSPACE_STATE.wallet,
      goals: parsed.goals
        ? { ...DEFAULT_WORKSPACE_STATE.goals, ...parsed.goals }
        : DEFAULT_WORKSPACE_STATE.goals,
      bannerVisible:
        typeof parsed.bannerVisible === "boolean"
          ? parsed.bannerVisible
          : DEFAULT_WORKSPACE_STATE.bannerVisible,
    };
  } catch {
    return DEFAULT_WORKSPACE_STATE;
  }
}

const VoicelContext = createContext<VoicelContextValue | null>(null);

function inferSimulatedLineType(phone: string): {
  lineType: LineType;
  smsEligible: boolean;
  carrier: string;
} {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) {
    return {
      lineType: "invalid",
      smsEligible: false,
      carrier: "Invalid Number",
    };
  }
  const lastDigit = Number(digits[digits.length - 1] || 0);
  if (lastDigit % 5 === 0) {
    return {
      lineType: "landline",
      smsEligible: false,
      carrier: "AT&T Wireline",
    };
  }
  if (lastDigit % 7 === 0) {
    return {
      lineType: "voip",
      smsEligible: false,
      carrier: "Bandwidth VoIP",
    };
  }
  const mobileCarriers = ["T-Mobile USA", "Verizon Wireless", "AT&T Mobility"];
  return {
    lineType: "mobile",
    smsEligible: true,
    carrier: mobileCarriers[lastDigit % mobileCarriers.length],
  };
}

function parseMultiChannelCsv(
  csvText: string,
  listName: string,
  ownerName: string,
  workspaceId: string
): Prospect[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (row: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const findCol = (patterns: string[]) =>
    headers.findIndex((h) => patterns.some((p) => h.includes(p)));

  const idxName = findCol(["name", "contact", "owner", "first"]);
  const idxCompany = findCol(["company", "business", "account", "brand"]);
  const idxPhone = findCol(["phone", "mobile", "cell", "tel", "number"]);
  const idxEmail = findCol(["email", "mail"]);
  const idxWeb = findCol(["web", "url", "domain", "site"]);
  const idxAddr = findCol(["address", "city", "location", "street"]);
  const idxIg = findCol(["instagram", "ig", "insta"]);
  const idxFb = findCol(["facebook", "fb", "messenger"]);
  const idxTt = findCol(["tiktok", "tt", "tok"]);
  const idxWa = findCol(["whatsapp", "wa"]);
  const idxNotes = findCol(["note", "bio", "context", "comment"]);

  const parsed: Prospect[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = splitRow(lines[r]);
    if (cols.every((c) => !c)) continue;

    const rawPhone = idxPhone >= 0 ? cols[idxPhone] || "" : "";
    const email = idxEmail >= 0 ? cols[idxEmail] || "" : "";
    const ig = idxIg >= 0 ? cols[idxIg] || "" : "";
    const fb = idxFb >= 0 ? cols[idxFb] || "" : "";
    const tt = idxTt >= 0 ? cols[idxTt] || "" : "";
    const wa =
      idxWa >= 0
        ? cols[idxWa] || ""
        : rawPhone.replace(/\D/g, "").length >= 10
          ? `+1${rawPhone.replace(/\D/g, "").slice(-10)}`
          : "";

    if (!rawPhone && !email && !ig && !fb && !tt) continue;

    const tags: string[] = [];
    if (ig) tags.push("IG");
    if (tt) tags.push("TikTok");
    if (fb) tags.push("FB");
    if (email) tags.push("Email");

    parsed.push({
      id: `csv-${Date.now()}-${r}`,
      workspaceId,
      name: (idxName >= 0 && cols[idxName]) || "(no name)",
      company: (idxCompany >= 0 && cols[idxCompany]) || "Imported Lead",
      phone: rawPhone ? formatUsPhone(rawPhone) : "",
      email,
      website: idxWeb >= 0 ? cols[idxWeb] || "" : "",
      address: idxAddr >= 0 ? cols[idxAddr] || "" : "",
      rating: "4.8",
      reviewCount: 25,
      openingHours: ["Mon–Fri: 8:00 AM – 6:00 PM"],
      status: "New",
      campaign: listName,
      listName,
      nextStep: "Multi-channel Blitz",
      owner: ownerName,
      lastCallAt: "-",
      lastCallOutcome: "Imported",
      dials: 0,
      notes: idxNotes >= 0 ? cols[idxNotes] || "" : "",
      tags,
      lineType: "unverified",
      smsEligible: false,
      carrier: "",
      socials: {
        instagram: ig || undefined,
        facebook: fb || undefined,
        tiktok: tt || undefined,
        whatsapp: wa || undefined,
      },
      noteHistory: [],
      attachments: [],
    });
  }

  return parsed;
}

export function VoicelProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<PersistedWorkspaceState>(
    DEFAULT_WORKSPACE_STATE
  );
  const [hydrated, setHydrated] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const cloudBootstrappedRef = useRef(false);

  const {
    clientCells,
    activeCellId,
    allProspects,
    allCalls,
    allPoolNumbers,
    smsDevices,
    socialGuards,
    allCampaigns,
    allZoeLeads,
    zoeConfig,
    wallet,
    goals,
    bannerVisible,
  } = store;

  const [activeLeadDrawerId, setActiveLeadDrawerId] = useState<string | null>(
    null
  );
  const [dialModalOpen, setDialModalOpen] = useState(false);
  const [dialModalNumber, setDialModalNumber] = useState("");
  const [newCampaignModalOpen, setNewCampaignModalOpen] = useState(false);
  const [activeDialerIndex, setActiveDialerIndex] = useState(0);
  const [selectedListFilter, setSelectedListFilter] = useState("All");
  const [dialerMode, setDialerMode] = useState<"voice" | "sms">("voice");
  const [isVerifyingBatch, setIsVerifyingBatch] = useState(false);
  const [lastBatchSummary, setLastBatchSummary] =
    useState<BatchVerifySummary | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // 1. Local hydration first so UI never flashes blank
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = readInitialWorkspace();
      setStore(saved);
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Cloud Hydration from Supabase (/api/workspaces + /api/prospects) when signed in
  const refreshCloudWorkspace = useCallback(async () => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const { data: sessionData } = await sb.auth.getSession();
    const token = sessionData?.session?.access_token;
    const email = sessionData?.session?.user?.email || null;
    setUserEmail(email);

    if (!token) {
      setIsCloudSynced(false);
      return;
    }

    setIsSyncingCloud(true);
    try {
      const authHeaders = {
        Authorization: `Bearer ${token}`,
      };

      const [wsRes, prRes] = await Promise.all([
        fetch("/api/workspaces", { headers: authHeaders }),
        fetch("/api/prospects", { headers: authHeaders }),
      ]);

      if (!wsRes.ok) return;
      const wsJson = await wsRes.json();
      const dbWorkspaces: Array<Record<string, unknown>> =
        wsJson.workspaces || [];
      if (dbWorkspaces.length === 0) return;

      const mappedCells: ClientCell[] = dbWorkspaces.map((w, index) => {
        const isHouse = Boolean(w.is_house);
        const wWallet = (w.wallet as Record<string, unknown> | undefined) || {};
        const nucleusObj =
          (w.nucleus as Record<string, unknown> | undefined) || {};
        const cellName = String(w.name || "Living Cell");
        const industry = String(w.industry || "General Outbound");

        return {
          id: String(w.id),
          name: cellName,
          niche: industry,
          type: isHouse ? "house" : "client",
          accentHex: isHouse
            ? "#2DD4BF"
            : String(
                nucleusObj.accentHex ||
                  CELL_PALETTE[(index + 1) % CELL_PALETTE.length]
              ),
          monthlyRetainerUsd: Number(
            nucleusObj.monthlyRetainerUsd ?? (isHouse ? 0 : 2500)
          ),
          status:
            w.status === "paused"
              ? "Paused"
              : w.status === "onboarding"
                ? "Onboarding"
                : "Active",
          rentedCells: 4,
          minutesUsed: Number(wWallet.minutes_used_month ?? 0),
          bookedMeetings: Number(nucleusObj.bookedMeetings ?? 0),
          nucleus: mapDbNucleusToUi(nucleusObj, cellName, industry),
        };
      });

      const houseCell =
        mappedCells.find((c) => c.type === "house") || mappedCells[0];
      const houseDb =
        dbWorkspaces.find((w) => String(w.id) === houseCell.id) ||
        dbWorkspaces[0];
      const houseWallet =
        (houseDb?.wallet as Record<string, unknown> | undefined) || {};

      let cloudProspects: Prospect[] = [];
      if (prRes.ok) {
        const prJson = await prRes.json();
        cloudProspects = Array.isArray(prJson.prospects)
          ? prJson.prospects
          : [];
      }

      if (cloudProspects.length === 0 && !cloudBootstrappedRef.current) {
        cloudBootstrappedRef.current = true;
        const starterHouseLeads = INITIAL_PROSPECTS.filter(
          (p) => (p.workspaceId || "house") === "house"
        );
        if (starterHouseLeads.length > 0) {
          const seedRes = await fetch("/api/prospects", {
            method: "POST",
            headers: {
              ...authHeaders,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: houseCell.id,
              prospects: starterHouseLeads,
            }),
          });
          if (seedRes.ok) {
            const seedJson = await seedRes.json();
            if (Array.isArray(seedJson.prospects)) {
              cloudProspects = seedJson.prospects;
            }
          }
        }
      }

      setStore((prev) => {
        const keepActive = mappedCells.some((c) => c.id === prev.activeCellId)
          ? prev.activeCellId
          : houseCell.id;

        const remapWs = <T extends { workspaceId?: string }>(items: T[]): T[] =>
          items.map((item) =>
            !item.workspaceId || item.workspaceId === "house"
              ? { ...item, workspaceId: houseCell.id }
              : item
          );

        return {
          ...prev,
          clientCells: mappedCells,
          activeCellId: keepActive,
          allProspects:
            cloudProspects.length > 0 ? cloudProspects : prev.allProspects,
          allCalls: remapWs(prev.allCalls),
          allPoolNumbers: remapWs(prev.allPoolNumbers),
          allZoeLeads: remapWs(prev.allZoeLeads),
          wallet: {
            ...prev.wallet,
            balanceUsd: Number(
              houseWallet.balance_usd ?? prev.wallet.balanceUsd
            ),
            autoRechargeEnabled: Boolean(
              houseWallet.auto_recharge_enabled ??
                prev.wallet.autoRechargeEnabled
            ),
            autoRechargeThresholdUsd: Number(
              houseWallet.recharge_threshold_usd ??
                prev.wallet.autoRechargeThresholdUsd
            ),
            autoRechargeAmountUsd: Number(
              houseWallet.recharge_amount_usd ??
                prev.wallet.autoRechargeAmountUsd
            ),
            zoeRatePerMinUsd: Number(
              houseWallet.per_minute_rate_usd ?? prev.wallet.zoeRatePerMinUsd
            ),
            rentedCellRatePerMoUsd: Number(
              houseWallet.rented_line_monthly_usd ??
                prev.wallet.rentedCellRatePerMoUsd
            ),
            minutesUsedThisMonth: Number(
              houseWallet.minutes_used_month ??
                prev.wallet.minutesUsedThisMonth
            ),
          },
        };
      });

      setIsCloudSynced(true);
    } catch {
      // Keep local workspace running smoothly if offline
    } finally {
      setIsSyncingCloud(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        void refreshCloudWorkspace();
      }
    });

    const sb = getBrowserSupabase();
    if (!sb) {
      return () => {
        cancelled = true;
      };
    }

    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      setUserEmail(session?.user?.email || null);
      if (session?.access_token) {
        void refreshCloudWorkspace();
      } else {
        setIsCloudSynced(false);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [hydrated, refreshCloudWorkspace]);

  // 3. Mirror workspace cache to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota warnings
    }
  }, [hydrated, store]);

  const setBannerVisible = useCallback((visible: boolean) => {
    setStore((prev) => ({ ...prev, bannerVisible: visible }));
  }, []);

  const activeCell = useMemo(
    () =>
      clientCells.find((c) => c.id === activeCellId) ||
      clientCells[0] || {
        id: "house",
        name: "Voicel House View",
        niche: "House Operations",
        type: "house" as const,
        accentHex: "#2DD4BF",
        monthlyRetainerUsd: 0,
        status: "Active" as const,
        rentedCells: 4,
        minutesUsed: 342,
        bookedMeetings: 19,
        nucleus: INITIAL_HOUSE_NUCLEUS,
      },
    [clientCells, activeCellId]
  );

  const activeNucleus = activeCell.nucleus;

  const prospects = useMemo(
    () =>
      allProspects.filter((p) => (p.workspaceId || "house") === activeCell.id),
    [allProspects, activeCell.id]
  );

  const calls = useMemo(
    () => allCalls.filter((c) => (c.workspaceId || "house") === activeCell.id),
    [allCalls, activeCell.id]
  );

  const poolNumbers = useMemo(() => {
    const filtered = allPoolNumbers.filter(
      (n) => (n.workspaceId || "house") === activeCell.id
    );
    return filtered.length > 0 ? filtered : allPoolNumbers;
  }, [allPoolNumbers, activeCell.id]);

  const campaigns = useMemo(
    () =>
      allCampaigns.filter((c) => (c.workspaceId || "house") === activeCell.id),
    [allCampaigns, activeCell.id]
  );

  const zoeLeads = useMemo(
    () =>
      allZoeLeads.filter((z) => (z.workspaceId || "house") === activeCell.id),
    [allZoeLeads, activeCell.id]
  );

  const switchCell = useCallback(
    (cellId: string) => {
      const found = clientCells.find((c) => c.id === cellId);
      if (!found) return;
      setStore((prev) => ({ ...prev, activeCellId: found.id }));
      setActiveDialerIndex(0);
      setSelectedListFilter("All");
      setActiveLeadDrawerId(null);
      showToast(
        found.type === "house"
          ? "Returned to Voicel House View"
          : `Switched workspace to Client Cell: ${found.name}`
      );
    },
    [clientCells, showToast]
  );

  const updateActiveNucleus = useCallback(
    (patch: Partial<OfferNucleus>) => {
      const mergedNucleus: OfferNucleus = { ...activeCell.nucleus, ...patch };
      setStore((prev) => ({
        ...prev,
        clientCells: prev.clientCells.map((c) =>
          c.id === activeCell.id ? { ...c, nucleus: mergedNucleus } : c
        ),
      }));
      showToast(`Updated Offer Nucleus for ${activeCell.name}`);

      if (isUuid(activeCell.id)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/workspaces", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: activeCell.id,
              name: mergedNucleus.businessName || activeCell.name,
              industry: mergedNucleus.niche || activeCell.niche,
              nucleus: {
                ...mapUiNucleusToDbPayload(mergedNucleus, goals.repName),
                accentHex: activeCell.accentHex,
                monthlyRetainerUsd: activeCell.monthlyRetainerUsd,
              },
            }),
          });
        })();
      }
    },
    [activeCell, goals.repName, showToast]
  );

  const createClientCell = useCallback(
    (input: {
      name: string;
      niche: string;
      monthlyRetainerUsd: number;
      coreOffer: string;
      icpSummary?: string;
      bookingLink?: string;
    }): ClientCell => {
      const tempId = `cell-${Date.now()}`;
      const accentHex =
        CELL_PALETTE[(clientCells.length + 1) % CELL_PALETTE.length];
      const nucleus: OfferNucleus = {
        businessName: input.name.trim() || "New Client",
        niche: input.niche.trim() || "Local Services",
        icpSummary:
          input.icpSummary?.trim() || "High-intent local service inquiries",
        coreOffer:
          input.coreOffer.trim() ||
          "Free consultation + priority appointment slot",
        painPointSolved:
          "Missed form inquiries and slow manual follow-up across channels",
        proofPoint: "Top-rated local specialist with verified reviews",
        bookingLink:
          input.bookingLink?.trim() || "https://cal.com/voicel/client",
        ctaQuestion:
          "Do mornings or afternoons work better for a quick 10-minute slot?",
        brandTone: "Casual Peer",
      };

      const created: ClientCell = {
        id: tempId,
        name: input.name.trim() || "New Client Cell",
        niche: input.niche.trim() || "Local Growth",
        type: "client",
        accentHex,
        monthlyRetainerUsd: input.monthlyRetainerUsd || 2500,
        status: "Active",
        rentedCells: 2,
        minutesUsed: 0,
        bookedMeetings: 0,
        nucleus,
      };

      setStore((prev) => ({
        ...prev,
        clientCells: [...prev.clientCells, created],
      }));
      showToast(`Created isolated Client Cell "${created.name}"`);

      void (async () => {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch("/api/workspaces", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: created.name,
            industry: created.niche,
            nucleus: {
              ...mapUiNucleusToDbPayload(nucleus, goals.repName),
              accentHex,
              monthlyRetainerUsd: created.monthlyRetainerUsd,
            },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const realId = data?.workspace?.id;
          if (realId) {
            setStore((prev) => ({
              ...prev,
              activeCellId:
                prev.activeCellId === tempId
                  ? String(realId)
                  : prev.activeCellId,
              clientCells: prev.clientCells.map((c) =>
                c.id === tempId ? { ...c, id: String(realId) } : c
              ),
              allProspects: prev.allProspects.map((p) =>
                p.workspaceId === tempId
                  ? { ...p, workspaceId: String(realId) }
                  : p
              ),
            }));
          }
        }
      })();

      return created;
    },
    [clientCells.length, goals.repName, showToast]
  );

  const cloneClientCell = useCallback(
    (sourceCellId: string, newName: string): ClientCell => {
      const source =
        clientCells.find((c) => c.id === sourceCellId) || activeCell;
      const tempId = `cell-${Date.now()}`;
      const cleanName = newName.trim() || `${source.name} (Clone)`;
      const clonedNucleus: OfferNucleus = {
        ...source.nucleus,
        businessName: cleanName,
      };

      const cloned: ClientCell = {
        ...source,
        id: tempId,
        name: cleanName,
        type: "client",
        minutesUsed: 0,
        bookedMeetings: 0,
        nucleus: clonedNucleus,
      };

      setStore((prev) => ({
        ...prev,
        clientCells: [...prev.clientCells, cloned],
      }));
      showToast(`Cloned Blueprint from "${source.name}" in 1 click`);

      void (async () => {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch("/api/workspaces", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            industry: source.niche,
            cloneFromWorkspaceId: isUuid(source.id) ? source.id : undefined,
            nucleus: {
              ...mapUiNucleusToDbPayload(clonedNucleus, goals.repName),
              accentHex: cloned.accentHex,
              monthlyRetainerUsd: cloned.monthlyRetainerUsd,
            },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const realId = data?.workspace?.id;
          if (realId) {
            setStore((prev) => ({
              ...prev,
              activeCellId:
                prev.activeCellId === tempId
                  ? String(realId)
                  : prev.activeCellId,
              clientCells: prev.clientCells.map((c) =>
                c.id === tempId ? { ...c, id: String(realId) } : c
              ),
            }));
          }
        }
      })();

      return cloned;
    },
    [clientCells, activeCell, goals.repName, showToast]
  );

  const openDialModal = useCallback((prefillPhone = "") => {
    setDialModalNumber(prefillPhone);
    setDialModalOpen(true);
  }, []);

  const closeDialModal = useCallback(() => {
    setDialModalOpen(false);
  }, []);

  const addProspectNote = useCallback(
    (prospectId: string, text: string, channel = "Note") => {
      const clean = text.trim();
      if (!clean) return;
      const stamp = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((p) => {
          if (p.id !== prospectId) return p;
          const nextHistory = [
            {
              id: `note-${Date.now()}`,
              text: clean,
              channel,
              author: prev.goals.repName,
              createdAt: `Today · ${stamp}`,
            },
            ...(p.noteHistory || []),
          ];
          return {
            ...p,
            notes: clean,
            noteHistory: nextHistory,
          };
        }),
      }));
      showToast("Saved note to Lead Card");

      if (isUuid(activeCell.id) && isUuid(prospectId)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/prospects", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "add_note",
              workspaceId: activeCell.id,
              prospectId,
              text: clean,
              channel,
              author: goals.repName,
            }),
          });
        })();
      }
    },
    [activeCell.id, goals.repName, showToast]
  );

  const addProspectAttachment = useCallback(
    (
      prospectId: string,
      file: Omit<ProspectAttachment, "id" | "uploadedAt">
    ) => {
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((p) => {
          if (p.id !== prospectId) return p;
          const item: ProspectAttachment = {
            ...file,
            id: `att-${Date.now()}`,
            uploadedAt: "Just now",
          };
          return {
            ...p,
            attachments: [item, ...(p.attachments || [])],
          };
        }),
      }));
      showToast(`Attached "${file.name}" to Lead Card`);
    },
    [showToast]
  );

  // Real 25 MB Cloud Upload to Supabase Storage Bucket (lead-files)
  const uploadProspectFile = useCallback(
    async (prospectId: string, rawFile: File): Promise<boolean> => {
      if (rawFile.size > 25 * 1024 * 1024) {
        showToast("File exceeds 25 MB Lead Vault limit");
        return false;
      }

      const extLabel =
        rawFile.name.split(".").pop()?.toUpperCase() ||
        rawFile.type.split("/").pop()?.toUpperCase() ||
        "FILE";

      const token = await getAccessToken();

      if (token && isUuid(prospectId)) {
        try {
          const form = new FormData();
          form.append("file", rawFile);
          const res = await fetch(`/api/prospects/${prospectId}/files`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: form,
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.attachment) {
            showToast(data.error || "Cloud file upload failed");
            return false;
          }

          const cloudAttachment: ProspectAttachment = {
            id: String(data.attachment.id),
            name: String(data.attachment.name),
            typeLabel: extLabel,
            sizeLabel: String(data.attachment.sizeLabel),
            dataUrl: String(data.attachment.dataUrl || ""),
            uploadedAt: String(data.attachment.uploadedAt || "Just now"),
          };

          setStore((prev) => ({
            ...prev,
            allProspects: prev.allProspects.map((p) =>
              p.id === prospectId
                ? {
                    ...p,
                    attachments: [cloudAttachment, ...(p.attachments || [])],
                  }
                : p
            ),
          }));
          showToast(`Uploaded "${rawFile.name}" to Cloud File Vault`);
          return true;
        } catch {
          showToast("Network error uploading file to Cloud Vault");
          return false;
        }
      }

      const sizeLabel =
        rawFile.size < 1024 * 1024
          ? `${(rawFile.size / 1024).toFixed(1)} KB`
          : `${(rawFile.size / (1024 * 1024)).toFixed(2)} MB`;

      const objectUrl = URL.createObjectURL(rawFile);
      addProspectAttachment(prospectId, {
        name: rawFile.name,
        typeLabel: extLabel,
        sizeLabel,
        dataUrl: objectUrl,
      });
      return true;
    },
    [addProspectAttachment, showToast]
  );

  const removeProspectAttachment = useCallback(
    (prospectId: string, attachmentId: string) => {
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((p) =>
          p.id === prospectId
            ? {
                ...p,
                attachments: (p.attachments || []).filter(
                  (a) => a.id !== attachmentId
                ),
              }
            : p
        ),
      }));
      showToast("Removed attachment");

      if (isUuid(prospectId) && isUuid(attachmentId)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch(
            `/api/prospects/${prospectId}/files?fileId=${encodeURIComponent(
              attachmentId
            )}`,
            {
              method: "DELETE",
              headers: { Authorization: `Bearer ${token}` },
            }
          );
        })();
      }
    },
    [showToast]
  );

  const addProspect = useCallback(
    (input: Partial<Prospect> & { phone: string }): Prospect => {
      const tempId = `lead-${Date.now()}`;
      const created: Prospect = {
        id: tempId,
        workspaceId: activeCell.id,
        name: input.name?.trim() || "(no name)",
        company: input.company?.trim() || "Local Business",
        phone: input.phone ? formatUsPhone(input.phone) : "",
        email: input.email?.trim() || "",
        website: input.website?.trim() || "",
        address: input.address?.trim() || "",
        rating: input.rating || "4.8",
        reviewCount: input.reviewCount ?? 24,
        openingHours: input.openingHours || [
          "Mon–Fri: 8:00 AM – 6:00 PM",
          "Sat: 9:00 AM – 2:00 PM",
          "Sun: Closed",
        ],
        status: input.status || "New",
        campaign: input.campaign || "Not added",
        listName: input.listName || "Main List",
        nextStep: input.nextStep || "Initial outreach",
        owner: input.owner || goals.repName,
        lastCallAt: "-",
        lastCallOutcome: "No dials yet",
        dials: 0,
        notes: input.notes || "",
        tags: input.tags || [],
        lineType: input.lineType || "unverified",
        smsEligible: input.smsEligible ?? false,
        carrier: input.carrier || "",
        socials: input.socials || {},
        noteHistory: [],
        attachments: [],
      };
      setStore((prev) => ({
        ...prev,
        allProspects: [created, ...prev.allProspects],
      }));
      showToast(`Added ${created.name} to ${activeCell.name}`);

      if (isUuid(activeCell.id)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          const res = await fetch("/api/prospects", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: activeCell.id,
              prospect: { ...created, clientRefId: tempId },
            }),
          });
          if (res.ok) {
            const data = await res.json();
            const saved = data?.prospects?.[0];
            if (saved?.id) {
              setStore((prev) => ({
                ...prev,
                allProspects: prev.allProspects.map((p) =>
                  p.id === tempId ? { ...p, id: String(saved.id) } : p
                ),
              }));
              setActiveLeadDrawerId((cur) =>
                cur === tempId ? String(saved.id) : cur
              );
            }
          }
        })();
      }

      return created;
    },
    [activeCell.id, activeCell.name, goals.repName, showToast]
  );

  const updateProspect = useCallback((id: string, patch: Partial<Prospect>) => {
    setStore((prev) => ({
      ...prev,
      allProspects: prev.allProspects.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));

    if (isUuid(id)) {
      void (async () => {
        const token = await getAccessToken();
        if (!token) return;
        await fetch("/api/prospects", {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ id, ...patch }),
        });
      })();
    }
  }, []);

  const deleteProspects = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.filter((p) => !idSet.has(p.id)),
      }));
      showToast(`Removed ${ids.length} prospect(s)`);

      const uuidIds = ids.filter(isUuid);
      if (uuidIds.length > 0) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/prospects", {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ids: uuidIds }),
          });
        })();
      }
    },
    [showToast]
  );

  const importCsvText = useCallback(
    (csvText: string, listName = "CSV Import"): number => {
      const parsed = parseMultiChannelCsv(
        csvText,
        listName,
        goals.repName,
        activeCell.id
      );
      if (parsed.length === 0) {
        showToast("No valid prospect rows detected in CSV");
        return 0;
      }
      setStore((prev) => ({
        ...prev,
        allProspects: [...parsed, ...prev.allProspects],
      }));
      showToast(
        `Imported ${parsed.length} segmented leads into "${listName}" (${activeCell.name})`
      );

      if (isUuid(activeCell.id)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          const res = await fetch("/api/prospects", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: activeCell.id,
              prospects: parsed.map((p) => ({ ...p, clientRefId: p.id })),
            }),
          });
          if (res.ok) {
            const data = await res.json();
            const savedList: Array<Prospect & { clientRefId?: string }> =
              data.prospects || [];
            const refToSaved = new Map(
              savedList
                .filter((s) => s.clientRefId)
                .map((s) => [String(s.clientRefId), s])
            );
            if (refToSaved.size > 0) {
              setStore((prev) => ({
                ...prev,
                allProspects: prev.allProspects.map((p) => {
                  const cloudMatch = refToSaved.get(p.id);
                  return cloudMatch ? { ...p, id: cloudMatch.id } : p;
                }),
              }));
            }
          }
        })();
      }

      return parsed.length;
    },
    [activeCell.id, activeCell.name, goals.repName, showToast]
  );

  const verifyProspectsBatch = useCallback(
    async (options?: {
      ids?: string[];
      maxCount?: number;
    }): Promise<BatchVerifySummary> => {
      const idFilter = options?.ids ? new Set(options.ids) : null;
      const candidates = prospects.filter((p) => {
        if (!p.phone) return false;
        if (idFilter && !idFilter.has(p.id)) return false;
        return p.lineType === "unverified" && !p.validatedAt;
      });

      const batch = candidates.slice(0, options?.maxCount ?? 50);
      if (batch.length === 0) {
        const emptySummary: BatchVerifySummary = {
          totalProcessed: 0,
          cacheHits: 0,
          liveLookups: 0,
          estimatedCostUsd: 0,
          mode: "local",
        };
        showToast("All selected numbers are already verified ($0 billed)");
        return emptySummary;
      }

      setIsVerifyingBatch(true);

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        const token = await getAccessToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const res = await fetch("/api/phone-lookup", {
          method: "POST",
          headers,
          body: JSON.stringify({
            items: batch.map((p) => ({ id: p.id, phone: p.phone })),
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const resultsById = new Map<
            string,
            {
              phoneLineType: string;
              smsEligible: boolean;
              phoneCarrier: string;
              phoneValidatedAt: string;
            }
          >();

          for (const item of data.results || []) {
            if (item.id) resultsById.set(item.id, item);
          }

          const cloudUpdates: Array<Record<string, unknown>> = [];

          setStore((prev) => ({
            ...prev,
            allProspects: prev.allProspects.map((p) => {
              const hit = resultsById.get(p.id);
              if (!hit) return p;
              const normalizedType = (
                ["mobile", "landline", "voip", "toll_free", "invalid"].includes(
                  hit.phoneLineType
                )
                  ? hit.phoneLineType
                  : "landline"
              ) as LineType;

              const nextStatus =
                normalizedType === "invalid" ? "Bad number" : p.status;
              const validatedAt =
                hit.phoneValidatedAt || new Date().toISOString();

              if (isUuid(p.id)) {
                cloudUpdates.push({
                  id: p.id,
                  lineType: normalizedType,
                  smsEligible: Boolean(hit.smsEligible),
                  carrier: hit.phoneCarrier || "Verified Carrier",
                  validatedAt,
                  status: nextStatus,
                });
              }

              return {
                ...p,
                lineType: normalizedType,
                smsEligible: Boolean(hit.smsEligible),
                carrier: hit.phoneCarrier || "Verified Carrier",
                validatedAt,
                status: nextStatus,
              };
            }),
          }));

          if (token && cloudUpdates.length > 0) {
            void fetch("/api/prospects", {
              method: "PATCH",
              headers,
              body: JSON.stringify({ updates: cloudUpdates }),
            });
          }

          const liveSummary: BatchVerifySummary = {
            totalProcessed:
              data.summary?.totalProcessed ?? resultsById.size,
            cacheHits: data.summary?.cacheHits ?? 0,
            liveLookups: data.summary?.liveLookups ?? resultsById.size,
            estimatedCostUsd: data.summary?.estimatedCostUsd ?? 0,
            mode: "live",
          };
          setLastBatchSummary(liveSummary);
          showToast(
            `Verified ${liveSummary.totalProcessed} numbers (${liveSummary.cacheHits} cached $0 · $${liveSummary.estimatedCostUsd.toFixed(3)} live)`
          );
          return liveSummary;
        }
      } catch {
        // Fallback to local preview mode
      } finally {
        setIsVerifyingBatch(false);
      }

      const nowIso = new Date().toISOString();
      const targetIds = new Set(batch.map((b) => b.id));

      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((p) => {
          if (!targetIds.has(p.id)) return p;
          const sim = inferSimulatedLineType(p.phone);
          return {
            ...p,
            lineType: sim.lineType,
            smsEligible: sim.smsEligible,
            carrier: sim.carrier,
            validatedAt: nowIso,
            status: sim.lineType === "invalid" ? "Bad number" : p.status,
          };
        }),
      }));

      const fallbackSummary: BatchVerifySummary = {
        totalProcessed: batch.length,
        cacheHits: 0,
        liveLookups: batch.length,
        estimatedCostUsd: Number((batch.length * 0.004).toFixed(4)),
        mode: "local",
      };
      setLastBatchSummary(fallbackSummary);
      showToast("Verified numbers & segmented Mobile vs Landline");
      return fallbackSummary;
    },
    [prospects, showToast]
  );

  const pickOutboundNumber = useCallback(
    (targetPhone: string, preferredId?: string): TwilioPoolNumber | null => {
      const available = poolNumbers.filter(
        (n) => n.inPool && n.dialsToday < n.dailyCap
      );
      if (available.length === 0) return poolNumbers[0] || null;

      if (preferredId) {
        const chosen = available.find((n) => n.id === preferredId);
        if (chosen) return chosen;
      }

      const targetArea = extractAreaCode(targetPhone);
      if (targetArea) {
        const localMatch = available.find((n) => n.areaCode === targetArea);
        if (localMatch) return localMatch;
      }

      return [...available].sort((a, b) => a.dialsToday - b.dialsToday)[0];
    },
    [poolNumbers]
  );

  const updatePoolNumber = useCallback(
    (id: string, patch: Partial<TwilioPoolNumber>) => {
      setStore((prev) => ({
        ...prev,
        allPoolNumbers: prev.allPoolNumbers.map((n) =>
          n.id === id ? { ...n, ...patch } : n
        ),
      }));
    },
    []
  );

  const provisionNumbers = useCallback(
    (input: ProvisionNumbersInput): TwilioPoolNumber[] => {
      const metroCodes =
        input.areaCodes && input.areaCodes.length > 0
          ? input.areaCodes
          : ["702", "210", "713", "305", "602", "214", "404"];

      const created: TwilioPoolNumber[] = Array.from(
        { length: input.count },
        (_, idx) => {
          const area = metroCodes[idx % metroCodes.length];
          const mid = String(210 + ((idx * 37) % 700)).padStart(3, "0");
          const last = String(1400 + ((idx * 593) % 8400)).padStart(4, "0");
          return {
            id: `num-${Date.now()}-${idx}`,
            workspaceId: activeCell.id,
            phone: `(${area}) ${mid}-${last}`,
            e164: `+1${area}${mid}${last}`,
            areaCode: area,
            status: "Healthy",
            connectRate7d: 0,
            connects7d: 0,
            dials7d: 0,
            dialsToday: 0,
            dailyCap: input.dailyCap || 40,
            rep: goals.repName,
            inPool: true,
            group: input.group?.trim() || "Local Cell Pool",
            cycleMonthly: true,
            monthlyRentUsd: wallet.rentedCellRatePerMoUsd,
          };
        }
      );

      setStore((prev) => ({
        ...prev,
        allPoolNumbers: [...prev.allPoolNumbers, ...created],
        wallet: {
          ...prev.wallet,
          rentedCellsCount: prev.wallet.rentedCellsCount + created.length,
        },
      }));
      showToast(
        `Rented ${created.length} local cell line(s) into ${activeCell.name}`
      );
      return created;
    },
    [
      activeCell.id,
      activeCell.name,
      goals.repName,
      wallet.rentedCellRatePerMoUsd,
      showToast,
    ]
  );

  const resetDailyPoolCounts = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      allPoolNumbers: prev.allPoolNumbers.map((n) => ({
        ...n,
        dialsToday: 0,
      })),
    }));
    showToast("Reset daily call counters across all pool lines");
  }, [showToast]);

  const placeOutboundCall = useCallback(
    async (params: { toPhone: string; fromNumber?: string }) => {
      const selectedLine =
        poolNumbers.find(
          (n) =>
            n.phone === params.fromNumber || n.e164 === params.fromNumber
        ) || pickOutboundNumber(params.toPhone);

      const fromDisplay = selectedLine?.phone || "(702) 800-5963";

      if (selectedLine) {
        setStore((prev) => ({
          ...prev,
          allPoolNumbers: prev.allPoolNumbers.map((n) =>
            n.id === selectedLine.id
              ? {
                  ...n,
                  dialsToday: n.dialsToday + 1,
                  dials7d: n.dials7d + 1,
                }
              : n
          ),
        }));
      }

      try {
        const res = await fetch("/api/twilio/call", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: params.toPhone,
            from: selectedLine?.e164 || fromDisplay,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          return {
            ok: true,
            sid: data.sid,
            mode: "twilio" as const,
            fromNumber: fromDisplay,
          };
        }
      } catch {
        // Browser dialer preview fallback
      }

      return {
        ok: true,
        mode: "simulated" as const,
        fromNumber: fromDisplay,
      };
    },
    [pickOutboundNumber, poolNumbers]
  );

  const logCallDisposition = useCallback(
    (input: LogCallInput) => {
      const connectedOutcomes: CallOutcome[] = [
        "Meeting booked",
        "Interested",
        "Customer",
        "Call back",
        "Not interested",
        "Wrong person",
      ];
      const isConnected = connectedOutcomes.includes(input.outcome);

      const category: CallCategory =
        input.category ||
        (input.outcome === "Left message"
          ? "Voicemail"
          : input.outcome === "AI Screener"
            ? "AI Screener"
            : isConnected
              ? "Answered"
              : "No answer");

      const newCall: CallRecord = {
        id: `call-${Date.now()}`,
        workspaceId: activeCell.id,
        prospectId: input.prospectId,
        prospectName: input.prospectName || "(direct dial)",
        company: input.company || "Outbound Call",
        phone: formatUsPhone(input.phone),
        fromNumber: input.fromNumber,
        rep: goals.repName,
        campaign: activeCell.name,
        category,
        outcome: input.outcome,
        durationSec: input.durationSec,
        hasRecording: Boolean(input.hasRecording ?? isConnected),
        notes: input.notes || "",
        createdAt: new Date().toISOString(),
      };

      let nextStatusForCloud: ProspectStatus = "Contacted";
      let nextDialsForCloud = 1;

      setStore((prev) => ({
        ...prev,
        allCalls: [newCall, ...prev.allCalls],
        allProspects: input.prospectId
          ? prev.allProspects.map((p) => {
              if (p.id !== input.prospectId) return p;
              let nextStatus: ProspectStatus = "Contacted";
              if (
                input.outcome === "Meeting booked" ||
                input.outcome === "Interested" ||
                input.outcome === "Customer"
              ) {
                nextStatus = "Connected";
              } else if (input.outcome === "Call back") {
                nextStatus = "Call back";
              } else if (input.outcome === "Do not call") {
                nextStatus = "Do not call";
              } else if (input.outcome === "Wrong person") {
                nextStatus = "Bad number";
              }
              nextStatusForCloud = nextStatus;
              nextDialsForCloud = p.dials + 1;
              return {
                ...p,
                status: nextStatus,
                dials: p.dials + 1,
                lastCallAt: "Today",
                lastCallOutcome: input.outcome,
                lastChannelTouched: "voice",
                notes: input.notes
                  ? `${input.notes}${p.notes ? `\n${p.notes}` : ""}`
                  : p.notes,
              };
            })
          : prev.allProspects,
        allPoolNumbers: isConnected
          ? prev.allPoolNumbers.map((n) => {
              if (n.phone !== input.fromNumber && n.e164 !== input.fromNumber)
                return n;
              const nextConnects = n.connects7d + 1;
              const totalDials = Math.max(n.dials7d, 1);
              return {
                ...n,
                connects7d: nextConnects,
                connectRate7d: Number(
                  ((nextConnects / totalDials) * 100).toFixed(1)
                ),
              };
            })
          : prev.allPoolNumbers,
      }));

      if (input.prospectId && isUuid(input.prospectId)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/prospects", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id: input.prospectId,
              status: nextStatusForCloud,
              dials: nextDialsForCloud,
              lastCallAt: "Today",
              lastCallOutcome: input.outcome,
            }),
          });
        })();
      }

      showToast(`Logged "${input.outcome}"`);
    },
    [activeCell.id, activeCell.name, goals.repName, showToast]
  );

  const pickNextSmsDevice = useCallback((): SmsDevice | null => {
    const available = smsDevices.filter(
      (d) => d.active && d.sentToday < d.dailyCap
    );
    if (available.length === 0) return null;
    return [...available].sort((a, b) => a.sentToday - b.sentToday)[0];
  }, [smsDevices]);

  const updateSmsDevice = useCallback(
    (id: string, patch: Partial<SmsDevice>) => {
      setStore((prev) => ({
        ...prev,
        smsDevices: prev.smsDevices.map((d) =>
          d.id === id ? { ...d, ...patch } : d
        ),
      }));
    },
    []
  );

  const cookBlitzMessage = useCallback(
    (params: {
      prospect: Prospect | null;
      channel: BlitzChannel;
      stage: BlitzStage;
      angle: BlitzAngle;
      variationSeed?: number;
    }): CookedMessageResult => {
      const { prospect, channel, stage, angle, variationSeed = 0 } = params;
      const firstName =
        prospect?.name && prospect.name !== "(no name)"
          ? prospect.name.split(/[\s_]+/)[0]
          : "there";
      const company = prospect?.company || "your team";
      const repFirst = goals.repName.split(" ")[0] || "Arnold";
      const nuc = activeNucleus;

      const greetings = ["Hey", "Hi", "Yo"][variationSeed % 3];
      const isShortSocial =
        channel === "instagram" ||
        channel === "tiktok" ||
        channel === "facebook";
      const isTextChat = channel === "sms" || channel === "whatsapp";

      let hook = "";
      if (angle === "curiosity") {
        hook = isShortSocial
          ? `came across ${company}'s page — quick question:`
          : `quick question about ${company} —`;
      } else if (angle === "pain_value") {
        hook = `noticed ${company} scaling locally and most ${nuc.niche.toLowerCase()} teams lose leads to ${nuc.painPointSolved.toLowerCase()}.`;
      } else if (angle === "social_proof") {
        hook = `we just helped a ${nuc.niche.toLowerCase()} cell hit ${nuc.proofPoint}.`;
      } else {
        hook = `reaching out directly because we ${nuc.coreOffer.toLowerCase()}.`;
      }

      let body = "";
      let subject: string | undefined;

      if (channel === "email") {
        subject =
          stage === "opener"
            ? `Quick question for ${company} (${nuc.businessName})`
            : stage === "followup"
              ? `Re: ${company} — quick thought`
              : `Closing the loop for ${company}`;

        if (stage === "opener") {
          body = `${greetings} ${firstName},\n\n${repFirst} here from ${nuc.businessName} — ${hook}\n\nSpecifically, we ${nuc.coreOffer.toLowerCase()} (${nuc.proofPoint}).\n\n${nuc.ctaQuestion}\n\nBest,\n${goals.repName}`;
        } else if (stage === "followup") {
          body = `${greetings} ${firstName},\n\nBumping this to the top of your inbox in case ${nuc.painPointSolved.toLowerCase()} is on your radar for ${company} this month.\n\nHappy to walk through how it works in 10 mins: ${nuc.bookingLink}\n\n— ${repFirst}`;
        } else {
          body = `${greetings} ${firstName},\n\nLast quick note from me — if ${company} is already set on ${nuc.niche.toLowerCase()} intake, no worries at all. Otherwise grab a quick slot anytime here: ${nuc.bookingLink}\n\nCheers,\n${repFirst}`;
        }
      } else if (isShortSocial) {
        const platformName =
          channel === "instagram"
            ? "IG"
            : channel === "tiktok"
              ? "TikTok"
              : "FB";
        if (stage === "opener") {
          body = `${greetings} ${firstName}! Saw ${company} on ${platformName} — ${hook} Are you guys taking on more volume right now if we ${nuc.coreOffer.toLowerCase()}?`;
        } else if (stage === "followup") {
          body = `${greetings} ${firstName} — circling back real quick! Still happy to share how we hit ${nuc.proofPoint} if ${company} is open to a peek.`;
        } else {
          body = `${greetings} ${firstName}, didn't want to spam your ${platformName} DMs — ${nuc.ctaQuestion} Can drop my link (${nuc.bookingLink}) if easier!`;
        }
      } else if (isTextChat) {
        if (stage === "opener") {
          body = `${greetings} ${firstName} — ${repFirst} with ${nuc.businessName}. Quick question about ${company}: ${
            angle === "social_proof"
              ? `we're seeing ${nuc.proofPoint} and wondered if you're open to ${nuc.coreOffer.toLowerCase()}?`
              : `${nuc.ctaQuestion}`
          }`;
        } else if (stage === "followup") {
          body = `${greetings} ${firstName}, ${repFirst} following up for ${company} — still open to seeing how we ${nuc.coreOffer.toLowerCase()}?`;
        } else {
          body =
            channel === "sms"
              ? `${greetings} ${firstName}, last ping from me! Reply "YES" if you want me to text over the 10-min calendar link for ${company}, otherwise I'll close your file for now.`
              : `${greetings} ${firstName} — locking in our last couple spots this week (${nuc.proofPoint}). Grab 10 mins here if timing lines up: ${nuc.bookingLink}`;
        }
      }

      const digits = (prospect?.phone || "").replace(/\D/g, "");
      const igHandle = (prospect?.socials?.instagram || "")
        .replace(/^@/, "")
        .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
        .replace(/\/$/, "");
      const ttHandle = (prospect?.socials?.tiktok || "")
        .replace(/^@/, "")
        .replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/i, "")
        .replace(/\/$/, "");
      const fbHandle = (prospect?.socials?.facebook || "")
        .replace(/^https?:\/\/(www\.)?(facebook\.com|fb\.com)\//i, "")
        .replace(/\/$/, "");

      let launchUrl = "#";
      let platformHint = "";

      if (channel === "sms") {
        launchUrl = digits
          ? `sms:${digits}?body=${encodeURIComponent(body)}`
          : "#";
        platformHint =
          "Carrier-Safe SMS (0 links on Touch #1 · Local Cell Matched)";
      } else if (channel === "whatsapp") {
        const waNum =
          (prospect?.socials?.whatsapp || "").replace(/\D/g, "") || digits;
        launchUrl = waNum
          ? `https://wa.me/${waNum}?text=${encodeURIComponent(body)}`
          : "#";
        platformHint = "WhatsApp Direct ($0 Carrier Fee)";
      } else if (channel === "instagram") {
        launchUrl = igHandle
          ? `https://ig.me/m/${igHandle}`
          : "https://instagram.com";
        platformHint = igHandle
          ? `Instagram Direct → @${igHandle} (Auto-copies DM)`
          : "Instagram Direct (Auto-copies DM)";
      } else if (channel === "facebook") {
        launchUrl = fbHandle
          ? `https://m.me/${fbHandle}`
          : "https://messenger.com";
        platformHint = fbHandle
          ? `Messenger → ${fbHandle} (Auto-copies DM)`
          : "Facebook Messenger (Auto-copies DM)";
      } else if (channel === "tiktok") {
        launchUrl = ttHandle
          ? `https://www.tiktok.com/@${ttHandle}`
          : "https://www.tiktok.com";
        platformHint = ttHandle
          ? `TikTok Profile → @${ttHandle} (Auto-copies DM)`
          : "TikTok DM (Auto-copies DM)";
      } else {
        launchUrl = prospect?.email
          ? `mailto:${prospect.email}?subject=${encodeURIComponent(
              subject || ""
            )}&body=${encodeURIComponent(body)}`
          : "#";
        platformHint = `1-of-1 Direct Email → ${prospect?.email || "No email on card"}`;
      }

      return { subject, body, launchUrl, platformHint, source: "fallback" };
    },
    [activeNucleus, goals.repName]
  );

  const cookBlitzMessageLive = useCallback(
    async (params: {
      prospect: Prospect;
      channel: BlitzChannel;
      stage: BlitzStage;
      angle: BlitzAngle;
      variationSeed?: number;
    }): Promise<CookedMessageResult> => {
      try {
        const res = await fetch("/api/blitz/cook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel: params.channel,
            stage: params.stage,
            angle: params.angle,
            variationSeed: params.variationSeed ?? 0,
            nucleus: mapUiNucleusToDbPayload(activeNucleus, goals.repName),
            prospect: params.prospect,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.body) {
            return {
              subject: data.subject,
              body: String(data.body),
              launchUrl: String(data.launchUrl || "#"),
              platformHint: String(
                data.platformHint || "Gemini 3.8 Flash · Live 1-of-1"
              ),
              source: data.source === "gemini" ? "gemini" : "fallback",
            };
          }
        }
      } catch {
        // Fallback smoothly
      }
      return cookBlitzMessage(params);
    },
    [activeNucleus, goals.repName, cookBlitzMessage]
  );

  const batchCookBlitzMessages = useCallback(
    async (params: {
      prospects: Prospect[];
      channel: BlitzChannel;
      stage: BlitzStage;
      angle: BlitzAngle;
      variationSeed?: number;
    }): Promise<Record<string, CookedMessageResult>> => {
      const targetBatch = params.prospects.slice(0, 25);
      if (targetBatch.length === 0) return {};

      try {
        const res = await fetch("/api/blitz/cook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel: params.channel,
            stage: params.stage,
            angle: params.angle,
            variationSeed: params.variationSeed ?? 0,
            nucleus: mapUiNucleusToDbPayload(activeNucleus, goals.repName),
            prospects: targetBatch,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const out: Record<string, CookedMessageResult> = {};
          for (const item of data.items || []) {
            if (item.prospectId && item.body) {
              out[String(item.prospectId)] = {
                subject: item.subject,
                body: String(item.body),
                launchUrl: String(item.launchUrl || "#"),
                platformHint: String(
                  data.platformHint || "Gemini 3.8 Flash · Batch Pre-Cooked"
                ),
                source: item.source === "gemini" ? "gemini" : "fallback",
              };
            }
          }
          return out;
        }
      } catch {
        // Fallback smoothly
      }
      return {};
    },
    [activeNucleus, goals.repName]
  );

  const logBlitzTouch = useCallback(
    (params: {
      prospectId: string;
      channel: BlitzChannel;
      message: string;
      simDeviceId?: string;
    }) => {
      const stamp = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const label = params.channel.toUpperCase();

      let nextStatusForCloud: ProspectStatus = "Contacted";

      setStore((prev) => ({
        ...prev,
        smsDevices:
          params.channel === "sms" && params.simDeviceId
            ? prev.smsDevices.map((d) =>
                d.id === params.simDeviceId
                  ? { ...d, sentToday: d.sentToday + 1 }
                  : d
              )
            : prev.smsDevices,
        socialGuards: prev.socialGuards.map((g) =>
          g.channel === params.channel
            ? { ...g, sentToday: g.sentToday + 1 }
            : g
        ),
        allProspects: prev.allProspects.map((p) => {
          if (p.id !== params.prospectId) return p;
          nextStatusForCloud = p.status === "New" ? "Contacted" : p.status;
          return {
            ...p,
            status: nextStatusForCloud,
            lastCallAt: "Today",
            lastCallOutcome: `${label} Blitz Sent`,
            lastChannelTouched: params.channel,
            notes: `[${label} ${stamp}] ${params.message}${p.notes ? `\n${p.notes}` : ""}`,
            noteHistory: [
              {
                id: `touch-${Date.now()}`,
                text: params.message,
                channel: label,
                author: prev.goals.repName,
                createdAt: `Today · ${stamp}`,
              },
              ...(p.noteHistory || []),
            ],
          };
        }),
      }));

      if (isUuid(activeCell.id) && isUuid(params.prospectId)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          const headers = {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          };
          await Promise.all([
            fetch("/api/prospects", {
              method: "POST",
              headers,
              body: JSON.stringify({
                action: "add_note",
                workspaceId: activeCell.id,
                prospectId: params.prospectId,
                text: params.message,
                channel: label,
                author: goals.repName,
              }),
            }),
            fetch("/api/prospects", {
              method: "PATCH",
              headers,
              body: JSON.stringify({
                id: params.prospectId,
                status: nextStatusForCloud,
                lastCallAt: "Today",
                lastCallOutcome: `${label} Blitz Sent`,
              }),
            }),
          ]);
        })();
      }

      showToast(`Logged ${label} touch & advanced Blitz queue`);
    },
    [activeCell.id, goals.repName, showToast]
  );

  const logSmsSent = useCallback(
    (params: { prospectId: string; deviceId: string; message: string }) => {
      logBlitzTouch({
        prospectId: params.prospectId,
        channel: "sms",
        message: params.message,
        simDeviceId: params.deviceId,
      });
    },
    [logBlitzTouch]
  );

  const resetDailySmsCounts = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      smsDevices: prev.smsDevices.map((d) => ({ ...d, sentToday: 0 })),
    }));
    showToast("Reset daily SMS counters across all 6 Channels");
  }, [showToast]);

  const updateSocialGuardCap = useCallback(
    (channel: BlitzChannel, dailyCap: number) => {
      setStore((prev) => ({
        ...prev,
        socialGuards: prev.socialGuards.map((g) =>
          g.channel === channel ? { ...g, dailyCap } : g
        ),
      }));
    },
    []
  );

  const resetSocialGuardCounts = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      socialGuards: prev.socialGuards.map((g) => ({ ...g, sentToday: 0 })),
      smsDevices: prev.smsDevices.map((d) => ({ ...d, sentToday: 0 })),
    }));
    showToast("Reset all 6-channel daily Blitz counters");
  }, [showToast]);

  const updateZoeConfig = useCallback(
    (patch: Partial<ZoeConfig>) => {
      const nextZoe = { ...zoeConfig, ...patch };
      setStore((prev) => ({
        ...prev,
        zoeConfig: nextZoe,
      }));
      showToast("Updated AI Zoe Speed-to-Lead settings");

      if (isUuid(activeCell.id)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/workspaces", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: activeCell.id,
              zoe_config: nextZoe,
            }),
          });
        })();
      }
    },
    [activeCell.id, zoeConfig, showToast]
  );

  const simulateZoeInbound = useCallback(
    (input?: {
      name?: string;
      company?: string;
      phone?: string;
      source?: ZoeLeadSource;
      inquiryNote?: string;
    }): ZoeInboundLead => {
      const name = input?.name?.trim() || "Derek Morales";
      const firstName = name.split(" ")[0];
      const company =
        input?.company?.trim() || `${activeNucleus.niche} Form Inquiry`;
      const phone = formatUsPhone(input?.phone || "(210) 819-4420");
      const source = input?.source || "Facebook Lead Ad";
      const durationSec = 126;
      const costUsd = Number(
        ((durationSec / 60) * wallet.zoeRatePerMinUsd).toFixed(2)
      );

      const created: ZoeInboundLead = {
        id: `zoe-${Date.now()}`,
        workspaceId: activeCell.id,
        name,
        company,
        phone,
        email: `${firstName.toLowerCase()}@inquiry.io`,
        source,
        inquiryNote:
          input?.inquiryNote?.trim() ||
          `Submitted ${source} requesting: ${activeNucleus.coreOffer}`,
        receivedAt: "Just now",
        responseTimeSec: 10,
        status: "Booked Appointment",
        durationSec,
        appointmentSlot: "Tomorrow · 3:00 PM",
        qualificationScore: 95,
        summary: `AI Zoe dialed ${firstName} in 10s off ${source}, qualified fit for "${activeNucleus.coreOffer}", and booked Tomorrow 3:00 PM on calendar.`,
        transcript: [
          {
            speaker: "Zoe AI",
            text: `Hi ${firstName}! This is Zoe at ${activeNucleus.businessName} — you just submitted our ${source} a few seconds ago. Catch you at an okay moment?`,
          },
          {
            speaker: "Lead",
            text: "Yeah! Didn't expect a call that fast, I was literally still on the page.",
          },
          {
            speaker: "Zoe AI",
            text: `We like taking care of people right away! I can get your ${activeNucleus.coreOffer.toLowerCase()} locked in—does tomorrow afternoon around 3:00 PM work for you?`,
          },
          {
            speaker: "Lead",
            text: "Tomorrow at 3:00 PM works great.",
          },
        ],
        costUsd,
      };

      setStore((prev) => ({
        ...prev,
        allZoeLeads: [created, ...prev.allZoeLeads],
        wallet: {
          ...prev.wallet,
          balanceUsd: Math.max(
            0,
            Number((prev.wallet.balanceUsd - costUsd).toFixed(2))
          ),
          minutesUsedThisMonth: prev.wallet.minutesUsedThisMonth + 2,
        },
        clientCells: prev.clientCells.map((c) =>
          c.id === activeCell.id
            ? {
                ...c,
                minutesUsed: c.minutesUsed + 2,
                bookedMeetings: c.bookedMeetings + 1,
              }
            : c
        ),
      }));

      showToast(
        `AI Zoe caught ${name} in 10s & booked calendar ($${costUsd.toFixed(2)} wallet usage)`
      );
      return created;
    },
    [activeCell.id, activeNucleus, wallet.zoeRatePerMinUsd, showToast]
  );

  const topUpWallet = useCallback(
    (amountUsd: number) => {
      const nextBalance = Number((wallet.balanceUsd + amountUsd).toFixed(2));
      setStore((prev) => ({
        ...prev,
        wallet: {
          ...prev.wallet,
          balanceUsd: nextBalance,
        },
      }));
      showToast(
        `Added $${amountUsd.toFixed(2)} to Minutes & Rented Cells Wallet`
      );

      if (isUuid(activeCell.id)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/workspaces", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: activeCell.id,
              wallet: { balance_usd: nextBalance },
            }),
          });
        })();
      }
    },
    [activeCell.id, wallet.balanceUsd, showToast]
  );

  const updateWalletSettings = useCallback(
    (patch: Partial<UsageWallet>) => {
      const merged: UsageWallet = { ...wallet, ...patch };
      setStore((prev) => ({
        ...prev,
        wallet: merged,
      }));
      showToast("Updated Usage Wallet preferences");

      if (isUuid(activeCell.id)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/workspaces", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: activeCell.id,
              wallet: {
                auto_recharge_enabled: merged.autoRechargeEnabled,
                recharge_threshold_usd: merged.autoRechargeThresholdUsd,
                recharge_amount_usd: merged.autoRechargeAmountUsd,
              },
            }),
          });
        })();
      }
    },
    [activeCell.id, wallet, showToast]
  );

  const createCampaign = useCallback(
    (input: {
      name: string;
      channel: "voice" | "sms" | "multi";
      callerGroup: string;
      voicemailDrop: boolean;
      aiScreenerBypass: boolean;
    }): Campaign => {
      const created: Campaign = {
        id: `camp-${Date.now()}`,
        workspaceId: activeCell.id,
        name: input.name.trim() || "Outbound Campaign",
        channel: input.channel,
        callerGroup: input.callerGroup || "Local Cell Pool",
        voicemailDrop: input.voicemailDrop,
        aiScreenerBypass: input.aiScreenerBypass,
        leadsCount: prospects.length,
        dialsCount: 0,
        connectsCount: 0,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        allCampaigns: [created, ...prev.allCampaigns],
      }));
      showToast(`Created campaign "${created.name}" in ${activeCell.name}`);
      return created;
    },
    [activeCell.id, activeCell.name, prospects.length, showToast]
  );

  const updateGoals = useCallback(
    (patch: Partial<WorkspaceGoals>) => {
      setStore((prev) => ({
        ...prev,
        goals: { ...prev.goals, ...patch },
      }));
      showToast("Saved workspace preferences");
    },
    [showToast]
  );

  return (
    <VoicelContext.Provider
      value={{
        isCloudSynced,
        isSyncingCloud,
        userEmail,
        refreshCloudWorkspace,
        clientCells,
        activeCellId: activeCell.id,
        activeCell,
        activeNucleus,
        switchCell,
        updateActiveNucleus,
        createClientCell,
        cloneClientCell,
        prospects,
        allProspects,
        calls,
        poolNumbers,
        smsDevices,
        socialGuards,
        campaigns,
        goals,
        activeLeadDrawerId,
        setActiveLeadDrawerId,
        addProspectNote,
        addProspectAttachment,
        uploadProspectFile,
        removeProspectAttachment,
        bannerVisible,
        dialModalOpen,
        dialModalNumber,
        newCampaignModalOpen,
        activeDialerIndex,
        selectedListFilter,
        dialerMode,
        isVerifyingBatch,
        lastBatchSummary,
        toastMessage,
        setBannerVisible,
        openDialModal,
        closeDialModal,
        setNewCampaignModalOpen,
        setActiveDialerIndex,
        setSelectedListFilter,
        setDialerMode,
        showToast,
        addProspect,
        updateProspect,
        deleteProspects,
        importCsvText,
        verifyProspectsBatch,
        pickOutboundNumber,
        updatePoolNumber,
        provisionNumbers,
        resetDailyPoolCounts,
        placeOutboundCall,
        logCallDisposition,
        pickNextSmsDevice,
        updateSmsDevice,
        logSmsSent,
        resetDailySmsCounts,
        cookBlitzMessage,
        cookBlitzMessageLive,
        batchCookBlitzMessages,
        logBlitzTouch,
        updateSocialGuardCap,
        resetSocialGuardCounts,
        zoeLeads,
        zoeConfig,
        wallet,
        updateZoeConfig,
        simulateZoeInbound,
        topUpWallet,
        updateWalletSettings,
        createCampaign,
        updateGoals,
      }}
    >
      {children}
    </VoicelContext.Provider>
  );
}

export function useVoicel(): VoicelContextValue {
  const ctx = useContext(VoicelContext);
  if (!ctx) {
    throw new Error("useVoicel must be used inside <VoicelProvider>");
  }
  return ctx;
}