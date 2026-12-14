export type LineType =
  | "unverified"
  | "mobile"
  | "landline"
  | "voip"
  | "toll_free"
  | "invalid";

export type ProspectStatus =
  | "New"
  | "Contacted"
  | "Connected"
  | "Call back"
  | "Bad number"
  | "Do not call";

export type OutreachAngle = "direct" | "curiosity" | "value" | "referral";

export interface Prospect {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  rating: string;
  reviewCount: number;
  openingHours: string[];
  status: ProspectStatus;
  campaign: string;
  listName: string;
  nextStep: string;
  owner: string;
  lastCallAt: string;
  lastCallOutcome: string;
  dials: number;
  notes: string;
  tags: string[];
  lineType: LineType;
  smsEligible: boolean;
  carrier: string;
  validatedAt?: string;
}

export type CallCategory =
  | "Answered"
  | "Voicemail"
  | "AI Screener"
  | "No answer";

export type CallOutcome =
  | "Meeting booked"
  | "Interested"
  | "Customer"
  | "Call back"
  | "Left message"
  | "Not interested"
  | "Wrong person"
  | "No answer"
  | "AI Screener"
  | "Do not call";

export interface CallRecord {
  id: string;
  prospectId: string | null;
  prospectName: string;
  company: string;
  phone: string;
  fromNumber: string;
  rep: string;
  campaign: string;
  category: CallCategory;
  outcome: CallOutcome;
  durationSec: number;
  hasRecording: boolean;
  recordingUrl?: string;
  notes: string;
  createdAt: string;
}

export interface TwilioPoolNumber {
  id: string;
  phone: string;
  e164: string;
  areaCode: string;
  status: "Healthy" | "Resting" | "Spam Risk";
  connectRate7d: number;
  connects7d: number;
  dials7d: number;
  dialsToday: number;
  dailyCap: number;
  rep: string;
  inPool: boolean;
  group: string;
  cycleMonthly: boolean;
}

export interface SmsDevice {
  id: string;
  label: string;
  phoneHint: string;
  sentToday: number;
  dailyCap: number;
  active: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  channel: "voice" | "sms" | "multi";
  callerGroup: string;
  voicemailDrop: boolean;
  aiScreenerBypass: boolean;
  leadsCount: number;
  dialsCount: number;
  connectsCount: number;
  createdAt: string;
}

export interface WorkspaceGoals {
  repName: string;
  companyName: string;
  dailyMeetingsGoal: number;
  dailyDialHoursGoal: number;
  dailyDialsGoal: number;
  dailySmsGoal: number;
  defaultScript: string;
  smsTemplates: Record<OutreachAngle, string>;
}

export const INITIAL_GOALS: WorkspaceGoals = {
  repName: "arnold lemuz",
  companyName: "Voicel",
  dailyMeetingsGoal: 4,
  dailyDialHoursGoal: 8,
  dailyDialsGoal: 160,
  dailySmsGoal: 80,
  defaultScript:
    "Hey {{name}}, this is {{rep}} with {{company}} — reaching out quickly about {{business}}. Do you have 30 seconds to see if we can help you stack more qualified inbound calls this month?",
  smsTemplates: {
    direct:
      "Hey {{name}}, {{rep}} here from {{company}}. Quick question — is {{business}} taking on new client jobs this month?",
    curiosity:
      "Hi {{name}} — saw {{business}} online ({{rating}}★). Are you still handling new inquiries directly or are you booked out right now?",
    value:
      "Hey {{name}}, we built an instant callback & outbound engine for local teams like {{business}} so missed leads get called in under 60s. Open to a quick 2-min demo?",
    referral:
      "Hi {{name}}, reaching out to connect with the owner at {{business}} — we have overflow local leads in your area and wanted to see if you take partner referrals?",
  },
};

export const INITIAL_POOL_NUMBERS: TwilioPoolNumber[] = [
  {
    id: "num-1",
    phone: "(702) 800-5963",
    e164: "+17028005963",
    areaCode: "702",
    status: "Healthy",
    connectRate7d: 0,
    connects7d: 0,
    dials7d: 2,
    dialsToday: 0,
    dailyCap: 100,
    rep: "arnold lemuz",
    inPool: true,
    group: "Southwest Local",
    cycleMonthly: false,
  },
  {
    id: "num-2",
    phone: "(713) 903-3599",
    e164: "+17139033599",
    areaCode: "713",
    status: "Healthy",
    connectRate7d: 0,
    connects7d: 0,
    dials7d: 1,
    dialsToday: 0,
    dailyCap: 100,
    rep: "No rep (shared)",
    inPool: true,
    group: "Texas Metro",
    cycleMonthly: false,
  },
  {
    id: "num-3",
    phone: "(469) 259-2809",
    e164: "+14692592809",
    areaCode: "469",
    status: "Healthy",
    connectRate7d: 0,
    connects7d: 0,
    dials7d: 0,
    dialsToday: 0,
    dailyCap: 100,
    rep: "No rep (shared)",
    inPool: true,
    group: "Texas Metro",
    cycleMonthly: false,
  },
  {
    id: "num-4",
    phone: "(210) 944-1820",
    e164: "+12109441820",
    areaCode: "210",
    status: "Healthy",
    connectRate7d: 0,
    connects7d: 0,
    dials7d: 0,
    dialsToday: 0,
    dailyCap: 100,
    rep: "arnold lemuz",
    inPool: true,
    group: "Texas Metro",
    cycleMonthly: true,
  },
];

