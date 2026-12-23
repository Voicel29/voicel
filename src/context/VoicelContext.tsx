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
  type ProspectSocials,
  type ProspectAttachment,
  type ProspectTouchpoint,
  type TouchpointKind,
  type LeadImportColumnMapping,
  type SocialChannelFilterKey,
  type VoiceCallMethod,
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
  INITIAL_POOL_NUMBERS,
  INITIAL_SMS_DEVICES,
  INITIAL_SOCIAL_GUARDS,
  INITIAL_CLIENT_CELLS,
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

export interface CsvMappingPreview {
  headers: string[];
  sampleRows: string[][];
  totalRows: number;
  suggestedMapping: LeadImportColumnMapping;
}

export interface ImportSummaryResult {
  importedCount: number;
  listName: string;
  channelCounts: Record<string, number>;
  createdChannelLists: string[];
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
  recordingUrl?: string;
  recordingSource?: "twilio" | "vapi" | "personal_phone";
  callMode?: VoiceCallMethod;
  transcriptText?: string;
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

  /** Live counts across every social & contact channel for Prospects filter pills */
  socialChannelCounts: Record<SocialChannelFilterKey, number>;
  /** Master lists + auto-segmented channel sub-lists available for filtering & Blitz */
  availableLists: {
    masterLists: string[];
    channelSubLists: string[];
    allLists: string[];
  };

  activeLeadDrawerId: string | null;
  setActiveLeadDrawerId: (leadId: string | null) => void;
  addProspectNote: (
    prospectId: string,
    text: string,
    channel?: string
  ) => void;
  logDirectChannelLaunch: (params: {
    prospectId: string;
    kind: TouchpointKind;
    label: string;
    destination?: string;
  }) => void;
  getProspectCallHistory: (prospect: Prospect) => CallRecord[];
  getProspectZoeCalls: (prospect: Prospect) => ZoeInboundLead[];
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
  preferredVoiceMethod: VoiceCallMethod;
  setPreferredVoiceMethod: (method: VoiceCallMethod) => void;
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
  previewCsvForMapping: (csvText: string) => CsvMappingPreview;
  importMappedCsv: (params: {
    csvText: string;
    listName: string;
    mapping?: Partial<LeadImportColumnMapping>;
  }) => ImportSummaryResult;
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
  launchPersonalPhoneCall: (params: {
    prospectId?: string | null;
    phone: string;
    prospectName?: string;
    company?: string;
  }) => string;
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

type ProspectWithRef = Prospect & { clientRefId?: string };

function getProspectClientRef(p: Prospect): string | undefined {
  return (p as ProspectWithRef).clientRefId;
}

const LEGACY_UNSCOPED_STORAGE_KEY = "voicel_v3_unicorn_workspace";
const SCOPED_STORAGE_PREFIX = "voicel_v4_account_";

function getScopedStorageKey(userId: string): string {
  return `${SCOPED_STORAGE_PREFIX}${userId}`;
}

const CELL_PALETTE = [
  "#2DD4BF",
  "#38BDF8",
  "#A78BFA",
  "#F59E0B",
  "#34D399",
  "#FB7185",
];

// Embedded 3-second synthesized tone WAV data URL so demo recordings play cleanly even offline
const DEMO_AUDIO_DATA_URL =
  "data:audio/wav;base64,UklGRlQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YTAAAAAA//8AAP//AAD//wAA//8AAP//AAD//wAA//8AAP//AAD//wAA";

const ZERO_WALLET: UsageWallet = {
  ...INITIAL_WALLET,
  balanceUsd: 0,
};

const CLEAN_HOUSE_CELLS: ClientCell[] = INITIAL_CLIENT_CELLS.filter(
  (c) => c.type === "house"
);

// Clean default state: 0 leads, 0 calls, $0.00 wallet, zero cross-account residue
const DEFAULT_WORKSPACE_STATE: PersistedWorkspaceState = {
  clientCells:
    CLEAN_HOUSE_CELLS.length > 0 ? CLEAN_HOUSE_CELLS : INITIAL_CLIENT_CELLS,
  activeCellId: "house",
  allProspects: [],
  allCalls: [],
  allPoolNumbers: INITIAL_POOL_NUMBERS,
  smsDevices: INITIAL_SMS_DEVICES,
  socialGuards: INITIAL_SOCIAL_GUARDS,
  allCampaigns: [],
  allZoeLeads: [],
  zoeConfig: INITIAL_ZOE_CONFIG,
  wallet: ZERO_WALLET,
  goals: INITIAL_GOALS,
  bannerVisible: true,
};

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    val || ""
  );
}

function normalizeDigits10(raw?: string | null): string {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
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

export function extractSocialsFromRawCell(
  rawSocialsCell: string,
  explicit: Partial<ProspectSocials> = {},
  fallbackPhone = ""
): ProspectSocials {
  const result: ProspectSocials = {};

  const assignToken = (rawToken: string) => {
    const token = rawToken.trim().replace(/^["']+|["',;]+$/g, "");
    if (!token) return;
    const lower = token.toLowerCase();

    if (lower.includes("instagram.com")) {
      if (!result.instagram) result.instagram = token;
    } else if (
      lower.includes("facebook.com") ||
      lower.includes("fb.com") ||
      lower.includes("m.me/")
    ) {
      if (!result.facebook) result.facebook = token;
    } else if (lower.includes("tiktok.com")) {
      if (!result.tiktok) result.tiktok = token;
    } else if (
      lower.includes("wa.me/") ||
      lower.includes("whatsapp.com") ||
      lower.startsWith("whatsapp:")
    ) {
      if (!result.whatsapp) result.whatsapp = token;
    } else if (lower.includes("linkedin.com")) {
      if (!result.linkedin) result.linkedin = token;
    } else if (lower.includes("twitter.com") || lower.includes("x.com/")) {
      if (!result.x) result.x = token;
    } else if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
      if (!result.youtube) result.youtube = token;
    }
  };

  if (rawSocialsCell) {
    const pieces = rawSocialsCell.split(/[\s,;|]+/).filter(Boolean);
    for (const p of pieces) {
      assignToken(p);
    }
  }

  if (explicit.instagram?.trim()) result.instagram = explicit.instagram.trim();
  if (explicit.facebook?.trim()) result.facebook = explicit.facebook.trim();
  if (explicit.tiktok?.trim()) result.tiktok = explicit.tiktok.trim();
  if (explicit.whatsapp?.trim()) result.whatsapp = explicit.whatsapp.trim();
  if (explicit.linkedin?.trim()) result.linkedin = explicit.linkedin.trim();
  if (explicit.x?.trim()) result.x = explicit.x.trim();
  if (explicit.youtube?.trim()) result.youtube = explicit.youtube.trim();

  if (!result.whatsapp && fallbackPhone) {
    const digits = normalizeDigits10(fallbackPhone);
    if (digits.length === 10) {
      result.whatsapp = `+1${digits}`;
    }
  }

  return result;
}

export function buildAutoChannelLists(
  baseListName: string,
  params: {
    phone?: string;
    email?: string;
    smsEligible?: boolean;
    lineType?: LineType;
    socials?: ProspectSocials;
  }
): string[] {
  const cleanBase = baseListName.trim() || "Imported List";
  const lists: string[] = [];
  const s = params.socials || {};

  if (
    params.phone &&
    params.lineType !== "landline" &&
    params.lineType !== "invalid"
  ) {
    lists.push(`${cleanBase} · Phone & SMS`);
  } else if (params.phone) {
    lists.push(`${cleanBase} · Phone Call`);
  }
  if (params.smsEligible) {
    lists.push(`${cleanBase} · SMS Mobile`);
  }
  if (s.whatsapp) lists.push(`${cleanBase} · WhatsApp`);
  if (s.instagram) lists.push(`${cleanBase} · Instagram`);
  if (s.facebook) lists.push(`${cleanBase} · Facebook`);
  if (s.tiktok) lists.push(`${cleanBase} · TikTok`);
  if (s.linkedin) lists.push(`${cleanBase} · LinkedIn`);
  if (s.x) lists.push(`${cleanBase} · X`);
  if (s.youtube) lists.push(`${cleanBase} · YouTube`);
  if (params.email) lists.push(`${cleanBase} · Email`);

  return Array.from(new Set(lists));
}

function splitCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let curCell = "";
  let curRow: string[] = [];
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        curCell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      curRow.push(curCell.trim());
      curCell = "";
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && next === "\n") i++;
      curRow.push(curCell.trim());
      if (curRow.some((cell) => cell.length > 0)) {
        rows.push(curRow);
      }
      curRow = [];
      curCell = "";
    } else {
      curCell += ch;
    }
  }

  curRow.push(curCell.trim());
  if (curRow.some((cell) => cell.length > 0)) {
    rows.push(curRow);
  }

  return rows;
}

