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

export type BlitzChannel =
  | "sms"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "email";

export type BlitzStage = "opener" | "followup" | "closer";

export type BlitzAngle =
  | "curiosity"
  | "pain_value"
  | "social_proof"
  | "direct_ask";

export interface ProspectSocials {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  whatsapp?: string;
}

export interface ProspectNoteItem {
  id: string;
  text: string;
  channel?: string;
  author: string;
  createdAt: string;
}

export interface ProspectAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  typeLabel: string;
  uploadedAt: string;
  dataUrl?: string;
}

export interface Prospect {
  id: string;
  workspaceId?: string;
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
  // Restored & Unicorn Multi-Channel Fields
  socials?: ProspectSocials;
  noteHistory?: ProspectNoteItem[];
  attachments?: ProspectAttachment[];
  lastChannelTouched?: BlitzChannel | "voice";
}

export type CallOutcome =
  | "Meeting booked"
  | "Interested"
  | "Customer"
  | "Call back"
  | "Left message"
  | "No answer"
  | "Not interested"
  | "Wrong person"
  | "AI Screener"
  | "Do not call";

export type CallCategory =
  | "Answered"
  | "No answer"
  | "Voicemail"
  | "AI Screener";

export interface CallRecord {
  id: string;
  workspaceId?: string;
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
  notes: string;
  createdAt: string;
}

export interface TwilioPoolNumber {
  id: string;
  workspaceId?: string;
  phone: string;
  e164: string;
  areaCode: string;
  status: "Healthy" | "Resting" | "At Risk";
  connectRate7d: number;
  connects7d: number;
  dials7d: number;
  dialsToday: number;
  dailyCap: number;
  rep: string;
  inPool: boolean;
  group: string;
  cycleMonthly: boolean;
  monthlyRentUsd?: number;
}

export interface SmsDevice {
  id: string;
  workspaceId?: string;
  label: string;
  simNumber: string;
  sentToday: number;
  dailyCap: number;
  active: boolean;
  angle?: string;
}

export interface SocialChannelGuard {
  channel: BlitzChannel;
  label: string;
  sentToday: number;
  dailyCap: number;
  handleOrSender: string;
  active: boolean;
}

export interface Campaign {
  id: string;
  workspaceId?: string;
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
  dailyDialsGoal: number;
  dailyConnectsGoal: number;
  dailyMeetingsGoal: number;
  dailyTalkMinutesGoal: number;
  callScript?: string;
  smsTemplate?: string;
}

// The Biological "Cell Nucleus" — 1 Offer Brain feeding Blitz, Dialer & AI Zoe
export interface OfferNucleus {
  businessName: string;
  niche: string;
  icpSummary: string;
  coreOffer: string;
  painPointSolved: string;
  proofPoint: string;
  bookingLink: string;
  ctaQuestion: string;
  brandTone: "Casual Peer" | "Direct Executive" | "High-Energy Closer";
}

// AI Zoe Speed-to-Lead Inbound Record
export type ZoeLeadSource =
  | "Facebook Lead Ad"
  | "Website Form"
  | "Landing Page"
  | "Missed Call"
  | "Zapier Webhook";

export type ZoeCallStatus =
  | "Queued (<15s)"
  | "Dialing Live"
  | "Booked Appointment"
  | "Qualified Follow-Up"
  | "Voicemail + SMS Sent"
  | "Unqualified";

export interface ZoeInboundLead {
  id: string;
  workspaceId: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  source: ZoeLeadSource;
  inquiryNote: string;
  receivedAt: string;
  responseTimeSec: number;
  status: ZoeCallStatus;
  durationSec: number;
  appointmentSlot?: string;
  qualificationScore: number;
  summary: string;
  transcript: { speaker: "Zoe AI" | "Lead"; text: string }[];
  costUsd: number;
}

export interface ZoeConfig {
  enabled: boolean;
  agentName: string;
  voiceStyle: "Warm & Consultative" | "Fast & Direct" | "Executive Concierge";
  primaryGoal: "Qualify & Book Calendar" | "Live Transfer to Rep" | "Confirm Form & Set Callback";
  maxRingDelaySec: number;
  autoSmsOnMissed: boolean;
  calendarUrl: string;
  qualifyingQuestions: string[];
}