export const INITIAL_SMS_DEVICES: SmsDevice[] = [
  {
    id: "sim-1",
    label: "Phone 1 · Primary SIM",
    phoneHint: "SIM #1",
    sentToday: 0,
    dailyCap: 20,
    active: true,
  },
  {
    id: "sim-2",
    label: "Phone 2 · Outreach SIM",
    phoneHint: "SIM #2",
    sentToday: 0,
    dailyCap: 20,
    active: true,
  },
  {
    id: "sim-3",
    label: "Phone 3 · Local SIM",
    phoneHint: "SIM #3",
    sentToday: 0,
    dailyCap: 20,
    active: true,
  },
  {
    id: "sim-4",
    label: "Phone 4 · Backup SIM",
    phoneHint: "SIM #4",
    sentToday: 0,
    dailyCap: 20,
    active: true,
  },
];

export const INITIAL_PROSPECTS: Prospect[] = [
  {
    id: "lead-1",
    name: "Marcus Vance",
    company: "Vegas Desert Home Buyers",
    phone: "(702) 861-2056",
    email: "marcus@vegasdeserthomes.com",
    website: "vegasdeserthomes.com",
    address: "4100 W Flamingo Rd, Las Vegas, NV 89103",
    rating: "4.9",
    reviewCount: 64,
    openingHours: [
      "Mon–Fri: 8:00 AM – 6:00 PM",
      "Sat: 9:00 AM – 2:00 PM",
      "Sun: Closed",
    ],
    status: "Contacted",
    campaign: "Not added",
    listName: "Main List",
    nextStep: "Follow-up call",
    owner: "arnold lemuz",
    lastCallAt: "Dec 12",
    lastCallOutcome: "No one there",
    dials: 2,
    notes: "Active cash home buyer in Clark County.",
    tags: ["real-estate", "nv"],
    lineType: "unverified",
    smsEligible: false,
    carrier: "",
  },
  {
    id: "lead-2",
    name: "Elena Rostova",
    company: "Silver State Roofing & Solar",
    phone: "(725) 278-1138",
    email: "elena@silverstateroofing.com",
    website: "silverstateroofing.com",
    address: "8925 W Russell Rd, Las Vegas, NV 89148",
    rating: "4.8",
    reviewCount: 118,
    openingHours: [
      "Mon–Fri: 7:30 AM – 5:30 PM",
      "Sat: 8:00 AM – 1:00 PM",
      "Sun: Closed",
    ],
    status: "New",
    campaign: "Not added",
    listName: "Main List",
    nextStep: "-",
    owner: "Unassigned",
    lastCallAt: "Dec 12",
    lastCallOutcome: "Ended early",
    dials: 2,
    notes: "High ticket residential roofing.",
    tags: ["roofing", "nv"],
    lineType: "unverified",
    smsEligible: false,
    carrier: "",
  },
  {
    id: "lead-3",
    name: "Joshua Miller",
    company: "We Buy Houses Houston LLC",
    phone: "(713) 471-5408",
    email: "joshua@webuyhouseshouston.com",
    website: "webuyhouseshouston.com",
    address: "2800 Post Oak Blvd, Houston, TX 77056",
    rating: "4.7",
    reviewCount: 42,
    openingHours: [
      "Mon–Fri: 8:30 AM – 6:00 PM",
      "Sat–Sun: By appointment",
    ],
    status: "New",
    campaign: "Not added",
    listName: "Texas Investors",
    nextStep: "Initial outreach",
    owner: "arnold lemuz",
    lastCallAt: "-",
    lastCallOutcome: "No dials yet",
    dials: 0,
    notes: "Acquisitions team running PPC.",
    tags: ["investors", "tx"],
    lineType: "mobile",
    smsEligible: true,
    carrier: "T-Mobile USA",
    validatedAt: "2026-12-12T18:00:00.000Z",
  },
];