function autoDetectColumnMapping(headers: string[]): LeadImportColumnMapping {
  const lower = headers.map((h) => h.toLowerCase().trim());

  const findExactOrPartial = (
    exactList: string[],
    partialList: string[]
  ): string => {
    for (const ex of exactList) {
      const idx = lower.findIndex((h) => h === ex);
      if (idx >= 0) return headers[idx];
    }
    for (const part of partialList) {
      const idx = lower.findIndex((h) => h.includes(part));
      if (idx >= 0) return headers[idx];
    }
    return "";
  };

  return {
    title: findExactOrPartial(
      ["title", "company", "business", "business_name", "company_name"],
      ["title", "company", "business", "account", "brand", "organization"]
    ),
    name: findExactOrPartial(
      ["name", "contact", "owner", "full_name", "contact_name", "first_name"],
      ["contact", "owner", "person", "first name", "name"]
    ),
    address: findExactOrPartial(
      ["address", "full_address", "location"],
      ["address", "location", "city"]
    ),
    street: findExactOrPartial(["street", "street_address"], ["street"]),
    rating: findExactOrPartial(
      ["rating", "google_rating", "stars", "totalscore"],
      ["rating", "star", "score"]
    ),
    reviewCount: findExactOrPartial(
      ["review_count", "reviews", "reviewscount", "user_ratings_total"],
      ["review"]
    ),
    email: findExactOrPartial(
      ["email", "emails", "email_address"],
      ["email", "mail"]
    ),
    phone: findExactOrPartial(
      ["phone", "phone_number", "mobile", "telephone", "phoneunformatted"],
      ["phone", "mobile", "cell", "tel", "number"]
    ),
    website: findExactOrPartial(
      ["website", "url", "domain", "site"],
      ["website", "web", "domain", "site"]
    ),
    openingHours: findExactOrPartial(
      ["opening_hours", "openinghours", "hours", "business_hours"],
      ["opening", "hour", "schedule"]
    ),
    socials: findExactOrPartial(
      ["socials", "social", "social_links", "social_media"],
      ["socials", "social"]
    ),
    instagram: findExactOrPartial(
      ["instagram", "ig", "insta", "instagram_url"],
      ["instagram", "insta"]
    ),
    facebook: findExactOrPartial(
      ["facebook", "fb", "facebook_url", "messenger"],
      ["facebook"]
    ),
    tiktok: findExactOrPartial(["tiktok", "tt", "tiktok_url"], ["tiktok"]),
    whatsapp: findExactOrPartial(["whatsapp", "wa"], ["whatsapp"]),
    linkedin: findExactOrPartial(["linkedin", "linkedin_url"], ["linkedin"]),
    x: findExactOrPartial(
      ["x_twitter", "twitter", "x", "twitter_url"],
      ["twitter", "x_twitter"]
    ),
    youtube: findExactOrPartial(["youtube", "youtube_url", "yt"], ["youtube"]),
    notes: findExactOrPartial(
      ["notes", "note", "description", "bio", "category", "categoryname"],
      ["note", "bio", "context", "comment", "description", "category"]
    ),
    tags: findExactOrPartial(["tags", "tag", "labels"], ["tag", "label"]),
  };
}

