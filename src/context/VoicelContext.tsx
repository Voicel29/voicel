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
  totalRowsSubmitted: number;
  duplicatesRemovedCount: number;
  duplicatesMergedIntoExisting: number;
  intraCsvDuplicatesCollapsed: number;
  estimatedVerifySavedUsd: number;
  listName: string;
  workspaceName: string;
  channelCounts: Record<string, number>;
  createdChannelLists: string[];
  importedIds: string[];
}

export interface DuplicateScanPreview {
  duplicateCount: number;
  affectedGroups: number;
  duplicateIds: string[];
  unverifiedDuplicatesCount: number;
  estimatedVerifySavingsUsd: number;
  sampleDuplicates: Array<{
    company: string;
    reason: string;
    copies: number;
  }>;
}

export interface DuplicateCleanupResult {
  removedCount: number;
  mergedGroupsCount: number;
  enrichedFieldsCount: number;
  estimatedVerifySavingsUsd: number;
  workspaceName: string;
  listScope: string;
}

export interface StickyVaultReceipt {
  id: string;
  kind: "import" | "dedupe" | "verify" | "chloe";
  title: string;
  subtitle: string;
  createdAtLabel: string;
  workspaceName: string;
  listName?: string;
  importedCount?: number;
  totalRowsSubmitted?: number;
  skippedNoPhoneCount: number;
  noWebsiteCount: number;
  duplicatesRemovedCount?: number;
  mergedFieldsCount?: number;
  estimatedSavedUsd?: number;
  channelCounts?: Record<string, number>;
  importedIds?: string[];
  customBatchNote?: string;
}

export interface StickyVaultImportOptions {
  csvText: string;
  listName: string;
  mapping?: Partial<LeadImportColumnMapping>;
  workspaceId?: string;
  autoDedupe?: boolean;
  batchNote?: string;
  skipNoPhone?: boolean;
  skipNoPhoneLeads?: boolean;
  autoRouteNoWebsite?: boolean;
  tagNoWebsite?: boolean;
}

export interface CustomScrapeList {
  id: string;
  name: string;
  queries: string[];
  updatedAtLabel: string;
}

export interface RepVaultNote {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updatedAtLabel: string;
}

export interface NucleusPlaybookItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  suggestedCellName: string;
  suggestedRetainerUsd: number;
  scrapeQueries: string[];
  nucleus: OfferNucleus;
  isCustom?: boolean;
}

export interface BatchVerifyProgress {
  active: boolean;
  running: boolean;
  processed: number;
  completed: number;
  total: number;
  cacheHits: number;
  liveLookups: number;
  estimatedCostUsd: number;
  isCancelling?: boolean;
  workspaceId?: string;
  listName?: string;
}

export interface ScrapePlannerState {
  targetTotalLeads: number;
  targetDays: number;
  activeCity: string;
  completedQueryKeys: string[];
  customQueries: string[];
  dailyNotes: string;
  activeScrapeListId?: string;
  scrapeLists?: CustomScrapeList[];
  noteVault?: RepVaultNote[];
  playbooks?: NucleusPlaybookItem[];
  updatedAtLabel: string;
}

export type AppNotificationKind =
  | "import"
  | "dedupe"
  | "verify"
  | "zoe"
  | "ticket"
  | "message"
  | "broadcast"
  | "chloe"
  | "system";

export interface AppNotification {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  badge?: string;
  href?: string;
  workspaceId?: string;
  createdAt: string;
  read: boolean;
}

export type SupportTicketStatus = "Open" | "In Progress" | "Closed";
export type SupportTicketPriority = "Normal" | "High" | "Urgent";
export type SupportTicketCategory =
  | "Setup & Onboarding"
  | "Dialer & Numbers"
  | "AI Zoe / Blitz"
  | "Scraping & Leads"
  | "Billing & Founding 25"
  | "Custom Build (Sivectra)";

export interface SupportTicketReply {
  id: string;
  authorName: string;
  authorEmail: string;
  authorRole: "client" | "founder";
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  workspaceId: string;
  workspaceName: string;
  clientName: string;
  clientEmail: string;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  description: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  replies: SupportTicketReply[];
}

export interface DirectThreadMessage {
  id: string;
  workspaceId: string;
  workspaceName: string;
  senderName: string;
  senderEmail: string;
  senderRole: "client" | "founder";
  recipientEmail: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export type ChloeMissionStatus =
  | "scheduled"
  | "running"
  | "completed"
  | "failed";

export interface ChloeScheduledMission {
  id: string;
  title: string;
  promptSummary: string;
  targetWorkspaceId: string;
  targetWorkspaceName: string;
  targetListName?: string;
  scheduledForIso: string;
  repeatDaily?: boolean;
  status: ChloeMissionStatus;
  nucleusPatch?: Partial<OfferNucleus>;
  scrapeConfig?: {
    city: string;
    queries: string[];
    maxLeadsPerQuery: number;
    pushViaExtension: boolean;
  };
  runDedupe: boolean;
  verifyPhoneCap: number;
  createdAt: string;
  executedAt?: string;
  logs: string[];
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
  scrapePlanner: ScrapePlannerState;
  notifications: AppNotification[];
  supportTickets: SupportTicket[];
  directMessages: DirectThreadMessage[];
  chloeMissions: ChloeScheduledMission[];
}

interface VoicelContextValue {
  isCloudSynced: boolean;
  isSyncingCloud: boolean;
  userEmail: string | null;
  isFounder: boolean;
  isFounderUser: boolean;
  viewerRole: "owner" | "agency_team" | "client_viewer";
  memberPermissions: {
    allowOutbound: boolean;
    allowWalletTopup: boolean;
  };
  refreshCloudWorkspace: () => Promise<void>;

  clientCells: ClientCell[];
  activeCellId: string;
  activeCell: ClientCell;
  activeNucleus: OfferNucleus;
  switchCell: (cellId: string) => void;
  updateActiveNucleus: (patch: Partial<OfferNucleus>) => void;
  updateCellNucleus: (cellId: string, patch: Partial<OfferNucleus>) => void;
  createClientCell: (input: {
    name: string;
    niche: string;
    monthlyRetainerUsd: number;
    coreOffer: string;
    icpSummary?: string;
    bookingLink?: string;
  }) => ClientCell;
  cloneClientCell: (sourceCellId: string, newName: string) => ClientCell;
  updateClientCell: (input: {
    cellId: string;
    name?: string;
    niche?: string;
    monthlyRetainerUsd?: number;
    status?: "Active" | "Onboarding" | "Paused";
    contactName?: string;
    contactEmail?: string;
    syncBusinessNameToNucleus?: boolean;
  }) => Promise<ClientCell | null>;
  deleteClientCell: (cellId: string) => Promise<boolean>;

  prospects: Prospect[];
  allProspects: Prospect[];
  calls: CallRecord[];
  poolNumbers: TwilioPoolNumber[];
  smsDevices: SmsDevice[];
  socialGuards: SocialChannelGuard[];
  campaigns: Campaign[];
  goals: WorkspaceGoals;

  socialChannelCounts: Record<SocialChannelFilterKey, number>;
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
  importMappedCsv: (params: StickyVaultImportOptions) => ImportSummaryResult;
  importCsvText: (csvText: string, listName?: string) => number;
  verifyProspectsBatch: (options?: {
    ids?: string[];
    maxCount?: number;
    listName?: string;
    workspaceId?: string;
  }) => Promise<BatchVerifySummary>;

  /** Pre-Verification Duplicate Scanner, Smart Merger & Sticky X Fail-Safe Receipt */
  duplicateScanPreview: DuplicateScanPreview;
  scanAndCleanDuplicates: (options?: {
    workspaceId?: string;
    listName?: string;
  }) => DuplicateCleanupResult;
  stickyVaultReceipt: StickyVaultReceipt | null;
  dismissStickyVaultReceipt: () => void;
  appendBatchNoteToReceiptLeads: (noteText: string) => void;

  /** 40,000-Lead Master Scrape Planner & Daily Rep Scratchpad */
  scrapePlanner: ScrapePlannerState;
  updateScrapePlanner: (patch: Partial<ScrapePlannerState>) => void;
  toggleScrapeQueryCompleted: (queryKey: string) => void;

  /** Vault Hygiene, No-Website Pitching & Chunked Batch Verification */
  noWebsiteCount: number;
  unverifiedWithPhoneCount: number;
  autoDeleteNoPhoneOnImport: boolean;
  setAutoDeleteNoPhoneOnImport: (enabled: boolean) => void;
  purgeNoPhoneLeads: (options?: {
    workspaceId?: string;
    listName?: string;
  }) => Promise<{ removedCount: number }>;
  mergeAndRenameLists: (
    input: {
      sourceLists: string[];
      targetListName: string;
    }
  ) => { updatedCount: number; targetListName: string };
  sweepAndTagNoWebsiteLeads: (options?: {
    moveToPitchList?: boolean;
    workspaceId?: string;
  }) => { taggedCount: number; movedCount: number; listName: string };
  batchVerifyProgress: BatchVerifyProgress | null;
  cancelBatchVerification: () => void;

  scrapeLists: CustomScrapeList[];
  activeScrapeList: CustomScrapeList;
  setActiveScrapeListId: (listId: string) => void;
  saveCustomScrapeList: (input: {
    id?: string;
    name: string;
    queries: string[];
  }) => CustomScrapeList;
  deleteCustomScrapeList: (listId: string) => void;
  moveScrapeListQuery: (
    listId: string,
    index: number,
    direction: "up" | "down"
  ) => void;
  noteVault: RepVaultNote[];
  saveVaultNote: (input: {
    id?: string;
    title: string;
    body: string;
    pinned?: boolean;
  }) => RepVaultNote;
  deleteVaultNote: (noteId: string) => void;
  nucleusPlaybooks: NucleusPlaybookItem[];
  saveNucleusPlaybook: (
    input: Omit<NucleusPlaybookItem, "id"> & { id?: string }
  ) => NucleusPlaybookItem;
  deleteNucleusPlaybook: (playbookId: string) => void;
  resetDefaultNucleusPlaybooks: () => void;

