"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  type LineType,
  type Prospect,
  type ProspectStatus,
  type CallRecord,
  type CallOutcome,
  type CallCategory,
  type TwilioPoolNumber,
  type SmsDevice,
  type Campaign,
  type WorkspaceGoals,
  INITIAL_PROSPECTS,
  INITIAL_POOL_NUMBERS,
  INITIAL_SMS_DEVICES,
  INITIAL_GOALS,
} from "@/lib/types";
import {
  getBrowserSupabase,
  formatUsPhone,
  extractAreaCode,
  parseCsvToProspects,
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

interface VoicelContextValue {
  prospects: Prospect[];
  calls: CallRecord[];
  poolNumbers: TwilioPoolNumber[];
  smsDevices: SmsDevice[];
  campaigns: Campaign[];
  goals: WorkspaceGoals;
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
  createCampaign: (input: {
    name: string;
    channel: "voice" | "sms" | "multi";
    callerGroup: string;
    voicemailDrop: boolean;
    aiScreenerBypass: boolean;
  }) => Campaign;
  updateGoals: (patch: Partial<WorkspaceGoals>) => void;
}

const STORAGE_KEY = "voicel_v2_workspace";

const INITIAL_CALLS: CallRecord[] = [
  {
    id: "call-seed-1",
    prospectId: "lead-1",
    prospectName: "Marcus Vance",
    company: "Vegas Desert Home Buyers",
    phone: "(702) 861-2056",
    fromNumber: "(702) 800-5963",
    rep: "arnold lemuz",
    campaign: "Not added",
    category: "No answer",
    outcome: "No answer",
    durationSec: 0,
    hasRecording: false,
    notes: "Rang 5 times, no pickup.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "call-seed-2",
    prospectId: "lead-2",
    prospectName: "Elena Rostova",
    company: "Silver State Roofing & Solar",
    phone: "(725) 278-1138",
    fromNumber: "(702) 800-5963",
    rep: "arnold lemuz",
    campaign: "Not added",
    category: "No answer",
    outcome: "Left message",
    durationSec: 0,
    hasRecording: false,
    notes: "Dropped quick intro voicemail.",
    createdAt: new Date().toISOString(),
  },
];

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
  const [hydrated, setHydrated] = useState(false);
  const [prospects, setProspects] = useState<Prospect[]>(INITIAL_PROSPECTS);
  const [calls, setCalls] = useState<CallRecord[]>(INITIAL_CALLS);
  const [poolNumbers, setPoolNumbers] =
    useState<TwilioPoolNumber[]>(INITIAL_POOL_NUMBERS);
  const [smsDevices, setSmsDevices] =
    useState<SmsDevice[]>(INITIAL_SMS_DEVICES);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [goals, setGoals] = useState<WorkspaceGoals>(INITIAL_GOALS);

  const [bannerVisible, setBannerVisible] = useState(true);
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

  // Hydrate saved workspace from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.prospects) && parsed.prospects.length > 0) {
          setProspects(parsed.prospects);
        }
        if (Array.isArray(parsed.calls)) setCalls(parsed.calls);
        if (
          Array.isArray(parsed.poolNumbers) &&
          parsed.poolNumbers.length > 0
        ) {
          setPoolNumbers(parsed.poolNumbers);
        }
        if (Array.isArray(parsed.smsDevices) && parsed.smsDevices.length > 0) {
          setSmsDevices(parsed.smsDevices);
        }
        if (Array.isArray(parsed.campaigns)) setCampaigns(parsed.campaigns);
        if (parsed.goals) {
          setGoals((prev) => ({ ...prev, ...parsed.goals }));
        }
        if (typeof parsed.bannerVisible === "boolean") {
          setBannerVisible(parsed.bannerVisible);
        }
      }
    } catch {
      // Fallback cleanly to starter defaults
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist workspace changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          prospects,
          calls,
          poolNumbers,
          smsDevices,
          campaigns,
          goals,
          bannerVisible,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    prospects,
    calls,
    poolNumbers,
    smsDevices,
    campaigns,
    goals,
    bannerVisible,
  ]);

  const openDialModal = useCallback((prefillPhone = "") => {
    setDialModalNumber(prefillPhone);
    setDialModalOpen(true);
  }, []);

  const closeDialModal = useCallback(() => {
    setDialModalOpen(false);
  }, []);

  const addProspect = useCallback(
    (input: Partial<Prospect> & { phone: string }): Prospect => {
      const created: Prospect = {
        id: `lead-${Date.now()}`,
        name: input.name?.trim() || "(no name)",
        company: input.company?.trim() || "Local Business",
        phone: formatUsPhone(input.phone),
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
      };
      setProspects((prev) => [created, ...prev]);
      showToast(`Added ${created.name} to Prospects`);
      return created;
    },
    [goals.repName, showToast]
  );

  const updateProspect = useCallback((id: string, patch: Partial<Prospect>) => {
    setProspects((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }, []);

  const deleteProspects = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      setProspects((prev) => prev.filter((p) => !idSet.has(p.id)));
      showToast(`Moved ${ids.length} prospect(s) to recycle bin`);
    },
    [showToast]
  );

  const importCsvText = useCallback(
    (csvText: string, listName = "CSV Import"): number => {
      const parsed = parseCsvToProspects(csvText, listName, goals.repName);
      if (parsed.length === 0) {
        showToast("No valid prospect rows detected in CSV");
        return 0;
      }
      setProspects((prev) => [...parsed, ...prev]);
      showToast(`Imported ${parsed.length} prospects into "${listName}"`);
      return parsed.length;
    },
    [goals.repName, showToast]
  );

  const verifyProspectsBatch = useCallback(
    async (options?: {
      ids?: string[];
      maxCount?: number;
    }): Promise<BatchVerifySummary> => {
      const idFilter = options?.ids ? new Set(options.ids) : null;
      const candidates = prospects.filter((p) => {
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

        const sb = getBrowserSupabase();
        if (sb) {
          const { data } = await sb.auth.getSession();
          if (data?.session?.access_token) {
            headers.Authorization = `Bearer ${data.session.access_token}`;
          }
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

          setProspects((prev) =>
            prev.map((p) => {
              const hit = resultsById.get(p.id);
              if (!hit) return p;
              const normalizedType = (
                ["mobile", "landline", "voip", "toll_free", "invalid"].includes(
                  hit.phoneLineType
                )
                  ? hit.phoneLineType
                  : "landline"
              ) as LineType;

              return {
                ...p,
                lineType: normalizedType,
                smsEligible: Boolean(hit.smsEligible),
                carrier: hit.phoneCarrier || "Verified Carrier",
                validatedAt: hit.phoneValidatedAt || new Date().toISOString(),
                status:
                  normalizedType === "invalid" ? "Bad number" : p.status,
              };
            })
          );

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
        // Fallback to instant local classification when API keys aren't set yet
      } finally {
        setIsVerifyingBatch(false);
      }

      const nowIso = new Date().toISOString();
      const targetIds = new Set(batch.map((b) => b.id));

      setProspects((prev) =>
        prev.map((p) => {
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
        })
      );

      const fallbackSummary: BatchVerifySummary = {
        totalProcessed: batch.length,
        cacheHits: 0,
        liveLookups: batch.length,
        estimatedCostUsd: Number((batch.length * 0.004).toFixed(4)),
        mode: "local",
      };
      setLastBatchSummary(fallbackSummary);
      showToast(
        `Verified ${batch.length} numbers (Preview mode — add PHONEVALIDATOR_API_KEY in .env.local for live carrier lookups)`
      );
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
      setPoolNumbers((prev) =>
        prev.map((n) => (n.id === id ? { ...n, ...patch } : n))
      );
    },
    []
  );

  const provisionNumbers = useCallback(
    (input: ProvisionNumbersInput): TwilioPoolNumber[] => {
      const metroCodes =
        input.areaCodes && input.areaCodes.length > 0
          ? input.areaCodes
          : ["646", "213", "312", "214", "713", "404", "305", "602", "206", "303"];

      const created: TwilioPoolNumber[] = Array.from(
        { length: input.count },
        (_, idx) => {
          const area = metroCodes[idx % metroCodes.length];
          const mid = String(210 + ((idx * 37) % 700)).padStart(3, "0");
          const last = String(1400 + ((idx * 593) % 8400)).padStart(4, "0");
          return {
            id: `num-${Date.now()}-${idx}`,
            phone: `(${area}) ${mid}-${last}`,
            e164: `+1${area}${mid}${last}`,
            areaCode: area,
            status: "Healthy",
            connectRate7d: 0,
            connects7d: 0,
            dials7d: 0,
            dialsToday: 0,
            dailyCap: input.dailyCap || 200,
            rep: goals.repName,
            inPool: true,
            group: input.group?.trim() || "Metro Rotation",
            cycleMonthly: true,
          };
        }
      );

      setPoolNumbers((prev) => [...prev, ...created]);
      showToast(`Added ${created.length} numbers to your Twilio Caller ID pool`);
      return created;
    },
    [goals.repName, showToast]
  );

  const resetDailyPoolCounts = useCallback(() => {
    setPoolNumbers((prev) => prev.map((n) => ({ ...n, dialsToday: 0 })));
    showToast("Reset daily call counters across all pool numbers");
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
        setPoolNumbers((prev) =>
          prev.map((n) =>
            n.id === selectedLine.id
              ? {
                  ...n,
                  dialsToday: n.dialsToday + 1,
                  dials7d: n.dials7d + 1,
                }
              : n
          )
        );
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
        // Use browser dialer timer mode if Twilio server env vars aren't configured yet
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
        prospectId: input.prospectId,
        prospectName: input.prospectName || "(direct dial)",
        company: input.company || "Outbound Call",
        phone: formatUsPhone(input.phone),
        fromNumber: input.fromNumber,
        rep: goals.repName,
        campaign: "Active Dialer",
        category,
        outcome: input.outcome,
        durationSec: input.durationSec,
        hasRecording: Boolean(input.hasRecording ?? isConnected),
        notes: input.notes || "",
        createdAt: new Date().toISOString(),
      };

      setCalls((prev) => [newCall, ...prev]);

      if (input.prospectId) {
        setProspects((prev) =>
          prev.map((p) => {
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

            return {
              ...p,
              status: nextStatus,
              dials: p.dials + 1,
              lastCallAt: "Today",
              lastCallOutcome: input.outcome,
              notes: input.notes
                ? `${input.notes}${p.notes ? `\n${p.notes}` : ""}`
                : p.notes,
            };
          })
        );
      }

      if (isConnected) {
        setPoolNumbers((prev) =>
          prev.map((n) => {
            if (n.phone !== input.fromNumber && n.e164 !== input.fromNumber) {
              return n;
            }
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
        );
      }

      showToast(`Logged "${input.outcome}"`);
    },
    [goals.repName, showToast]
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
      setSmsDevices((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
      );
    },
    []
  );

  const logSmsSent = useCallback(
    (params: { prospectId: string; deviceId: string; message: string }) => {
      setSmsDevices((prev) =>
        prev.map((d) =>
          d.id === params.deviceId ? { ...d, sentToday: d.sentToday + 1 } : d
        )
      );

      setProspects((prev) =>
        prev.map((p) => {
          if (p.id !== params.prospectId) return p;
          const stamp = new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });
          return {
            ...p,
            status: p.status === "New" ? "Contacted" : p.status,
            lastCallAt: "Today",
            lastCallOutcome: "SMS Sent",
            notes: `[SMS ${stamp}] ${params.message}${p.notes ? `\n${p.notes}` : ""}`,
          };
        })
      );

      showToast("SMS logged & rotated to next SIM");
    },
    [showToast]
  );

  const resetDailySmsCounts = useCallback(() => {
    setSmsDevices((prev) => prev.map((d) => ({ ...d, sentToday: 0 })));
    showToast("Reset daily SMS counters across all 4 phones");
  }, [showToast]);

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
        name: input.name.trim() || "Outbound Campaign",
        channel: input.channel,
        callerGroup: input.callerGroup || "Southwest Local",
        voicemailDrop: input.voicemailDrop,
        aiScreenerBypass: input.aiScreenerBypass,
        leadsCount: prospects.length,
        dialsCount: 0,
        connectsCount: 0,
        createdAt: new Date().toISOString(),
      };
      setCampaigns((prev) => [created, ...prev]);
      showToast(`Created campaign "${created.name}"`);
      return created;
    },
    [prospects.length, showToast]
  );

  const updateGoals = useCallback(
    (patch: Partial<WorkspaceGoals>) => {
      setGoals((prev) => ({ ...prev, ...patch }));
      showToast("Saved workspace preferences");
    },
    [showToast]
  );

  return (
    <VoicelContext.Provider
      value={{
        prospects,
        calls,
        poolNumbers,
        smsDevices,
        campaigns,
        goals,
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