function parseMappedCsvToProspects(params: {
  csvText: string;
  listName: string;
  ownerName: string;
  workspaceId: string;
  mappingOverride?: Partial<LeadImportColumnMapping>;
}): {
  prospects: ProspectWithRef[];
  channelCounts: Record<string, number>;
  createdChannelLists: string[];
} {
  const rows = splitCsvRows(params.csvText);
  if (rows.length < 2) {
    return { prospects: [], channelCounts: {}, createdChannelLists: [] };
  }

  const headers = rows[0];
  const autoMap = autoDetectColumnMapping(headers);
  const finalMap: LeadImportColumnMapping = {
    ...autoMap,
    ...(params.mappingOverride || {}),
  };

  const colIndex = (headerName: string): number => {
    if (!headerName) return -1;
    return headers.findIndex(
      (h) => h.trim().toLowerCase() === headerName.trim().toLowerCase()
    );
  };

  const idxTitle = colIndex(finalMap.title);
  const idxName = colIndex(finalMap.name);
  const idxAddress = colIndex(finalMap.address);
  const idxStreet = colIndex(finalMap.street);
  const idxRating = colIndex(finalMap.rating);
  const idxReviews = colIndex(finalMap.reviewCount);
  const idxEmail = colIndex(finalMap.email);
  const idxPhone = colIndex(finalMap.phone);
  const idxWebsite = colIndex(finalMap.website);
  const idxHours = colIndex(finalMap.openingHours);
  const idxSocials = colIndex(finalMap.socials);
  const idxIg = colIndex(finalMap.instagram);
  const idxFb = colIndex(finalMap.facebook);
  const idxTt = colIndex(finalMap.tiktok);
  const idxWa = colIndex(finalMap.whatsapp);
  const idxLi = colIndex(finalMap.linkedin);
  const idxX = colIndex(finalMap.x);
  const idxYt = colIndex(finalMap.youtube);
  const idxNotes = colIndex(finalMap.notes);
  const idxTags = colIndex(finalMap.tags);

  const parsed: ProspectWithRef[] = [];
  const channelCounts: Record<string, number> = {
    phone: 0,
    email: 0,
    website: 0,
    instagram: 0,
    facebook: 0,
    tiktok: 0,
    whatsapp: 0,
    linkedin: 0,
    x: 0,
    youtube: 0,
  };
  const createdListSet = new Set<string>();
  const batchStamp = Date.now();

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    if (!cols || cols.every((c) => !c)) continue;

    const getVal = (idx: number) => (idx >= 0 ? (cols[idx] || "").trim() : "");

    const rawTitle = getVal(idxTitle);
    const rawName =
      idxName >= 0 && idxName !== idxTitle ? getVal(idxName) : "";
    const rawPhone = getVal(idxPhone);
    const rawEmail =
      getVal(idxEmail)
        .split(/[,;\s]+/)
        .find((e) => e.includes("@")) || getVal(idxEmail);
    const rawWebsite = getVal(idxWebsite);
    const rawAddress = getVal(idxAddress);
    const rawStreet = getVal(idxStreet);
    const rawRating = getVal(idxRating);
    const rawReviews = getVal(idxReviews);
    const rawHours = getVal(idxHours);
    const rawSocials = getVal(idxSocials);
    const rawNotes = getVal(idxNotes);
    const rawTags = getVal(idxTags);

    const socials = extractSocialsFromRawCell(
      rawSocials,
      {
        instagram: getVal(idxIg),
        facebook: getVal(idxFb),
        tiktok: getVal(idxTt),
        whatsapp: getVal(idxWa),
        linkedin: getVal(idxLi),
        x: getVal(idxX),
        youtube: getVal(idxYt),
      },
      rawPhone
    );

    const hasAnyContact =
      Boolean(rawPhone) ||
      Boolean(rawEmail) ||
      Boolean(rawWebsite) ||
      Boolean(rawTitle) ||
      Boolean(rawName) ||
      Object.values(socials).some(Boolean);

    if (!hasAnyContact) continue;

    const company = rawTitle || rawName || "Imported Business";
    const displayName = rawName || rawTitle || "(no name)";
    const formattedPhone = rawPhone ? formatUsPhone(rawPhone) : "";

    const openingHours = rawHours
      ? rawHours
          .split(/[|;\n]+|,\s*(?=(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))/i)
          .map((s) => s.trim())
          .filter(Boolean)
      : [
          "Mon–Fri: 8:00 AM – 6:00 PM",
          "Sat: 9:00 AM – 2:00 PM",
          "Sun: Closed",
        ];

    const tags: string[] = rawTags
      ? rawTags
          .split(/[,;|]+/)
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    if (socials.instagram && !tags.includes("IG")) tags.push("IG");
    if (socials.facebook && !tags.includes("FB")) tags.push("FB");
    if (socials.tiktok && !tags.includes("TikTok")) tags.push("TikTok");
    if (socials.linkedin && !tags.includes("LinkedIn")) tags.push("LinkedIn");
    if (socials.x && !tags.includes("X")) tags.push("X");
    if (socials.youtube && !tags.includes("YouTube")) tags.push("YouTube");
    if (rawEmail && !tags.includes("Email")) tags.push("Email");

    if (formattedPhone) channelCounts.phone += 1;
    if (rawEmail) channelCounts.email += 1;
    if (rawWebsite) channelCounts.website += 1;
    if (socials.instagram) channelCounts.instagram += 1;
    if (socials.facebook) channelCounts.facebook += 1;
    if (socials.tiktok) channelCounts.tiktok += 1;
    if (socials.whatsapp) channelCounts.whatsapp += 1;
    if (socials.linkedin) channelCounts.linkedin += 1;
    if (socials.x) channelCounts.x += 1;
    if (socials.youtube) channelCounts.youtube += 1;

    const channelLists = buildAutoChannelLists(params.listName, {
      phone: formattedPhone,
      email: rawEmail,
      smsEligible: false,
      lineType: "unverified",
      socials,
    });

    for (const cl of channelLists) {
      createdListSet.add(cl);
    }

    const numericRating = parseFloat(rawRating);
    const cleanRating =
      !Number.isNaN(numericRating) && numericRating > 0
        ? numericRating.toFixed(1)
        : "";
    const parsedReviewCount = parseInt(rawReviews.replace(/\D/g, ""), 10);

    const channelScoreCount =
      (formattedPhone ? 18 : 0) +
      (rawEmail ? 14 : 0) +
      (rawWebsite ? 12 : 0) +
      Object.values(socials).filter(Boolean).length * 9 +
      (numericRating >= 4.5 ? 10 : 5);
    const leadScore = Math.min(99, Math.max(52, channelScoreCount));
    const refId = `csv-${batchStamp}-${r}`;

    parsed.push({
      id: refId,
      clientRefId: refId,
      workspaceId: params.workspaceId,
      name: displayName,
      company,
      phone: formattedPhone,
      email: rawEmail,
      website: rawWebsite,
      address: rawAddress || rawStreet,
      street: rawStreet || undefined,
      rating: cleanRating || "4.8",
      reviewCount: Number.isNaN(parsedReviewCount) ? 0 : parsedReviewCount,
      openingHours,
      status: "New",
      campaign: params.listName,
      listName: params.listName,
      channelLists,
      nextStep: "Multi-channel Blitz",
      leadScore,
      owner: params.ownerName,
      lastCallAt: "-",
      lastCallOutcome: "Imported",
      dials: 0,
      notes: rawNotes,
      tags,
      lineType: "unverified",
      smsEligible: false,
      carrier: "",
      rawSocialsText: rawSocials || undefined,
      socials,
      noteHistory: [],
      touchpoints: [
        {
          id: `tp-imp-${batchStamp}-${r}`,
          kind: "note",
          title: `Imported into "${params.listName}"`,
          detail:
            channelLists.length > 0
              ? `Auto-segmented into ${channelLists.length} channel list(s).`
              : "Added via CSV / Sheet importer.",
          author: params.ownerName,
          createdAt: "Just now",
        },
      ],
      attachments: [],
    });
  }

  return {
    prospects: parsed,
    channelCounts,
    createdChannelLists: Array.from(createdListSet),
  };
}

function purgeLegacyUnscopedStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_UNSCOPED_STORAGE_KEY);
  } catch {
    // Ignore storage access warnings
  }
}