export interface UsageWallet {
  balanceUsd: number;
  autoRechargeEnabled: boolean;
  autoRechargeThresholdUsd: number;
  autoRechargeAmountUsd: number;
  zoeRatePerMinUsd: number;
  rentedCellRatePerMoUsd: number;
  minutesUsedThisMonth: number;
  rentedCellsCount: number;
}

// Agency View & Isolated Client Cells
export interface ClientCell {
  id: string;
  name: string;
  niche: string;
  type: "house" | "client";
  accentHex: string;
  monthlyRetainerUsd: number;
  status: "Active" | "Onboarding" | "Paused";
  rentedCells: number;
  minutesUsed: number;
  bookedMeetings: number;
  nucleus: OfferNucleus;
}

export const INITIAL_HOUSE_NUCLEUS: OfferNucleus = {
  businessName: "Voicel House Ops",
  niche: "Outbound Voice & Speed-to-Lead Growth",
  icpSummary: "Local service owners, acquisitions teams & high-ticket agencies",
  coreOffer:
    "Install a 6-channel outbound blitz + sub-15-second AI Zoe inbound booking cell",
  painPointSolved:
    "Slow speed-to-lead, burned spam caller IDs, and hours wasted writing cold DMs manually",
  proofPoint:
    "31% higher live pickup rate and 3.4x more booked calendar appointments in 14 days",
  bookingLink: "https://cal.com/voicel/15min",
  ctaQuestion: "Worth a quick 10-minute look this Thursday?",
  brandTone: "Casual Peer",
};

export const INITIAL_CLIENT_CELLS: ClientCell[] = [
  {
    id: "house",
    name: "Voicel House View",
    niche: "Internal House Operations",
    type: "house",
    accentHex: "#2DD4BF",
    monthlyRetainerUsd: 0,
    status: "Active",
    rentedCells: 4,
    minutesUsed: 342,
    bookedMeetings: 19,
    nucleus: INITIAL_HOUSE_NUCLEUS,
  },
  {
    id: "cell-silver-roofing",
    name: "Silver State Roofing & Solar",
    niche: "Residential Roofing & Storm Restoration",
    type: "client",
    accentHex: "#38BDF8",
    monthlyRetainerUsd: 3500,
    status: "Active",
    rentedCells: 5,
    minutesUsed: 490,
    bookedMeetings: 27,
    nucleus: {
      businessName: "Silver State Roofing & Solar",
      niche: "Roofing & Solar",
      icpSummary: "Clark County homeowners with roofs 12+ years old or storm damage",
      coreOffer: "Free 15-minute drone roof inspection + zero-down insurance claim check",
      painPointSolved: "Hidden wind/hail leaks before monsoon season spikes repair costs",
      proofPoint: "420+ 5-star Nevada installs with full warranty coverage",
      bookingLink: "https://cal.com/silverstate/inspection",
      ctaQuestion: "Want our tech to run a free 15-min roof check while we're on your street?",
      brandTone: "Casual Peer",
    },
  },
  {
    id: "cell-alamo-medspa",
    name: "Alamo Luxe MedSpa",
    niche: "Aesthetics & Body Contouring",
    type: "client",
    accentHex: "#A78BFA",
    monthlyRetainerUsd: 3000,
    status: "Active",
    rentedCells: 3,
    minutesUsed: 285,
    bookedMeetings: 34,
    nucleus: {
      businessName: "Alamo Luxe MedSpa",
      niche: "Medical Aesthetics",
      icpSummary: "San Antonio women & men inquiring on IG/FB ads for facials & laser",
      coreOffer: "$99 VIP New-Patient Skin Assessment + $150 treatment credit",
      painPointSolved: "Leads ghosting Facebook forms when front desks wait 4+ hours to call",
      proofPoint: "4.9-star clinical team with 1,100+ local transformations",
      bookingLink: "https://cal.com/alamoluxe/vip",
      ctaQuestion: "Do mornings or late afternoons work better to lock in your VIP voucher?",
      brandTone: "Direct Executive",
    },
  },
  {
    id: "cell-desert-buyers",
    name: "Vegas Desert Home Buyers",
    niche: "Real Estate Acquisitions",
    type: "client",
    accentHex: "#F59E0B",
    monthlyRetainerUsd: 4500,
    status: "Active",
    rentedCells: 6,
    minutesUsed: 615,
    bookedMeetings: 22,
    nucleus: {
      businessName: "Vegas Desert Home Buyers",
      niche: "Off-Market Acquisitions",
      icpSummary: "Absentee & tired landlords in Las Vegas & Henderson",
      coreOffer: "As-is cash offer in 24 hours with zero realtor commissions or repairs",
      painPointSolved: "Months of showings, tenant headaches, and costly rehab out of pocket",
      proofPoint: "Closed 85+ Clark County homes directly with local title",
      bookingLink: "https://cal.com/vegasdesert/offer",
      ctaQuestion: "Open to hearing a no-pressure cash number on the property just to compare?",
      brandTone: "Casual Peer",
    },
  },
];

