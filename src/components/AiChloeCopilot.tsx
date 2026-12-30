"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  MessageSquare,
  Minimize2,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  useVoicel,
  DEFAULT_NUCLEUS_PLAYBOOKS,
  DEFAULT_SCRAPE_LISTS,
  type CustomScrapeList,
  type NucleusPlaybookItem,
  type SupportTicketCategory,
  type SupportTicketPriority,
} from "@/context/VoicelContext";
import type { OfferNucleus } from "@/lib/types";

type ChloePanelTab = "chat" | "builder" | "queue";
type ChloeVerifyPreset = "50" | "100" | "250" | "500" | "all" | "custom";

interface ChloeApiPlan {
  ok: boolean;
  source: "gemini" | "smart_parser";
  reply: string;
  missionTitle: string;
  autoExecute: boolean;
  targetCell: {
    mode: "active" | "existing" | "create_new";
    cellId?: string;
    cellName: string;
    newCellNiche?: string;
    newCellRetainerUsd?: number;
  };
  steps: {
    updateNucleus: OfferNucleus | null;
    scrapePlan: {
      city: string;
      queries: string[];
      maxLeadsPerQuery: number;
      pushViaExtension: boolean;
    } | null;
    runDedupe: boolean;
    verifySms: {
      enabled: boolean;
      maxCount: number;
      listName?: string;
    } | null;
    openTicket: {
      subject: string;
      category: SupportTicketCategory;
      priority: SupportTicketPriority;
      description: string;
    } | null;
    navigateTo: string | null;
  };
  schedule: {
    deployMode: "now" | "scheduled";
    scheduledForIso: string;
    repeatDaily: boolean;
    humanWhen: string;
  };
}

interface ChloeChatTurn {
  id: string;
  role: "user" | "chloe";
  text: string;
  timestamp: string;
  missionId?: string;
  isLiveRunning?: boolean;
  liveStatusLine?: string;
  executedSteps?: string[];
  mapsQuickLinks?: { label: string; url: string }[];
  scheduledBadge?: string;
}

interface PendingScrapeContinuation {
  missionId: string;
  missionTitle: string;
  workspaceId: string;
  workspaceName: string;
  city: string;
  queries: string[];
  runDedupe: boolean;
  verifySms: {
    enabled: boolean;
    maxCount: number;
    listName?: string;
  } | null;
  openTicket: {
    subject: string;
    category: SupportTicketCategory;
    priority: SupportTicketPriority;
    description: string;
  } | null;
  navigateTo: string | null;
}

// Module-level pure helpers so eslint(react-hooks/purity) never flags Date.now() inside component
let chloeSeqCounter = 1000;
function makeChloeId(prefix: string): string {
  chloeSeqCounter += 1;
  const isoStamp = new Date().toISOString().replace(/\D/g, "").slice(8, 17);
  return `${prefix}-${isoStamp}-${chloeSeqCounter}`;
}

function currentIsoTimestamp(): string {
  return new Date().toISOString();
}

function plusOneHourIsoTimestamp(): string {
  const d = new Date();
  d.setHours(d.getHours() + 1);
  return d.toISOString();
}