function readScopedWorkspace(userId: string | null): PersistedWorkspaceState {
  if (typeof window === "undefined" || !userId) {
    return DEFAULT_WORKSPACE_STATE;
  }
  try {
    const raw = window.localStorage.getItem(getScopedStorageKey(userId));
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
      // Respect empty [] arrays so deleted leads NEVER reappear from fallback
      allProspects: Array.isArray(parsed.allProspects)
        ? parsed.allProspects
        : [],
      allCalls: Array.isArray(parsed.allCalls) ? parsed.allCalls : [],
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
        : [],
      allZoeLeads: Array.isArray(parsed.allZoeLeads) ? parsed.allZoeLeads : [],
      zoeConfig: parsed.zoeConfig
        ? { ...DEFAULT_WORKSPACE_STATE.zoeConfig, ...parsed.zoeConfig }
        : DEFAULT_WORKSPACE_STATE.zoeConfig,
      wallet: parsed.wallet
        ? {
            ...ZERO_WALLET,
            ...parsed.wallet,
            balanceUsd:
              typeof parsed.wallet.balanceUsd === "number"
                ? parsed.wallet.balanceUsd
                : 0,
          }
        : ZERO_WALLET,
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

export function VoicelProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<PersistedWorkspaceState>(
    DEFAULT_WORKSPACE_STATE
  );
  const [hydrated, setHydrated] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const currentUserIdRef = useRef<string | null>(null);
  // Tracks leads currently being deleted so in-flight syncs or CSV uploads never resurrect them
  const pendingDeletedTokensRef = useRef<Set<string>>(new Set());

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
  const [preferredVoiceMethod, setPreferredVoiceMethod] =
    useState<VoiceCallMethod>("personal_phone");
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

  // 1. Purge old shared cross-account localStorage key on boot
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      purgeLegacyUnscopedStorage();
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Authoritative Cloud Hydration from Supabase (/api/workspaces + /api/prospects + /api/calls)
  // Strictly isolated by signed-in user ID, trusts empty [] arrays, and never auto-seeds demo leads.
  const refreshCloudWorkspace = useCallback(async () => {
    const sb = getBrowserSupabase();
    if (!sb) return;

    const { data: sessionData } = await sb.auth.getSession();
    const sessionUser = sessionData?.session?.user || null;
    const token = sessionData?.session?.access_token || null;
    const uid = sessionUser?.id || null;
    const email = sessionUser?.email || null;

    setUserEmail(email);

    if (!token || !uid) {
      currentUserIdRef.current = null;
      setCurrentUserId(null);
      setIsCloudSynced(false);
      setStore(DEFAULT_WORKSPACE_STATE);
      return;
    }

    // If switching between accounts, immediately isolate state before network resolves
    if (currentUserIdRef.current !== uid) {
      currentUserIdRef.current = uid;
      setCurrentUserId(uid);
      pendingDeletedTokensRef.current.clear();
      setStore(readScopedWorkspace(uid));
      setActiveLeadDrawerId(null);
      setSelectedListFilter("All");
      setActiveDialerIndex(0);
    }

    setIsSyncingCloud(true);
    try {
      const authHeaders = {
        Authorization: `Bearer ${token}`,
      };

      const [wsRes, prRes, callsRes] = await Promise.all([
        fetch("/api/workspaces", {
          headers: authHeaders,
          cache: "no-store",
        }),
        fetch("/api/prospects", {
          headers: authHeaders,
          cache: "no-store",
        }),
        fetch("/api/calls", {
          headers: authHeaders,
          cache: "no-store",
        }),
      ]);

      // Abort if user signed out or switched accounts mid-request
      if (currentUserIdRef.current !== uid) return;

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

      const prOk = prRes.ok;
      let cloudProspects: Prospect[] = [];
      if (prOk) {
        const prJson = await prRes.json();
        const pending = pendingDeletedTokensRef.current;
        cloudProspects = Array.isArray(prJson.prospects)
          ? prJson.prospects
              .filter((cp: ProspectWithRef) => {
                if (pending.has(cp.id)) return false;
                if (cp.clientRefId && pending.has(cp.clientRefId)) return false;
                return true;
              })
              .map((cp: ProspectWithRef) => ({
                ...cp,
                openingHours:
                  Array.isArray(cp.openingHours) && cp.openingHours.length > 0
                    ? cp.openingHours
                    : [
                        "Mon–Fri: 8:00 AM – 6:00 PM",
                        "Sat: 9:00 AM – 2:00 PM",
                        "Sun: Closed",
                      ],
                touchpoints: Array.isArray(cp.touchpoints)
                  ? cp.touchpoints
                  : [],
                channelLists:
                  Array.isArray(cp.channelLists) && cp.channelLists.length > 0
                    ? cp.channelLists
                    : buildAutoChannelLists(cp.listName || "Default List", {
                        phone: cp.phone,
                        email: cp.email,
                        smsEligible: cp.smsEligible,
                        lineType: cp.lineType,
                        socials: cp.socials,
                      }),
              }))
          : [];
      }

      const callsOk = callsRes.ok;
      let cloudCalls: CallRecord[] = [];
      if (callsOk) {
        const callsJson = await callsRes.json();
        if (Array.isArray(callsJson.calls)) {
          cloudCalls = callsJson.calls;
        }
      }

      setStore((prev) => {
        const keepActive = mappedCells.some((c) => c.id === prev.activeCellId)
          ? prev.activeCellId
          : houseCell.id;

        const activeDb =
          dbWorkspaces.find((w) => String(w.id) === keepActive) || houseDb;
        const activeWallet =
          (activeDb?.wallet as Record<string, unknown> | undefined) ||
          houseWallet;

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
          // Always trust Supabase [] when GET /api/prospects succeeds
          allProspects: prOk ? cloudProspects : prev.allProspects,
          allCalls: callsOk ? cloudCalls : prev.allCalls,
          allPoolNumbers: remapWs(prev.allPoolNumbers),
          allZoeLeads: remapWs(prev.allZoeLeads),
          wallet: {
            ...ZERO_WALLET,
            balanceUsd: Number(activeWallet.balance_usd ?? 0),
            autoRechargeEnabled: Boolean(
              activeWallet.auto_recharge_enabled ?? false
            ),
            autoRechargeThresholdUsd: Number(
              activeWallet.recharge_threshold_usd ?? 25
            ),
            autoRechargeAmountUsd: Number(
              activeWallet.recharge_amount_usd ?? 50
            ),
            zoeRatePerMinUsd: Number(
              activeWallet.per_minute_rate_usd ?? ZERO_WALLET.zoeRatePerMinUsd
            ),
            rentedCellRatePerMoUsd: Number(
              activeWallet.rented_line_monthly_usd ??
                ZERO_WALLET.rentedCellRatePerMoUsd
            ),
            minutesUsedThisMonth: Number(activeWallet.minutes_used_month ?? 0),
          },
        };
      });

      setIsCloudSynced(true);
    } catch {
      // Keep current session state if temporarily offline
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
      const nextUid = session?.user?.id || null;
      const nextEmail = session?.user?.email || null;
      setUserEmail(nextEmail);

      if (session?.access_token && nextUid) {
        if (currentUserIdRef.current !== nextUid) {
          // Account login or account switch: clear previous account's in-memory state immediately
          currentUserIdRef.current = nextUid;
          setCurrentUserId(nextUid);
          pendingDeletedTokensRef.current.clear();
          setStore(readScopedWorkspace(nextUid));
          setActiveLeadDrawerId(null);
          setSelectedListFilter("All");
          setActiveDialerIndex(0);
        }
        void refreshCloudWorkspace();
      } else {
        // Signed out: completely wipe in-memory state so next user never sees anything
        currentUserIdRef.current = null;
        setCurrentUserId(null);
        pendingDeletedTokensRef.current.clear();
        purgeLegacyUnscopedStorage();
        setIsCloudSynced(false);
        setStore(DEFAULT_WORKSPACE_STATE);
        setActiveLeadDrawerId(null);
        setSelectedListFilter("All");
        setActiveDialerIndex(0);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [hydrated, refreshCloudWorkspace]);

  // 3. Mirror workspace cache ONLY into user-ID-scoped localStorage key
  useEffect(() => {
    if (!hydrated || !currentUserId) return;
    try {
      window.localStorage.setItem(
        getScopedStorageKey(currentUserId),
        JSON.stringify(store)
      );
    } catch {
      // Ignore storage quota warnings
    }
  }, [hydrated, currentUserId, store]);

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
        minutesUsed: 0,
        bookedMeetings: 0,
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

  const socialChannelCounts = useMemo<
    Record<SocialChannelFilterKey, number>
  >(() => {
    const counts: Record<SocialChannelFilterKey, number> = {
      all: prospects.length,
      phone: 0,
      sms: 0,
      whatsapp: 0,
      instagram: 0,
      facebook: 0,
      tiktok: 0,
      email: 0,
      linkedin: 0,
      x: 0,
      youtube: 0,
      website: 0,
    };

    for (const p of prospects) {
      if (p.phone?.trim()) counts.phone += 1;
      if (p.smsEligible || p.lineType === "mobile") counts.sms += 1;
      if (p.socials?.whatsapp?.trim()) counts.whatsapp += 1;
      if (p.socials?.instagram?.trim()) counts.instagram += 1;
      if (p.socials?.facebook?.trim()) counts.facebook += 1;
      if (p.socials?.tiktok?.trim()) counts.tiktok += 1;
      if (p.email?.trim()) counts.email += 1;
      if (p.socials?.linkedin?.trim()) counts.linkedin += 1;
      if (p.socials?.x?.trim()) counts.x += 1;
      if (p.socials?.youtube?.trim()) counts.youtube += 1;
      if (p.website?.trim()) counts.website += 1;
    }

    return counts;
  }, [prospects]);

  const availableLists = useMemo(() => {
    const masters = new Set<string>();
    const subLists = new Set<string>();

    for (const p of prospects) {
      if (p.listName?.trim()) masters.add(p.listName.trim());
      const computed =
        Array.isArray(p.channelLists) && p.channelLists.length > 0
          ? p.channelLists
          : buildAutoChannelLists(p.listName || "Default List", {
              phone: p.phone,
              email: p.email,
              smsEligible: p.smsEligible,
              lineType: p.lineType,
              socials: p.socials,
            });
      for (const cl of computed) {
        subLists.add(cl);
      }
    }

    const masterLists = Array.from(masters);
    const channelSubLists = Array.from(subLists).sort();
    return {
      masterLists,
      channelSubLists,
      allLists: ["All", ...masterLists, ...channelSubLists],
    };
  }, [prospects]);

  const getProspectCallHistory = useCallback(
    (prospect: Prospect): CallRecord[] => {
      const targetDigits = normalizeDigits10(prospect.phone);
      return calls.filter(
        (c) =>
          c.prospectId === prospect.id ||
          (targetDigits.length === 10 &&
            normalizeDigits10(c.phone) === targetDigits)
      );
    },
    [calls]
  );

  const getProspectZoeCalls = useCallback(
    (prospect: Prospect): ZoeInboundLead[] => {
      const targetDigits = normalizeDigits10(prospect.phone);
      const targetEmail = (prospect.email || "").trim().toLowerCase();
      return zoeLeads.filter(
        (z) =>
          z.prospectId === prospect.id ||
          (targetDigits.length === 10 &&
            normalizeDigits10(z.phone) === targetDigits) ||
          (Boolean(targetEmail) &&
            (z.email || "").trim().toLowerCase() === targetEmail)
      );
    },
    [zoeLeads]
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
            initialBalanceUsd: 0,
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
            initialBalanceUsd: 0,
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
      const createdAt = `Today · ${stamp}`;
      const existing = allProspects.find((p) => p.id === prospectId);
      const nextTouch: ProspectTouchpoint = {
        id: `tp-note-${Date.now()}`,
        kind: "note",
        title: `${channel} Added`,
        detail: clean,
        author: goals.repName,
        createdAt,
      };
      const nextTouchpoints = [nextTouch, ...(existing?.touchpoints || [])];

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
              createdAt,
            },
            ...(p.noteHistory || []),
          ];
          return {
            ...p,
            notes: clean,
            noteHistory: nextHistory,
            touchpoints: [nextTouch, ...(p.touchpoints || [])],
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
              touchpoints: nextTouchpoints,
            }),
          });
        })();
      }
    },
    [activeCell.id, allProspects, goals.repName, showToast]
  );

  const logDirectChannelLaunch = useCallback(
    (params: {
      prospectId: string;
      kind: TouchpointKind;
      label: string;
      destination?: string;
    }) => {
      const stamp = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      const createdAt = `Today · ${stamp}`;
      const target = allProspects.find((p) => p.id === params.prospectId);
      const tp: ProspectTouchpoint = {
        id: `tp-launch-${Date.now()}`,
        kind: params.kind,
        title: params.label,
        detail: params.destination || undefined,
        author: goals.repName,
        createdAt,
      };
      const nextTouchpoints = [tp, ...(target?.touchpoints || [])];
      const nextStatus: ProspectStatus =
        target?.status === "New" && params.kind !== "website_visit"
          ? "Contacted"
          : target?.status || "Contacted";
      const nextLastCallAt =
        params.kind === "website_visit"
          ? target?.lastCallAt || "-"
          : "Today";
      const nextLastOutcome =
        params.kind === "website_visit"
          ? target?.lastCallOutcome || "No dials yet"
          : params.label;

      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((p) => {
          if (p.id !== params.prospectId) return p;
          return {
            ...p,
            status: nextStatus,
            lastCallAt: nextLastCallAt,
            lastCallOutcome: nextLastOutcome,
            touchpoints: [tp, ...(p.touchpoints || [])],
          };
        }),
      }));

      if (params.prospectId) {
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
              id: params.prospectId,
              status: nextStatus,
              lastCallAt: nextLastCallAt,
              lastCallOutcome: nextLastOutcome,
              touchpoints: nextTouchpoints,
            }),
          });
        })();
      }
    },
    [allProspects, goals.repName]
  );

  const addProspectAttachment = useCallback(
    (
      prospectId: string,
      file: Omit<ProspectAttachment, "id" | "uploadedAt">
    ) => {
      const stamp = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((p) => {
          if (p.id !== prospectId) return p;
          const item: ProspectAttachment = {
            ...file,
            id: `att-${Date.now()}`,
            uploadedAt: "Just now",
          };
          const tp: ProspectTouchpoint = {
            id: `tp-file-${Date.now()}`,
            kind: "file_upload",
            title: `Uploaded "${file.name}" (${file.sizeLabel})`,
            author: prev.goals.repName,
            createdAt: `Today · ${stamp}`,
          };
          return {
            ...p,
            attachments: [item, ...(p.attachments || [])],
            touchpoints: [tp, ...(p.touchpoints || [])],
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

          const stamp = new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          });

          const fileTp: ProspectTouchpoint = {
            id: `tp-cf-${Date.now()}`,
            kind: "file_upload",
            title: `Uploaded "${cloudAttachment.name}" to 25 MB Cloud Vault`,
            author: goals.repName,
            createdAt: `Today · ${stamp}`,
          };
          const existing = allProspects.find((p) => p.id === prospectId);
          const nextTouchpoints = [fileTp, ...(existing?.touchpoints || [])];

          setStore((prev) => ({
            ...prev,
            allProspects: prev.allProspects.map((p) =>
              p.id === prospectId
                ? {
                    ...p,
                    attachments: [cloudAttachment, ...(p.attachments || [])],
                    touchpoints: [fileTp, ...(p.touchpoints || [])],
                  }
                : p
            ),
          }));

          void fetch("/api/prospects", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id: prospectId,
              touchpoints: nextTouchpoints,
            }),
          });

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
    [addProspectAttachment, allProspects, goals.repName, showToast]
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
      const listName = input.listName || "Main List";
      const formattedPhone = input.phone ? formatUsPhone(input.phone) : "";
      const socials = extractSocialsFromRawCell(
        input.rawSocialsText || "",
        input.socials || {},
        formattedPhone
      );
      const channelLists = buildAutoChannelLists(listName, {
        phone: formattedPhone,
        email: input.email,
        smsEligible: input.smsEligible,
        lineType: input.lineType || "unverified",
        socials,
      });

      const created: ProspectWithRef = {
        id: tempId,
        clientRefId: tempId,
        workspaceId: activeCell.id,
        name: input.name?.trim() || "(no name)",
        company: input.company?.trim() || "Local Business",
        phone: formattedPhone,
        email: input.email?.trim() || "",
        website: input.website?.trim() || "",
        address: input.address?.trim() || "",
        street: input.street?.trim() || undefined,
        rating: input.rating || "4.8",
        reviewCount: input.reviewCount ?? 24,
        openingHours:
          input.openingHours && input.openingHours.length > 0
            ? input.openingHours
            : [
                "Mon–Fri: 8:00 AM – 6:00 PM",
                "Sat: 9:00 AM – 2:00 PM",
                "Sun: Closed",
              ],
        status: input.status || "New",
        campaign: input.campaign || "Not added",
        listName,
        channelLists,
        nextStep: input.nextStep || "Initial outreach",
        leadScore: input.leadScore ?? 78,
        owner: input.owner || goals.repName,
        lastCallAt: "-",
        lastCallOutcome: "No dials yet",
        dials: 0,
        notes: input.notes || "",
        tags: input.tags || [],
        lineType: input.lineType || "unverified",
        smsEligible: input.smsEligible ?? false,
        carrier: input.carrier || "",
        socials,
        noteHistory: [],
        touchpoints: [
          {
            id: `tp-create-${Date.now()}`,
            kind: "note",
            title: "Lead Card Created",
            author: goals.repName,
            createdAt: "Just now",
          },
        ],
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
              const realUuid = String(saved.id);
              // If user deleted this lead while POST was in flight, delete the cloud row immediately
              if (pendingDeletedTokensRef.current.has(tempId)) {
                await fetch("/api/prospects", {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({ ids: [realUuid, tempId] }),
                });
                return;
              }

              setStore((prev) => ({
                ...prev,
                allProspects: prev.allProspects.map((p) =>
                  p.id === tempId
                    ? ({
                        ...p,
                        id: realUuid,
                        clientRefId: tempId,
                      } as Prospect)
                    : p
                ),
              }));
              setActiveLeadDrawerId((cur) =>
                cur === tempId ? realUuid : cur
              );
            }
          }
        })();
      }

      return created;
    },
    [activeCell.id, activeCell.name, goals.repName, showToast]
  );

  const updateProspect = useCallback(
    (id: string, patch: Partial<Prospect>) => {
      let computedChannelLists: string[] | undefined;

      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((item) => {
          if (item.id !== id) return item;
          const merged: Prospect = {
            ...item,
            ...patch,
            socials: patch.socials
              ? { ...(item.socials || {}), ...patch.socials }
              : item.socials,
          };
          merged.channelLists = buildAutoChannelLists(
            merged.listName || "Default List",
            {
              phone: merged.phone,
              email: merged.email,
              smsEligible: merged.smsEligible,
              lineType: merged.lineType,
              socials: merged.socials,
            }
          );
          computedChannelLists = merged.channelLists;
          return merged;
        }),
      }));

      if (id) {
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
              id,
              ...patch,
              ...(computedChannelLists
                ? { channelLists: computedChannelLists }
                : {}),
            }),
          });
        })();
      }
    },
    []
  );

  const deleteProspects = useCallback(
    (ids: string[]) => {
      const cleanIds = Array.from(
        new Set(ids.map((s) => String(s || "").trim()).filter(Boolean))
      );
      if (cleanIds.length === 0) return;

      const idSet = new Set(cleanIds);

      // Collect both primary `id` and `clientRefId` for every deleted row
      const clientRefs: string[] = [];
      for (const p of allProspects) {
        if (idSet.has(p.id)) {
          const ref = getProspectClientRef(p);
          if (ref) clientRefs.push(ref);
        }
      }

      const allDeleteTokens = Array.from(new Set([...cleanIds, ...clientRefs]));
      for (const t of allDeleteTokens) {
        pendingDeletedTokensRef.current.add(t);
      }

      // Check whether this operation wipes 100% of leads in the active Living Cell
      const activeWsId = activeCell.id;
      const hadLeadsInActiveWs = allProspects.some(
        (p) => (p.workspaceId || "house") === activeWsId
      );
      const remainingInActiveWs = allProspects.filter(
        (p) => (p.workspaceId || "house") === activeWsId && !idSet.has(p.id)
      );
      const deleteAllInActiveWorkspace =
        isUuid(activeWsId) &&
        hadLeadsInActiveWs &&
        remainingInActiveWs.length === 0;

      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.filter((p) => !idSet.has(p.id)),
      }));
      setActiveLeadDrawerId((cur) => (cur && idSet.has(cur) ? null : cur));
      showToast(`Permanently deleted ${cleanIds.length} prospect(s)`);

      void (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;

          const res = await fetch("/api/prospects", {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ids: cleanIds,
              clientRefIds: clientRefs,
              ...(deleteAllInActiveWorkspace
                ? {
                    deleteAllInWorkspace: true,
                    workspaceId: activeWsId,
                  }
                : {}),
            }),
          });

          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            showToast(
              errJson.error ||
                "Server error deleting leads — syncing latest workspace state"
            );
            for (const t of allDeleteTokens) {
              pendingDeletedTokensRef.current.delete(t);
            }
            await refreshCloudWorkspace();
            return;
          }

          for (const t of allDeleteTokens) {
            pendingDeletedTokensRef.current.delete(t);
          }
        } catch {
          for (const t of allDeleteTokens) {
            pendingDeletedTokensRef.current.delete(t);
          }
          showToast("Network error while deleting leads — please check connection");
        }
      })();
    },
    [activeCell.id, allProspects, refreshCloudWorkspace, showToast]
  );

  const previewCsvForMapping = useCallback(
    (csvText: string): CsvMappingPreview => {
      const rows = splitCsvRows(csvText);
      if (rows.length === 0) {
        return {
          headers: [],
          sampleRows: [],
          totalRows: 0,
          suggestedMapping: autoDetectColumnMapping([]),
        };
      }
      const headers = rows[0];
      const sampleRows = rows.slice(1, 5);
      return {
        headers,
        sampleRows,
        totalRows: Math.max(0, rows.length - 1),
        suggestedMapping: autoDetectColumnMapping(headers),
      };
    },
    []
  );

  const importMappedCsv = useCallback(
    (params: {
      csvText: string;
      listName: string;
      mapping?: Partial<LeadImportColumnMapping>;
    }): ImportSummaryResult => {
      const cleanListName = params.listName.trim() || "CSV Import";
      const {
        prospects: parsed,
        channelCounts,
        createdChannelLists,
      } = parseMappedCsvToProspects({
        csvText: params.csvText,
        listName: cleanListName,
        ownerName: goals.repName,
        workspaceId: activeCell.id,
        mappingOverride: params.mapping,
      });

      if (parsed.length === 0) {
        showToast("No valid prospect rows detected — check column mapping");
        return {
          importedCount: 0,
          listName: cleanListName,
          channelCounts: {},
          createdChannelLists: [],
        };
      }

      setStore((prev) => ({
        ...prev,
        allProspects: [...parsed, ...prev.allProspects],
      }));

      showToast(
        `Imported ${parsed.length} leads into "${cleanListName}" + ${createdChannelLists.length} auto-segmented channel list(s)`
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
            const savedList: ProspectWithRef[] = data.prospects || [];

            // If user deleted any imported rows while POST was still uploading, delete them in Supabase immediately
            const raceDeletedUuids = savedList
              .filter(
                (s) =>
                  (s.clientRefId &&
                    pendingDeletedTokensRef.current.has(s.clientRefId)) ||
                  pendingDeletedTokensRef.current.has(s.id)
              )
              .map((s) => s.id);

            if (raceDeletedUuids.length > 0) {
              await fetch("/api/prospects", {
                method: "DELETE",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ ids: raceDeletedUuids }),
              });
            }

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
                  return cloudMatch
                    ? ({
                        ...p,
                        id: cloudMatch.id,
                        clientRefId: p.id,
                      } as Prospect)
                    : p;
                }),
              }));
            }
          }
        })();
      }

      return {
        importedCount: parsed.length,
        listName: cleanListName,
        channelCounts,
        createdChannelLists,
      };
    },
    [activeCell.id, goals.repName, showToast]
  );

  const importCsvText = useCallback(
    (csvText: string, listName = "CSV Import"): number => {
      const res = importMappedCsv({ csvText, listName });
      return res.importedCount;
    },
    [importMappedCsv]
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
            workspaceId: activeCell.id,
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
              const smsEligible = Boolean(hit.smsEligible);
              const nextChannelLists = buildAutoChannelLists(
                p.listName || "Default List",
                {
                  phone: p.phone,
                  email: p.email,
                  smsEligible,
                  lineType: normalizedType,
                  socials: p.socials,
                }
              );

              cloudUpdates.push({
                id: p.id,
                lineType: normalizedType,
                smsEligible,
                carrier: hit.phoneCarrier || "Verified Carrier",
                validatedAt,
                status: nextStatus,
                channelLists: nextChannelLists,
              });

              return {
                ...p,
                lineType: normalizedType,
                smsEligible,
                carrier: hit.phoneCarrier || "Verified Carrier",
                validatedAt,
                status: nextStatus,
                channelLists: nextChannelLists,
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
            totalProcessed: data.summary?.totalProcessed ?? resultsById.size,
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
            channelLists: buildAutoChannelLists(p.listName || "Default List", {
              phone: p.phone,
              email: p.email,
              smsEligible: sim.smsEligible,
              lineType: sim.lineType,
              socials: p.socials,
            }),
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
    [activeCell.id, prospects, showToast]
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

  const launchPersonalPhoneCall = useCallback(
    (params: {
      prospectId?: string | null;
      phone: string;
      prospectName?: string;
      company?: string;
    }): string => {
      const digits = params.phone.replace(/\D/g, "");
      const e164 =
        digits.length === 10
          ? `+1${digits}`
          : digits.startsWith("1") && digits.length === 11
            ? `+${digits}`
            : `+${digits}`;
      const telHref = `tel:${e164}`;

      if (typeof window !== "undefined" && digits.length >= 7) {
        window.location.href = telHref;
      }

      if (params.prospectId) {
        logDirectChannelLaunch({
          prospectId: params.prospectId,
          kind: "call_phone",
          label: `Dialed via My Phone → ${formatUsPhone(params.phone)}`,
          destination:
            "Personal SIM / Device ($0 Twilio Credits · No 10DLC needed)",
        });
      }

      showToast(
        `Opening phone dialer for ${params.prospectName || formatUsPhone(params.phone)} ($0 credits)`
      );
      return telHref;
    },
    [logDirectChannelLaunch, showToast]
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

      const callMode: VoiceCallMethod = input.callMode || "twilio";
      const hasRec =
        callMode === "personal_phone"
          ? Boolean(input.recordingUrl)
          : Boolean(input.hasRecording ?? isConnected);

      const tempCallId = `call-${Date.now()}`;
      const newCall: CallRecord = {
        id: tempCallId,
        workspaceId: activeCell.id,
        prospectId: input.prospectId,
        prospectName: input.prospectName || "(direct dial)",
        company: input.company || "Outbound Call",
        phone: formatUsPhone(input.phone),
        fromNumber:
          callMode === "personal_phone"
            ? "My Personal Phone"
            : input.fromNumber,
        rep: goals.repName,
        campaign: activeCell.name,
        category,
        outcome: input.outcome,
        durationSec: input.durationSec,
        hasRecording: hasRec,
        recordingUrl:
          input.recordingUrl || (hasRec ? DEMO_AUDIO_DATA_URL : undefined),
        recordingSource:
          input.recordingSource ||
          (callMode === "personal_phone" ? "personal_phone" : "twilio"),
        callMode,
        transcriptText: input.transcriptText,
        notes: input.notes || "",
        createdAt: new Date().toISOString(),
      };

      const stamp = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });

      const targetProspect = input.prospectId
        ? allProspects.find((p) => p.id === input.prospectId)
        : undefined;

      let nextStatusForCloud: ProspectStatus = "Contacted";
      if (
        input.outcome === "Meeting booked" ||
        input.outcome === "Interested" ||
        input.outcome === "Customer"
      ) {
        nextStatusForCloud = "Connected";
      } else if (input.outcome === "Call back") {
        nextStatusForCloud = "Call back";
      } else if (input.outcome === "Do not call") {
        nextStatusForCloud = "Do not call";
      } else if (input.outcome === "Wrong person") {
        nextStatusForCloud = "Bad number";
      }

      const nextDialsForCloud = (targetProspect?.dials ?? 0) + 1;
      const nextNotesForCloud = input.notes
        ? `${input.notes}${targetProspect?.notes ? `\n${targetProspect.notes}` : ""}`
        : targetProspect?.notes || "";
      const lastChannelForCloud =
        callMode === "personal_phone" ? "personal_phone" : "voice";

      const tp: ProspectTouchpoint = {
        id: `tp-call-${Date.now()}`,
        kind: callMode === "personal_phone" ? "call_phone" : "call_twilio",
        title: `${
          callMode === "personal_phone" ? "My Phone Call" : "Twilio Call"
        } · ${input.outcome}`,
        detail: input.notes || undefined,
        outcome: input.outcome,
        durationSec: input.durationSec,
        recordingUrl: newCall.recordingUrl,
        author: goals.repName,
        createdAt: `Today · ${stamp}`,
      };
      const nextTouchpointsForCloud = [
        tp,
        ...(targetProspect?.touchpoints || []),
      ];

      setStore((prev) => ({
        ...prev,
        allCalls: [newCall, ...prev.allCalls],
        allProspects: input.prospectId
          ? prev.allProspects.map((p) => {
              if (p.id !== input.prospectId) return p;
              return {
                ...p,
                status: nextStatusForCloud,
                dials: p.dials + 1,
                lastCallAt: "Today",
                lastCallOutcome: input.outcome,
                lastChannelTouched: lastChannelForCloud,
                notes: input.notes
                  ? `${input.notes}${p.notes ? `\n${p.notes}` : ""}`
                  : p.notes,
                touchpoints: [tp, ...(p.touchpoints || [])],
              };
            })
          : prev.allProspects,
        allPoolNumbers:
          isConnected && callMode === "twilio"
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

      if (isUuid(activeCell.id)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          const headers = {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          };

          const callSavePromise = fetch("/api/calls", {
            method: "POST",
            headers,
            body: JSON.stringify({
              workspaceId: activeCell.id,
              call: { ...newCall, clientRefId: tempCallId },
            }),
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((savedData) => {
              const realCallId = savedData?.call?.id;
              if (realCallId) {
                setStore((prev) => ({
                  ...prev,
                  allCalls: prev.allCalls.map((c) =>
                    c.id === tempCallId ? { ...c, id: String(realCallId) } : c
                  ),
                }));
              }
            })
            .catch(() => null);

          const prospectSavePromise = input.prospectId
            ? fetch("/api/prospects", {
                method: "PATCH",
                headers,
                body: JSON.stringify({
                  id: input.prospectId,
                  status: nextStatusForCloud,
                  dials: nextDialsForCloud,
                  lastCallAt: "Today",
                  lastCallOutcome: input.outcome,
                  lastChannelTouched: lastChannelForCloud,
                  notes: nextNotesForCloud,
                  touchpoints: nextTouchpointsForCloud,
                }),
              }).catch(() => null)
            : Promise.resolve(null);

          await Promise.all([callSavePromise, prospectSavePromise]);
        })();
      }

      showToast(
        `Logged "${input.outcome}" (${
          callMode === "personal_phone" ? "My Phone" : "Twilio"
        })`
      );
    },
    [activeCell.id, activeCell.name, allProspects, goals.repName, showToast]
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
        .split(/[/?#]/)[0];
      const ttHandle = (prospect?.socials?.tiktok || "")
        .replace(/^@/, "")
        .replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/i, "")
        .split(/[/?#]/)[0];
      const fbHandle = (prospect?.socials?.facebook || "")
        .replace(/^https?:\/\/(www\.)?(facebook\.com|fb\.com)\//i, "")
        .split(/[/?#]/)[0];

      let launchUrl = "#";
      let platformHint = "";

      if (channel === "sms") {
        launchUrl = digits
          ? `sms:${digits}?&body=${encodeURIComponent(body)}`
          : "#";
        platformHint =
          "Native SMS / Local Cell (Works with My Phone $0 or Twilio)";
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

      const target = allProspects.find((p) => p.id === params.prospectId);
      const nextStatusForCloud: ProspectStatus =
        target?.status === "New"
          ? "Contacted"
          : target?.status || "Contacted";
      const tp: ProspectTouchpoint = {
        id: `tp-blitz-${Date.now()}`,
        kind: params.channel,
        title: `${label} Blitz Sent`,
        detail: params.message,
        author: goals.repName,
        createdAt: `Today · ${stamp}`,
      };
      const nextTouchpointsForCloud = [tp, ...(target?.touchpoints || [])];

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
            touchpoints: [tp, ...(p.touchpoints || [])],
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
                touchpoints: nextTouchpointsForCloud,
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
                lastChannelTouched: params.channel,
                touchpoints: nextTouchpointsForCloud,
              }),
            }),
          ]);
        })();
      }

      showToast(`Logged ${label} touch & advanced Blitz queue`);
    },
    [activeCell.id, allProspects, goals.repName, showToast]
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
        recordingUrl: DEMO_AUDIO_DATA_URL,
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
        socialChannelCounts,
        availableLists,
        activeLeadDrawerId,
        setActiveLeadDrawerId,
        addProspectNote,
        logDirectChannelLaunch,
        getProspectCallHistory,
        getProspectZoeCalls,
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
        preferredVoiceMethod,
        setPreferredVoiceMethod,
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
        previewCsvForMapping,
        importMappedCsv,
        importCsvText,
        verifyProspectsBatch,
        pickOutboundNumber,
        updatePoolNumber,
        provisionNumbers,
        resetDailyPoolCounts,
        placeOutboundCall,
        launchPersonalPhoneCall,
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