export const INITIAL_PROSPECTS: Prospect[] = [
  {
    id: "lead-1",
    workspaceId: "house",
    name: "Marcus Vance",
    company: "Vegas Desert Home Buyers",
    phone: "(702) 861-2056",
    email: "marcus@vegasdeserthomes.com",
    website: "vegasdeserthomes.com",
    address: "410 S Rampart Blvd, Las Vegas, NV",
    rating: "4.9",
    reviewCount: 64,
    openingHours: [
      "Mon–Fri: 8:00 AM – 6:00 PM",
      "Sat: 9:00 AM – 2:00 PM",
      "Sun: Closed",
    ],
    status: "Connected",
    campaign: "Southwest Acquisitions",
    listName: "Vegas Acquisitions",
    nextStep: "Thu 2:00 PM walkthrough",
    owner: "arnold lemuz",
    lastCallAt: "Today",
    lastCallOutcome: "Meeting booked",
    dials: 2,
    notes: "Runs 35+ seller leads/mo off Facebook ads. Wants AI Zoe speed-to-lead + Direct Mobile SMS.",
    tags: ["High Intent", "FB Ads Active"],
    lineType: "mobile",
    smsEligible: true,
    carrier: "T-Mobile USA",
    validatedAt: "2026-12-10T15:00:00.000Z",
    socials: {
      instagram: "@marcusbuysvegas",
      facebook: "fb.com/vegasdeserthomes",
      tiktok: "@marcusvance.rei",
      whatsapp: "+17028612056",
    },
    noteHistory: [
      {
        id: "n-1",
        text: "Spoke live — currently losing 40% of FB seller leads overnight. Wants Zoe AI demo.",
        channel: "Voice",
        author: "arnold lemuz",
        createdAt: "Today · 2:14 PM",
      },
    ],
    attachments: [
      {
        id: "att-1",
        name: "Clark_County_Ad_Funnel_Audit.pdf",
        sizeLabel: "420 KB",
        typeLabel: "PDF",
        uploadedAt: "Today",
      },
    ],
  },
  {
    id: "lead-2",
    workspaceId: "house",
    name: "Elena Rostova",
    company: "Silver State Roofing & Solar",
    phone: "(725) 278-1138",
    email: "elena@silverstateroofing.com",
    website: "silverstateroofing.com",
    address: "2280 Corporate Cir, Henderson, NV",
    rating: "4.8",
    reviewCount: 118,
    openingHours: ["Mon–Fri: 7:30 AM – 5:30 PM", "Sat–Sun: Closed"],
    status: "Contacted",
    campaign: "Roofing & Solar",
    listName: "Southwest Contractors",
    nextStep: "Send IG DM video audit",
    owner: "arnold lemuz",
    lastCallAt: "Today",
    lastCallOutcome: "Left message",
    dials: 1,
    notes: "Office line is AT&T landline — drop into AtSign DM + Email waterfall.",
    tags: ["Landline → IG DM", "Solar"],
    lineType: "landline",
    smsEligible: false,
    carrier: "AT&T Wireline",
    validatedAt: "2026-12-10T15:00:00.000Z",
    socials: {
      instagram: "@silverstateroofing",
      facebook: "fb.com/silverstateroofingnv",
    },
    noteHistory: [
      {
        id: "n-2",
        text: "Front desk landline — queued personal IG opener to Elena.",
        channel: "IG DM",
        author: "arnold lemuz",
        createdAt: "Today · 11:05 AM",
      },
    ],
    attachments: [],
  },
  {
    id: "lead-3",
    workspaceId: "house",
    name: "Joshua Miller",
    company: "Houston Off-Market Group",
    phone: "(713) 471-5408",
    email: "josh@houstonoffmarket.io",
    website: "houstonoffmarket.io",
    address: "1900 West Loop S, Houston, TX",
    rating: "4.7",
    reviewCount: 41,
    openingHours: ["Mon–Fri: 8:30 AM – 6:00 PM"],
    status: "New",
    campaign: "Texas Acquisitions",
    listName: "Texas Closers",
    nextStep: "SMS Opener + TikTok DM",
    owner: "arnold lemuz",
    lastCallAt: "-",
    lastCallOutcome: "No dials yet",
    dials: 0,
    notes: "Posting daily seller acquisition clips on TikTok & IG Reels.",
    tags: ["Creator Closer", "SMS Ready"],
    lineType: "mobile",
    smsEligible: true,
    carrier: "Verizon Wireless",
    validatedAt: "2026-12-11T18:20:00.000Z",
    socials: {
      instagram: "@joshflipshtx",
      tiktok: "@joshflipshtx",
      whatsapp: "+17134715408",
      facebook: "fb.com/houstonoffmarket",
    },
    noteHistory: [],
    attachments: [],
  },
  {
    id: "lead-4",
    workspaceId: "house",
    name: "Daniel Brooks",
    company: "Alamo Metro Restoration",
    phone: "(210) 892-4419",
    email: "dan@alamometrorestoration.com",
    website: "alamometrorestoration.com",
    address: "8400 Blanco Rd, San Antonio, TX",
    rating: "5.0",
    reviewCount: 89,
    openingHours: ["24/7 Emergency Dispatch"],
    status: "Call back",
    campaign: "Texas Contractors",
    listName: "Texas Closers",
    nextStep: "WhatsApp closer + calendar link",
    owner: "arnold lemuz",
    lastCallAt: "Yesterday",
    lastCallOutcome: "Call back",
    dials: 3,
    notes: "Interested in Agency tier for 3 Texas territories.",
    tags: ["Multi-Location", "Agency Fit"],
    lineType: "mobile",
    smsEligible: true,
    carrier: "AT&T Mobility",
    validatedAt: "2026-12-11T18:20:00.000Z",
    socials: {
      instagram: "@alamorestoration",
      facebook: "fb.com/alamometrorestoration",
      whatsapp: "+12108924419",
    },
    noteHistory: [],
    attachments: [],
  },
  {
    id: "lead-5",
    workspaceId: "house",
    name: "Sofia Alvarez",
    company: "Bella Skin & Laser Studio",
    phone: "(305) 619-8834",
    email: "sofia@bellaskinmiami.com",
    website: "bellaskinmiami.com",
    address: "1450 Brickell Ave, Miami, FL",
    rating: "4.9",
    reviewCount: 204,
    openingHours: ["Tue–Sat: 9:00 AM – 7:00 PM"],
    status: "New",
    campaign: "MedSpa Speed-to-Lead",
    listName: "MedSpa Creators",
    nextStep: "IG DM Opener",
    owner: "arnold lemuz",
    lastCallAt: "-",
    lastCallOutcome: "No dials yet",
    dials: 0,
    notes: "Running 12 active Meta Lead Ads right now according to Ad Library.",
    tags: ["Meta Ads Live", "IG Active"],
    lineType: "unverified",
    smsEligible: false,
    carrier: "",
    socials: {
      instagram: "@bellaskinmiami",
      tiktok: "@bellaskinmiami",
      facebook: "fb.com/bellaskinmiami",
    },
    noteHistory: [],
    attachments: [],
  },
  // Sample Client Cell Leads (Isolated to Silver State Roofing)
  {
    id: "lead-client-1",
    workspaceId: "cell-silver-roofing",
    name: "gregory_henderson_home",
    company: "Henderson Ridge Residence",
    phone: "(702) 518-3321",
    email: "g.patterson@gmail.com",
    website: "",
    address: "1142 Anthem Pkwy, Henderson, NV",
    rating: "5.0",
    reviewCount: 1,
    openingHours: ["Homeowner"],
    status: "New",
    campaign: "Monsoon Roof Check",
    listName: "Henderson Storm Map",
    nextStep: "SMS Drone Inspection Offer",
    owner: "Silver State Rep",
    lastCallAt: "-",
    lastCallOutcome: "No dials yet",
    dials: 0,
    notes: "16-year tile roof flagged after wind advisory.",
    tags: ["Storm Zone", "Homeowner"],
    lineType: "mobile",
    smsEligible: true,
    carrier: "Verizon Wireless",
    validatedAt: "2026-12-12T12:00:00.000Z",
    socials: {
      facebook: "fb.com/greg.patterson.nv",
      whatsapp: "+17025183321",
    },
    noteHistory: [],
    attachments: [],
  },
  // Sample Client Cell Lead (Alamo Luxe MedSpa)
  {
    id: "lead-client-2",
    workspaceId: "cell-alamo-medspa",
    name: "Camila Reyes",
    company: "VIP HydraFacial Inquiry",
    phone: "(210) 774-9201",
    email: "camila.reyes@icloud.com",
    website: "",
    address: "Stone Oak, San Antonio, TX",
    rating: "5.0",
    reviewCount: 1,
    openingHours: ["VIP Patient Lead"],
    status: "Connected",
    campaign: "IG Voucher Reactivation",
    listName: "December IG Leads",
    nextStep: "Friday 3:30 PM Consult",
    owner: "MedSpa Concierge",
    lastCallAt: "Today",
    lastCallOutcome: "Meeting booked",
    dials: 1,
    notes: "AI Zoe booked $99 VIP consultation within 11 seconds of IG form submit.",
    tags: ["AI Zoe Booked", "VIP"],
    lineType: "mobile",
    smsEligible: true,
    carrier: "T-Mobile USA",
    validatedAt: "2026-12-13T14:00:00.000Z",
    socials: {
      instagram: "@camilareyes.tx",
      whatsapp: "+12107749201",
    },
    noteHistory: [],
    attachments: [],
  },
];