  /** Account Notifications, Direct Messaging & Client/Founder Support Tickets */
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  pushNotification: (
    input: Omit<AppNotification, "id" | "createdAt" | "read">
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  directMessages: DirectThreadMessage[];
  unreadMessagesCount: number;
  sendDirectMessage: (input: {
    body: string;
    recipientEmail?: string;
    workspaceId?: string;
    workspaceName?: string;
    senderRole?: "client" | "founder";
  }) => DirectThreadMessage | null;
  markAllDirectMessagesRead: () => void;

  supportTickets: SupportTicket[];
  openTicketsCount: number;
  createSupportTicket: (input: {
    subject: string;
    category: SupportTicketCategory;
    priority: SupportTicketPriority;
    description: string;
  }) => SupportTicket;
  replyToSupportTicket: (
    ticketId: string,
    body: string,
    authorRole?: "client" | "founder"
  ) => void;
  updateSupportTicketStatus: (
    ticketId: string,
    status: SupportTicketStatus
  ) => void;
  sendFounderBroadcast: (input: {
    title: string;
    body: string;
    badge?: string;
  }) => void;

  /** AI Chloe Autonomous Pipeline Executor & Scheduler */
  chloeMissions: ChloeScheduledMission[];
  scheduleChloeMission: (
    input: Omit<ChloeScheduledMission, "id" | "createdAt" | "status" | "logs">
  ) => ChloeScheduledMission;
  updateChloeMission: (
    id: string,
    patch: Partial<ChloeScheduledMission>
  ) => void;
  deleteChloeMission: (id: string) => void;
  executeChloeMissionNow: (missionId: string) => Promise<void>;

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

const FOUNDER_EMAILS = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

const SHARED_SOCIAL_OR_DIR_HOSTS = new Set([
  "facebook.com",
  "fb.com",
  "m.me",
  "instagram.com",
  "tiktok.com",
  "linkedin.com",
  "x.com",
  "twitter.com",
  "youtube.com",
  "youtu.be",
  "linktr.ee",
  "beacons.ai",
  "yelp.com",
  "google.com",
  "maps.google.com",
  "sites.google.com",
  "calendly.com",
  "cal.com",
  "square.site",
  "bit.ly",
]);

const BUSINESS_INDICATOR_WORDS = new Set([
  "agency",
  "advertising",
  "advisors",
  "associates",
  "auto",
  "builders",
  "branding",
  "capital",
  "center",
  "clinic",
  "cleaning",
  "co",
  "company",
  "consulting",
  "construction",
  "contractor",
  "contractors",
  "corp",
  "creative",
  "dental",
  "dentist",
  "dentistry",
  "design",
  "digital",
  "electric",
  "enterprises",
  "esthetic",
  "esthetics",
  "firm",
  "group",
  "heating",
  "health",
  "holdings",
  "home",
  "homes",
  "hvac",
  "inc",
  "insurance",
  "investments",
  "kitchen",
  "lab",
  "labs",
  "laser",
  "law",
  "lead",
  "leads",
  "llc",
  "local",
  "management",
  "marketing",
  "media",
  "medical",
  "medspa",
  "mortgage",
  "network",
  "outdoor",
  "partners",
  "pest",
  "plumbing",
  "pool",
  "pools",
  "productions",
  "properties",
  "realty",
  "remodeling",
  "repair",
  "restoration",
  "roof",
  "roofing",
  "salon",
  "seo",
  "service",
  "services",
  "social",
  "solar",
  "solutions",
  "spa",
  "staffing",
  "strategies",
  "studio",
  "studios",
  "systems",
  "team",
  "tech",
  "technologies",
  "the",
  "vision",
  "water",
  "web",
  "wellness",
]);

const ACTION_VERBS = new Set([
  "add",
  "automate",
  "book",
  "build",
  "call",
  "capture",
  "catch",
  "close",
  "connect",
  "convert",
  "create",
  "cut",
  "deliver",
  "deploy",
  "dial",
  "double",
  "drive",
  "eliminate",
  "equip",
  "fill",
  "fix",
  "generate",
  "get",
  "give",
  "grow",
  "handle",
  "have",
  "help",
  "increase",
  "install",
  "launch",
  "lock",
  "make",
  "plug",
  "power",
  "protect",
  "put",
  "qualify",
  "recover",
  "replace",
  "run",
  "save",
  "scale",
  "schedule",
  "send",
  "set",
  "spin",
  "stop",
  "triple",
  "turn",
]);

const DEFAULT_BOILERPLATE_CTA =
  "do mornings or afternoons work better for a quick 15-minute walkthrough?";

const LEGACY_UNSCOPED_STORAGE_KEY = "voicel_v3_unicorn_workspace";
const LEGACY_SCOPED_STORAGE_PREFIX = "voicel_v4_account_";
const SCOPED_STORAGE_PREFIX = "voicel_v4_workspace_";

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

const DEMO_AUDIO_DATA_URL =
  "data:audio/wav;base64,UklGRlQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YTAAAAAA//8AAP//AAD//wAA//8AAP//AAD//wAA//8AAP//AAD//wAA";

const ZERO_WALLET: UsageWallet = {
  ...INITIAL_WALLET,
  balanceUsd: 0,
};

export const NO_WEBSITE_PITCH_LIST_NAME = "No Website · Web Build Pitch";

const SOCIAL_OR_DIRECTORY_DOMAINS = [
  "facebook.com",
  "fb.com",
  "instagram.com",
  "tiktok.com",
  "yelp.com",
  "linktr.ee",
  "yellowpages.com",
  "bbb.org",
  "angi.com",
  "nextdoor.com",
  "google.com",
];

export function hasRealBusinessWebsite(
  input: string | { website?: string | null } | null | undefined
): boolean {
  const raw =
    typeof input === "string"
      ? input
      : input && typeof input === "object"
        ? input.website ?? ""
        : "";
  const cleaned = String(raw || "").trim().toLowerCase();
  if (!cleaned || cleaned === "n/a" || cleaned === "none" || cleaned === "-") {
    return false;
  }
  return !SOCIAL_OR_DIRECTORY_DOMAINS.some((d) => cleaned.includes(d));
}

export const DEFAULT_SCRAPE_LISTS: CustomScrapeList[] = [
  {
    id: "list-agency-4k",
    name: "House · $4k Founding Agency",
    queries: [
      "marketing agency",
      "advertising agency",
      "web design agency",
      "seo agency",
    ],
    updatedAtLabel: "Default",
  },
  {
    id: "list-medspa-1500",
    name: "House · $1.5k Med Spa & Dental",
    queries: [
      "medical spa",
      "cosmetic dentist",
      "dental implants",
      "laser skin clinic",
    ],
    updatedAtLabel: "Default",
  },
  {
    id: "list-roofing-1500",
    name: "House · $1.5k Roofing & Contractors",
    queries: [
      "roofing contractor",
      "kitchen remodeler",
      "hvac contractor",
      "water damage restoration",
    ],
    updatedAtLabel: "Default",
  },
];

export const DEFAULT_NUCLEUS_PLAYBOOKS: NucleusPlaybookItem[] = [
  {
    id: "agency_4k",
    badge: "$4,000 HOUSE",
    title: "House · $4k Founding Agency",
    subtitle: "Marketing, paid ads, web design & SEO agencies",
    suggestedCellName: "House Agency Cell",
    suggestedRetainerUsd: 4000,
    scrapeQueries: [
      "marketing agency",
      "advertising agency",
      "web design agency",
      "seo agency",
    ],
    nucleus: {
      businessName: "Voicel by Sivectra",
      niche: "Agency Client Retention & <15s AI Speed-to-Lead",
      icpSummary:
        "Marketing, paid ads, web design, and lead-gen agencies running client campaigns",
      coreOffer:
        "install 1-click isolated client cells where AI Zoe calls your clients' inbound ad leads in under 15 seconds to book their calendar",
      painPointSolved:
        "clients waiting hours to call paid leads and blaming your agency's ads",
      proofPoint:
        "3.4x more booked client appointments + Founding Agency lifetime spots open before Dec 31 (zero $797/mo software bill)",
      bookingLink: "https://voicel.xyz/founding",
      ctaQuestion:
        "Want me to trigger a 12-second live AI Zoe test call to your cell right now?",
      brandTone: "Casual Peer",
    },
  },
  {
    id: "medspa_1500",
    badge: "$1,500 BUNDLE",
    title: "House · $1.5k Med Spa & Dental",
    subtitle: "Medical spas, aesthetics clinics & cosmetic dentists",
    suggestedCellName: "Med Spa Growth Cell",
    suggestedRetainerUsd: 1500,
    scrapeQueries: [
      "medical spa",
      "cosmetic dentist",
      "dental implants",
      "laser skin clinic",
    ],
    nucleus: {
      businessName: "Voicel",
      niche: "24/7 Patient Speed-to-Lead & Consult Booking",
      icpSummary:
        "Established medical spas, aesthetics clinics, and cosmetic dentists (20–250 Google reviews)",
      coreOffer:
        "have AI Zoe call every website and ad patient inquiry in under 15 seconds 24/7 to qualify and book consultations",
      painPointSolved:
        "losing half your high-ticket after-hours and weekend patient leads to slow callbacks",
      proofPoint:
        "391% higher inquiry-to-consult lift + $1,500 one-time Founding bundle (new site + 3 AI video ads + $0/mo OS)",
      bookingLink: "https://voicel.xyz/founding",
      ctaQuestion:
        "Open to hearing a 12-second live AI Zoe test call on your cell?",
      brandTone: "Casual Peer",
    },
  },
  {
    id: "roofing_1500",
    badge: "$1,500 BUNDLE",
    title: "House · $1.5k Roofing & Contractors",
    subtitle: "Roofing, remodeling, HVAC & water damage operators",
    suggestedCellName: "Home Services Cell",
    suggestedRetainerUsd: 1500,
    scrapeQueries: [
      "roofing contractor",
      "kitchen remodeler",
      "hvac contractor",
      "water damage restoration",
    ],
    nucleus: {
      businessName: "Voicel",
      niche: "24/7 Homeowner Speed-to-Lead & Estimate Booking",
      icpSummary:
        "Established roofing, remodeling, HVAC, and restoration operators (20–250 Google reviews)",
      coreOffer:
        "have AI Zoe call every homeowner web form and missed call in under 15 seconds 24/7 to qualify and book estimates",
      painPointSolved:
        "missing paid homeowner inquiries after 5 PM or while crews are out on jobs",
      proofPoint:
        "3.4x more booked estimates + $1,500 one-time Founding bundle before Dec 31 (speed-to-lead website + 3 AI video ads)",
      bookingLink: "https://voicel.xyz/founding",
      ctaQuestion:
        "Want me to fire a 12-second live AI Zoe test call to your cell right now?",
      brandTone: "Casual Peer",
    },
  },
  {
    id: "client_dfy",
    badge: "CLIENT DFY",
    title: "Agency Client · DFY Local Fulfillment",
    subtitle: "Isolated fulfillment playbook for onboarded agency retainers",
    suggestedCellName: "Client Growth Cell",
    suggestedRetainerUsd: 2500,
    scrapeQueries: [
      "property management company",
      "commercial real estate",
      "insurance agency",
      "hoa management",
    ],
    nucleus: {
      businessName: "Client Growth Cell",
      niche: "Local Inspections & Priority Consultations",
      icpSummary: "Local homeowners, patients & property decision-makers",
      coreOffer:
        "schedule a priority consultation slot with same-week availability",
      painPointSolved:
        "waiting days for callbacks while high-intent inquiries go cold",
      proofPoint:
        "4.9-star local reputation with verified Google reviews and fast response",
      bookingLink: "https://cal.com/voicel/client",
      ctaQuestion:
        "Does tomorrow morning or afternoon work better for a quick 10-minute slot?",
      brandTone: "Casual Peer",
    },
  },
];

export const CUSTOMER_STARTER_PLAYBOOKS: NucleusPlaybookItem[] = [
  {
    id: "customer_local_growth",
    badge: "LOCAL GROWTH",
    title: "Customer · Local Growth Cell",
    subtitle: "Fast follow-up and priority consultation booking",
    suggestedCellName: "Primary Living Cell",
    suggestedRetainerUsd: 0,
    scrapeQueries: ["local service business", "customer inquiries"],
    nucleus: {
      businessName: "Your Business",
      niche: "Local Customer Growth",
      icpSummary: "Local customers and high-intent decision-makers",
      coreOffer: "fast response and a priority consultation",
      painPointSolved: "slow follow-up and missed customer conversations",
      proofPoint: "Consistent, measurable response and booking",
      bookingLink: "",
      ctaQuestion: "Would a quick 15-minute conversation be helpful?",
      brandTone: "Casual Peer",
    },
  },
];

export const CUSTOMER_STARTER_SCRAPE_LISTS: CustomScrapeList[] = [
  {
    id: "customer-local-prospects",
    name: "Local Prospects",
    queries: [
      "local service business",
      "home services",
      "professional services",
    ],
    updatedAtLabel: "Customer Starter",
  },
];

const DEFAULT_SCRAPE_PLANNER: ScrapePlannerState = {
  targetTotalLeads: 40000,
  targetDays: 30,
  activeCity: "Las Vegas, NV",
  completedQueryKeys: [],
  customQueries: [],
  dailyNotes: "",
  activeScrapeListId: DEFAULT_SCRAPE_LISTS[0].id,
  scrapeLists: DEFAULT_SCRAPE_LISTS,
  noteVault: [],
  playbooks: DEFAULT_NUCLEUS_PLAYBOOKS,
  updatedAtLabel: "Ready",
};

const WELCOME_NOTIFICATION: AppNotification = {
  id: "notif-welcome-voicel",
  kind: "system",
  title: "Living Cell OS Active · Dedupe & Speed-to-Lead Ready",
  body: "Pre-verify duplicate protection, 1-click Offer Nucleus playbooks, and 40k Master Scrape Planner are live in your workspace.",
  badge: "System Ready",
  href: "/prospects",
  createdAt: "Today",
  read: false,
};

const WELCOME_DIRECT_MESSAGE: DirectThreadMessage = {
  id: "dm-welcome-founder",
  workspaceId: "house",
  workspaceName: "Voicel Support",
  senderName: "Arnold · Founder (Voicel / Sivectra)",
  senderEmail: "getvoicel@gmail.com",
  senderRole: "founder",
  recipientEmail: "member",
  body: "Welcome inside Voicel! Message me directly right here anytime, or open a priority ticket if you want help dialing in your Offer Nucleus, local numbers, or custom Sivectra builds.",
  createdAt: "Today",
  read: false,
};

const CLEAN_HOUSE_CELLS: ClientCell[] = INITIAL_CLIENT_CELLS.filter(
  (c) => c.type === "house"
);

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
  scrapePlanner: DEFAULT_SCRAPE_PLANNER,
  notifications: [WELCOME_NOTIFICATION],
  supportTickets: [],
  directMessages: [WELCOME_DIRECT_MESSAGE],
  chloeMissions: [],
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

function formatNowShort(): string {
  return new Date().toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function cleanWebsiteDedupeKey(rawUrl?: string | null): string {
  const val = String(rawUrl || "").trim().toLowerCase();
  if (!val || val.length < 4) return "";
  const stripped = val
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split(/[?#]/)[0]
    .replace(/\/+$/, "");
  if (!stripped || !stripped.includes(".")) return "";

  const segments = stripped.split("/").filter(Boolean);
  const host = segments[0] || "";
  if (!host) return "";

  if (SHARED_SOCIAL_OR_DIR_HOSTS.has(host)) {
    return segments.length >= 2 ? `${host}/${segments[1]}` : "";
  }
  return host;
}

function cleanCompanyAddressDedupeKey(company?: string, address?: string): string {
  const c = String(company || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const a = String(address || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 18);
  if (!c || c === "importedbusiness" || c === "importedlead" || c.length < 4) {
    return "";
  }
  return a ? `${c}::${a}` : "";
}

function areProspectsDuplicates(a: Prospect, b: Prospect): {
  isDup: boolean;
  reason: string;
} {
  const phoneA = normalizeDigits10(a.phone);
  const phoneB = normalizeDigits10(b.phone);
  if (phoneA.length === 10 && phoneB.length === 10 && phoneA === phoneB) {
    return { isDup: true, reason: `Same phone (${a.phone})` };
  }

  const emailA = (a.email || "").trim().toLowerCase();
  const emailB = (b.email || "").trim().toLowerCase();
  if (emailA && emailB && emailA.includes("@") && emailA === emailB) {
    return { isDup: true, reason: `Same email (${emailA})` };
  }

  // Only match by domain when leads don't have two distinct valid phone numbers
  const hasTwoDifferentPhones =
    phoneA.length === 10 && phoneB.length === 10 && phoneA !== phoneB;

  const webA = cleanWebsiteDedupeKey(a.website);
  const webB = cleanWebsiteDedupeKey(b.website);
  if (!hasTwoDifferentPhones && webA && webB && webA === webB) {
    return { isDup: true, reason: `Same website (${webA})` };
  }

  if (!phoneA && !phoneB && !emailA && !emailB) {
    const caA = cleanCompanyAddressDedupeKey(a.company, a.address);
    const caB = cleanCompanyAddressDedupeKey(b.company, b.address);
    if (caA && caB && caA === caB) {
      return { isDup: true, reason: "Same business & address" };
    }
  }

  return { isDup: false, reason: "" };
}

function mergeDuplicateIntoPrimary(primary: Prospect, dup: Prospect): {
  merged: Prospect;
  enrichedCount: number;
} {
  let enrichedCount = 0;
  const next: Prospect = {
    ...primary,
    socials: { ...(primary.socials || {}) },
    tags: [...(primary.tags || [])],
  };

  if (!next.phone && dup.phone) {
    next.phone = dup.phone;
    enrichedCount++;
  }
  if (
    next.lineType === "unverified" &&
    dup.lineType !== "unverified" &&
    normalizeDigits10(next.phone) === normalizeDigits10(dup.phone)
  ) {
    next.lineType = dup.lineType;
    next.smsEligible = dup.smsEligible;
    next.carrier = dup.carrier || next.carrier;
    next.validatedAt = dup.validatedAt || next.validatedAt;
    enrichedCount++;
  }
  if (!next.email && dup.email) {
    next.email = dup.email;
    enrichedCount++;
  }
  if (!next.website && dup.website) {
    next.website = dup.website;
    enrichedCount++;
  }
  if (!next.address && dup.address) {
    next.address = dup.address;
    enrichedCount++;
  }
  if ((!next.reviewCount || next.reviewCount === 0) && dup.reviewCount) {
    next.reviewCount = dup.reviewCount;
  }

  const primaryNameIsCompany =
    !next.name ||
    next.name === "(no name)" ||
    next.name.toLowerCase() === next.company.toLowerCase();
  const dupHasDistinctName =
    Boolean(dup.name) &&
    dup.name !== "(no name)" &&
    dup.name.toLowerCase() !== dup.company.toLowerCase();

  if (primaryNameIsCompany && dupHasDistinctName) {
    next.name = dup.name;
    enrichedCount++;
  }

  const socialKeys: (keyof ProspectSocials)[] = [
    "instagram",
    "facebook",
    "tiktok",
    "whatsapp",
    "linkedin",
    "x",
    "youtube",
  ];
  const dupSocials = dup.socials || {};
  for (const sk of socialKeys) {
    if (!next.socials?.[sk] && dupSocials[sk]) {
      next.socials = { ...(next.socials || {}), [sk]: dupSocials[sk] };
      enrichedCount++;
    }
  }

  for (const tag of dup.tags || []) {
    if (tag && !next.tags.includes(tag)) {
      next.tags.push(tag);
    }
  }

  if (
    dup.notes &&
    dup.notes.trim() &&
    !String(next.notes || "").includes(dup.notes.trim())
  ) {
    next.notes = next.notes
      ? `${next.notes}\n${dup.notes.trim()}`
      : dup.notes.trim();
    enrichedCount++;
  }

  next.channelLists = buildAutoChannelLists(next.listName || "Default List", {
    phone: next.phone,
    email: next.email,
    smsEligible: next.smsEligible,
    lineType: next.lineType,
    socials: next.socials,
  });

  return { merged: next, enrichedCount };
}

function scorePrimaryCandidate(p: Prospect): number {
  let score = 0;
  if (p.validatedAt || p.lineType !== "unverified") score += 50;
  if (p.dials > 0 || (p.touchpoints?.length || 0) > 1) score += 35;
  if (isUuid(p.id)) score += 20;
  if (p.phone) score += 10;
  if (p.email) score += 8;
  if (p.website) score += 5;
  score += Object.values(p.socials || {}).filter(Boolean).length * 4;
  return score;
}

// ============================================================================
// SMART MAPS IDENTITY & GRAMMAR CLEANER FOR INSTANT 0ms BLITZ PREVIEW
// ============================================================================
function titleCaseWord(w: string): string {
  return w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : "";
}

function cleanRepNames(rawRep?: string): { first: string; full: string } {
  const cleaned = String(rawRep || "Arnold")
    .trim()
    .replace(/\s+/g, " ");
  if (!cleaned) return { first: "Arnold", full: "Arnold" };
  const parts = cleaned.split(" ").map((p) =>
    /^[a-z]+$/i.test(p) ? titleCaseWord(p) : p
  );
  return { first: parts[0] || "Arnold", full: parts.join(" ") };
}

function cleanSenderBrand(rawBrand?: string): string {
  const stripped = String(rawBrand || "Voicel")
    .replace(/\bhouse\s+view\b/gi, "")
    .replace(/\bdefault\s+cell\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s\-·|]+$/g, "")
    .trim();
  return stripped || "Voicel";
}

function extractCityFromAddress(address?: string): string {
  const raw = String(address || "").trim();
  if (!raw) return "";
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    if (/^[A-Z]{2}(\s+\d{5}(-\d{4})?)?$/i.test(parts[i]) && i > 0) {
      const cand = parts[i - 1].replace(/^\d+\s+/, "").trim();
      if (cand && cand.length <= 28 && !/\d/.test(cand)) return cand;
    }
  }
  return "";
}

function cleanConversationalCompany(rawTitle: string, city: string): string {
  let s = String(rawTitle || "").trim();
  if (!s || s === "(no name)" || s === "Imported Lead") return "your team";

  const splitTag = s.split(/\s+(?:-|–|—|\||:)\s+/)[0]?.trim();
  if (splitTag && splitTag.length >= 3) s = splitTag;

  s = s
    .replace(
      /,?\s+\b(LLC|L\.L\.C\.|Inc\.?|Corp\.?|Corporation|Co\.?|Ltd\.?|PLLC)\b.*$/i,
      ""
    )
    .trim();

  const withoutInLoc = s
    .replace(/\s+\bin\s+[A-Z][A-Za-z\s,]{2,25}$/i, "")
    .trim();
  if (withoutInLoc.length >= 3) s = withoutInLoc;

  if (city) {
    const escaped = city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const strippedCity = s
      .replace(
        new RegExp(
          `\\s+(?:north\\s+|south\\s+|east\\s+|west\\s+)?${escaped}$`,
          "i"
        ),
        ""
      )
      .trim();
    if (strippedCity.split(/\s+/).length >= 2) s = strippedCity;
  }

  if (s.split(/\s+/).length >= 3) {
    const trimmed = s
      .replace(
        /\s+\b(Digital\s+Marketing|Outdoor\s+Advertising|Marketing\s+Firm(?:\s+Studio)?|Marketing\s+Agency|Advertising\s+Agency|Creative\s+Agency|Social\s+Media|SEO\s+Agency|SEO|Web\s+Design|Lead\s+Generation|Strategies|Solutions|Studio)\b$/i,
        ""
      )
      .trim();
    if (
      trimmed.length >= 3 &&
      !BUSINESS_INDICATOR_WORDS.has(trimmed.toLowerCase()) &&
      trimmed.toLowerCase() !== "the"
    ) {
      s = trimmed;
    }
  }

  return s.replace(/\s{2,}/g, " ").trim() || "your team";
}

function resolveProspectIdentityForCook(prospect: Prospect | null) {
  const city = extractCityFromAddress(prospect?.address);
  const rawCompany = String(
    prospect?.company || prospect?.name || "your team"
  ).trim();
  const rawName = String(prospect?.name || "").trim();
  const shortCompany = cleanConversationalCompany(rawCompany, city);

  const byMatch = `${rawName} ${rawCompany}`.match(
    /\b(?:by|with)\s+([A-Z][a-z]{2,11})\b/i
  );
  if (byMatch?.[1]) {
    const cand = titleCaseWord(byMatch[1]);
    if (!BUSINESS_INDICATOR_WORDS.has(cand.toLowerCase())) {
      return { shortCompany, firstName: cand, hasHumanName: true, city };
    }
  }

  if (
    !rawName ||
    rawName === "(no name)" ||
    rawName.toLowerCase() === rawCompany.toLowerCase() ||
    rawName.toLowerCase() === shortCompany.toLowerCase() ||
    /[\d/&@|]/.test(rawName)
  ) {
    return { shortCompany, firstName: "", hasHumanName: false, city };
  }

  const tokens = rawName
    .replace(/[^A-Za-z\s'-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (
    tokens.length > 0 &&
    tokens.length <= 3 &&
    !tokens.some((t) => BUSINESS_INDICATOR_WORDS.has(t.toLowerCase())) &&
    /^[A-Za-z]{2,14}$/.test(tokens[0])
  ) {
    return {
      shortCompany,
      firstName: titleCaseWord(tokens[0]),
      hasHumanName: true,
      city,
    };
  }

  return { shortCompany, firstName: "", hasHumanName: false, city };
}

function normalizePhraseCasing(raw: string): string {
  const trimmed = String(raw || "")
    .trim()
    .replace(/[.!?]+$/g, "");
  if (!trimmed) return "";
  const idx = trimmed.indexOf(" ");
  const firstWord = idx > 0 ? trimmed.slice(0, idx) : trimmed;
  const rest = idx > 0 ? trimmed.slice(idx) : "";
  const keepFirstUpper =
    /^(AI|SMS|DM|IG|FB|CRM|OS|B2B|ROI|SEO|PPC|HVAC|Q[1-4]|Zoe|Voicel|Sivectra)\b/.test(
      firstWord
    ) || /^[A-Z0-9]{2,}$/.test(firstWord);
  const normFirst = keepFirstUpper
    ? firstWord
    : firstWord.charAt(0).toLowerCase() + firstWord.slice(1);
  return `${normFirst}${rest}`
    .replace(/\bai\b/g, "AI")
    .replace(/\bzoe\b/gi, "Zoe")
    .replace(/\bsms\b/gi, "SMS");
}

function formatWeOfferClause(rawOffer: string): string {
  const clean = normalizePhraseCasing(rawOffer);
  if (!clean) return "we have AI Zoe call every inbound lead in under 15 seconds";
  if (/^we\s+/i.test(clean)) return `we ${clean.replace(/^we\s+/i, "")}`;
  const firstToken = clean.split(/\s+/)[0]?.toLowerCase() || "";
  return ACTION_VERBS.has(firstToken) ? `we ${clean}` : `we install ${clean}`;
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
        "Want me to trigger a 12-second live AI Zoe test call to your cell?"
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
    let pieces: string[] = [];
    if (rawSocialsCell.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(rawSocialsCell) as Record<string, unknown>;
        pieces = Object.values(parsed)
          .map(String)
          .flatMap((value) => value.split(/[\s,;|]+/));
      } catch {
        pieces = rawSocialsCell.split(/[\s,;|]+/);
      }
    } else {
      pieces = rawSocialsCell.split(/[\s,;|]+/);
    }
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

function saveScopedWorkspaceSnapshot(
  storageKey: string,
  snapshot: PersistedWorkspaceState,
  isCloudSynced: boolean
): void {
  if (typeof window === "undefined") return;
  // When cloud-synced to Supabase, NEVER serialize thousands of leads/calls into localStorage!
  const lightweightSnapshot: PersistedWorkspaceState = {
    ...snapshot,
    allProspects: isCloudSynced ? [] : snapshot.allProspects.slice(0, 250),
    allCalls: isCloudSynced ? [] : snapshot.allCalls.slice(0, 100),
    notifications: (snapshot.notifications || []).slice(0, 60),
  };
  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(lightweightSnapshot)
    );
  } catch {
    // Keep React memory intact; local cache remains optional.
  }
}

function purgeLegacyUnscopedStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_UNSCOPED_STORAGE_KEY);
    const prefixesToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(LEGACY_SCOPED_STORAGE_PREFIX)) {
        prefixesToRemove.push(key);
      }
    }
    prefixesToRemove.forEach((key) => window.localStorage.removeItem(key));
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
    const dummyCellNames = new Set([
      "Silver State Roofing",
      "Alamo Luxe MedSpa",
      "Vegas Desert Home Buyers",
    ]);
    const authenticatedCells = Array.isArray(parsed.clientCells)
      ? parsed.clientCells.filter(
          (cell: ClientCell) => !dummyCellNames.has(String(cell.name || "").trim())
        )
      : [];
    const authenticatedProspects = Array.isArray(parsed.allProspects)
      ? parsed.allProspects.filter(
          (prospect: Prospect) => !Boolean((prospect as { clientRefId?: string }).clientRefId)
        )
      : [];
    return {
      clientCells:
        authenticatedCells.length > 0
          ? authenticatedCells
          : DEFAULT_WORKSPACE_STATE.clientCells,
      activeCellId:
        typeof parsed.activeCellId === "string"
          ? parsed.activeCellId
          : DEFAULT_WORKSPACE_STATE.activeCellId,
      allProspects: Array.isArray(parsed.allProspects)
        ? authenticatedProspects
        : [],
      allCalls: [],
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
      allZoeLeads: [],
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
      scrapePlanner: parsed.scrapePlanner
        ? { ...DEFAULT_SCRAPE_PLANNER, ...parsed.scrapePlanner }
        : DEFAULT_SCRAPE_PLANNER,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : DEFAULT_WORKSPACE_STATE.notifications,
      supportTickets: Array.isArray(parsed.supportTickets)
        ? parsed.supportTickets
        : [],
      directMessages:
        Array.isArray(parsed.directMessages) && parsed.directMessages.length > 0
          ? parsed.directMessages
          : DEFAULT_WORKSPACE_STATE.directMessages,
      chloeMissions: Array.isArray(parsed.chloeMissions)
        ? parsed.chloeMissions
        : [],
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
  const [viewerRole, setViewerRole] = useState<
    "owner" | "agency_team" | "client_viewer"
  >("owner");
  const [memberPermissions, setMemberPermissions] = useState({
    allowOutbound: false,
    allowWalletTopup: false,
  });

  const currentUserIdRef = useRef<string | null>(null);
  const pendingDeletedTokensRef = useRef<Set<string>>(new Set());
  const storeRef = useRef<PersistedWorkspaceState>(store);

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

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
    scrapePlanner,
    notifications,
    supportTickets,
    directMessages,
    chloeMissions,
  } = store;