function getDefaultTomorrow7AmLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(7, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

const QUICK_POWER_PROMPTS: { label: string; command: string }[] = [
  {
    label: "$4k Agency Full Chain (Now)",
    command:
      "Create the $4k Founding Agency offer in Nucleus, scrape 200 marketing agencies in Las Vegas and push into my account, clean duplicates, and verify 50 numbers for SMS.",
  },
  {
    label: "🌐 No-Website Contractors Chain",
    command:
      "Load the No-Website Local Businesses offer in Nucleus, scrape 200 roofing and plumbing contractors in Houston into my account, clean duplicates, and verify 100 numbers for SMS.",
  },
  {
    label: "$1.5k MedSpa + 7AM Schedule",
    command:
      "Create the $1.5k Med Spa offer in Nucleus, scrape 200 medical spas in Miami, remove duplicates, and verify 50 SMS numbers tomorrow at 7:00 AM.",
  },
  {
    label: "Dedupe + Verify All SMS Now",
    command:
      "Scan and clean all duplicates in my current cell right now, then verify 250 numbers for SMS capabilities.",
  },
];

export default function AiChloeCopilot() {
  const router = useRouter();
  const voicelCtx = useVoicel();
  const {
    clientCells,
    activeCell,
    prospects,
    availableLists,
    unverifiedWithPhoneCount,
    autoDeleteNoPhoneOnImport,
    purgeNoPhoneLeads,
    refreshCloudWorkspace,
    switchCell,
    updateCellNucleus,
    createClientCell,
    duplicateScanPreview,
    scanAndCleanDuplicates,
    verifyProspectsBatch,
    isVerifyingBatch,
    batchVerifyProgress,
    cancelBatchVerification,
    scrapePlanner,
    updateScrapePlanner,
    createSupportTicket,
    pushNotification,
    chloeMissions,
    scheduleChloeMission,
    executeChloeMissionNow,
    deleteChloeMission,
    showToast,
  } = voicelCtx;

  const syncedPlaybooks: NucleusPlaybookItem[] =
    voicelCtx.nucleusPlaybooks && voicelCtx.nucleusPlaybooks.length > 0
      ? voicelCtx.nucleusPlaybooks
      : DEFAULT_NUCLEUS_PLAYBOOKS;

  const syncedScrapeLists: CustomScrapeList[] =
    voicelCtx.scrapeLists && voicelCtx.scrapeLists.length > 0
      ? voicelCtx.scrapeLists
      : DEFAULT_SCRAPE_LISTS;

  const activeOrderedScrapeList: CustomScrapeList =
    voicelCtx.activeScrapeList ||
    syncedScrapeLists[0] ||
    DEFAULT_SCRAPE_LISTS[0];

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimizedBadge, setIsMinimizedBadge] = useState(false);
  const [tab, setTab] = useState<ChloePanelTab>("chat");

  // Chat state
  const [inputDraft, setInputDraft] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [extensionAckIds, setExtensionAckIds] = useState<
    Record<string, boolean>
  >({});
  const extensionAckRef = useRef<Set<string>>(new Set());
  const pendingContinuationsRef = useRef<
    Map<string, PendingScrapeContinuation>
  >(new Map());
  const activeRunningMissionIdRef = useRef<string | null>(null);

  // Deferred Nucleus sync when a brand-new Client Cell is spawned on the fly
  const [pendingCellNucleusSync, setPendingCellNucleusSync] = useState<{
    cellName: string;
    nucleus: OfferNucleus;
  } | null>(null);

  const [messages, setMessages] = useState<ChloeChatTurn[]>([
    {
      id: "chloe-welcome",
      role: "chloe",
      timestamp: "Ready",
      text: "Hey! I'm AI Chloe — your autonomous Voicel operator. Tell me to load any Offer Playbook, run your Custom Ordered Scrape Lists (#1 → #N) into House or any Client Cell, scrub duplicates, verify 50 to Unlimited SMS numbers in 50-number chunks, or schedule the whole chain.",
    },
  ]);

  // Visual 5-Step Pipeline Builder state (synced to Unified Brain)
  const [builderTargetCellId, setBuilderTargetCellId] =
    useState<string>("__active__");
  const [builderNewCellName, setBuilderNewCellName] = useState("");
  const [builderPlaybookId, setBuilderPlaybookId] = useState<string>(
    () => syncedPlaybooks[0]?.id || "house_agency_4k"
  );
  const [builderScrapeSource, setBuilderScrapeSource] = useState<string>(
    () => activeOrderedScrapeList.id
  );
  const [builderEnableScrape, setBuilderEnableScrape] = useState(true);
  const [builderCity, setBuilderCity] = useState(
    () => scrapePlanner.activeCity || "Las Vegas, NV"
  );
  const [builderMaxPerQuery, setBuilderMaxPerQuery] = useState(200);
  const [builderAutoPushExt, setBuilderAutoPushExt] = useState(true);
  const [builderRunDedupe, setBuilderRunDedupe] = useState(true);
  const [builderEnableVerify, setBuilderEnableVerify] = useState(true);
  const [builderVerifyPreset, setBuilderVerifyPreset] =
    useState<ChloeVerifyPreset>("50");
  const [builderCustomVerifyCap, setBuilderCustomVerifyCap] =
    useState<string>("150");
  const [builderVerifyList, setBuilderVerifyList] = useState("All");
  const [builderDeployMode, setBuilderDeployMode] = useState<
    "now" | "scheduled"
  >("now");
  const [builderScheduleLocal, setBuilderScheduleLocal] = useState<string>(() =>
    getDefaultTomorrow7AmLocal()
  );
  const [builderRepeatDaily, setBuilderRepeatDaily] = useState(false);
  const [isDeployingBuilder, setIsDeployingBuilder] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const unverifiedCount = useMemo(
    () =>
      typeof unverifiedWithPhoneCount === "number"
        ? unverifiedWithPhoneCount
        : prospects.filter(
            (p) =>
              String(p.phone || "").replace(/\D/g, "").length >= 10 &&
              (p.lineType === "unverified" || !p.lineType) &&
              !p.validatedAt
          ).length,
    [prospects, unverifiedWithPhoneCount]
  );

  const resolvedBuilderVerifyCap = useMemo(() => {
    if (!builderEnableVerify) return 0;
    if (builderVerifyPreset === "all") {
      return Math.max(unverifiedCount, 5000);
    }
    if (builderVerifyPreset === "custom") {
      const parsed = parseInt(builderCustomVerifyCap, 10);
      return !Number.isNaN(parsed) && parsed > 0 ? parsed : 50;
    }
    return parseInt(builderVerifyPreset, 10);
  }, [
    builderCustomVerifyCap,
    builderEnableVerify,
    builderVerifyPreset,
    unverifiedCount,
  ]);

  const scheduledMissionsCount = useMemo(
    () => chloeMissions.filter((m) => m.status === "scheduled").length,
    [chloeMissions]
  );

  // Sync freshly imported Cloud or Local Bridge leads into React state
  const syncImportedWorkspaceProspects = useCallback(
    async (workspaceId: string): Promise<void> => {
      await refreshCloudWorkspace();
      if (workspaceId && workspaceId !== activeCell.id) {
        switchCell(workspaceId);
      }
      if (autoDeleteNoPhoneOnImport) {
        purgeNoPhoneLeads({ workspaceId });
      }
    },
    [
      activeCell.id,
      autoDeleteNoPhoneOnImport,
      purgeNoPhoneLeads,
      refreshCloudWorkspace,
      switchCell,
    ]
  );

  const updateMissionChatTurn = useCallback(
    (
      missionId: string,
      patch: {
        appendSteps?: string[];
        liveStatusLine?: string | undefined;
        isLiveRunning?: boolean;
      }
    ) => {
      setMessages((prev) =>
        prev.map((turn) => {
          if (turn.missionId !== missionId) return turn;
          const nextSteps = patch.appendSteps
            ? [...(turn.executedSteps || []), ...patch.appendSteps]
            : turn.executedSteps;
          return {
            ...turn,
            executedSteps: nextSteps,
            liveStatusLine:
              patch.liveStatusLine !== undefined
                ? patch.liveStatusLine
                : turn.liveStatusLine,
            isLiveRunning:
              patch.isLiveRunning !== undefined
                ? patch.isLiveRunning
                : turn.isLiveRunning,
          };
        })
      );
    },
    []
  );

  // Listen for Chrome Extension ACK, Live Scrape Progress, Batch Imports & Mission Complete
  useEffect(() => {
    const onMsg = async (event: MessageEvent) => {
      if (event.source !== window || !event.data) return;
      const data = event.data as {
        source?: string;
        missionId?: string;
        stepIndex?: number;
        totalSteps?: number;
        currentQuery?: string;
        totalImported?: number;
        listsCreated?: string[];
        count?: number;
        listName?: string;
        workspaceId?: string;
      };

      if (data.source === "voicel-chloe-extension-ack" && data.missionId) {
        extensionAckRef.current.add(data.missionId);
        setExtensionAckIds((prev) => ({ ...prev, [data.missionId!]: true }));
        updateMissionChatTurn(data.missionId, {
          isLiveRunning: true,
          liveStatusLine:
            "Chrome Extractor linked · auto-starting ordered Google Maps harvest...",
        });
        return;
      }

      if (data.source === "voicel-chloe-mission-progress" && data.missionId) {
        const idx = (Number(data.stepIndex) || 0) + 1;
        const tot = Number(data.totalSteps) || 1;
        const q = data.currentQuery || "Google Maps";
        const imp = Number(data.totalImported) || 0;
        updateMissionChatTurn(data.missionId, {
          isLiveRunning: true,
          liveStatusLine: `Scraping ordered query #${idx}/${tot}: "${q}" (${imp} leads imported so far)...`,
        });
        return;
      }

      if (data.source === "voicel-extension-leads-imported") {
        const activeMid = activeRunningMissionIdRef.current;
        const count = Number(data.count) || 0;
        const lName = data.listName || "Chloe List";
        if (activeMid && count > 0) {
          updateMissionChatTurn(activeMid, {
            appendSteps: [`Imported ${count} leads → list "${lName}"`],
          });
        }
        if (data.workspaceId) {
          void syncImportedWorkspaceProspects(data.workspaceId);
        }
        return;
      }

      if (data.source === "voicel-chloe-mission-complete") {
        const mid = data.missionId || activeRunningMissionIdRef.current || "";
        const continuation = pendingContinuationsRef.current.get(mid);
        pendingContinuationsRef.current.delete(mid);
        if (activeRunningMissionIdRef.current === mid) {
          activeRunningMissionIdRef.current = null;
        }

        const totalImported = Number(data.totalImported) || 0;
        const listsCreated = Array.isArray(data.listsCreated)
          ? data.listsCreated
          : [];
        const targetWsId =
          continuation?.workspaceId || data.workspaceId || activeCell.id;
        const targetWsName = continuation?.workspaceName || activeCell.name;

        updateMissionChatTurn(mid, {
          isLiveRunning: true,
          liveStatusLine: `Scrape finished (${totalImported} leads across ${
            listsCreated.length || 1
          } list(s)) · syncing Cell & running Dedupe + Chunked Carrier Verify...`,
        });

        await syncImportedWorkspaceProspects(targetWsId);
        await new Promise((r) => window.setTimeout(r, 700));

        const postScrapeSteps: string[] = [
          `Auto-Scrape Complete: ${totalImported} total leads imported across ${
            listsCreated.length || 1
          } list(s) into ${targetWsName}`,
        ];

        let removedDupes = 0;
        let mergedFields = 0;
        if (continuation?.runDedupe) {
          const dedupeRes = scanAndCleanDuplicates({
            workspaceId: targetWsId,
            listName: continuation.verifySms?.listName || "All",
          });
          removedDupes = dedupeRes.removedCount;
          mergedFields = dedupeRes.enrichedFieldsCount;
          postScrapeSteps.push(
            `Pre-Verify Dedupe: ${removedDupes} duplicate(s) removed · ${mergedFields} field(s) smart-merged`
          );
        }

        let verifiedCount = 0;
        let cachedHits = 0;
        let liveVerifyCost = 0;
        if (
          continuation?.verifySms?.enabled &&
          continuation.verifySms.maxCount > 0
        ) {
          updateMissionChatTurn(mid, {
            isLiveRunning: true,
            liveStatusLine: `Verifying up to ${continuation.verifySms.maxCount.toLocaleString()} phone numbers in 50-number chunks...`,
          });

          const vRes = await verifyProspectsBatch({
            workspaceId: targetWsId,
            maxCount: continuation.verifySms.maxCount,
            listName: continuation.verifySms.listName,
          });
          verifiedCount = vRes.totalProcessed;
          cachedHits = vRes.cacheHits;
          liveVerifyCost = vRes.estimatedCostUsd;
          postScrapeSteps.push(
            `SMS Carrier Verify: ${verifiedCount.toLocaleString()} checked (${cachedHits.toLocaleString()} cached $0 · $${liveVerifyCost.toFixed(
              3
            )} live)`
          );
        }

        if (continuation?.openTicket) {
          const tkt = createSupportTicket(continuation.openTicket);
          postScrapeSteps.push(`Opened Support Ticket ${tkt.ticketNumber}`);
        }

        const finishMsg = `Hey! Chloe here — just finished scraping & importing ${totalImported} leads into ${targetWsName}, scrubbed ${removedDupes} duplicates, and verified ${verifiedCount} numbers! Let's make dat money now!`;
        postScrapeSteps.push(finishMsg);

        updateMissionChatTurn(mid, {
          appendSteps: postScrapeSteps,
          isLiveRunning: false,
          liveStatusLine: undefined,
        });

        pushNotification({
          kind: "chloe",
          title: `AI Chloe Finished: ${
            continuation?.missionTitle || "Autonomous Scrape & Verify"
          }`,
          body: finishMsg,
          badge: "AI Chloe ✓",
          href: "/prospects",
          workspaceId: targetWsId,
        });

        showToast(finishMsg);

        fetch("/api/chloe/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            missionTitle:
              continuation?.missionTitle || "Autonomous Pipeline Complete",
            workspaceName: targetWsName,
            city: continuation?.city || "",
            totalImported,
            listsCreated,
            duplicatesRemoved: removedDupes,
            verifiedCount,
            cachedHits,
            liveVerifyCostUsd: liveVerifyCost,
            message: finishMsg,
          }),
        }).catch(() => {
          // Optional Telegram ping
        });

        if (continuation?.navigateTo) {
          router.push(continuation.navigateTo);
        } else if (
          typeof window !== "undefined" &&
          window.location.pathname === "/prospects"
        ) {
          await syncImportedWorkspaceProspects(targetWsId);
        }
      }
    };

    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [
    activeCell.id,
    activeCell.name,
    createSupportTicket,
    pushNotification,
    router,
    scanAndCleanDuplicates,
    showToast,
    syncImportedWorkspaceProspects,
    updateMissionChatTurn,
    verifyProspectsBatch,
  ]);

  useEffect(() => {
    if (!pendingCellNucleusSync) return;
    const found = clientCells.find(
      (c) =>
        c.name.toLowerCase() === pendingCellNucleusSync.cellName.toLowerCase()
    );
    if (!found) return;

    const timer = window.setTimeout(() => {
      switchCell(found.id);
      updateCellNucleus(found.id, pendingCellNucleusSync.nucleus);
      setPendingCellNucleusSync(null);
    }, 180);

    return () => window.clearTimeout(timer);
  }, [clientCells, pendingCellNucleusSync, switchCell, updateCellNucleus]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const dispatchExtensionScrapeWithFallback = (params: {
    missionId: string;
    targetWorkspaceId: string;
    targetWorkspaceName: string;
    city: string;
    queries: string[];
    maxLeadsPerQuery: number;
    runDedupe: boolean;
    verifyCap: number;
  }): { label: string; url: string }[] => {
    const links = params.queries.map((q) => {
      const full = `${q} ${params.city}`.trim();
      return {
        label: full,
        url: `https://www.google.com/maps/search/${encodeURIComponent(full)}`,
      };
    });

    if (typeof window !== "undefined") {
      window.postMessage(
        {
          source: "voicel-chloe-auto-scrape",
          missionId: params.missionId,
          workspaceId: params.targetWorkspaceId,
          targetWorkspaceId: params.targetWorkspaceId,
          targetWorkspaceName: params.targetWorkspaceName,
          city: params.city,
          queries: params.queries,
          targetMax: params.maxLeadsPerQuery,
          maxLeadsPerQuery: params.maxLeadsPerQuery,
          dropNoPhone: autoDeleteNoPhoneOnImport,
          autoDedupe: params.runDedupe,
          runDedupeAfter: params.runDedupe,
          autoVerify: params.verifyCap > 0,
          verifyLimit: params.verifyCap,
          verifyPhoneCap: params.verifyCap,
        },
        "*"
      );

      window.setTimeout(() => {
        if (!extensionAckRef.current.has(params.missionId) && links[0]) {
          updateMissionChatTurn(params.missionId, {
            isLiveRunning: true,
            liveStatusLine:
              "Opened Google Maps auto-extract tab (tip: reload chrome://extensions & refresh this Voicel tab for multi-query chaining).",
          });
          const fallbackParams = new URLSearchParams({
            voicel_auto: "1",
            voicel_target: String(params.maxLeadsPerQuery || 200),
            voicel_ws: params.targetWorkspaceId || "house",
            voicel_list: `${links[0].label} · Chloe`,
          });
          const fallbackUrl = `${links[0].url}?${fallbackParams.toString()}#voicel_chloe=1`;
          window.open(fallbackUrl, "_blank", "noopener,noreferrer");
        }
      }, 1400);
    }

    return links;
  };

  const executePlanFromChloe = async (plan: ChloeApiPlan) => {
    const executedSteps: string[] = [];
    let mapsQuickLinks: { label: string; url: string }[] = [];
    let activeMissionId: string | undefined;
    let waitingForExtension = false;

    let resolvedCellId = activeCell.id;
    let resolvedCellName = activeCell.name;

    if (plan.targetCell.mode === "create_new" && plan.targetCell.cellName) {
      const nucSeed = plan.steps.updateNucleus;
      const created = createClientCell({
        name: plan.targetCell.cellName,
        niche:
          nucSeed?.niche ||
          plan.targetCell.newCellNiche ||
          "Client Growth Cell",
        monthlyRetainerUsd: plan.targetCell.newCellRetainerUsd || 2500,
        coreOffer:
          nucSeed?.coreOffer ||
          "schedule a priority consultation slot right away",
        icpSummary: nucSeed?.icpSummary,
        bookingLink: nucSeed?.bookingLink,
      });
      resolvedCellId = created.id;
      resolvedCellName = created.name;
      executedSteps.push(`Created isolated Client Cell "${created.name}"`);

      if (nucSeed) {
        setPendingCellNucleusSync({
          cellName: created.name,
          nucleus: {
            ...nucSeed,
            businessName:
              nucSeed.businessName === "Client Growth Cell"
                ? created.name
                : nucSeed.businessName,
          },
        });
      }
    } else if (
      plan.targetCell.mode === "existing" &&
      plan.targetCell.cellId &&
      plan.targetCell.cellId !== activeCell.id
    ) {
      const match = clientCells.find((c) => c.id === plan.targetCell.cellId);
      if (match) {
        resolvedCellId = match.id;
        resolvedCellName = match.name;
        if (plan.schedule.deployMode === "now") {
          switchCell(match.id);
          executedSteps.push(`Switched workspace → "${match.name}"`);
        }
      }
    }

    if (plan.schedule.deployMode === "scheduled") {
      const queued = scheduleChloeMission({
        title: plan.missionTitle,
        promptSummary: plan.reply,
        targetWorkspaceId: resolvedCellId,
        targetWorkspaceName: resolvedCellName,
        targetListName: plan.steps.verifySms?.listName || undefined,
        scheduledForIso: plan.schedule.scheduledForIso,
        repeatDaily: plan.schedule.repeatDaily,
        nucleusPatch: plan.steps.updateNucleus || undefined,
        scrapeConfig: plan.steps.scrapePlan || undefined,
        runDedupe: plan.steps.runDedupe,
        verifyPhoneCap: plan.steps.verifySms?.enabled
          ? plan.steps.verifySms.maxCount
          : 0,
      });

      executedSteps.push(
        `Scheduled autonomous mission (${queued.title}) for ${plan.schedule.humanWhen}`
      );
      return {
        executedSteps,
        mapsQuickLinks,
        scheduledBadge: plan.schedule.humanWhen,
        missionId: undefined,
        waitingForExtension: false,
      };
    }

    if (plan.steps.updateNucleus && plan.targetCell.mode !== "create_new") {
      updateCellNucleus(resolvedCellId, plan.steps.updateNucleus);
      executedSteps.push(
        `Synced Offer Nucleus (${plan.steps.updateNucleus.niche}) in ${resolvedCellName}`
      );
    } else if (
      plan.steps.updateNucleus &&
      plan.targetCell.mode === "create_new"
    ) {
      executedSteps.push(
        `Synced Offer Nucleus (${plan.steps.updateNucleus.niche}) into new Cell`
      );
    }

    if (plan.steps.scrapePlan) {
      updateScrapePlanner({
        activeCity: plan.steps.scrapePlan.city,
        customQueries: Array.from(
          new Set([
            ...(scrapePlanner.customQueries || []),
            ...plan.steps.scrapePlan.queries,
          ])
        ),
      });
      executedSteps.push(
        `Loaded ${plan.steps.scrapePlan.queries.length} ordered scrape queries for ${plan.steps.scrapePlan.city}`
      );

      if (plan.steps.scrapePlan.pushViaExtension) {
        const runId = makeChloeId("live");
        activeMissionId = runId;
        activeRunningMissionIdRef.current = runId;
        waitingForExtension = true;

        pendingContinuationsRef.current.set(runId, {
          missionId: runId,
          missionTitle: plan.missionTitle,
          workspaceId: resolvedCellId,
          workspaceName: resolvedCellName,
          city: plan.steps.scrapePlan.city,
          queries: plan.steps.scrapePlan.queries,
          runDedupe: plan.steps.runDedupe,
          verifySms: plan.steps.verifySms,
          openTicket: plan.steps.openTicket,
          navigateTo: plan.steps.navigateTo,
        });

        mapsQuickLinks = dispatchExtensionScrapeWithFallback({
          missionId: runId,
          targetWorkspaceId: resolvedCellId,
          targetWorkspaceName: resolvedCellName,
          city: plan.steps.scrapePlan.city,
          queries: plan.steps.scrapePlan.queries,
          maxLeadsPerQuery: plan.steps.scrapePlan.maxLeadsPerQuery,
          runDedupe: plan.steps.runDedupe,
          verifyCap: plan.steps.verifySms?.enabled
            ? plan.steps.verifySms.maxCount
            : 0,
        });

        executedSteps.push(
          `Dispatched Chrome Extractor hands-free scrape (#1 → #${plan.steps.scrapePlan.queries.length} × ${plan.steps.scrapePlan.maxLeadsPerQuery} target → ${resolvedCellName})`
        );

        return {
          executedSteps,
          mapsQuickLinks,
          scheduledBadge: undefined,
          missionId: activeMissionId,
          waitingForExtension: true,
        };
      } else {
        mapsQuickLinks = plan.steps.scrapePlan.queries.map((q) => {
          const full = `${q} ${plan.steps.scrapePlan!.city}`.trim();
          return {
            label: full,
            url: `https://www.google.com/maps/search/${encodeURIComponent(
              full
            )}`,
          };
        });
      }
    }

    if (plan.steps.runDedupe) {
      const dedupeRes = scanAndCleanDuplicates({
        workspaceId: resolvedCellId,
        listName: plan.steps.verifySms?.listName || "All",
      });
      executedSteps.push(
        `Pre-Verify Dedupe: ${dedupeRes.removedCount} duplicate(s) removed · ${dedupeRes.enrichedFieldsCount} field(s) smart-merged`
      );
    }

    if (plan.steps.verifySms?.enabled && plan.steps.verifySms.maxCount > 0) {
      const vRes = await verifyProspectsBatch({
        workspaceId: resolvedCellId,
        maxCount: plan.steps.verifySms.maxCount,
        listName: plan.steps.verifySms.listName,
      });
      executedSteps.push(
        `SMS Carrier Verify: ${vRes.totalProcessed.toLocaleString()} checked (${vRes.cacheHits.toLocaleString()} cached $0 · $${vRes.estimatedCostUsd.toFixed(
          3
        )} live)`
      );
    }

    if (plan.steps.openTicket) {
      const tkt = createSupportTicket(plan.steps.openTicket);
      executedSteps.push(`Opened Support Ticket ${tkt.ticketNumber}`);
    }

    if (executedSteps.length > 0 && !waitingForExtension) {
      pushNotification({
        kind: "chloe",
        title: `AI Chloe Executed: ${plan.missionTitle}`,
        body: executedSteps.join(" · "),
        badge: "AI Chloe ✓",
        href: "/prospects",
        workspaceId: resolvedCellId,
      });
    }

    if (plan.steps.navigateTo) {
      router.push(plan.steps.navigateTo);
    }

    return {
      executedSteps,
      mapsQuickLinks,
      scheduledBadge: undefined,
      missionId: activeMissionId,
      waitingForExtension,
    };
  };

  const handleSendCommand = async (overrideText?: string) => {
    const clean = (overrideText ?? inputDraft).trim();
    if (!clean || isThinking) return;

    const userTurn: ChloeChatTurn = {
      id: makeChloeId("u"),
      role: "user",
      text: clean,
      timestamp: nowTimeLabel(),
    };
    setMessages((prev) => [...prev, userTurn]);
    if (!overrideText) setInputDraft("");
    setIsThinking(true);

    try {
      const res = await fetch("/api/chloe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          context: {
            activeCellId: activeCell.id,
            activeCellName: activeCell.name,
            activeCellType: activeCell.type,
            activeNiche: activeCell.niche,
            clientCells: clientCells.map((c) => ({
              id: c.id,
              name: c.name,
              niche: c.niche,
              type: c.type,
            })),
            availableLists: availableLists.allLists,
            orderedScrapeListName: activeOrderedScrapeList.name,
            orderedScrapeQueries: activeOrderedScrapeList.queries,
            prospectsCount: prospects.length,
            unverifiedCount,
            duplicateCount: duplicateScanPreview.duplicateCount,
            activeScrapeCity: scrapePlanner.activeCity,
            clientNowIso: currentIsoTimestamp(),
          },
        }),
      });

      const plan = (await res.json()) as ChloeApiPlan;
      let execResult: {
        executedSteps: string[];
        mapsQuickLinks: { label: string; url: string }[];
        scheduledBadge?: string;
        missionId?: string;
        waitingForExtension?: boolean;
      } = { executedSteps: [], mapsQuickLinks: [] };

      if (plan.ok && plan.autoExecute) {
        execResult = await executePlanFromChloe(plan);
      }

      const chloeTurn: ChloeChatTurn = {
        id: makeChloeId("c"),
        role: "chloe",
        text:
          plan.reply ||
          "Done! Everything requested has been synced to your workspace.",
        timestamp: nowTimeLabel(),
        missionId: execResult.missionId,
        isLiveRunning: Boolean(execResult.waitingForExtension),
        liveStatusLine: execResult.waitingForExtension
          ? "Waiting for Chrome Extractor to finish scraping & importing before running Dedupe + Chunked SMS Verify..."
          : undefined,
        executedSteps:
          execResult.executedSteps.length > 0
            ? execResult.executedSteps
            : undefined,
        mapsQuickLinks:
          execResult.mapsQuickLinks.length > 0
            ? execResult.mapsQuickLinks
            : undefined,
        scheduledBadge: execResult.scheduledBadge,
      };
      setMessages((prev) => [...prev, chloeTurn]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeChloeId("c-err"),
          role: "chloe",
          text: "Hit a brief network hiccup — switch to the 5-Step Builder tab right above to deploy or schedule the pipeline directly!",
          timestamp: nowTimeLabel(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleDeployVisualBuilder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeployingBuilder) return;

    if (
      builderTargetCellId === "__create_new__" &&
      !builderNewCellName.trim()
    ) {
      showToast("Enter a name for the new Agency Client Cell");
      return;
    }

    setIsDeployingBuilder(true);
    try {
      const chosenPlaybook =
        builderPlaybookId !== "keep_current"
          ? syncedPlaybooks.find((p) => p.id === builderPlaybookId) || null
          : null;

      const chosenScrapeList =
        builderScrapeSource === "__playbook__" && chosenPlaybook
          ? chosenPlaybook.scrapeQueries
          : syncedScrapeLists.find((sl) => sl.id === builderScrapeSource)
              ?.queries || activeOrderedScrapeList.queries;

      const targetMode: "active" | "existing" | "create_new" =
        builderTargetCellId === "__create_new__"
          ? "create_new"
          : builderTargetCellId === "__active__" ||
              builderTargetCellId === activeCell.id
            ? "active"
            : "existing";

      const targetCellObj = clientCells.find(
        (c) => c.id === builderTargetCellId
      );

      const resolvedName =
        targetMode === "create_new"
          ? builderNewCellName.trim()
          : targetMode === "existing" && targetCellObj
            ? targetCellObj.name
            : activeCell.name;

      const parsedFuture = new Date(builderScheduleLocal);
      const validFutureIso = !Number.isNaN(parsedFuture.getTime())
        ? parsedFuture.toISOString()
        : plusOneHourIsoTimestamp();

      const nucleusToApply = chosenPlaybook
        ? chosenPlaybook.id === "client_fulfillment_dfy"
          ? { ...chosenPlaybook.nucleus, businessName: resolvedName }
          : chosenPlaybook.nucleus
        : null;

      const syntheticPlan: ChloeApiPlan = {
        ok: true,
        source: "smart_parser",
        reply:
          builderDeployMode === "scheduled"
            ? `Scheduled 5-Step Autonomous Pipeline for ${resolvedName}.`
            : `Deployed 5-Step Autonomous Pipeline inside ${resolvedName}.`,
        missionTitle: `${
          chosenPlaybook ? chosenPlaybook.title : "Custom Pipeline"
        } · ${builderCity}`,
        autoExecute: true,
        targetCell: {
          mode: targetMode,
          cellId:
            targetMode === "existing" ? builderTargetCellId : activeCell.id,
          cellName: resolvedName,
          newCellNiche: nucleusToApply?.niche || "Client Growth Cell",
          newCellRetainerUsd: chosenPlaybook?.suggestedRetainerUsd || 2500,
        },
        steps: {
          updateNucleus: nucleusToApply,
          scrapePlan: builderEnableScrape
            ? {
                city: builderCity.trim() || "Las Vegas, NV",
                queries:
                  chosenScrapeList.length > 0
                    ? chosenScrapeList
                    : ["marketing agency"],
                maxLeadsPerQuery: builderMaxPerQuery,
                pushViaExtension: builderAutoPushExt,
              }
            : null,
          runDedupe: builderRunDedupe,
          verifySms:
            builderEnableVerify && resolvedBuilderVerifyCap > 0
              ? {
                  enabled: true,
                  maxCount: resolvedBuilderVerifyCap,
                  listName:
                    builderVerifyList !== "All" ? builderVerifyList : undefined,
                }
              : null,
          openTicket: null,
          navigateTo: null,
        },
        schedule: {
          deployMode: builderDeployMode,
          scheduledForIso:
            builderDeployMode === "scheduled"
              ? validFutureIso
              : currentIsoTimestamp(),
          repeatDaily:
            builderDeployMode === "scheduled" ? builderRepeatDaily : false,
          humanWhen:
            builderDeployMode === "scheduled"
              ? `${builderRepeatDaily ? "Daily · " : ""}${new Date(
                  validFutureIso
                ).toLocaleString([], {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}`
              : "Immediately (Live Execution)",
        },
      };

      const res = await executePlanFromChloe(syntheticPlan);

      setMessages((prev) => [
        ...prev,
        {
          id: makeChloeId("b"),
          role: "chloe",
          text: syntheticPlan.reply,
          timestamp: nowTimeLabel(),
          missionId: res.missionId,
          isLiveRunning: Boolean(res.waitingForExtension),
          liveStatusLine: res.waitingForExtension
            ? "Waiting for Chrome Extractor to finish scraping & importing all ordered queries before running Dedupe + Verify..."
            : undefined,
          executedSteps: res.executedSteps,
          mapsQuickLinks:
            res.mapsQuickLinks.length > 0 ? res.mapsQuickLinks : undefined,
          scheduledBadge: res.scheduledBadge,
        },
      ]);

      setBuilderNewCellName("");
      setTab(builderDeployMode === "scheduled" ? "queue" : "chat");
    } finally {
      setIsDeployingBuilder(false);
    }
  };

  if (!isOpen && isMinimizedBadge) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsMinimizedBadge(false);
          setIsOpen(true);
        }}
        title="Open AI Chloe Autonomous Operator"
        className="fixed bottom-4 right-4 z-40 w-11 h-11 rounded-full bg-[#11151A] hover:bg-[#172126] border-2 border-[#2DD4BF] shadow-2xl flex items-center justify-center text-[#2DD4BF] cursor-pointer transition-transform hover:scale-105"
      >
        <Sparkles className="w-5 h-5" />
        {scheduledMissionsCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2DD4BF] text-[#0B0D10] font-mono text-[9px] font-extrabold flex items-center justify-center">
            {scheduledMissionsCount}
          </span>
        )}
      </button>
    );
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1 rounded-full bg-[#0E1518]/95 backdrop-blur-md border border-[#2DD4BF]/55 pl-3.5 pr-1.5 py-1.5 shadow-2xl">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 text-left cursor-pointer pr-1.5 group"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#2DD4BF]" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-extrabold text-white group-hover:text-[#2DD4BF] transition-colors">
                AI Chloe
              </span>
              <span className="px-1.5 py-0.2 rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF] font-mono text-[9px] font-bold uppercase">
                Operator
              </span>
              {scheduledMissionsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-[#0B0D10] font-mono text-[9px] font-extrabold">
                  {scheduledMissionsCount} sched
                </span>
              )}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setIsMinimizedBadge(true)}
          title="Minimize pill to icon"
          className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
        >
          <Minimize2 className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-md max-h-[84vh] rounded-3xl border border-[#2DD4BF]/45 bg-[#0E1217]/98 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden">
      <div className="px-4 py-3.5 bg-[#11181C] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#2DD4BF]/18 border border-[#2DD4BF]/45 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-extrabold text-white">
                AI Chloe · Autonomous Operator
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-400/15 text-emerald-300 font-mono text-[9px] font-bold">
                {Object.keys(extensionAckIds).length > 0
                  ? "Extractor Linked"
                  : "Live OS"}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate">
              Cell: <strong className="text-[#2DD4BF]">{activeCell.name}</strong>{" "}
              · {prospects.length.toLocaleString()} leads ·{" "}
              {unverifiedCount.toLocaleString()} unverified
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setIsMinimizedBadge(true);
            }}
            title="Minimize to compact icon"
            className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-white cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            title="Collapse AI Chloe"
            className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Chunked Verification Banner inside Chloe if Running */}
      {isVerifyingBatch && batchVerifyProgress && (
        <div className="px-3.5 py-2 bg-[#0D1A1D] border-b border-[#2DD4BF]/35 flex items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex items-center gap-1.5 font-mono text-slate-200 truncate">
            <Loader2 className="w-3.5 h-3.5 text-[#2DD4BF] animate-spin shrink-0" />
            <span>
              Verifying{" "}
              <strong className="text-white">
                {batchVerifyProgress.processed.toLocaleString()}/
                {batchVerifyProgress.total.toLocaleString()}
              </strong>{" "}
              ({batchVerifyProgress.cacheHits} cached $0)
            </span>
          </div>
          <button
            type="button"
            onClick={cancelBatchVerification}
            className="inline-flex items-center gap-1 rounded bg-rose-500 hover:bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white cursor-pointer shrink-0"
          >
            <Square className="w-2.5 h-2.5 fill-white" />
            <span>Stop</span>
          </button>
        </div>
      )}

      {/* 3-Mode Tab Bar */}
      <div className="grid grid-cols-3 gap-1 p-2 bg-[#0B0D10] border-b border-white/8 text-[11px] shrink-0">
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 font-bold cursor-pointer transition-colors ${
            tab === "chat"
              ? "bg-[#2DD4BF] text-[#0B0D10]"
              : "text-slate-300 hover:text-white hover:bg-white/6"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Ask Chloe</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("builder")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 font-bold cursor-pointer transition-colors ${
            tab === "builder"
              ? "bg-[#2DD4BF] text-[#0B0D10]"
              : "text-slate-300 hover:text-white hover:bg-white/6"
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>5-Step Builder</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("queue")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 font-bold cursor-pointer transition-colors ${
            tab === "queue"
              ? "bg-[#2DD4BF] text-[#0B0D10]"
              : "text-slate-300 hover:text-white hover:bg-white/6"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Queue ({chloeMissions.length})</span>
        </button>
      </div>

      {tab === "chat" && (
        <>
          <div
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs max-h-96"
          >
            {messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl p-3 space-y-2 border ${
                      isUser
                        ? "bg-[#1A222C] border-white/15 text-white"
                        : "bg-[#11191D] border-[#2DD4BF]/35 text-slate-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 font-mono text-[10px]">
                      <span
                        className={
                          isUser
                            ? "text-slate-300 font-bold"
                            : "text-[#2DD4BF] font-bold"
                        }
                      >
                        {isUser ? "You" : "AI Chloe"}
                      </span>
                      <span className="text-slate-500">{m.timestamp}</span>
                    </div>

                    <p className="leading-relaxed whitespace-pre-line">
                      {m.text}
                    </p>

                    {m.scheduledBadge && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/35 font-mono text-[10px] font-bold text-amber-300">
                        <Calendar className="w-3 h-3" />
                        <span>Scheduled: {m.scheduledBadge}</span>
                      </div>
                    )}

                    {m.executedSteps && m.executedSteps.length > 0 && (
                      <div className="rounded-xl bg-[#0B0D10] border border-white/10 p-2.5 space-y-1.5">
                        <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                          Autonomous Execution Log
                        </div>
                        {m.executedSteps.map((st, idx) => (
                          <div
                            key={`${m.id}-step-${idx}`}
                            className="flex items-start gap-1.5 text-[11px] text-emerald-200"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0 mt-0.5" />
                            <span>{st}</span>
                          </div>
                        ))}

                        {m.liveStatusLine && (
                          <div className="pt-1.5 mt-1 border-t border-white/8 flex items-start gap-1.5 text-[11px] text-amber-200">
                            {m.isLiveRunning ? (
                              <Loader2 className="w-3.5 h-3.5 text-amber-300 animate-spin shrink-0 mt-0.5" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                            )}
                            <span>{m.liveStatusLine}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {m.mapsQuickLinks && m.mapsQuickLinks.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {m.mapsQuickLinks.slice(0, 4).map((lnk) => (
                          <a
                            key={lnk.url}
                            href={lnk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border border-[#2DD4BF]/35 px-2 py-1 font-mono text-[10px] font-bold text-[#2DD4BF]"
                          >
                            <MapPin className="w-2.5 h-2.5" />
                            <span className="truncate max-w-44">
                              {lnk.label}
                            </span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isThinking && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#11191D] border border-[#2DD4BF]/30 px-3 py-2 text-xs text-[#2DD4BF]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Chloe is orchestrating your Cell pipeline...</span>
              </div>
            )}
          </div>

          <div className="px-3 py-2 bg-[#0B0D10] border-t border-white/8 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {QUICK_POWER_PROMPTS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={isThinking}
                onClick={() => void handleSendCommand(chip.command)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#11151A] hover:bg-[#2DD4BF]/15 border border-white/10 hover:border-[#2DD4BF]/40 px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:text-[#2DD4BF] whitespace-nowrap cursor-pointer shrink-0"
              >
                <Zap className="w-2.5 h-2.5 text-[#2DD4BF]" />
                <span>{chip.label}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendCommand();
            }}
            className="p-3 bg-[#11151A] border-t border-white/10 flex items-end gap-2 shrink-0"
          >
            <textarea
              rows={2}
              value={inputDraft}
              onChange={(e) => setInputDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendCommand();
                }
              }}
              placeholder="e.g. Load No-Website Playbook, scrape 200 Houston roofers into House, dedupe & verify 250 SMS numbers..."
              className="flex-1 bg-[#0B0D10] border border-white/12 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#2DD4BF] resize-none"
            />
            <button
              type="submit"
              disabled={!inputDraft.trim() || isThinking}
              className="rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold p-3 cursor-pointer"
              title="Run AI Chloe Command"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}

      {/* =========================================================
          MODE 2: VISUAL 5-STEP AUTONOMOUS PIPELINE BUILDER & SCHEDULER
          ========================================================= */}
      {tab === "builder" && (
        <form
          onSubmit={(e) => void handleDeployVisualBuilder(e)}
          className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs"
        >
          <div className="rounded-2xl bg-[#11151A] border border-white/10 p-3.5 space-y-2">
            <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Target Solo / House or Agency Client Cell</span>
            </label>
            <select
              value={builderTargetCellId}
              onChange={(e) => setBuilderTargetCellId(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#2DD4BF]"
            >
              <option value="__active__">
                Current Active Cell ({activeCell.name})
              </option>
              {clientCells.map((cell) => (
                <option key={cell.id} value={cell.id}>
                  {cell.type === "house"
                    ? `★ House: ${cell.name}`
                    : `Client Cell: ${cell.name}`}
                </option>
              ))}
              <option value="__create_new__">
                + Auto-Create New Isolated Client Cell...
              </option>
            </select>

            {builderTargetCellId === "__create_new__" && (
              <input
                type="text"
                value={builderNewCellName}
                onChange={(e) => setBuilderNewCellName(e.target.value)}
                placeholder="New Client Cell Name (e.g. Miami Luxe MedSpa)..."
                className="w-full bg-[#0B0D10] border border-[#2DD4BF]/45 rounded-xl px-3 py-2 text-xs text-white outline-none"
                required
              />
            )}
          </div>

          {/* Step 1: Synced Editable Offer Playbooks */}
          <div className="rounded-2xl bg-[#11151A] border border-white/10 p-3.5 space-y-2">
            <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300 block">
              Step 1 · Offer Nucleus Playbook (Synced From /nucleus)
            </label>
            <select
              value={builderPlaybookId}
              onChange={(e) => setBuilderPlaybookId(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
            >
              {syncedPlaybooks.map((pb) => (
                <option key={pb.id} value={pb.id}>
                  {pb.title} ({pb.badge})
                </option>
              ))}
              <option value="keep_current">
                Keep Cell&apos;s Existing Offer Nucleus
              </option>
            </select>
          </div>

          {/* Step 2 & 3: Ordered Scrape List (#1 -> #N) + Chrome Extension Auto-Push */}
          <div className="rounded-2xl bg-[#11151A] border border-white/10 p-3.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Step 2 &amp; 3 · Ordered Scrape List (#1 → #N) + Auto-Push
              </span>
              <input
                type="checkbox"
                checked={builderEnableScrape}
                onChange={(e) => setBuilderEnableScrape(e.target.checked)}
                className="accent-[#2DD4BF] w-4 h-4"
              />
            </label>

            {builderEnableScrape && (
              <>
                <select
                  value={builderScrapeSource}
                  onChange={(e) => setBuilderScrapeSource(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
                >
                  {syncedScrapeLists.map((sl) => (
                    <option key={sl.id} value={sl.id}>
                      Ordered List: {sl.name} ({sl.queries.length} queries)
                    </option>
                  ))}
                  {builderPlaybookId !== "keep_current" && (
                    <option value="__playbook__">
                      Use Selected Playbook&apos;s Default Queries
                    </option>
                  )}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={builderCity}
                    onChange={(e) => setBuilderCity(e.target.value)}
                    placeholder="City, ST (e.g. Miami, FL)"
                    className="bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                  <select
                    value={builderMaxPerQuery}
                    onChange={(e) =>
                      setBuilderMaxPerQuery(Number(e.target.value))
                    }
                    className="bg-[#0B0D10] border border-white/12 rounded-xl px-2.5 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  >
                    <option value={100}>100 leads / query</option>
                    <option value={200}>200 leads / query</option>
                    <option value={300}>300 leads / query</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={builderAutoPushExt}
                    onChange={(e) => setBuilderAutoPushExt(e.target.checked)}
                    className="accent-[#2DD4BF] w-3.5 h-3.5"
                  />
                  <span>
                    Auto-scrape &amp; push into Cell via Voicel Chrome Extractor
                  </span>
                </label>
              </>
            )}
          </div>

          {/* Step 4 & 5: Pre-Verify Dedupe + Unlimited Chunked SMS Verification */}
          <div className="rounded-2xl bg-[#11151A] border border-white/10 p-3.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Step 4 · Smart-Merge &amp; Remove Duplicates First</span>
              </span>
              <input
                type="checkbox"
                checked={builderRunDedupe}
                onChange={(e) => setBuilderRunDedupe(e.target.checked)}
                className="accent-[#2DD4BF] w-4 h-4"
              />
            </label>

            <div className="pt-2 border-t border-white/8 space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Step 5 · Unlimited Chunked SMS / Mobile Verify
                </span>
                <input
                  type="checkbox"
                  checked={builderEnableVerify}
                  onChange={(e) => setBuilderEnableVerify(e.target.checked)}
                  className="accent-[#2DD4BF] w-4 h-4"
                />
              </label>

              {builderEnableVerify && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={builderVerifyPreset}
                      onChange={(e) =>
                        setBuilderVerifyPreset(
                          e.target.value as ChloeVerifyPreset
                        )
                      }
                      className="bg-[#0B0D10] border border-white/12 rounded-xl px-2.5 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
                    >
                      <option value="50">50 numbers ($0.20 max)</option>
                      <option value="100">100 numbers ($0.40 max)</option>
                      <option value="250">250 numbers ($1.00 max)</option>
                      <option value="500">500 numbers ($2.00 max)</option>
                      <option value="all">
                        All Unverified (50/chunk loop)
                      </option>
                      <option value="custom">Custom # Count...</option>
                    </select>

                    <select
                      value={builderVerifyList}
                      onChange={(e) => setBuilderVerifyList(e.target.value)}
                      className="bg-[#0B0D10] border border-white/12 rounded-xl px-2.5 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    >
                      <option value="All">All Unverified in Cell</option>
                      {availableLists.masterLists.map((ml) => (
                        <option key={ml} value={ml}>
                          List: {ml}
                        </option>
                      ))}
                      {availableLists.channelSubLists.map((cl) => (
                        <option key={cl} value={cl}>
                          {cl}
                        </option>
                      ))}
                    </select>
                  </div>

                  {builderVerifyPreset === "custom" && (
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      value={builderCustomVerifyCap}
                      onChange={(e) =>
                        setBuilderCustomVerifyCap(e.target.value)
                      }
                      placeholder="Enter custom phone count (e.g. 350)"
                      className="w-full bg-[#0B0D10] border border-[#2DD4BF]/45 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none"
                    />
                  )}
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[#11151A] border border-white/10 p-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5 bg-[#0B0D10] p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setBuilderDeployMode("now")}
                className={`py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  builderDeployMode === "now"
                    ? "bg-[#2DD4BF] text-[#0B0D10]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Deploy Right Now
              </button>
              <button
                type="button"
                onClick={() => setBuilderDeployMode("scheduled")}
                className={`py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  builderDeployMode === "scheduled"
                    ? "bg-amber-300 text-[#0B0D10]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Schedule Time
              </button>
            </div>

            {builderDeployMode === "scheduled" && (
              <div className="space-y-2 pt-1">
                <input
                  type="datetime-local"
                  value={builderScheduleLocal}
                  onChange={(e) => setBuilderScheduleLocal(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-amber-400/45 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  required
                />
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={builderRepeatDaily}
                    onChange={(e) => setBuilderRepeatDaily(e.target.checked)}
                    className="accent-amber-300 w-3.5 h-3.5"
                  />
                  <span>
                    Repeat daily at this time (automated 1,334/day pipeline)
                  </span>
                </label>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isDeployingBuilder}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 font-extrabold text-xs cursor-pointer shadow-lg ${
              builderDeployMode === "scheduled"
                ? "bg-amber-300 hover:bg-amber-200 text-[#0B0D10]"
                : "bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10]"
            }`}
          >
            {isDeployingBuilder ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : builderDeployMode === "scheduled" ? (
              <Calendar className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4 stroke-[2.5]" />
            )}
            <span>
              {builderDeployMode === "scheduled"
                ? "Schedule 5-Step Autonomous Pipeline"
                : "Deploy 5-Step Autonomous Pipeline Now"}
            </span>
          </button>
        </form>
      )}

      {tab === "queue" && (
        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs max-h-108">
          {chloeMissions.length === 0 ? (
            <div className="py-12 text-center space-y-2.5">
              <Clock className="w-6 h-6 text-[#2DD4BF] mx-auto" />
              <div className="font-bold text-white">
                No scheduled missions queued yet
              </div>
              <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                Schedule a morning ordered city scrape, duplicate scrub &amp;
                chunked SMS verification in{" "}
                <strong className="text-white">Ask Chloe</strong> or the{" "}
                <strong className="text-white">5-Step Builder</strong>.
              </p>
            </div>
          ) : (
            chloeMissions.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-[#11151A] border border-white/10 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[9px] font-extrabold uppercase ${
                          m.status === "completed"
                            ? "bg-emerald-400/15 text-emerald-300"
                            : m.status === "running"
                              ? "bg-[#2DD4BF] text-[#0B0D10]"
                              : m.status === "failed"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-amber-400/15 text-amber-300"
                        }`}
                      >
                        {m.status}
                        {m.repeatDaily ? " · Daily" : ""}
                      </span>
                      <span className="font-mono text-[10px] text-[#2DD4BF]">
                        {m.targetWorkspaceName}
                      </span>
                    </div>
                    <h4 className="font-bold text-white mt-1">{m.title}</h4>
                    <div className="font-mono text-[10px] text-slate-400">
                      Deploy:{" "}
                      {new Date(m.scheduledForIso).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {m.status !== "running" && (
                      <button
                        type="button"
                        onClick={() => void executeChloeMissionNow(m.id)}
                        title="Deploy mission right now"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-[10px] px-2.5 py-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Run Now</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteChloeMission(m.id)}
                      title="Delete mission"
                      className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {m.logs && m.logs.length > 0 && (
                  <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-2.5 space-y-1 font-mono text-[10px] text-slate-300 max-h-28 overflow-y-auto">
                    {m.logs.slice(-5).map((line, i) => (
                      <div key={`${m.id}-log-${i}`}>{line}</div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}