export const INITIAL_POOL_NUMBERS: TwilioPoolNumber[] = [
  {
    id: "pool-1",
    workspaceId: "house",
    phone: "(702) 800-5963",
    e164: "+17028005963",
    areaCode: "702",
    status: "Healthy",
    connectRate7d: 26.4,
    connects7d: 38,
    dials7d: 144,
    dialsToday: 14,
    dailyCap: 40,
    rep: "arnold lemuz",
    inPool: true,
    group: "Southwest Local",
    cycleMonthly: true,
    monthlyRentUsd: 4.5,
  },
  {
    id: "pool-2",
    workspaceId: "house",
    phone: "(210) 904-1182",
    e164: "+12109041182",
    areaCode: "210",
    status: "Healthy",
    connectRate7d: 28.1,
    connects7d: 32,
    dials7d: 114,
    dialsToday: 11,
    dailyCap: 40,
    rep: "arnold lemuz",
    inPool: true,
    group: "Texas Metro",
    cycleMonthly: true,
    monthlyRentUsd: 4.5,
  },
  {
    id: "pool-3",
    workspaceId: "house",
    phone: "(713) 903-3599",
    e164: "+17139033599",
    areaCode: "713",
    status: "Healthy",
    connectRate7d: 24.2,
    connects7d: 29,
    dials7d: 120,
    dialsToday: 19,
    dailyCap: 40,
    rep: "arnold lemuz",
    inPool: true,
    group: "Texas Metro",
    cycleMonthly: true,
    monthlyRentUsd: 4.5,
  },
  {
    id: "pool-4",
    workspaceId: "house",
    phone: "(305) 741-6620",
    e164: "+13057416620",
    areaCode: "305",
    status: "Healthy",
    connectRate7d: 25.0,
    connects7d: 21,
    dials7d: 84,
    dialsToday: 6,
    dailyCap: 40,
    rep: "arnold lemuz",
    inPool: true,
    group: "Southeast Local",
    cycleMonthly: true,
    monthlyRentUsd: 4.5,
  },
];