  const noWebsiteCount = useMemo(
    () =>
      allProspects.filter((prospect) => !hasRealBusinessWebsite(prospect)).length,
    [allProspects]
  );

  const unverifiedWithPhoneCount = useMemo(
    () =>
      allProspects.filter(
        (prospect) =>
          Boolean(prospect.phone?.trim()) &&
          prospect.lineType === "unverified" &&
          !prospect.validatedAt
      ).length,
    [allProspects]
  );

  const [activeLeadDrawerId, setActiveLeadDrawerId] = useState<string | null>(
    null
  );

  const purgeNoPhoneLeads = useCallback(
    async (options?: { workspaceId?: string; listName?: string }) => {
      const live = storeRef.current;
      const houseCell = live.clientCells.find((cell) => cell.type === "house");
      const requestedWorkspace =
        options?.workspaceId || live.activeCellId;
      const targetWorkspace =
        requestedWorkspace === "house"
          ? houseCell?.id || live.activeCellId
          : requestedWorkspace;
      const allLists =
        !options?.listName ||
        options.listName === "All" ||
        options.listName === "ALL_LISTS";

      const purgedIds = new Set<string>();
      const purgedUuidIds: string[] = [];
      const nextProspects = live.allProspects.filter((prospect) => {
        const prospectWorkspace = prospect.workspaceId || "house";
        const matchesWorkspace =
          prospectWorkspace === targetWorkspace ||
          ((targetWorkspace === houseCell?.id ||
            targetWorkspace === "house" ||
            targetWorkspace === "cell-house") &&
            (prospectWorkspace === "house" ||
              prospectWorkspace === "cell-house"));
        const matchesList =
          allLists || prospect.listName === options?.listName;
        if (!matchesWorkspace || !matchesList) return true;

        const phone = String(prospect.phone || "")
          .trim()
          .toLowerCase();
        const missingPhone =
          !phone ||
          phone === "—" ||
          phone === "-" ||
          phone === "n/a" ||
          phone === "na" ||
          phone === "none" ||
          phone === "unknown";
        if (!missingPhone) return true;

        purgedIds.add(prospect.id);
        if (isUuid(prospect.id)) purgedUuidIds.push(prospect.id);
        return false;
      });

      if (purgedIds.size === 0) {
        return { removedCount: 0 };
      }

      const nextStore = { ...live, allProspects: nextProspects };
      storeRef.current = nextStore;
      setStore(nextStore);
      setActiveLeadDrawerId((current) =>
        current && purgedIds.has(current) ? null : current
      );

      try {
        const token = await getAccessToken();
        if (token && purgedUuidIds.length > 0) {
          for (let index = 0; index < purgedUuidIds.length; index += 100) {
            const chunk = purgedUuidIds.slice(index, index + 100);
            const response = await fetch("/api/prospects", {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ ids: chunk }),
            });
            if (!response.ok) {
              throw new Error(`Cloud purge failed (${response.status})`);
            }
          }
        }
      } catch {
        // The local purge remains immediate; cloud sync will retry on refresh.
      }

      return { removedCount: purgedIds.size };
    },
    []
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
  const [autoDeleteNoPhoneOnImport, setAutoDeleteNoPhoneOnImport] =
    useState(false);
  const [batchVerifyProgress, setBatchVerifyProgress] =
    useState<BatchVerifyProgress | null>(null);
  const cancelBatchVerifyRef = useRef(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const cancelBatchVerification = useCallback(() => {
    cancelBatchVerifyRef.current = true;
    setBatchVerifyProgress((prev) =>
      prev ? { ...prev, isCancelling: true } : null
    );
  }, []);

  // Sticky Fail-Safe Receipt (NEVER auto-dismisses; only closes when user clicks X)
  const [stickyVaultReceipt, setStickyVaultReceipt] =
    useState<StickyVaultReceipt | null>(null);

  const isFounderUser = useMemo(() => {
    if (!userEmail) return false;
    return FOUNDER_EMAILS.has(userEmail.trim().toLowerCase());
  }, [userEmail]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const mergeAndRenameLists = useCallback(
    (
      input: {
        sourceLists: string[];
        targetListName: string;
      }
    ) => {
      const sourceLists = input.sourceLists;
      const cleanTarget = input.targetListName.trim();
      if (!cleanTarget) {
        return { updatedCount: 0, targetListName: "" };
      }
      const sourceSet = new Set(sourceLists);
      let updatedCount = 0;
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((prospect) => {
          if (!sourceSet.has(prospect.listName)) return prospect;
          updatedCount += 1;
          return {
            ...prospect,
            listName: cleanTarget,
            channelLists: buildAutoChannelLists(cleanTarget, {
              phone: prospect.phone,
              email: prospect.email,
              smsEligible: prospect.smsEligible,
              lineType: prospect.lineType,
              socials: prospect.socials,
            }),
          };
        }),
      }));
      showToast(`Moved ${updatedCount} lead(s) into "${cleanTarget}"`);
      return { updatedCount, targetListName: cleanTarget };
    },
    [showToast]
  );

  const sweepAndTagNoWebsiteLeads = useCallback(
    (options?: { moveToPitchList?: boolean; workspaceId?: string }) => {
      const listName = NO_WEBSITE_PITCH_LIST_NAME;
      let taggedCount = 0;
      let movedCount = 0;
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects.map((prospect) => {
          if (
            options?.workspaceId &&
            prospect.workspaceId &&
            prospect.workspaceId !== options.workspaceId
          ) {
            return prospect;
          }
          if (hasRealBusinessWebsite(prospect)) return prospect;

          taggedCount += 1;
          const nextTags = Array.from(
            new Set([...(prospect.tags || []), "No Website"])
          );
          if (!options?.moveToPitchList) {
            return { ...prospect, tags: nextTags };
          }
          movedCount += 1;
          return {
            ...prospect,
            tags: nextTags,
            listName,
            channelLists: buildAutoChannelLists(listName, {
              phone: prospect.phone,
              email: prospect.email,
              smsEligible: prospect.smsEligible,
              lineType: prospect.lineType,
              socials: prospect.socials,
            }),
          };
        }),
      }));
      showToast(
        `Tagged ${taggedCount} no-website lead(s)${
          movedCount > 0 ? ` · moved ${movedCount}` : ""
        }`
      );
      return { taggedCount, movedCount, listName };
    },
    [showToast]
  );

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const pushNotification = useCallback(
    (input: Omit<AppNotification, "id" | "createdAt" | "read">) => {
      const item: AppNotification = {
        ...input,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: `Today · ${formatNowShort()}`,
        read: false,
      };
      setStore((prev) => ({
        ...prev,
        notifications: [item, ...(prev.notifications || [])].slice(0, 120),
      }));
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((n) => ({
        ...n,
        read: true,
      })),
    }));
  }, []);

  const clearNotifications = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      notifications: [],
    }));
  }, []);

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

  // 2. Authoritative Cloud Hydration from Supabase (+ /api/inbox tickets & messages)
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
      setViewerRole("owner");
      setMemberPermissions({
        allowOutbound: false,
        allowWalletTopup: false,
      });
      setIsCloudSynced(false);
      setStore(DEFAULT_WORKSPACE_STATE);
      return;
    }

    if (currentUserIdRef.current !== uid) {
      currentUserIdRef.current = uid;
      setCurrentUserId(uid);
      pendingDeletedTokensRef.current.clear();
      setStore(readScopedWorkspace(uid));
      setActiveLeadDrawerId(null);
      setSelectedListFilter("All");
      setActiveDialerIndex(0);
      setStickyVaultReceipt(null);
    }

    setIsSyncingCloud(true);
    try {
      const authHeaders = {
        Authorization: `Bearer ${token}`,
      };

      const [wsRes, prRes, callsRes, inboxRes] = await Promise.all([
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
        fetch("/api/inbox", {
          headers: authHeaders,
          cache: "no-store",
        }).catch(() => null),
      ]);

      if (currentUserIdRef.current !== uid) return;

      if (!wsRes.ok) return;
      const wsJson = await wsRes.json();
      const dbWorkspaces: Array<Record<string, unknown>> =
        wsJson.workspaces || [];
      const hydratedViewerRole =
        wsJson.viewerRole === "agency_team" ||
        wsJson.viewerRole === "client_viewer"
          ? wsJson.viewerRole
          : "owner";
      const hydratedMemberPermissions =
        wsJson.memberPermissions &&
        typeof wsJson.memberPermissions === "object"
          ? {
              allowOutbound:
                (wsJson.memberPermissions as Record<string, unknown>)
                  .allowOutbound === true,
              allowWalletTopup:
                (wsJson.memberPermissions as Record<string, unknown>)
                  .allowWalletTopup === true,
            }
          : { allowOutbound: false, allowWalletTopup: false };
      setViewerRole(hydratedViewerRole);
      setMemberPermissions(hydratedMemberPermissions);
      if (dbWorkspaces.length === 0) return;

      const mappedCells: ClientCell[] = dbWorkspaces.map((w, index) => {
        const isHouse = Boolean(w.is_house);
        const wWallet = (w.wallet as Record<string, unknown> | undefined) || {};
        const nucleusObj =
          (w.nucleus as Record<string, unknown> | undefined) || {};
        const zoeObj =
          (w.zoe_config as Record<string, unknown> | undefined) || {};
        const cellMetaObj =
          (w.cellMeta as Record<string, unknown> | undefined) ||
          (zoeObj.cellMeta as Record<string, unknown> | undefined) ||
          {};
        const cellName = String(w.name || "Living Cell");
        const industry = String(
          cellMetaObj.industry || w.industry || "General Outbound"
        );
        const mappedRetainer = Number(
          cellMetaObj.monthlyRetainerUsd ??
            nucleusObj.monthlyRetainerUsd ??
            (isHouse ? 0 : 2500)
        );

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
          monthlyRetainerUsd: mappedRetainer,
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

      let cloudTickets: SupportTicket[] | null = null;
      let cloudMessages: DirectThreadMessage[] | null = null;
      let cloudBroadcastNotifs: AppNotification[] = [];

      if (inboxRes && inboxRes.ok) {
        const inboxJson = await inboxRes.json().catch(() => null);
        if (inboxJson?.ok) {
          if (Array.isArray(inboxJson.tickets)) {
            cloudTickets = inboxJson.tickets;
          }
          if (Array.isArray(inboxJson.messages)) {
            cloudMessages =
              inboxJson.messages.length > 0
                ? inboxJson.messages
                : [WELCOME_DIRECT_MESSAGE];
          }
          if (Array.isArray(inboxJson.broadcasts)) {
            cloudBroadcastNotifs = inboxJson.broadcasts.map(
              (b: {
                id: string;
                title: string;
                body: string;
                badge?: string;
                createdAt: string;
              }) => ({
                id: b.id,
                kind: "broadcast" as const,
                title: b.title,
                body: b.body,
                badge: b.badge || "Founder Announcement",
                href: "/inbox",
                createdAt: b.createdAt,
                read: false,
              })
            );
          }
        }
      }

      setStore((prev) => {
        const keepActive =
          hydratedViewerRole !== "owner"
            ? (mappedCells.find((c) => c.type === "client")?.id ||
              mappedCells[0]?.id ||
              prev.activeCellId)
            : mappedCells.some((c) => c.id === prev.activeCellId)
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

        const nextStore: PersistedWorkspaceState = {
          ...prev,
          clientCells: mappedCells,
          activeCellId: keepActive,
          allProspects: prOk ? cloudProspects : prev.allProspects,
          allCalls: callsOk ? cloudCalls : prev.allCalls,
          supportTickets:
            cloudTickets !== null ? cloudTickets : prev.supportTickets,
          directMessages:
            cloudMessages !== null ? cloudMessages : prev.directMessages,
          notifications: (() => {
            const existingIds = new Set(
              (prev.notifications || []).map((n) => n.id)
            );
            const freshBcasts = cloudBroadcastNotifs.filter(
              (b) => !existingIds.has(b.id)
            );
            return freshBcasts.length > 0
              ? [...freshBcasts, ...(prev.notifications || [])].slice(0, 120)
              : prev.notifications;
          })(),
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
        storeRef.current = nextStore;
        return nextStore;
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
          currentUserIdRef.current = nextUid;
          setCurrentUserId(nextUid);
          pendingDeletedTokensRef.current.clear();
          setStore(readScopedWorkspace(nextUid));
          setActiveLeadDrawerId(null);
          setSelectedListFilter("All");
          setActiveDialerIndex(0);
          setStickyVaultReceipt(null);
        }
        void refreshCloudWorkspace();
      } else {
        currentUserIdRef.current = null;
        setCurrentUserId(null);
        setViewerRole("owner");
        setMemberPermissions({
          allowOutbound: false,
          allowWalletTopup: false,
        });
        pendingDeletedTokensRef.current.clear();
        purgeLegacyUnscopedStorage();
        setIsCloudSynced(false);
        setStore(DEFAULT_WORKSPACE_STATE);
        setActiveLeadDrawerId(null);
        setSelectedListFilter("All");
        setActiveDialerIndex(0);
        setStickyVaultReceipt(null);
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
    const timeoutId = window.setTimeout(() => {
      const idleWindow = window as Window & {
        requestIdleCallback?: (callback: IdleRequestCallback) => number;
      };
      const persist = () =>
        saveScopedWorkspaceSnapshot(
          getScopedStorageKey(currentUserId),
          store,
          isCloudSynced
        );
      if (typeof idleWindow.requestIdleCallback === "function") {
        idleWindow.requestIdleCallback(persist);
      } else {
        persist();
      }
    }, 1200);
    return () => window.clearTimeout(timeoutId);
  }, [hydrated, currentUserId, store, isCloudSynced]);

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

  const houseCellId = useMemo(
    () => clientCells.find((c) => c.type === "house")?.id || "house",
    [clientCells]
  );

  const prospects = useMemo(
    () =>
      allProspects.filter((p) => {
        const pWs =
          !p.workspaceId || p.workspaceId === "house"
            ? houseCellId
            : p.workspaceId;
        return pWs === activeCell.id;
      }),
    [allProspects, activeCell.id, houseCellId]
  );

  const calls = useMemo(
    () =>
      allCalls.filter((c) => {
        const cWs =
          !c.workspaceId || c.workspaceId === "house"
            ? houseCellId
            : c.workspaceId;
        return cWs === activeCell.id;
      }),
    [allCalls, activeCell.id, houseCellId]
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

  // ==========================================================================
  // LIVE PRE-VERIFICATION DUPLICATE SCANNER PREVIEW (`duplicateScanPreview`)
  // ==========================================================================
  const duplicateScanPreview = useMemo<DuplicateScanPreview>(() => {
    if (prospects.length < 2) {
      return {
        duplicateCount: 0,
        affectedGroups: 0,
        duplicateIds: [],
        unverifiedDuplicatesCount: 0,
        estimatedVerifySavingsUsd: 0,
        sampleDuplicates: [],
      };
    }

    const ordered = [...prospects].sort(
      (a, b) => scorePrimaryCandidate(b) - scorePrimaryCandidate(a)
    );

    const phoneMap = new Map<string, Prospect>();
    const emailMap = new Map<string, Prospect>();
    const webMap = new Map<string, Prospect>();
    const companyAddrMap = new Map<string, Prospect>();

    const duplicateIds: string[] = [];
    let unverifiedDups = 0;
    const groupCounts = new Map<
      string,
      { company: string; reason: string; copies: number }
    >();

    for (const candidate of ordered) {
      const phoneKey = normalizeDigits10(candidate.phone);
      const hasValidPhone = phoneKey.length === 10;
      const emailKey = (candidate.email || "").trim().toLowerCase();
      const hasValidEmail = Boolean(emailKey && emailKey.includes("@"));
      const webKey = cleanWebsiteDedupeKey(candidate.website);
      const caKey =
        !hasValidPhone && !hasValidEmail
          ? cleanCompanyAddressDedupeKey(candidate.company, candidate.address)
          : "";

      let matchedPrimary: Prospect | null = null;
      let matchReason = "";

      if (hasValidPhone && phoneMap.has(phoneKey)) {
        matchedPrimary = phoneMap.get(phoneKey)!;
        matchReason = `Same phone (${candidate.phone})`;
      } else if (hasValidEmail && emailMap.has(emailKey)) {
        matchedPrimary = emailMap.get(emailKey)!;
        matchReason = `Same email (${emailKey})`;
      } else if (webKey && webMap.has(webKey)) {
        const prim = webMap.get(webKey)!;
        const primPhone = normalizeDigits10(prim.phone);
        const twoDifferentPhones =
          hasValidPhone && primPhone.length === 10 && primPhone !== phoneKey;
        if (!twoDifferentPhones) {
          matchedPrimary = prim;
          matchReason = `Same website (${webKey})`;
        }
      } else if (caKey && companyAddrMap.has(caKey)) {
        matchedPrimary = companyAddrMap.get(caKey)!;
        matchReason = "Same business & address";
      }

      if (matchedPrimary) {
        duplicateIds.push(candidate.id);
        if (
          candidate.phone &&
          candidate.lineType === "unverified" &&
          !candidate.validatedAt
        ) {
          unverifiedDups += 1;
        }
        const existingGroup = groupCounts.get(matchedPrimary.id);
        if (existingGroup) {
          existingGroup.copies += 1;
        } else {
          groupCounts.set(matchedPrimary.id, {
            company: matchedPrimary.company || matchedPrimary.name,
            reason: matchReason,
            copies: 2,
          });
        }
      } else {
        if (hasValidPhone && !phoneMap.has(phoneKey)) {
          phoneMap.set(phoneKey, candidate);
        }
        if (hasValidEmail && !emailMap.has(emailKey)) {
          emailMap.set(emailKey, candidate);
        }
        if (webKey && !webMap.has(webKey)) {
          webMap.set(webKey, candidate);
        }
        if (caKey && !companyAddrMap.has(caKey)) {
          companyAddrMap.set(caKey, candidate);
        }
      }
    }

    return {
      duplicateCount: duplicateIds.length,
      affectedGroups: groupCounts.size,
      duplicateIds,
      unverifiedDuplicatesCount: unverifiedDups,
      estimatedVerifySavingsUsd: Number((unverifiedDups * 0.004).toFixed(3)),
      sampleDuplicates: Array.from(groupCounts.values()).slice(0, 5),
    };
  }, [prospects]);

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

  const unreadNotificationsCount = useMemo(
    () => (notifications || []).filter((n) => !n.read).length,
    [notifications]
  );

  const unreadMessagesCount = useMemo(
    () =>
      (directMessages || []).filter(
        (m) =>
          !m.read &&
          (isFounderUser
            ? m.senderRole === "client"
            : m.senderRole === "founder")
      ).length,
    [directMessages, isFounderUser]
  );

  const openTicketsCount = useMemo(
    () => (supportTickets || []).filter((t) => t.status !== "Closed").length,
    [supportTickets]
  );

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
      const liveCells = storeRef.current.clientCells;
      const found =
        cellId === "house"
          ? liveCells.find((c) => c.type === "house") || liveCells[0]
          : liveCells.find((c) => c.id === cellId);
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
    [showToast]
  );

  const updateCellNucleus = useCallback(
    (cellId: string, patch: Partial<OfferNucleus>) => {
      const liveCells = storeRef.current.clientCells;
      const targetCell =
        (cellId === "house"
          ? liveCells.find((c) => c.type === "house")
          : liveCells.find((c) => c.id === cellId)) || activeCell;
      const mergedNucleus: OfferNucleus = { ...targetCell.nucleus, ...patch };

      setStore((prev) => ({
        ...prev,
        clientCells: prev.clientCells.map((c) =>
          c.id === targetCell.id ? { ...c, nucleus: mergedNucleus } : c
        ),
      }));
      showToast(`Updated Offer Nucleus for ${targetCell.name}`);

      if (isUuid(targetCell.id)) {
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
              workspaceId: targetCell.id,
              name:
                targetCell.type === "house"
                  ? targetCell.name
                  : mergedNucleus.businessName || targetCell.name,
              industry: mergedNucleus.niche || targetCell.niche,
              nucleus: {
                ...mapUiNucleusToDbPayload(mergedNucleus, goals.repName),
                accentHex: targetCell.accentHex,
                monthlyRetainerUsd: targetCell.monthlyRetainerUsd,
              },
            }),
          });
        })();
      }
    },
    [activeCell, goals.repName, showToast]
  );

  const updateActiveNucleus = useCallback(
    (patch: Partial<OfferNucleus>) => {
      updateCellNucleus(activeCell.id, patch);
    },
    [activeCell.id, updateCellNucleus]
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
          "schedule a priority consultation slot right away",
        painPointSolved:
          "losing warm inquiries to slow manual callbacks across channels",
        proofPoint: "Top-rated local specialist with verified 5-star reviews",
        bookingLink:
          input.bookingLink?.trim() || "https://cal.com/voicel/client",
        ctaQuestion:
          "Does tomorrow morning or afternoon work better for a quick 10-minute slot?",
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
      pushNotification({
        kind: "system",
        title: `Created Client Cell: ${created.name}`,
        body: `Isolated Lead Vault, Offer Nucleus & AI Zoe webhook provisioned for ${created.name}.`,
        badge: "New Cell",
        href: "/agency",
      });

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
    [clientCells.length, goals.repName, pushNotification, showToast]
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

  const updateClientCell = useCallback(
    async (input: {
      cellId: string;
      name?: string;
      niche?: string;
      monthlyRetainerUsd?: number;
      status?: "Active" | "Onboarding" | "Paused";
      contactName?: string;
      contactEmail?: string;
      syncBusinessNameToNucleus?: boolean;
    }): Promise<ClientCell | null> => {
      const target = storeRef.current.clientCells.find(
        (cell) =>
          cell.id === input.cellId ||
          (input.cellId === "house" && cell.type === "house")
      );
      if (!target) return null;

      const cleanName = input.name?.trim() || target.name;
      const cleanNiche = input.niche?.trim() || target.niche;
      const status = input.status || target.status;
      const monthlyRetainer =
        typeof input.monthlyRetainerUsd === "number"
          ? input.monthlyRetainerUsd
          : target.monthlyRetainerUsd;
      const nucleus: OfferNucleus = {
        ...target.nucleus,
        ...(input.syncBusinessNameToNucleus
          ? { businessName: cleanName }
          : {}),
        niche: cleanNiche,
      };

      const updated: ClientCell = {
        ...target,
        name: cleanName,
        niche: cleanNiche,
        monthlyRetainerUsd: monthlyRetainer,
        status,
        nucleus,
      };

      setStore((prev) => ({
        ...prev,
        clientCells: prev.clientCells.map((cell) =>
          cell.id === target.id ? updated : cell
        ),
      }));
      showToast(`Saved changes for ${cleanName}`);

      if (isUuid(target.id)) {
        const token = await getAccessToken();
        if (token) {
          await fetch("/api/workspaces", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workspaceId: target.id,
              name: cleanName,
              industry: cleanNiche,
              status: status.toLowerCase(),
              nucleus: {
                ...mapUiNucleusToDbPayload(nucleus, goals.repName),
                accentHex: target.accentHex,
                monthlyRetainerUsd: monthlyRetainer,
              },
              cellMeta: {
                contactName: input.contactName?.trim() || "",
                contactEmail: input.contactEmail?.trim() || "",
                monthlyRetainerUsd: monthlyRetainer,
              },
            }),
          });
        }
      }

      return updated;
    },
    [goals.repName, showToast]
  );

  const deleteClientCell = useCallback(
    async (cellId: string): Promise<boolean> => {
      const target = storeRef.current.clientCells.find(
        (cell) => cell.id === cellId && cell.type !== "house"
      );
      if (!target) return false;

      setStore((prev) => {
        const remaining = prev.clientCells.filter((cell) => cell.id !== cellId);
        const house = remaining.find((cell) => cell.type === "house") || remaining[0];
        return {
          ...prev,
          clientCells: remaining,
          activeCellId:
            prev.activeCellId === cellId ? house?.id || "" : prev.activeCellId,
          allProspects: prev.allProspects.filter(
            (prospect) => prospect.workspaceId !== cellId
          ),
        };
      });
      showToast(`Deleted Client Cell "${target.name}"`);

      if (isUuid(target.id)) {
        const token = await getAccessToken();
        if (token) {
          await fetch(`/api/workspaces?workspaceId=${encodeURIComponent(target.id)}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
      return true;
    },
    [showToast]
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
      const stamp = formatNowShort();
      const createdAt = `Today · ${stamp}`;
      const existing = storeRef.current.allProspects.find(
        (p) => p.id === prospectId
      );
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
    [activeCell.id, goals.repName, showToast]
  );

  const logDirectChannelLaunch = useCallback(
    (params: {
      prospectId: string;
      kind: TouchpointKind;
      label: string;
      destination?: string;
    }) => {
      const stamp = formatNowShort();
      const createdAt = `Today · ${stamp}`;
      const target = storeRef.current.allProspects.find(
        (p) => p.id === params.prospectId
      );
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
    [goals.repName]
  );

  const addProspectAttachment = useCallback(
    (
      prospectId: string,
      file: Omit<ProspectAttachment, "id" | "uploadedAt">
    ) => {
      const stamp = formatNowShort();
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

          const stamp = formatNowShort();

          const fileTp: ProspectTouchpoint = {
            id: `tp-cf-${Date.now()}`,
            kind: "file_upload",
            title: `Uploaded "${cloudAttachment.name}" to 25 MB Cloud Vault`,
            author: goals.repName,
            createdAt: `Today · ${stamp}`,
          };
          const existing = storeRef.current.allProspects.find(
            (p) => p.id === prospectId
          );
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
    [addProspectAttachment, goals.repName, showToast]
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
      const liveAll = storeRef.current.allProspects;

      const clientRefs: string[] = [];
      for (const p of liveAll) {
        if (idSet.has(p.id)) {
          const ref = getProspectClientRef(p);
          if (ref) clientRefs.push(ref);
        }
      }

      const allDeleteTokens = Array.from(new Set([...cleanIds, ...clientRefs]));
      for (const t of allDeleteTokens) {
        pendingDeletedTokensRef.current.add(t);
      }

      const activeWsId = activeCell.id;
      const hadLeadsInActiveWs = liveAll.some(
        (p) => (p.workspaceId || "house") === activeWsId
      );
      const remainingInActiveWs = liveAll.filter(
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
          showToast(
            "Network error while deleting leads — please check connection"
          );
        }
      })();
    },
    [activeCell.id, refreshCloudWorkspace, showToast]
  );

  // ==========================================================================
  // MANUAL 1-CLICK DUPLICATE SCANNER & SMART MERGER (`scanAndCleanDuplicates`)
  // ==========================================================================
  const scanAndCleanDuplicates = useCallback(
    (options?: {
      workspaceId?: string;
      listName?: string;
    }): DuplicateCleanupResult => {
      const liveCells = storeRef.current.clientCells;
      const liveAllProspects = storeRef.current.allProspects;
      const houseCellObj =
        liveCells.find((c) => c.type === "house") || activeCell;

      const requestedWsId = options?.workspaceId || activeCell.id;
      const targetWsId =
        requestedWsId === "house" ? houseCellObj.id : requestedWsId;
      const targetCellObj =
        liveCells.find((c) => c.id === targetWsId) || activeCell;
      const listScope = options?.listName || "All";

      const wsLeads = liveAllProspects.filter((p) => {
        const pWs =
          !p.workspaceId || p.workspaceId === "house"
            ? houseCellObj.id
            : p.workspaceId;
        if (pWs !== targetWsId) return false;
        if (
          listScope !== "All" &&
          p.listName !== listScope &&
          !(p.channelLists || []).includes(listScope)
        ) {
          return false;
        }
        return true;
      });

      const ordered = [...wsLeads].sort(
        (a, b) => scorePrimaryCandidate(b) - scorePrimaryCandidate(a)
      );

      const primaries: Prospect[] = [];
      const removeIdSet = new Set<string>();
      const modifiedPrimaryIds = new Set<string>();
      const mergedGroupsSet = new Set<string>();
      let enrichedFieldsCount = 0;
      let unverifiedRemoved = 0;

      for (const candidate of ordered) {
        let matchIdx = -1;
        for (let i = 0; i < primaries.length; i++) {
          if (areProspectsDuplicates(primaries[i], candidate).isDup) {
            matchIdx = i;
            break;
          }
        }

        if (matchIdx >= 0) {
          const currentPrimary = primaries[matchIdx];
          const { merged, enrichedCount } = mergeDuplicateIntoPrimary(
            currentPrimary,
            candidate
          );
          primaries[matchIdx] = merged;
          removeIdSet.add(candidate.id);
          mergedGroupsSet.add(currentPrimary.id);
          if (enrichedCount > 0) {
            modifiedPrimaryIds.add(currentPrimary.id);
            enrichedFieldsCount += enrichedCount;
          }
          if (
            candidate.phone &&
            candidate.lineType === "unverified" &&
            !candidate.validatedAt
          ) {
            unverifiedRemoved += 1;
          }
        } else {
          primaries.push(candidate);
        }
      }

      const removedCount = removeIdSet.size;
      const savedUsd = Number((unverifiedRemoved * 0.004).toFixed(3));

      if (removedCount === 0) {
        const cleanReceipt: StickyVaultReceipt = {
          id: `rcpt-dedupe-clean-${Date.now()}`,
          kind: "dedupe",
          title: `Zero Duplicates Found in ${targetCellObj.name}`,
          subtitle: `Scanned ${wsLeads.length.toLocaleString()} lead(s) (${listScope}) — every phone, email & domain is 100% unique and safe to verify.`,
          createdAtLabel: `Today · ${formatNowShort()}`,
          workspaceName: targetCellObj.name,
          listName: listScope,
          skippedNoPhoneCount: 0,
          noWebsiteCount: 0,
          duplicatesRemovedCount: 0,
          mergedFieldsCount: 0,
          estimatedSavedUsd: 0,
        };
        setStickyVaultReceipt(cleanReceipt);
        showToast("Vault is 100% clean — 0 duplicate leads found!");
        return {
          removedCount: 0,
          mergedGroupsCount: 0,
          enrichedFieldsCount: 0,
          estimatedVerifySavingsUsd: 0,
          workspaceName: targetCellObj.name,
          listScope,
        };
      }

      const updatedPrimaryMap = new Map(primaries.map((p) => [p.id, p]));
      const removedIdsArray = Array.from(removeIdSet);

      // Update modified primaries in memory
      setStore((prev) => ({
        ...prev,
        allProspects: prev.allProspects
          .filter((p) => !removeIdSet.has(p.id))
          .map((p) => updatedPrimaryMap.get(p.id) || p),
      }));

      // Permanently delete removed duplicates in Supabase
      deleteProspects(removedIdsArray);

      // Sync enriched socials/emails on kept primary leads to Supabase
      const cloudPatches = Array.from(modifiedPrimaryIds)
        .map((id) => updatedPrimaryMap.get(id))
        .filter((p): p is Prospect => Boolean(p && isUuid(p.id)))
        .map((p) => ({
          id: p.id,
          name: p.name,
          phone: p.phone,
          email: p.email,
          website: p.website,
          address: p.address,
          notes: p.notes,
          tags: p.tags,
          socials: p.socials,
          lineType: p.lineType,
          smsEligible: p.smsEligible,
          carrier: p.carrier,
          validatedAt: p.validatedAt,
          channelLists: p.channelLists,
        }));

      if (cloudPatches.length > 0) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/prospects", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ updates: cloudPatches }),
          });
        })();
      }

      const receipt: StickyVaultReceipt = {
        id: `rcpt-dedupe-${Date.now()}`,
        kind: "dedupe",
        title: `Removed ${removedCount.toLocaleString()} Duplicate Lead${
          removedCount === 1 ? "" : "s"
        } Before Phone Verification`,
        subtitle: `Smart-merged ${enrichedFieldsCount} social/email/contact field(s) onto ${mergedGroupsSet.size} primary Lead Card(s) in ${targetCellObj.name} and saved $${savedUsd.toFixed(
          3
        )} in lookup fees.`,
        createdAtLabel: `Today · ${formatNowShort()}`,
        workspaceName: targetCellObj.name,
        listName: listScope,
        skippedNoPhoneCount: 0,
        noWebsiteCount: 0,
        duplicatesRemovedCount: removedCount,
        mergedFieldsCount: enrichedFieldsCount,
        estimatedSavedUsd: savedUsd,
      };
      setStickyVaultReceipt(receipt);

      pushNotification({
        kind: "dedupe",
        title: `Cleaned ${removedCount} Duplicate Leads (${targetCellObj.name})`,
        body: `Merged ${enrichedFieldsCount} missing contact/social fields onto primary cards & saved $${savedUsd.toFixed(
          3
        )} in PhoneValidator lookups.`,
        badge: "Dedupe Guard",
        href: "/prospects",
        workspaceId: targetWsId,
      });

      return {
        removedCount,
        mergedGroupsCount: mergedGroupsSet.size,
        enrichedFieldsCount,
        estimatedVerifySavingsUsd: savedUsd,
        workspaceName: targetCellObj.name,
        listScope,
      };
    },
    [activeCell, deleteProspects, pushNotification, showToast]
  );

  const dismissStickyVaultReceipt = useCallback(() => {
    setStickyVaultReceipt(null);
  }, []);

  const appendBatchNoteToReceiptLeads = useCallback(
    (noteText: string) => {
      const clean = noteText.trim();
      if (!clean || !stickyVaultReceipt) return;
      const targetIds = new Set(stickyVaultReceipt.importedIds || []);

      if (targetIds.size > 0) {
        const stamp = formatNowShort();
        setStore((prev) => ({
          ...prev,
          allProspects: prev.allProspects.map((p) => {
            if (!targetIds.has(p.id)) return p;
            return {
              ...p,
              notes: p.notes ? `${clean}\n${p.notes}` : clean,
              touchpoints: [
                {
                  id: `tp-bnote-${Date.now()}-${p.id.slice(-4)}`,
                  kind: "note",
                  title: "Import Batch Note Added",
                  detail: clean,
                  author: prev.goals.repName,
                  createdAt: `Today · ${stamp}`,
                },
                ...(p.touchpoints || []),
              ],
            };
          }),
        }));
      }

      setStickyVaultReceipt((prev) =>
        prev ? { ...prev, customBatchNote: clean } : null
      );
      showToast(
        targetIds.size > 0
          ? `Pinned batch note across ${targetIds.size.toLocaleString()} imported leads`
          : "Pinned note to receipt"
      );
    },
    [showToast, stickyVaultReceipt]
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

  // ==========================================================================
  // CSV IMPORTER WITH AUTO-DEDUPE GUARD + STICKY X FAIL-SAFE RECEIPT
  // ==========================================================================
  const importMappedCsv = useCallback(
    (params: StickyVaultImportOptions): ImportSummaryResult => {
      const liveCells = storeRef.current.clientCells;
      const houseCellObj =
        liveCells.find((c) => c.type === "house") || activeCell;
      const requestedWs = params.workspaceId || activeCell.id;
      const targetWsId = requestedWs === "house" ? houseCellObj.id : requestedWs;
      const targetCellObj =
        liveCells.find((c) => c.id === targetWsId) || activeCell;
      const cleanListName = params.listName.trim() || "CSV Import";
      const autoDedupe = params.autoDedupe !== false;
      const cleanBatchNote = (params.batchNote || "").trim();

      const { prospects: rawParsed, createdChannelLists } =
        parseMappedCsvToProspects({
          csvText: params.csvText,
          listName: cleanListName,
          ownerName: goals.repName,
          workspaceId: targetWsId,
          mappingOverride: params.mapping,
        });

      if (rawParsed.length === 0) {
        showToast("No valid prospect rows detected — check column mapping");
        return {
          importedCount: 0,
          totalRowsSubmitted: 0,
          duplicatesRemovedCount: 0,
          duplicatesMergedIntoExisting: 0,
          intraCsvDuplicatesCollapsed: 0,
          estimatedVerifySavedUsd: 0,
          listName: cleanListName,
          workspaceName: targetCellObj.name,
          channelCounts: {},
          createdChannelLists: [],
          importedIds: [],
        };
      }

      const stampedParsed: ProspectWithRef[] = cleanBatchNote
        ? rawParsed.map((p) => ({
            ...p,
            notes: p.notes ? `${cleanBatchNote}\n${p.notes}` : cleanBatchNote,
          }))
        : rawParsed;

      const skipNoPhone =
        params.skipNoPhone === true || params.skipNoPhoneLeads === true;
      const parsedWithoutSkippedPhones = skipNoPhone
        ? stampedParsed.filter((p) => Boolean(p.phone?.trim()))
        : stampedParsed;
      const skippedNoPhoneCount = stampedParsed.length - parsedWithoutSkippedPhones.length;
      const importParsed = parsedWithoutSkippedPhones.map((p) => {
        if (
          params.autoRouteNoWebsite &&
          !hasRealBusinessWebsite(p)
        ) {
          return {
            ...p,
            listName: NO_WEBSITE_PITCH_LIST_NAME,
          };
        }
        if (params.tagNoWebsite && !hasRealBusinessWebsite(p)) {
          return {
            ...p,
            tags: Array.from(new Set([...(p.tags || []), "No Website"])),
          };
        }
        return p;
      });
      const noWebsiteCount = importParsed.filter(
        (p) => !hasRealBusinessWebsite(p)
      ).length;

      const existingInCell = storeRef.current.allProspects.filter((p) => {
        const pWs =
          !p.workspaceId || p.workspaceId === "house"
            ? houseCellObj.id
            : p.workspaceId;
        return pWs === targetWsId;
      });
      const workingExisting = existingInCell.map((p) => ({ ...p }));
      const modifiedExistingIds = new Set<string>();

      const netNewToInsert: ProspectWithRef[] = [];
      let duplicatesMergedIntoExisting = 0;
      let intraCsvDuplicatesCollapsed = 0;
      let totalMergedFields = 0;

      if (!autoDedupe) {
        netNewToInsert.push(...importParsed);
      } else {
        for (const incoming of importParsed) {
          let existingIdx = -1;
          for (let i = 0; i < workingExisting.length; i++) {
            if (areProspectsDuplicates(workingExisting[i], incoming).isDup) {
              existingIdx = i;
              break;
            }
          }

          if (existingIdx >= 0) {
            const { merged, enrichedCount } = mergeDuplicateIntoPrimary(
              workingExisting[existingIdx],
              incoming
            );
            workingExisting[existingIdx] = merged;
            duplicatesMergedIntoExisting += 1;
            if (enrichedCount > 0) {
              modifiedExistingIds.add(merged.id);
              totalMergedFields += enrichedCount;
            }
            continue;
          }

          let batchIdx = -1;
          for (let j = 0; j < netNewToInsert.length; j++) {
            if (areProspectsDuplicates(netNewToInsert[j], incoming).isDup) {
              batchIdx = j;
              break;
            }
          }

          if (batchIdx >= 0) {
            const { merged, enrichedCount } = mergeDuplicateIntoPrimary(
              netNewToInsert[batchIdx],
              incoming
            );
            netNewToInsert[batchIdx] = {
              ...merged,
              clientRefId: netNewToInsert[batchIdx].clientRefId,
            };
            intraCsvDuplicatesCollapsed += 1;
            totalMergedFields += enrichedCount;
            continue;
          }

          netNewToInsert.push(incoming);
        }
      }

      const totalDuplicatesCaught =
        duplicatesMergedIntoExisting + intraCsvDuplicatesCollapsed;
      const estimatedSavedUsd = Number(
        (totalDuplicatesCaught * 0.004).toFixed(3)
      );

      const finalChannelCounts: Record<string, number> = {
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

      for (const p of netNewToInsert) {
        if (p.phone) finalChannelCounts.phone += 1;
        if (p.email) finalChannelCounts.email += 1;
        if (p.website) finalChannelCounts.website += 1;
        if (p.socials?.instagram) finalChannelCounts.instagram += 1;
        if (p.socials?.facebook) finalChannelCounts.facebook += 1;
        if (p.socials?.tiktok) finalChannelCounts.tiktok += 1;
        if (p.socials?.whatsapp) finalChannelCounts.whatsapp += 1;
        if (p.socials?.linkedin) finalChannelCounts.linkedin += 1;
        if (p.socials?.x) finalChannelCounts.x += 1;
        if (p.socials?.youtube) finalChannelCounts.youtube += 1;
      }

      const updatedExistingMap = new Map(
        workingExisting.map((p) => [p.id, p])
      );

      setStore((prev) => ({
        ...prev,
        allProspects: [
          ...netNewToInsert,
          ...prev.allProspects.map((p) => updatedExistingMap.get(p.id) || p),
        ],
      }));

      const importedIds = netNewToInsert.map((p) => p.id);

      const receipt: StickyVaultReceipt = {
        id: `rcpt-import-${Date.now()}`,
        kind: "import",
        title:
          netNewToInsert.length > 0
            ? `Imported ${netNewToInsert.length.toLocaleString()} Net-New Leads into "${cleanListName}"`
            : `All ${rawParsed.length.toLocaleString()} Rows Already Existed in ${targetCellObj.name} (0 Duplicates Added)`,
        subtitle:
          totalDuplicatesCaught > 0
            ? `Auto-Dedupe Guard caught & removed ${totalDuplicatesCaught.toLocaleString()} duplicate(s) (${duplicatesMergedIntoExisting} matched existing vault · ${intraCsvDuplicatesCollapsed} duplicate CSV rows), merged ${totalMergedFields} extra social/email field(s), and saved $${estimatedSavedUsd.toFixed(
                3
              )} in lookup fees.`
            : `Scanned all ${rawParsed.length.toLocaleString()} rows — 0 duplicates found. Auto-segmented into ${createdChannelLists.length} channel list(s) inside ${targetCellObj.name}.`,
        createdAtLabel: `Today · ${formatNowShort()}`,
        workspaceName: targetCellObj.name,
        listName: cleanListName,
        importedCount: netNewToInsert.length,
        totalRowsSubmitted: rawParsed.length,
        skippedNoPhoneCount,
        noWebsiteCount,
        duplicatesRemovedCount: totalDuplicatesCaught,
        mergedFieldsCount: totalMergedFields,
        estimatedSavedUsd,
        channelCounts: finalChannelCounts,
        importedIds,
        customBatchNote: cleanBatchNote || undefined,
      };
      setStickyVaultReceipt(receipt);

      pushNotification({
        kind: "import",
        title: `Imported ${netNewToInsert.length.toLocaleString()} Leads → ${cleanListName}`,
        body:
          totalDuplicatesCaught > 0
            ? `Added to ${targetCellObj.name}. Auto-removed ${totalDuplicatesCaught} duplicate(s) & saved $${estimatedSavedUsd.toFixed(
                3
              )}.`
            : `Added ${netNewToInsert.length} unique leads into ${targetCellObj.name} (0 duplicates).`,
        badge: targetCellObj.name,
        href: "/prospects",
        workspaceId: targetWsId,
      });

      showToast(
        totalDuplicatesCaught > 0
          ? `Imported ${netNewToInsert.length} unique leads · Auto-removed ${totalDuplicatesCaught} duplicate(s)!`
          : `Imported ${netNewToInsert.length} leads into "${cleanListName}"`
      );

      if (isUuid(targetWsId)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;

          if (netNewToInsert.length > 0) {
            const res = await fetch("/api/prospects", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                workspaceId: targetWsId,
                prospects: netNewToInsert.map((p) => ({
                  ...p,
                  clientRefId: p.id,
                })),
              }),
            });
            if (res.ok) {
              const data = await res.json();
              const savedList: ProspectWithRef[] = data.prospects || [];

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
                setStickyVaultReceipt((cur) => {
                  if (!cur || !cur.importedIds) return cur;
                  return {
                    ...cur,
                    importedIds: cur.importedIds.map(
                      (oldId) => refToSaved.get(oldId)?.id || oldId
                    ),
                  };
                });
              }
            }
          }

          const existingPatches = Array.from(modifiedExistingIds)
            .map((id) => updatedExistingMap.get(id))
            .filter((p): p is Prospect => Boolean(p && isUuid(p.id)))
            .map((p) => ({
              id: p.id,
              email: p.email,
              website: p.website,
              socials: p.socials,
              notes: p.notes,
              tags: p.tags,
              channelLists: p.channelLists,
            }));

          if (existingPatches.length > 0) {
            await fetch("/api/prospects", {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ updates: existingPatches }),
            });
          }
        })();
      }

      return {
        importedCount: netNewToInsert.length,
        totalRowsSubmitted: rawParsed.length,
        duplicatesRemovedCount: totalDuplicatesCaught,
        duplicatesMergedIntoExisting,
        intraCsvDuplicatesCollapsed,
        estimatedVerifySavedUsd: estimatedSavedUsd,
        listName: cleanListName,
        workspaceName: targetCellObj.name,
        channelCounts: finalChannelCounts,
        createdChannelLists,
        importedIds,
      };
    },
    [activeCell, goals.repName, pushNotification, showToast]
  );

  const importCsvText = useCallback(
    (csvText: string, listName = "CSV Import"): number => {
      const res = importMappedCsv({ csvText, listName });
      return res.importedCount;
    },
    [importMappedCsv]
  );

  // ==========================================================================
  // LIVE PHONE VERIFIER (`verifyProspectsBatch` — ZERO STALE CLOSURES)
  // ==========================================================================
  const verifyProspectsBatch = useCallback(
    async (options?: {
      ids?: string[];
      maxCount?: number;
      listName?: string;
      workspaceId?: string;
    }): Promise<BatchVerifySummary> => {
      const liveCells = storeRef.current.clientCells;
      const houseCellObj =
        liveCells.find((c) => c.type === "house") || activeCell;

      const requestedWsId = options?.workspaceId || activeCell.id;
      const targetWsId =
        requestedWsId === "house" ? houseCellObj.id : requestedWsId;
      const targetCellObj =
        liveCells.find((c) => c.id === targetWsId) || activeCell;
      const idFilter = options?.ids ? new Set(options.ids) : null;
      const listFilter = options?.listName?.trim();

      const pickCandidates = (sourceList: Prospect[]) =>
        sourceList.filter((p) => {
          const pWs =
            !p.workspaceId || p.workspaceId === "house"
              ? houseCellObj.id
              : p.workspaceId;
          if (pWs !== targetWsId) return false;
          if (!p.phone) return false;
          if (idFilter && !idFilter.has(p.id)) return false;
          if (
            listFilter &&
            listFilter !== "All" &&
            p.listName !== listFilter &&
            !(p.channelLists || []).includes(listFilter)
          ) {
            return false;
          }
          return (
            (p.lineType === "unverified" || !p.lineType) && !p.validatedAt
          );
        });

      // 1. Read live storeRef first (never stale after AI Chloe finishes scraping)
      let candidates = pickCandidates(storeRef.current.allProspects);

      // 2. Sync fresh cloud rows into the live ref before candidate selection.
      const token = await getAccessToken();
      if (token) {
        try {
          const freshRes = await fetch("/api/prospects?light=1", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          if (freshRes.ok) {
            const freshJson = await freshRes.json();
            if (Array.isArray(freshJson.prospects)) {
              const hydratedFresh: Prospect[] = freshJson.prospects.map(
                (cp: Prospect) => ({
                  ...cp,
                  openingHours:
                    Array.isArray(cp.openingHours) &&
                    cp.openingHours.length > 0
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
                    Array.isArray(cp.channelLists) &&
                    cp.channelLists.length > 0
                      ? cp.channelLists
                      : buildAutoChannelLists(cp.listName || "Default List", {
                          phone: cp.phone,
                          email: cp.email,
                          smsEligible: cp.smsEligible,
                          lineType: cp.lineType,
                          socials: cp.socials,
                        }),
                })
              );
              storeRef.current = {
                ...storeRef.current,
                allProspects: hydratedFresh,
              };
              setStore((prev) => ({
                ...prev,
                allProspects: hydratedFresh,
              }));
              candidates = pickCandidates(hydratedFresh);
            }
          }
        } catch {
          // Ignore network hiccup
        }
      }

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
      cancelBatchVerifyRef.current = false;
      setBatchVerifyProgress({
        active: true,
        running: true,
        processed: 0,
        completed: 0,
        total: batch.length,
        cacheHits: 0,
        liveLookups: 0,
        estimatedCostUsd: 0,
        workspaceId: options?.workspaceId,
        listName: options?.listName,
      });

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const res = await fetch("/api/phone-lookup", {
          method: "POST",
          headers,
          body: JSON.stringify({
            workspaceId: targetWsId,
            limit: options?.maxCount ?? 50,
            items: batch.map((p) => ({ id: p.id, phone: p.phone })),
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const errMsg =
            data?.error || `PhoneValidator error (HTTP ${res.status})`;
          showToast(errMsg);
          return {
            totalProcessed: 0,
            cacheHits: 0,
            liveLookups: 0,
            estimatedCostUsd: 0,
            mode: "live",
          };
        }

        const resultsById = new Map<
          string,
          {
            phoneLineType: string;
            smsEligible: boolean;
            phoneCarrier: string;
            phoneValidatedAt: string;
          }
        >();
        const resultsByDigits10 = new Map<
          string,
          {
            phoneLineType: string;
            smsEligible: boolean;
            phoneCarrier: string;
            phoneValidatedAt: string;
          }
        >();

        for (const item of data.results || []) {
          if (!item.phoneLineType || item.phoneLineType === "unknown") {
            continue;
          }
          if (item.id) resultsById.set(item.id, item);
          const d10 = normalizeDigits10(item.phoneE164 || item.phone);
          if (d10.length === 10) resultsByDigits10.set(d10, item);
        }

        if (resultsById.size === 0 && resultsByDigits10.size === 0) {
          showToast(
            data?.apiWarning
              ? `PhoneValidator: ${data.apiWarning}`
              : "PhoneValidator returned unknown — check API key / credits"
          );
          return {
            totalProcessed: 0,
            cacheHits: 0,
            liveLookups: 0,
            estimatedCostUsd: 0,
            mode: "live",
          };
        }

        const cloudUpdates: Array<Record<string, unknown>> = [];

        setStore((prev) => ({
          ...prev,
          allProspects: prev.allProspects.map((p) => {
            const hit =
              resultsById.get(p.id) ||
              resultsByDigits10.get(normalizeDigits10(p.phone));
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

            if (isUuid(p.id)) {
              cloudUpdates.push({
                id: p.id,
                lineType: normalizedType,
                smsEligible,
                carrier: hit.phoneCarrier || "Verified Carrier",
                validatedAt,
                status: nextStatus,
                channelLists: nextChannelLists,
              });
            }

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
          totalProcessed:
            data.summary?.totalProcessed ??
            Math.max(resultsById.size, resultsByDigits10.size),
          cacheHits: data.summary?.cacheHits ?? 0,
          liveLookups: data.summary?.liveLookups ?? 0,
          estimatedCostUsd: data.summary?.estimatedCostUsd ?? 0,
          mode: "live",
        };
        setLastBatchSummary(liveSummary);
        pushNotification({
          kind: "verify",
          title: `Verified ${liveSummary.totalProcessed} Phone Numbers (${targetCellObj.name})`,
          body: `${liveSummary.cacheHits} cached ($0.000) · ${liveSummary.liveLookups} live ($${liveSummary.estimatedCostUsd.toFixed(
            3
          )}). Segmented SMS-Ready Mobile vs. Landline.`,
          badge: "Carrier Guard",
          href: "/prospects",
          workspaceId: targetWsId,
        });
        showToast(
          `Verified ${liveSummary.totalProcessed} numbers (${liveSummary.cacheHits} cached $0 · $${liveSummary.estimatedCostUsd.toFixed(
            3
          )} live)`
        );
        return liveSummary;
      } catch (err) {
        if (token) {
          showToast(
            err instanceof Error
              ? `Verification error: ${err.message}`
              : "Network error reaching /api/phone-lookup"
          );
          return {
            totalProcessed: 0,
            cacheHits: 0,
            liveLookups: 0,
            estimatedCostUsd: 0,
            mode: "live",
          };
        }
      } finally {
        setIsVerifyingBatch(false);
        setBatchVerifyProgress((prev) =>
          prev
            ? {
                ...prev,
                active: false,
                running: false,
                completed: prev.total,
                processed: prev.total,
                isCancelling: cancelBatchVerifyRef.current,
              }
            : null
        );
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
      pushNotification({
        kind: "verify",
        title: `Segmented ${batch.length} Numbers (${targetCellObj.name})`,
        body: "Split SMS-Ready Mobiles vs. Call/Social-Only Landlines.",
        badge: "Carrier Guard",
        href: "/prospects",
        workspaceId: targetWsId,
      });
      showToast("Verified numbers & segmented Mobile vs Landline");
      return fallbackSummary;
    },
    [activeCell, pushNotification, showToast]
  );

  // ==========================================================================
  // MASTER 40K SCRAPE PLANNER & DAILY NOTES
  // ==========================================================================
  const updateScrapePlanner = useCallback(
    (patch: Partial<ScrapePlannerState>) => {
      setStore((prev) => ({
        ...prev,
        scrapePlanner: {
          ...(prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER),
          ...patch,
          updatedAtLabel: `Saved ${formatNowShort()}`,
        },
      }));
    },
    []
  );

  const toggleScrapeQueryCompleted = useCallback((queryKey: string) => {
    setStore((prev) => {
      const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
      const exists = cur.completedQueryKeys.includes(queryKey);
      const nextKeys = exists
        ? cur.completedQueryKeys.filter((k) => k !== queryKey)
        : [...cur.completedQueryKeys, queryKey];
      return {
        ...prev,
        scrapePlanner: {
          ...cur,
          completedQueryKeys: nextKeys,
          updatedAtLabel: `Updated ${formatNowShort()}`,
        },
      };
    });
  }, []);

  const scrapeLists = useMemo<CustomScrapeList[]>(() => {
    const raw = scrapePlanner?.scrapeLists;
    const founderLists = Array.isArray(raw) && raw.length > 0
      ? raw
      : DEFAULT_SCRAPE_LISTS;
    if (isFounderUser) return founderLists;
    const filtered = founderLists.filter(
      (list) =>
        ![
          "list-agency-4k",
          "list-medspa-1500",
          "list-roofing-1500",
        ].includes(list.id)
    );
    return filtered.length > 0 ? filtered : CUSTOMER_STARTER_SCRAPE_LISTS;
  }, [isFounderUser, scrapePlanner?.scrapeLists]);

  const activeScrapeList = useMemo<CustomScrapeList>(() => {
    const targetId = scrapePlanner?.activeScrapeListId;
    return (
      scrapeLists.find((l) => l.id === targetId) ||
      scrapeLists[0] ||
      CUSTOMER_STARTER_SCRAPE_LISTS[0]
    );
  }, [scrapeLists, scrapePlanner?.activeScrapeListId]);

  const setActiveScrapeListId = useCallback((listId: string) => {
    setStore((prev) => ({
      ...prev,
      scrapePlanner: {
        ...(prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER),
        activeScrapeListId: listId,
        updatedAtLabel: `Updated ${formatNowShort()}`,
      },
    }));
  }, []);

  const saveCustomScrapeList = useCallback(
    (input: {
      id?: string;
      name: string;
      queries: string[];
    }): CustomScrapeList => {
      const cleanName = input.name.trim() || "Custom Scrape List";
      const cleanQueries = Array.from(
        new Set(input.queries.map((q) => q.trim()).filter(Boolean))
      );
      const stamp = `Saved ${formatNowShort()}`;
      const listId = input.id || `slist-${Date.now()}`;

      const item: CustomScrapeList = {
        id: listId,
        name: cleanName,
        queries: cleanQueries.length > 0 ? cleanQueries : ["marketing agency"],
        updatedAtLabel: stamp,
      };

      setStore((prev) => {
        const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
        const existing =
          Array.isArray(cur.scrapeLists) && cur.scrapeLists.length > 0
            ? cur.scrapeLists
            : DEFAULT_SCRAPE_LISTS;
        const hasMatch = existing.some((l) => l.id === listId);
        const nextLists = hasMatch
          ? existing.map((l) => (l.id === listId ? item : l))
          : [...existing, item];

        return {
          ...prev,
          scrapePlanner: {
            ...cur,
            scrapeLists: nextLists,
            activeScrapeListId: listId,
            updatedAtLabel: stamp,
          },
        };
      });

      showToast(`Saved scrape list "${cleanName}" (${item.queries.length} ordered queries)`);
      return item;
    },
    [showToast]
  );

  const deleteCustomScrapeList = useCallback(
    (listId: string) => {
      setStore((prev) => {
        const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
        const existing =
          Array.isArray(cur.scrapeLists) && cur.scrapeLists.length > 0
            ? cur.scrapeLists
            : DEFAULT_SCRAPE_LISTS;
        if (existing.length <= 1) return prev;
        const nextLists = existing.filter((l) => l.id !== listId);
        const nextActive =
          cur.activeScrapeListId === listId
            ? nextLists[0]?.id || "list-city-8pack"
            : cur.activeScrapeListId;
        return {
          ...prev,
          scrapePlanner: {
            ...cur,
            scrapeLists: nextLists,
            activeScrapeListId: nextActive,
            updatedAtLabel: `Updated ${formatNowShort()}`,
          },
        };
      });
      showToast("Deleted scrape list");
    },
    [showToast]
  );

  const moveScrapeListQuery = useCallback(
    (listId: string, index: number, direction: "up" | "down") => {
      setStore((prev) => {
        const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
        const existing =
          Array.isArray(cur.scrapeLists) && cur.scrapeLists.length > 0
            ? cur.scrapeLists
            : DEFAULT_SCRAPE_LISTS;

        const nextLists = existing.map((l) => {
          if (l.id !== listId) return l;
          const arr = [...l.queries];
          const swapIdx = direction === "up" ? index - 1 : index + 1;
          if (swapIdx < 0 || swapIdx >= arr.length) return l;
          const temp = arr[index];
          arr[index] = arr[swapIdx];
          arr[swapIdx] = temp;
          return {
            ...l,
            queries: arr,
            updatedAtLabel: `Reordered ${formatNowShort()}`,
          };
        });

        return {
          ...prev,
          scrapePlanner: {
            ...cur,
            scrapeLists: nextLists,
            updatedAtLabel: `Reordered ${formatNowShort()}`,
          },
        };
      });
    },
    []
  );

  const noteVault = useMemo<RepVaultNote[]>(() => {
    const raw = scrapePlanner?.noteVault;
    return Array.isArray(raw) ? raw : [];
  }, [scrapePlanner?.noteVault]);

  const saveVaultNote = useCallback(
    (input: {
      id?: string;
      title: string;
      body: string;
      pinned?: boolean;
    }): RepVaultNote => {
      const noteId = input.id || `vnote-${Date.now()}`;
      const stamp = `Today · ${formatNowShort()}`;
      const saved: RepVaultNote = {
        id: noteId,
        title: input.title.trim() || "Untitled Sprint Note",
        body: input.body,
        pinned: Boolean(input.pinned),
        updatedAtLabel: stamp,
      };

      setStore((prev) => {
        const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
        const existing = Array.isArray(cur.noteVault) ? cur.noteVault : [];
        const hasMatch = existing.some((n) => n.id === noteId);
        const nextVault = hasMatch
          ? existing.map((n) => (n.id === noteId ? saved : n))
          : [saved, ...existing];
        return {
          ...prev,
          scrapePlanner: {
            ...cur,
            noteVault: nextVault,
            updatedAtLabel: stamp,
          },
        };
      });
      showToast(`Saved note "${saved.title}"`);
      return saved;
    },
    [showToast]
  );

  const deleteVaultNote = useCallback(
    (noteId: string) => {
      setStore((prev) => {
        const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
        const existing = Array.isArray(cur.noteVault) ? cur.noteVault : [];
        return {
          ...prev,
          scrapePlanner: {
            ...cur,
            noteVault: existing.filter((n) => n.id !== noteId),
            updatedAtLabel: `Updated ${formatNowShort()}`,
          },
        };
      });
      showToast("Removed note from vault");
    },
    [showToast]
  );

  const nucleusPlaybooks = useMemo<NucleusPlaybookItem[]>(() => {
    const raw = scrapePlanner?.playbooks;
    const available = Array.isArray(raw) && raw.length > 0
      ? raw
      : DEFAULT_NUCLEUS_PLAYBOOKS;
    if (isFounderUser) return available;
    const filtered = available.filter(
      (playbook) =>
        !["agency_4k", "medspa_1500", "roofing_1500"].includes(playbook.id) &&
        !playbook.nucleus.bookingLink.includes("voicel.xyz/founding")
    );
    return filtered.length > 0 ? filtered : CUSTOMER_STARTER_PLAYBOOKS;
  }, [isFounderUser, scrapePlanner?.playbooks]);

  const saveNucleusPlaybook = useCallback(
    (
      input: Omit<NucleusPlaybookItem, "id"> & { id?: string }
    ): NucleusPlaybookItem => {
      const pbId = input.id || `pb-${Date.now()}`;
      const item: NucleusPlaybookItem = {
        ...input,
        id: pbId,
        title: input.title.trim() || "Custom Offer Playbook",
        badge: input.badge.trim() || "Custom Playbook",
        suggestedCellName:
          input.suggestedCellName.trim() ||
          input.title.trim() ||
          "Client Cell",
        scrapeQueries:
          input.scrapeQueries.length > 0
            ? input.scrapeQueries
            : ["marketing agency"],
      };

      setStore((prev) => {
        const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
        const existing =
          Array.isArray(cur.playbooks) && cur.playbooks.length > 0
            ? cur.playbooks
            : DEFAULT_NUCLEUS_PLAYBOOKS;
        const hasMatch = existing.some((p) => p.id === pbId);
        const nextPlaybooks = hasMatch
          ? existing.map((p) => (p.id === pbId ? item : p))
          : [...existing, item];
        return {
          ...prev,
          scrapePlanner: {
            ...cur,
            playbooks: nextPlaybooks,
            updatedAtLabel: `Saved ${formatNowShort()}`,
          },
        };
      });

      showToast(`Saved playbook "${item.title}"`);
      return item;
    },
    [showToast]
  );

  const deleteNucleusPlaybook = useCallback(
    (playbookId: string) => {
      setStore((prev) => {
        const cur = prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER;
        const existing =
          Array.isArray(cur.playbooks) && cur.playbooks.length > 0
            ? cur.playbooks
            : DEFAULT_NUCLEUS_PLAYBOOKS;
        if (existing.length <= 1) return prev;
        return {
          ...prev,
          scrapePlanner: {
            ...cur,
            playbooks: existing.filter((p) => p.id !== playbookId),
            updatedAtLabel: `Updated ${formatNowShort()}`,
          },
        };
      });
      showToast("Deleted playbook");
    },
    [showToast]
  );

  const resetDefaultNucleusPlaybooks = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      scrapePlanner: {
        ...(prev.scrapePlanner || DEFAULT_SCRAPE_PLANNER),
        playbooks: isFounderUser
          ? DEFAULT_NUCLEUS_PLAYBOOKS
          : CUSTOMER_STARTER_PLAYBOOKS,
        updatedAtLabel: `Reset ${formatNowShort()}`,
      },
    }));
    showToast(
      isFounderUser
        ? "Restored default Voicel Nucleus Playbooks"
        : "Restored customer starter playbooks"
    );
  }, [isFounderUser, showToast]);

  // ==========================================================================
  // DIRECT MESSAGING, CLIENT/FOUNDER SUPPORT TICKETS & BROADCASTS (CLOUD SYNCED)
  // ==========================================================================
  const syncInboxFromCloud = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) return;
    try {
      const res = await fetch("/api/inbox", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok) return;

      setStore((prev) => {
        const cloudBcasts: AppNotification[] = Array.isArray(data.broadcasts)
          ? data.broadcasts.map(
              (b: {
                id: string;
                title: string;
                body: string;
                badge?: string;
                createdAt: string;
              }) => ({
                id: b.id,
                kind: "broadcast" as const,
                title: b.title,
                body: b.body,
                badge: b.badge || "Founder Announcement",
                href: "/inbox",
                createdAt: b.createdAt,
                read: false,
              })
            )
          : [];
        const existingNotifIds = new Set(
          (prev.notifications || []).map((n) => n.id)
        );
        const freshBcasts = cloudBcasts.filter(
          (b) => !existingNotifIds.has(b.id)
        );

        const nextTickets: SupportTicket[] = Array.isArray(data.tickets)
          ? data.tickets
          : prev.supportTickets;
        const nextMessages: DirectThreadMessage[] =
          Array.isArray(data.messages) && data.messages.length > 0
            ? data.messages
            : prev.directMessages;

        const ticketsUnchanged =
          nextTickets.length === (prev.supportTickets || []).length &&
          nextTickets[0]?.id === prev.supportTickets?.[0]?.id &&
          nextTickets[0]?.updatedAt === prev.supportTickets?.[0]?.updatedAt &&
          nextTickets[0]?.replies?.length ===
            prev.supportTickets?.[0]?.replies?.length;

        const messagesUnchanged =
          nextMessages.length === (prev.directMessages || []).length &&
          nextMessages[nextMessages.length - 1]?.id ===
            prev.directMessages?.[prev.directMessages.length - 1]?.id &&
          nextMessages.filter((m) => !m.read).length ===
            (prev.directMessages || []).filter((m) => !m.read).length;

        // Return exact `prev` reference if nothing changed -> ZERO React re-renders!
        if (ticketsUnchanged && messagesUnchanged && freshBcasts.length === 0) {
          return prev;
        }

        return {
          ...prev,
          supportTickets: nextTickets,
          directMessages: nextMessages,
          notifications:
            freshBcasts.length > 0
              ? [...freshBcasts, ...(prev.notifications || [])].slice(0, 120)
              : prev.notifications,
        };
      });
    } catch {
      // Non-fatal offline check
    }
  }, []);

  const sendDirectMessage = useCallback(
    (input: {
      body: string;
      recipientEmail?: string;
      workspaceId?: string;
      workspaceName?: string;
      senderRole?: "client" | "founder";
    }): DirectThreadMessage | null => {
      const cleanBody = input.body.trim();
      if (!cleanBody) return null;

      const role: "client" | "founder" =
        input.senderRole || (isFounderUser ? "founder" : "client");
      const tempId = `dm-${Date.now()}`;
      const recipient =
        input.recipientEmail ||
        (role === "founder" ? "all-members" : "getvoicel@gmail.com");

      const msg: DirectThreadMessage = {
        id: tempId,
        workspaceId: input.workspaceId || activeCell.id,
        workspaceName: input.workspaceName || activeCell.name,
        senderName:
          role === "founder"
            ? "Arnold · Founder (Voicel / Sivectra)"
            : goals.repName || userEmail || "Voicel Member",
        senderEmail: userEmail || "member@voicel.xyz",
        senderRole: role,
        recipientEmail: recipient,
        body: cleanBody,
        createdAt: `Today · ${formatNowShort()}`,
        read: true,
      };

      setStore((prev) => ({
        ...prev,
        directMessages: [...(prev.directMessages || []), msg],
      }));

      void (async () => {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch("/api/inbox", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "send_message",
            body: cleanBody,
            recipientEmail: recipient,
            workspaceId: msg.workspaceId,
            workspaceName: msg.workspaceName,
            senderName: msg.senderName,
          }),
        });
        if (res.ok) {
          const saved = await res.json();
          if (saved?.message?.id) {
            setStore((prev) => ({
              ...prev,
              directMessages: (prev.directMessages || []).map((m) =>
                m.id === tempId ? saved.message : m
              ),
            }));
          }
        }
      })();

      pushNotification({
        kind: "message",
        title:
          role === "founder"
            ? "Founder Message Sent"
            : "Message Sent to Founder Desk",
        body: cleanBody.slice(0, 120),
        badge: "Inbox",
        href: isFounderUser ? "/founder" : "/inbox",
        workspaceId: msg.workspaceId,
      });

      return msg;
    },
    [
      activeCell.id,
      activeCell.name,
      goals.repName,
      isFounderUser,
      pushNotification,
      userEmail,
    ]
  );

  const markAllDirectMessagesRead = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      directMessages: (prev.directMessages || []).map((m) => ({
        ...m,
        read: true,
      })),
    }));

    void (async () => {
      const token = await getAccessToken();
      if (!token) return;
      await fetch("/api/inbox", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "mark_messages_read" }),
      });
    })();
  }, []);

  const createSupportTicket = useCallback(
    (input: {
      subject: string;
      category: SupportTicketCategory;
      priority: SupportTicketPriority;
      description: string;
    }): SupportTicket => {
      const num = 1001 + (storeRef.current.supportTickets?.length || 0);
      const stamp = `Today · ${formatNowShort()}`;
      const tempId = `tkt-${Date.now()}`;
      const ticket: SupportTicket = {
        id: tempId,
        ticketNumber: `VCL-${num}`,
        workspaceId: activeCell.id,
        workspaceName: activeCell.name,
        clientName: goals.repName || userEmail || "Voicel Operator",
        clientEmail: userEmail || "member@voicel.xyz",
        subject: input.subject.trim() || "Workspace Support Request",
        category: input.category,
        priority: input.priority,
        status: "Open",
        description: input.description.trim(),
        createdAt: stamp,
        updatedAt: stamp,
        replies: [],
      };

      setStore((prev) => ({
        ...prev,
        supportTickets: [ticket, ...(prev.supportTickets || [])],
      }));

      void (async () => {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch("/api/inbox", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "create_ticket",
            workspaceId: ticket.workspaceId,
            workspaceName: ticket.workspaceName,
            clientName: ticket.clientName,
            subject: ticket.subject,
            category: ticket.category,
            priority: ticket.priority,
            description: ticket.description,
          }),
        });
        if (res.ok) {
          const saved = await res.json();
          if (saved?.ticket?.id) {
            setStore((prev) => ({
              ...prev,
              supportTickets: (prev.supportTickets || []).map((t) =>
                t.id === tempId ? saved.ticket : t
              ),
            }));
          }
        }
      })();

      pushNotification({
        kind: "ticket",
        title: `Ticket ${ticket.ticketNumber} Opened · ${ticket.priority}`,
        body: `${ticket.subject} (${activeCell.name})`,
        badge: "Ticket Open",
        href: isFounderUser ? "/founder" : "/inbox",
        workspaceId: activeCell.id,
      });
      showToast(`Opened ticket ${ticket.ticketNumber}`);
      return ticket;
    },
    [
      activeCell.id,
      activeCell.name,
      goals.repName,
      isFounderUser,
      pushNotification,
      showToast,
      userEmail,
    ]
  );

  const replyToSupportTicket = useCallback(
    (ticketId: string, body: string, authorRole?: "client" | "founder") => {
      const clean = body.trim();
      if (!clean) return;
      const role: "client" | "founder" =
        authorRole || (isFounderUser ? "founder" : "client");
      const stamp = `Today · ${formatNowShort()}`;
      const reply: SupportTicketReply = {
        id: `trep-${Date.now()}`,
        authorName:
          role === "founder"
            ? "Arnold · Founder"
            : goals.repName || userEmail || "Member",
        authorEmail: userEmail || "member@voicel.xyz",
        authorRole: role,
        body: clean,
        createdAt: stamp,
      };

      setStore((prev) => ({
        ...prev,
        supportTickets: (prev.supportTickets || []).map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status:
                  role === "founder" && t.status === "Open"
                    ? "In Progress"
                    : t.status,
                updatedAt: stamp,
                replies: [...t.replies, reply],
              }
            : t
        ),
      }));

      if (isUuid(ticketId)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/inbox", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "reply_ticket",
              ticketId,
              body: clean,
              authorName: reply.authorName,
            }),
          });
          await syncInboxFromCloud();
        })();
      }

      pushNotification({
        kind: "ticket",
        title:
          role === "founder"
            ? "Founder Replied to Support Ticket"
            : "Ticket Reply Logged",
        body: clean.slice(0, 120),
        badge: "Ticket Update",
        href: isFounderUser ? "/founder" : "/inbox",
      });
      showToast("Posted reply to ticket");
    },
    [
      goals.repName,
      isFounderUser,
      pushNotification,
      showToast,
      syncInboxFromCloud,
      userEmail,
    ]
  );

  const updateSupportTicketStatus = useCallback(
    (ticketId: string, status: SupportTicketStatus) => {
      const stamp = `Today · ${formatNowShort()}`;
      let ticketNum = "";
      setStore((prev) => ({
        ...prev,
        supportTickets: (prev.supportTickets || []).map((t) => {
          if (t.id !== ticketId) return t;
          ticketNum = t.ticketNumber;
          return {
            ...t,
            status,
            updatedAt: stamp,
            closedAt: status === "Closed" ? stamp : undefined,
          };
        }),
      }));

      if (isUuid(ticketId)) {
        void (async () => {
          const token = await getAccessToken();
          if (!token) return;
          await fetch("/api/inbox", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "update_ticket_status",
              ticketId,
              status,
            }),
          });
        })();
      }

      pushNotification({
        kind: "ticket",
        title: `Ticket ${ticketNum || ""} Marked ${status}`,
        body:
          status === "Closed"
            ? "Ticket resolved & closed by Founder Desk."
            : `Ticket status updated to ${status}.`,
        badge: status,
        href: isFounderUser ? "/founder" : "/inbox",
      });
      showToast(`Ticket marked ${status}`);
    },
    [isFounderUser, pushNotification, showToast]
  );

  const sendFounderBroadcast = useCallback(
    (input: { title: string; body: string; badge?: string }) => {
      pushNotification({
        kind: "broadcast",
        title: input.title.trim() || "Founder Broadcast",
        body: input.body.trim(),
        badge: input.badge || "Founder Announcement",
        href: "/inbox",
      });

      void (async () => {
        const token = await getAccessToken();
        if (!token) return;
        await fetch("/api/inbox", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "founder_broadcast",
            title: input.title.trim() || "Founder Broadcast",
            body: input.body.trim(),
            badge: input.badge || "Founder Announcement",
          }),
        });
      })();

      showToast("Broadcast pushed to all accounts");
    },
    [pushNotification, showToast]
  );

  // ==========================================================================
  // AI CHLOE AUTONOMOUS PIPELINE MISSIONS & SCHEDULER
  // ==========================================================================
  const scheduleChloeMission = useCallback(
    (
      input: Omit<ChloeScheduledMission, "id" | "createdAt" | "status" | "logs">
    ): ChloeScheduledMission => {
      const created: ChloeScheduledMission = {
        ...input,
        id: `chloe-${Date.now()}`,
        createdAt: `Today · ${formatNowShort()}`,
        status: "scheduled",
        logs: [
          `Scheduled for ${new Date(input.scheduledForIso).toLocaleString()} → Target Cell: ${input.targetWorkspaceName}`,
        ],
      };

      setStore((prev) => ({
        ...prev,
        chloeMissions: [created, ...(prev.chloeMissions || [])],
      }));

      pushNotification({
        kind: "chloe",
        title: `AI Chloe Scheduled: ${created.title}`,
        body: `Target: ${created.targetWorkspaceName} · Deploys ${new Date(
          created.scheduledForIso
        ).toLocaleString()}`,
        badge: "AI Chloe",
        workspaceId: created.targetWorkspaceId,
      });

      showToast(`AI Chloe scheduled "${created.title}"`);
      return created;
    },
    [pushNotification, showToast]
  );

  const updateChloeMission = useCallback(
    (id: string, patch: Partial<ChloeScheduledMission>) => {
      setStore((prev) => ({
        ...prev,
        chloeMissions: (prev.chloeMissions || []).map((m) =>
          m.id === id ? { ...m, ...patch } : m
        ),
      }));
    },
    []
  );

  const deleteChloeMission = useCallback(
    (id: string) => {
      setStore((prev) => ({
        ...prev,
        chloeMissions: (prev.chloeMissions || []).filter((m) => m.id !== id),
      }));
      showToast("Removed scheduled AI Chloe mission");
    },
    [showToast]
  );

  const executeChloeMissionNow = useCallback(
    async (missionId: string): Promise<void> => {
      const currentMissions = storeRef.current.chloeMissions || [];
      const mission = currentMissions.find((m) => m.id === missionId);
      if (!mission || mission.status === "running") return;

      const logs: string[] = [
        ...mission.logs,
        `[${formatNowShort()}] Deploying autonomous pipeline in ${mission.targetWorkspaceName}...`,
      ];

      updateChloeMission(missionId, { status: "running", logs });

      try {
        // Step 1: Update Offer Nucleus if configured
        if (
          mission.nucleusPatch &&
          Object.keys(mission.nucleusPatch).length > 0
        ) {
          updateCellNucleus(mission.targetWorkspaceId, mission.nucleusPatch);
          logs.push(
            `[${formatNowShort()}] ✓ Synced Offer Nucleus DNA for ${mission.targetWorkspaceName}.`
          );
        }

        // Step 2 & 3: Sync Scrape Queries + Dispatch Chrome Extension Auto-Scrape Bridge
        if (mission.scrapeConfig) {
          const existingQueries =
            storeRef.current.scrapePlanner?.customQueries || [];
          updateScrapePlanner({
            activeCity: mission.scrapeConfig.city,
            customQueries: Array.from(
              new Set([...existingQueries, ...mission.scrapeConfig.queries])
            ),
          });
          logs.push(
            `[${formatNowShort()}] ✓ Loaded ${mission.scrapeConfig.queries.length} scrape queries for ${mission.scrapeConfig.city}.`
          );

          if (
            mission.scrapeConfig.pushViaExtension &&
            typeof window !== "undefined"
          ) {
            window.postMessage(
              {
                source: "voicel-chloe-auto-scrape",
                missionId: mission.id,
                workspaceId: mission.targetWorkspaceId,
                targetWorkspaceId: mission.targetWorkspaceId,
                targetWorkspaceName: mission.targetWorkspaceName,
                city: mission.scrapeConfig.city,
                queries: mission.scrapeConfig.queries,
                targetMax: mission.scrapeConfig.maxLeadsPerQuery || 200,
                maxLeadsPerQuery: mission.scrapeConfig.maxLeadsPerQuery || 200,
                autoDedupe: mission.runDedupe,
                runDedupeAfter: mission.runDedupe,
                autoVerify: mission.verifyPhoneCap > 0,
                verifyLimit: mission.verifyPhoneCap,
                verifyPhoneCap: mission.verifyPhoneCap,
              },
              "*"
            );
            logs.push(
              `[${formatNowShort()}] ✓ Dispatched hands-free scrape command to Voicel Chrome Extractor.`
            );
          }
        }

        // Only run Dedupe & Verify immediately if NO extension scrape is running first
        let dedupeRemoved = 0;
        let verifiedTotal = 0;

        if (!mission.scrapeConfig?.pushViaExtension) {
          if (mission.runDedupe) {
            const dRes = scanAndCleanDuplicates({
              workspaceId: mission.targetWorkspaceId,
              listName: mission.targetListName || "All",
            });
            dedupeRemoved = dRes.removedCount;
            logs.push(
              `[${formatNowShort()}] ✓ Duplicate Scrub finished (${dRes.removedCount} removed · ${dRes.enrichedFieldsCount} fields merged).`
            );
          }

          if (mission.verifyPhoneCap > 0) {
            const vRes = await verifyProspectsBatch({
              workspaceId: mission.targetWorkspaceId,
              listName: mission.targetListName,
              maxCount: mission.verifyPhoneCap,
            });
            verifiedTotal = vRes.totalProcessed;
            logs.push(
              `[${formatNowShort()}] ✓ Carrier Verified ${vRes.totalProcessed} numbers (${vRes.cacheHits} cached $0 · $${vRes.estimatedCostUsd.toFixed(
                3
              )} live).`
            );
          }
        }

        const nextIso = mission.repeatDaily
          ? new Date(
              new Date(mission.scheduledForIso).getTime() + 24 * 60 * 60 * 1000
            ).toISOString()
          : mission.scheduledForIso;

        updateChloeMission(missionId, {
          status: mission.repeatDaily ? "scheduled" : "completed",
          scheduledForIso: nextIso,
          executedAt: `Today · ${formatNowShort()}`,
          logs,
        });

        if (!mission.scrapeConfig?.pushViaExtension) {
          setStickyVaultReceipt({
            id: `rcpt-chloe-${Date.now()}`,
            kind: "chloe",
            title: `AI Chloe Completed: ${mission.title}`,
            subtitle: `Cell: ${mission.targetWorkspaceName} · Removed ${dedupeRemoved} duplicate(s) · Verified ${verifiedTotal} SMS/Mobile number(s).`,
            createdAtLabel: `Today · ${formatNowShort()}`,
            workspaceName: mission.targetWorkspaceName,
            listName: mission.targetListName,
            skippedNoPhoneCount: 0,
            noWebsiteCount: 0,
            duplicatesRemovedCount: dedupeRemoved,
          });

          pushNotification({
            kind: "chloe",
            title: `AI Chloe Deployed: ${mission.title}`,
            body: `Completed in ${mission.targetWorkspaceName} (${dedupeRemoved} duplicates scrubbed · ${verifiedTotal} phones verified for SMS).`,
            badge: "AI Chloe ✓",
            href: "/prospects",
            workspaceId: mission.targetWorkspaceId,
          });
        }
      } catch (err) {
        logs.push(
          `[${formatNowShort()}] Error: ${
            err instanceof Error ? err.message : "Pipeline step failed"
          }`
        );
        updateChloeMission(missionId, { status: "failed", logs });
      }
    },
    [
      pushNotification,
      scanAndCleanDuplicates,
      updateCellNucleus,
      updateChloeMission,
      updateScrapePlanner,
      verifyProspectsBatch,
    ]
  );

  // Background ticker: polls Cloud Inbox (Messages + Tickets) every 12s, triggers scheduled Chloe missions,
  // and handles Chrome Extractor push events
  useEffect(() => {
    if (!hydrated) return;

    const interval = window.setInterval(() => {
      void syncInboxFromCloud();

      const now = Date.now();
      const currentMissions = storeRef.current.chloeMissions || [];
      const due = currentMissions.find(
        (m) =>
          m.status === "scheduled" &&
          new Date(m.scheduledForIso).getTime() <= now
      );
      if (due) {
        void executeChloeMissionNow(due.id);
      }
    }, 12000);

    const handleExtensionBridge = (event: MessageEvent) => {
      if (event.source !== window || !event.data) return;
      const payload = event.data as {
        source?: string;
        csvText?: string;
        listName?: string;
        workspaceId?: string;
        verifyPhoneCap?: number;
        importedIds?: string[];
      };

      if (payload.source === "voicel-extension-leads-imported") {
        void refreshCloudWorkspace();
        return;
      }

      if (
        payload.source === "voicel-extension-csv-push" &&
        payload.csvText
      ) {
        void refreshCloudWorkspace();
        const importedIds = Array.isArray(payload.importedIds)
          ? payload.importedIds.filter((id): id is string => typeof id === "string")
          : [];
        if (
          payload.verifyPhoneCap &&
          payload.verifyPhoneCap > 0 &&
          importedIds.length > 0
        ) {
          void verifyProspectsBatch({
            ids: importedIds,
            maxCount: payload.verifyPhoneCap,
            workspaceId: payload.workspaceId || activeCell.id,
          });
        }
      }
    };

    window.addEventListener("message", handleExtensionBridge);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("message", handleExtensionBridge);
    };
  }, [
    activeCell.id,
    executeChloeMissionNow,
    hydrated,
    importMappedCsv,
    refreshCloudWorkspace,
    syncInboxFromCloud,
    verifyProspectsBatch,
  ]);

  // ==========================================================================
  // TELEPHONY, POOL ROTATION, PERSONAL PHONE ($0) & UPGRADED BLITZ COOKER
  // ==========================================================================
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

      const stamp = formatNowShort();

      const targetProspect = input.prospectId
        ? storeRef.current.allProspects.find((p) => p.id === input.prospectId)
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

  // Upgraded Instant 0ms Smart Cooker (matches Block 1 /api/blitz/cook rules)
  const cookBlitzMessage = useCallback(
    (params: {
      prospect: Prospect | null;
      channel: BlitzChannel;
      stage: BlitzStage;
      angle: BlitzAngle;
      variationSeed?: number;
    }): CookedMessageResult => {
      const { prospect, channel, stage, angle, variationSeed = 0 } = params;
      const id = resolveProspectIdentityForCook(prospect);
      const rep = cleanRepNames(goals.repName);
      const nuc = activeNucleus;
      const brand = cleanSenderBrand(nuc.businessName);

      const weOffer = formatWeOfferClause(nuc.coreOffer);
      const pain =
        normalizePhraseCasing(nuc.painPointSolved) ||
        "losing warm leads to slow follow-up";
      const proof =
        String(nuc.proofPoint || "3.4x more booked appointments")
          .trim()
          .replace(/[.]+$/g, "");
      const booking = String(
        nuc.bookingLink || "https://voicel.xyz/founding"
      ).trim();

      const rawCta = String(nuc.ctaQuestion || "").trim();
      const hasCustomCta =
        Boolean(rawCta) &&
        rawCta.toLowerCase() !== DEFAULT_BOILERPLATE_CTA;
      const shortCta = hasCustomCta
        ? rawCta
        : "Want me to trigger a 12-sec live AI test call to your cell?";
      const emailCta = hasCustomCta
        ? rawCta
        : "Open to a quick 10-minute live demo this week?";

      const localTag = id.city ? ` here in ${id.city}` : "";
      const greetWord = ["Hey", "Hi"][variationSeed % 2];
      const salutation = id.hasHumanName
        ? `${greetWord} ${id.firstName}`
        : `${greetWord} ${id.shortCompany} team`;

      let body = "";
      let subject: string | undefined;

      if (channel === "email") {
        subject =
          stage === "opener"
            ? angle === "social_proof"
              ? `idea for ${id.shortCompany}`
              : `quick question for ${id.shortCompany}`
            : stage === "followup"
              ? `re: ${id.shortCompany}`
              : `closing the loop for ${id.shortCompany}`;

        if (stage === "opener") {
          const leadLine = id.hasHumanName
            ? `${rep.first} here with ${brand}${localTag} — came across ${id.shortCompany} and had a quick question.`
            : `${rep.first} here with ${brand}${localTag} — came across your work and had a quick question.`;
          const coreLine =
            angle === "social_proof"
              ? `We recently hit ${proof} by fixing ${pain} — specifically, ${weOffer}.`
              : `Most teams we talk to are tired of ${pain}. To fix that, ${weOffer} (${proof}).`;

          body = `${salutation},\n\n${leadLine}\n\n${coreLine}\n\n${emailCta}\n\n— ${rep.full}`;
        } else if (stage === "followup") {
          body = `${salutation},\n\nQuick bump in case stopping ${pain} is on your radar heading into next month.\n\nHappy to show you how ${weOffer} in a quick 10-minute walkthrough.\n\n${emailCta}\n\n— ${rep.first}`;
        } else {
          body = `${salutation},\n\nLast note from me so I don't crowd your inbox — if ${proof} would move the needle for ${id.shortCompany}, grab an easy slot or check out the details anytime here:\n${booking}\n\n— ${rep.first}`;
        }
      } else if (channel === "sms") {
        if (stage === "opener") {
          const intro = id.hasHumanName
            ? `${greetWord} ${id.firstName}, ${rep.first} here${localTag}. Saw ${id.shortCompany}`
            : `${greetWord} ${id.shortCompany} team — ${rep.first} here${localTag}`;
          if (angle === "pain_value") {
            body = `${intro} — still dealing with ${pain}? ${
              weOffer.charAt(0).toUpperCase() + weOffer.slice(1)
            }. ${shortCta}`;
          } else if (angle === "social_proof") {
            body = `${intro} — we're seeing ${proof} when ${weOffer}. ${shortCta}`;
          } else {
            body = `${intro}. Quick q: how are you guys stopping ${pain} right now? ${shortCta}`;
          }
        } else if (stage === "followup") {
          body = `${salutation} — ${rep.first} circling back real quick. Still open to a 2-min peek at how ${weOffer}?`;
        } else {
          body = `${salutation}, last ping from me — if fixing ${pain} is a priority, peek or grab a slot here: ${booking}`;
        }
      } else if (channel === "whatsapp") {
        if (stage === "opener") {
          const intro = id.hasHumanName
            ? `${greetWord} ${id.firstName} — ${rep.first} with ${brand}${localTag}. Saw ${id.shortCompany}`
            : `${greetWord} ${id.shortCompany} team — ${rep.first} with ${brand}${localTag}`;
          body = `${intro} and had a quick question: how are you handling ${pain} right now? ${
            weOffer.charAt(0).toUpperCase() + weOffer.slice(1)
          } (${proof}). ${shortCta}`;
        } else if (stage === "followup") {
          body = `${salutation} — bumping this real quick in case ${pain} is still on your radar. ${shortCta}`;
        } else {
          body = `${salutation} — closing the loop from ${brand}! Grab a quick 10-min slot here whenever convenient: ${booking}`;
        }
      } else {
        const platformName =
          channel === "instagram"
            ? "IG"
            : channel === "tiktok"
              ? "TikTok"
              : "FB";
        if (stage === "opener") {
          const dmIntro = id.hasHumanName
            ? `${greetWord} ${id.firstName}! Saw ${id.shortCompany} on ${platformName}${localTag}`
            : `${greetWord}! Came across ${id.shortCompany} on ${platformName}${localTag}`;
          if (angle === "social_proof") {
            body = `${dmIntro} — we're seeing ${proof} when ${weOffer}. ${shortCta}`;
          } else if (angle === "direct_ask") {
            body = `${dmIntro} — ${weOffer} so you stop ${pain}. ${shortCta}`;
          } else {
            body = `${dmIntro} — quick q: how are you guys preventing ${pain} right now? ${shortCta}`;
          }
        } else if (stage === "followup") {
          body = `${salutation} — circling back real quick! Still happy to show how ${weOffer} (${proof}) if you're open to a peek.`;
        } else {
          body = `${salutation} — didn't want to crowd your ${platformName} DMs. If stopping ${pain} is on your list, check this out anytime: ${booking}`;
        }
      }

      const digits = (prospect?.phone || "").replace(/\D/g, "");
      const igHandle = (prospect?.socials?.instagram || "")
        .replace(/^@+/, "")
        .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
        .replace(/^@+/, "")
        .split(/[/?#]/)[0];
      const ttHandle = (prospect?.socials?.tiktok || "")
        .replace(/^@+/, "")
        .replace(/^https?:\/\/(www\.)?tiktok\.com\//i, "")
        .replace(/^@+/, "")
        .split(/[/?#]/)[0];
      const fbHandle = (prospect?.socials?.facebook || "")
        .replace(/^https?:\/\/(www\.)?(facebook\.com|fb\.com|m\.me)\//i, "")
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
        const rawFb = (prospect?.socials?.facebook || "").trim();
        launchUrl =
          fbHandle && !/^profile\.php$/i.test(fbHandle)
            ? `https://m.me/${fbHandle}`
            : rawFb.startsWith("http")
              ? rawFb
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
                  item.platformHint ||
                    data.platformHint ||
                    "Gemini 3.8 Flash · Batch Pre-Cooked"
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

      const target = storeRef.current.allProspects.find(
        (p) => p.id === params.prospectId
      );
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
      const cleanBrand = cleanSenderBrand(activeNucleus.businessName);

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
            text: `Hi ${firstName}! This is Zoe at ${cleanBrand} — you just submitted our ${source} a few seconds ago. Catch you at an okay moment?`,
          },
          {
            speaker: "Lead",
            text: "Yeah! Didn't expect a call that fast, I was literally still on the page.",
          },
          {
            speaker: "Zoe AI",
            text: "We like taking care of people right away! Does tomorrow afternoon around 3:00 PM work to lock in your slot?",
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

      pushNotification({
        kind: "zoe",
        title: `AI Zoe Booked ${name} in 10s!`,
        body: `Source: ${source} · Slot: Tomorrow · 3:00 PM (${activeCell.name})`,
        badge: "<15s Booked",
        href: "/zoe",
        workspaceId: activeCell.id,
      });

      showToast(
        `AI Zoe caught ${name} in 10s & booked calendar ($${costUsd.toFixed(2)} wallet usage)`
      );
      return created;
    },
    [
      activeCell.id,
      activeCell.name,
      activeNucleus,
      pushNotification,
      wallet.zoeRatePerMinUsd,
      showToast,
    ]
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
        isFounder: isFounderUser,
        isFounderUser,
        viewerRole,
        memberPermissions,
        refreshCloudWorkspace,
        clientCells,
        activeCellId: activeCell.id,
        activeCell,
        activeNucleus,
        switchCell,
        updateActiveNucleus,
        updateCellNucleus,
        createClientCell,
        cloneClientCell,
        updateClientCell,
        deleteClientCell,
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
        duplicateScanPreview,
        scanAndCleanDuplicates,
        stickyVaultReceipt,
        dismissStickyVaultReceipt,
        appendBatchNoteToReceiptLeads,
        scrapePlanner,
        updateScrapePlanner,
        toggleScrapeQueryCompleted,
        noWebsiteCount,
        unverifiedWithPhoneCount,
        autoDeleteNoPhoneOnImport,
        setAutoDeleteNoPhoneOnImport,
        purgeNoPhoneLeads,
        mergeAndRenameLists,
        sweepAndTagNoWebsiteLeads,
        batchVerifyProgress,
        cancelBatchVerification,
        scrapeLists,
        activeScrapeList,
        setActiveScrapeListId,
        saveCustomScrapeList,
        deleteCustomScrapeList,
        moveScrapeListQuery,
        noteVault,
        saveVaultNote,
        deleteVaultNote,
        nucleusPlaybooks,
        saveNucleusPlaybook,
        deleteNucleusPlaybook,
        resetDefaultNucleusPlaybooks,
        notifications,
        unreadNotificationsCount,
        pushNotification,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        directMessages,
        unreadMessagesCount,
        sendDirectMessage,
        markAllDirectMessagesRead,
        supportTickets,
        openTicketsCount,
        createSupportTicket,
        replyToSupportTicket,
        updateSupportTicketStatus,
        sendFounderBroadcast,
        chloeMissions,
        scheduleChloeMission,
        updateChloeMission,
        deleteChloeMission,
        executeChloeMissionNow,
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