export const INITIAL_SMS_DEVICES: SmsDevice[] = [
  {
    id: "sim-1",
    label: "Local Line · Primary",
    simNumber: "(210) •••-4812",
    sentToday: 8,
    dailyCap: 25,
    active: true,
    angle: "Curiosity Opener",
  },
  {
    id: "sim-2",
    label: "Local Line · Southwest",
    simNumber: "(702) •••-9034",
    sentToday: 6,
    dailyCap: 25,
    active: true,
    angle: "Pain-to-Value",
  },
  {
    id: "sim-3",
    label: "Local Line · Texas",
    simNumber: "(713) •••-2219",
    sentToday: 9,
    dailyCap: 25,
    active: true,
    angle: "Social Proof",
  },
  {
    id: "sim-4",
    label: "Local Line · Follow-Up",
    simNumber: "(305) •••-7741",
    sentToday: 4,
    dailyCap: 25,
    active: true,
    angle: "Direct Ask",
  },
];

export const INITIAL_SOCIAL_GUARDS: SocialChannelGuard[] = [
  {
    channel: "sms",
    label: "Direct Mobile SMS",
    sentToday: 27,
    dailyCap: 100,
    handleOrSender: "Rented Local Cell Pool",
    active: true,
  },
  {
    channel: "whatsapp",
    label: "WhatsApp Direct",
    sentToday: 11,
    dailyCap: 45,
    handleOrSender: "wa.me/+12109041182",
    active: true,
  },
  {
    channel: "instagram",
    label: "AtSign DM",
    sentToday: 14,
    dailyCap: 40,
    handleOrSender: "@voicel.xyz",
    active: true,
  },
  {
    channel: "facebook",
    label: "Facebook Messenger",
    sentToday: 9,
    dailyCap: 35,
    handleOrSender: "fb.com/voicel",
    active: true,
  },
  {
    channel: "tiktok",
    label: "TikTok DM",
    sentToday: 7,
    dailyCap: 30,
    handleOrSender: "@voicel.ai",
    active: true,
  },
  {
    channel: "email",
    label: "Direct 1-of-1 Email",
    sentToday: 22,
    dailyCap: 120,
    handleOrSender: "arnold@voicel.xyz",
    active: true,
  },
];

export const INITIAL_ZOE_LEADS: ZoeInboundLead[] = [
  {
    id: "zoe-1",
    workspaceId: "house",
    name: "Ryan Castellanos",
    company: "Apex Storm Roofing TX",
    phone: "(210) 643-8812",
    email: "ryan@apexstormtx.com",
    source: "Facebook Lead Ad",
    inquiryNote: "Clicked '15-Second AI Speed-to-Lead Demo' — spends $8k/mo on FB ads.",
    receivedAt: "4 mins ago",
    responseTimeSec: 11,
    status: "Booked Appointment",
    durationSec: 148,
    appointmentSlot: "Tomorrow · 2:00 PM CST",
    qualificationScore: 96,
    summary:
      "Qualified $8k/mo ad spend & 140+ monthly form leads. Zoe answered questions on BYOC Twilio and locked Tomorrow 2:00 PM CST on calendar.",
    transcript: [
      {
        speaker: "Zoe AI",
        text: "Hey Ryan! This is Zoe on Arnold's line at Voicel — you just tapped our Facebook ad about catching roofing leads in under 15 seconds. Catch you at an okay moment?",
      },
      {
        speaker: "Lead",
        text: "Whoa that was fast, yeah I literally just hit submit. How does the phone rental work?",
      },
      {
        speaker: "Zoe AI",
        text: "That speed is exactly what we install for your roofing ads! Everything's included in your plan—you only cover raw minutes and rented local cells. Are you currently running Meta Lead Forms or landing pages?",
      },
      {
        speaker: "Lead",
        text: "Both, doing about 140 leads a month in San Antonio and losing half because my guys are on ladders.",
      },
      {
        speaker: "Zoe AI",
        text: "Got it—140 leads is huge upside. I have Arnold open tomorrow at 2:00 PM CST or 4:30 PM CST to map your cell. Which works better?",
      },
      {
        speaker: "Lead",
        text: "2:00 PM CST works great.",
      },
    ],
    costUsd: 0.59,
  },
  {
    id: "zoe-2",
    workspaceId: "house",
    name: "Vanessa Cho",
    company: "Glow Bar Aesthetics",
    phone: "(702) 499-1204",
    email: "vanessa@glowbarlv.com",
    source: "Website Form",
    inquiryNote: "Submitted pricing inquiry on voicel.xyz/pricing for Scale plan.",
    receivedAt: "19 mins ago",
    responseTimeSec: 9,
    status: "Qualified Follow-Up",
    durationSec: 94,
    appointmentSlot: "Callback Thu · 11:30 AM",
    qualificationScore: 84,
    summary:
      "In a patient consult right now, loved the 9-second ring speed, asked Zoe to text the calendar link and call back Thursday at 11:30 AM.",
    transcript: [
      {
        speaker: "Zoe AI",
        text: "Hi Vanessa, Zoe calling from Voicel right after your Scale tier request on voicel.xyz!",
      },
      {
        speaker: "Lead",
        text: "I'm walking into a consult, love how quick this rang though—text me the booking link?",
      },
      {
        speaker: "Zoe AI",
        text: "Texting your phone right now and noting Thursday late morning as backup. Have a great consult!",
      },
    ],
    costUsd: 0.38,
  },
  {
    id: "zoe-3",
    workspaceId: "cell-alamo-medspa",
    name: "Camila Reyes",
    company: "$99 VIP HydraFacial Ad",
    phone: "(210) 774-9201",
    email: "camila.reyes@icloud.com",
    source: "Facebook Lead Ad",
    inquiryNote: "Claimed Stone Oak $99 VIP Skin Assessment voucher.",
    receivedAt: "32 mins ago",
    responseTimeSec: 12,
    status: "Booked Appointment",
    durationSec: 132,
    appointmentSlot: "Friday · 3:30 PM CST",
    qualificationScore: 94,
    summary:
      "Confirmed first-time patient in Stone Oak, screened skincare goals, and booked Friday 3:30 PM VIP slot.",
    transcript: [
      {
        speaker: "Zoe AI",
        text: "Hi Camila! This is Zoe at Alamo Luxe MedSpa confirming your $99 VIP Skin Assessment voucher. Do afternoons or mornings usually fit your schedule better?",
      },
      {
        speaker: "Lead",
        text: "Friday afternoon after 3 PM would be amazing.",
      },
      {
        speaker: "Zoe AI",
        text: "Locked you in for Friday at 3:30 PM CST and texted your confirmation!",
      },
    ],
    costUsd: 0.52,
  },
];

export const INITIAL_ZOE_CONFIG: ZoeConfig = {
  enabled: true,
  agentName: "AI Zoe",
  voiceStyle: "Warm & Consultative",
  primaryGoal: "Qualify & Book Calendar",
  maxRingDelaySec: 12,
  autoSmsOnMissed: true,
  calendarUrl: "https://cal.com/voicel/15min",
  qualifyingQuestions: [
    "How many inbound leads or inquiries are you generating per month right now?",
    "What happens when a lead fills out a form after hours or while your team is busy?",
    "If we could get every new inquiry dialed in under 15 seconds, how soon would you want to launch?",
  ],
};

export const INITIAL_WALLET: UsageWallet = {
  balanceUsd: 142.5,
  autoRechargeEnabled: true,
  autoRechargeThresholdUsd: 25,
  autoRechargeAmountUsd: 100,
  zoeRatePerMinUsd: 0.24,
  rentedCellRatePerMoUsd: 4.5,
  minutesUsedThisMonth: 342,
  rentedCellsCount: 4,
};

export const INITIAL_GOALS: WorkspaceGoals = {
  repName: "arnold lemuz",
  dailyDialsGoal: 100,
  dailyConnectsGoal: 18,
  dailyMeetingsGoal: 4,
  dailyTalkMinutesGoal: 60,
  callScript:
    "Hey {{firstName}}, Arnold here with {{myBusiness}} — quick question, saw {{company}} running local volume and wanted to see if you have 25 seconds?",
  smsTemplate:
    "Hey {{firstName}} — Arnold here. Quick question about {{company}}, are you still taking on new {{niche}} appointments this month?",
};