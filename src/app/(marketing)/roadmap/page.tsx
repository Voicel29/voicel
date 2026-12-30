"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Bot,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Lightbulb,
  Plus,
  Rocket,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";

type RoadmapStage = "shipped" | "in_progress" | "up_next" | "future";

type RoadmapCategory =
  | "All"
  | "Scraping & Vault"
  | "AI Zoe & Chloe"
  | "Dialer & 6-Ch Blitz"
  | "Agency & Team";

interface RoadmapItem {
  id: string;
  title: string;
  description: string;
  stage: RoadmapStage;
  category: Exclude<RoadmapCategory, "All">;
  eta: string;
  votes: number;
  communitySubmitted?: boolean;
}

const FALLBACK_ROADMAP_ITEMS: RoadmapItem[] = [
  {
    id: "rm-chrome-extractor",
    title: "Zero-CSV B2B Directory & Open-Web Extractor + 8x Web Enricher",
    description:
      "Bulk extract Google Maps & local B2B directories while crawling business homepages in the background for public emails and social links.",
    stage: "shipped",
    category: "Scraping & Vault",
    eta: "Shipped · Live",
    votes: 142,
  },
  {
    id: "rm-ai-chloe-telegram",
    title: "AI Chloe Autonomous Pipeline + 1-Click Telegram Phone Alerts",
    description:
      "Dispatch multi-query city runs hands-free and get instant lock-screen pings via @VoicelOSbot when extraction, dedupe, and verification complete.",
    stage: "shipped",
    category: "AI Zoe & Chloe",
    eta: "Shipped · Live",
    votes: 128,
  },
  {
    id: "rm-my-phone-bridge",
    title: "$0 'Call via My Phone' SIM Bridge + Desktop QR Handoff",
    description:
      "Dial and text directly through your own mobile SIM with zero carrier minute fees or 10DLC wait times, right alongside WebRTC Twilio Power Dialing.",
    stage: "shipped",
    category: "Dialer & 6-Ch Blitz",
    eta: "Shipped · Live",
    votes: 119,
  },
  {
    id: "rm-agency-cells",
    title: "1-Click Isolated Agency Client Cells & 10s Blueprint Cloning",
    description:
      "Swap between House Ops and isolated client workspaces in one click, or clone winning Offer Nuclei into new client cells in 10 seconds.",
    stage: "shipped",
    category: "Agency & Team",
    eta: "Shipped · Live",
    votes: 97,
  },
  {
    id: "rm-list-merger",
    title: "Smart List Merger, Renamer & Master List Consolidator",
    description:
      "Combine multiple messy city or niche lists into one clean master list—or rename lists in place without losing channel sub-lists or call logs.",
    stage: "in_progress",
    category: "Scraping & Vault",
    eta: "In Progress · This Week",
    votes: 164,
  },
  {
    id: "rm-no-website-pitch",
    title: "'No-Website' Auto-Pitch List & 1-Click Filter Pill",
    description:
      "Automatically isolate businesses operating without a website into a dedicated No-Website Pitch List and top filter pill to sell web builds & funnels.",
    stage: "in_progress",
    category: "Scraping & Vault",
    eta: "In Progress · This Week",
    votes: 151,
  },
  {
    id: "rm-unlimited-verify",
    title: "Unlimited Chunked Carrier Verification + No-Phone Import Scrub",
    description:
      "Auto-drop leads missing phone numbers on import, filter unverified lines in 1 click, and verify 50, 250, 500, or your entire vault in safe batches.",
    stage: "in_progress",
    category: "Scraping & Vault",
    eta: "In Progress · This Week",
    votes: 139,
  },
  {
    id: "rm-scheduled-chloe",
    title: "Scheduled Morning AI Chloe Missions (Wake Up to Fresh Leads)",
    description:
      "Schedule recurring 7:00 AM city runs + pre-verify dedupe + budget-capped SMS carrier checks for House Ops or any Agency Client Cell.",
    stage: "up_next",
    category: "AI Zoe & Chloe",
    eta: "Up Next · Q1",
    votes: 183,
  },
  {
    id: "rm-unified-reply-inbox",
    title: "Unified Two-Way SMS, Email & Social Reply Stream",
    description:
      "Read and reply to prospect SMS responses, inbound emails, and AI Zoe booking threads inside one unified Lead Card conversation view.",
    stage: "up_next",
    category: "Dialer & 6-Ch Blitz",
    eta: "Up Next · Q1",
    votes: 172,
  },
  {
    id: "rm-comment-to-dm",
    title:
      "Comment-to-DM Keyword Harvester (Official IG & FB Auto-DM → Blitz)",
    description:
      "Automatically DM warm prospects who comment your trigger keyword on Instagram or Facebook posts and sync them straight into your active Living Cell.",
    stage: "up_next",
    category: "Dialer & 6-Ch Blitz",
    eta: "Up Next · Q1",
    votes: 159,
  },
  {
    id: "rm-multi-day-cadence",
    title: "Multi-Day Waterfall Cadences (Call → SMS → Social DM → Email)",
    description:
      "Auto-queue Day 2, Day 4, and Day 7 follow-up touches across channels whenever a prospect doesn't answer on the first dial.",
    stage: "up_next",
    category: "Dialer & 6-Ch Blitz",
    eta: "Up Next · Q1",
    votes: 146,
  },
  {
    id: "rm-white-label-portal",
    title: "Read-Only Client Reporting Links & White-Label Agency Views",
    description:
      "Share live booked-appointments, call recording highlights, and speed-to-lead ROI dashboards with retainer clients without exposing house cells.",
    stage: "up_next",
    category: "Agency & Team",
    eta: "Up Next · Q1",
    votes: 134,
  },
  {
    id: "rm-live-call-whisper",
    title: "Live AI Objection Whisper During Active Power Dialer Calls",
    description:
      "Real-time browser audio transcription that flashes instant Offer Nucleus rebuttals the moment a prospect mentions price, timing, or a competitor.",
    stage: "future",
    category: "AI Zoe & Chloe",
    eta: "Future Horizon · Q2",
    votes: 211,
  },
  {
    id: "rm-mobile-companion",
    title: "Voicel Mobile Companion App (iOS & Android Push Dialer)",
    description:
      "Tap push notifications from your desktop Power Dialer or AI Zoe handoffs to fire 1-tap calls and voice notes from your phone on the go.",
    stage: "future",
    category: "Dialer & 6-Ch Blitz",
    eta: "Future Horizon · Q2",
    votes: 168,
  },
  {
    id: "rm-crm-two-way-sync",
    title: "Bi-Directional GoHighLevel, HubSpot & Close Webhook Sync",
    description:
      "Two-way stage, recording URL, and booked-appointment sync for agencies plugging Voicel into existing client CRMs.",
    stage: "future",
    category: "Agency & Team",
    eta: "Future Horizon · Q2",
    votes: 121,
  },
];

const STAGE_META: Record<
  RoadmapStage,
  {
    index: string;
    label: string;
    sub: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  shipped: {
    index: "01",
    label: "Recently Shipped",
    sub: "Live inside Voicel right now",
    badgeClass:
      "bg-emerald-500/12 text-emerald-300 border border-emerald-400/30",
    dotClass: "bg-emerald-400",
  },
  in_progress: {
    index: "02",
    label: "Building Now",
    sub: "Active engineering sprint",
    badgeClass: "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35",
    dotClass: "bg-[#2DD4BF]",
  },
  up_next: {
    index: "03",
    label: "Up Next",
    sub: "Queued for next release cycle",
    badgeClass: "bg-amber-500/12 text-amber-300 border border-amber-400/30",
    dotClass: "bg-amber-400",
  },
  future: {
    index: "04",
    label: "Future Timeline",
    sub: "Longer-horizon R&D milestones",
    badgeClass: "bg-purple-500/12 text-purple-300 border border-purple-400/30",
    dotClass: "bg-purple-400",
  },
};

const CATEGORIES: RoadmapCategory[] = [
  "All",
  "Scraping & Vault",
  "AI Zoe & Chloe",
  "Dialer & 6-Ch Blitz",
  "Agency & Team",
];

const VOTER_KEY_STORAGE = "voicel_roadmap_voter_key_v1";
const VOTES_CACHE_STORAGE = "voicel_roadmap_upvotes_v2";

function getOrCreateVoterKey(): string {
  try {
    const existing = window.localStorage.getItem(VOTER_KEY_STORAGE);
    if (existing && existing.length >= 10) return existing;
    const generated = `vk_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    window.localStorage.setItem(VOTER_KEY_STORAGE, generated);
    return generated;
  } catch {
    return `vk_ephemeral_${Date.now()}`;
  }
}

export default function RoadmapPage() {
  const [items, setItems] = useState<RoadmapItem[]>(FALLBACK_ROADMAP_ITEMS);
  const [upvotedIds, setUpvotedIds] = useState<string[]>([]);
  const [votingId, setVotingId] = useState<string | null>(null);
  const voterKeyRef = useRef<string>("");

  const [selectedCategory, setSelectedCategory] =
    useState<RoadmapCategory>("All");
  const [selectedStageFilter, setSelectedStageFilter] = useState<
    "all" | RoadmapStage
  >("all");

  // Request-a-Feature Form State
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<Exclude<RoadmapCategory, "All">>("Scraping & Vault");
  const [impact, setImpact] = useState<
    "Saves hours every week" | "Helps close more deals" | "Nice workflow polish"
  >("Saves hours every week");
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedBanner, setSubmittedBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    const key = getOrCreateVoterKey();
    voterKeyRef.current = key;
    let cancelled = false;

    fetch(`/api/roadmap?voterKey=${encodeURIComponent(key)}`, {
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.ok && Array.isArray(data.items) && data.items.length > 0) {
          setItems(data.items);
        }
        if (data?.ok && Array.isArray(data.upvotedIds)) {
          setUpvotedIds(data.upvotedIds);
          try {
            window.localStorage.setItem(
              VOTES_CACHE_STORAGE,
              JSON.stringify(data.upvotedIds)
            );
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        if (cancelled) return;
        try {
          const cachedVotes = window.localStorage.getItem(VOTES_CACHE_STORAGE);
          if (cachedVotes) {
            const parsed = JSON.parse(cachedVotes);
            if (Array.isArray(parsed)) setUpvotedIds(parsed);
          }
        } catch {
          // ignore
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedStageFilter !== "all" &&
        item.stage !== selectedStageFilter
      ) {
        return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedStageFilter]);

  const handleToggleVote = async (item: RoadmapItem) => {
    if (votingId === item.id) return;
    const activeKey = voterKeyRef.current || getOrCreateVoterKey();
    voterKeyRef.current = activeKey;

    const currentlyVoted = upvotedIds.includes(item.id);
    const optimisticVotes = currentlyVoted
      ? Math.max(0, item.votes - 1)
      : item.votes + 1;
    const optimisticIds = currentlyVoted
      ? upvotedIds.filter((id) => id !== item.id)
      : [...upvotedIds, item.id];

    setVotingId(item.id);
    setUpvotedIds(optimisticIds);
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, votes: optimisticVotes } : row
      )
    );

    try {
      window.localStorage.setItem(
        VOTES_CACHE_STORAGE,
        JSON.stringify(optimisticIds)
      );
    } catch {
      // ignore
    }

    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_vote",
          itemId: item.id,
          voterKey: activeKey,
          itemTitle: item.title,
          itemCategory: item.category,
          itemStage: item.stage,
          currentVotes: optimisticVotes,
          fallbackItem: item,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.ok && typeof data.votes === "number") {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, votes: data.votes } : row
          )
        );
      }
    } catch {
      // keep optimistic count on offline hiccup
    } finally {
      setVotingId(null);
    }
  };

  const handleSubmitFeatureRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDetails = details.trim();
    if (!cleanTitle || !cleanDetails) return;

    setSubmitting(true);
    setErrorBanner(null);
    const activeKey = voterKeyRef.current || getOrCreateVoterKey();
    voterKeyRef.current = activeKey;

    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_request",
          title: cleanTitle,
          category,
          impact,
          email: email.trim(),
          details: cleanDetails,
          voterKey: activeKey,
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.ok) {
        setErrorBanner(
          data?.error || "Could not submit request—please try again."
        );
        setSubmitting(false);
        return;
      }

      const createdItem: RoadmapItem = data.item;
      setItems((prev) => [createdItem, ...prev]);
      const nextVotes = [createdItem.id, ...upvotedIds];
      setUpvotedIds(nextVotes);
      try {
        window.localStorage.setItem(
          VOTES_CACHE_STORAGE,
          JSON.stringify(nextVotes)
        );
      } catch {
        // ignore
      }

      setTitle("");
      setDetails("");
      setSubmittedBanner(
        `Live on the Roadmap! "${cleanTitle}" has been posted and sent straight to Founder HQ on Telegram.`
      );
    } catch {
      setErrorBanner("Network error submitting request—please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const stagesOrder: RoadmapStage[] = [
    "in_progress",
    "up_next",
    "future",
    "shipped",
  ];

  return (
    <div className="min-h-screen bg-[#0B0D10] text-white selection:bg-[#2DD4BF] selection:text-[#0B0D10]">
      {/* =========================================================
          [ 00 ] // HERO + JUMP TO REQUEST FORM
          ========================================================= */}
      <section className="relative border-b border-white/10 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(45,212,191,0.12),transparent_55%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-14 sm:pt-22 sm:pb-18 relative">
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF] px-2.5 py-1 rounded-md bg-[#2DD4BF]/10 border border-[#2DD4BF]/30">
              [ 00 ] {"//"} PUBLIC ROADMAP &amp; LIVE FEATURE VOTING
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              SHIPPED WEEKLY WITH OUR FOUNDING MEMBERS
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
                See what&apos;s coming next—and{" "}
                <span className="text-[#2DD4BF]">vote on what we ship.</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Every breakthrough in Voicel—from the Zero-CSV Lead Extractor
                and $0 My Phone Bridge to AI Chloe&apos;s hands-free city
                missions—came directly from real closers and agency owners.
                Upvote any milestone below or submit a feature request directly
                to our founder queue.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <a
                href="#request-feature"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-sm px-5 py-3.5 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Request a Feature</span>
              </a>
              <Link
                href="/features"
                className="inline-flex items-center gap-2 rounded-xl bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-white font-semibold text-sm px-5 py-3.5 transition-colors"
              >
                <span>All Capabilities</span>
                <ChevronRight className="w-4 h-4 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>

          {/* 4-STAGE TIMELINE PROGRESS STRIP */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10 rounded-2xl overflow-hidden">
            {(
              ["shipped", "in_progress", "up_next", "future"] as RoadmapStage[]
            ).map((stageKey) => {
              const meta = STAGE_META[stageKey];
              const count = items.filter((i) => i.stage === stageKey).length;
              const isSelected = selectedStageFilter === stageKey;
              return (
                <button
                  key={stageKey}
                  type="button"
                  onClick={() =>
                    setSelectedStageFilter((prev) =>
                      prev === stageKey ? "all" : stageKey
                    )
                  }
                  className={`text-left p-5 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#132224]"
                      : "bg-[#0E1217] hover:bg-[#12171E]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-400">
                      <span
                        className={`w-2 h-2 rounded-full ${meta.dotClass}`}
                      />
                      <span>
                        [ {meta.index} ] {meta.label}
                      </span>
                    </span>
                    <span className="font-mono text-xs font-bold text-[#2DD4BF]">
                      {count}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-2">{meta.sub}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // INTERACTIVE FEATURE TIMELINE & LIVE UPVOTE BOARD
          ========================================================= */}
      <section className="border-b border-white/10 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                [ 01 ] {"//"} FUTURE FEATURE TIMELINE
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
                Upvote What Matters Most to Your Pipeline
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#2DD4BF] border-[#2DD4BF] text-[#0B0D10]"
                        : "bg-[#11151A] border-white/10 text-slate-300 hover:text-white hover:border-white/25"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
              {selectedStageFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedStageFilter("all")}
                  className="px-3 py-2 rounded-xl text-xs font-mono text-[#2DD4BF] bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 cursor-pointer"
                >
                  Showing: {STAGE_META[selectedStageFilter].label} ✕
                </button>
              )}
            </div>
          </div>

          <div className="space-y-10">
            {stagesOrder
              .filter(
                (st) =>
                  selectedStageFilter === "all" || selectedStageFilter === st
              )
              .map((stageKey) => {
                const meta = STAGE_META[stageKey];
                const stageItems = filteredItems
                  .filter((item) => item.stage === stageKey)
                  .sort((a, b) => b.votes - a.votes);

                if (stageItems.length === 0) return null;

                return (
                  <div key={stageKey} className="relative">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/8">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${meta.badgeClass}`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${meta.dotClass}`}
                          />
                          <span>{meta.label}</span>
                        </span>
                        <span className="text-xs text-slate-400">
                          {meta.sub}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 uppercase">
                        {stageItems.length}{" "}
                        {stageItems.length === 1 ? "milestone" : "milestones"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {stageItems.map((item) => {
                        const hasVoted = upvotedIds.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            className="rounded-2xl bg-[#11151A] border border-white/10 hover:border-[#2DD4BF]/35 p-5 flex items-start justify-between gap-4 transition-colors"
                          >
                            <div className="space-y-2.5 flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#0B0D10] border border-white/10 text-slate-300">
                                  {item.category}
                                </span>
                                <span className="font-mono text-[10px] text-[#2DD4BF]">
                                  {item.eta}
                                </span>
                                {item.communitySubmitted && (
                                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#2DD4BF]/15 text-[#2DD4BF]">
                                    COMMUNITY REQUEST
                                  </span>
                                )}
                              </div>

                              <h3 className="text-base font-bold text-white leading-snug">
                                {item.title}
                              </h3>

                              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={votingId === item.id}
                              onClick={() => handleToggleVote(item)}
                              aria-label={`Upvote ${item.title}`}
                              className={`shrink-0 w-14 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                                hasVoted
                                  ? "bg-[#2DD4BF] border-[#2DD4BF] text-[#0B0D10] font-extrabold shadow-sm"
                                  : "bg-[#0B0D10] border-white/12 text-slate-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                              }`}
                            >
                              {stageKey === "shipped" && hasVoted ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                              )}
                              <span className="font-mono text-xs font-bold tabular-nums">
                                {item.votes}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 02 ] // REQUEST A FEATURE FORM (INSTANT TELEGRAM PING)
          ========================================================= */}
      <section id="request-feature" className="py-16 sm:py-24 bg-[#0D1015]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                  [ 02 ] {"//"} REQUEST A FEATURE
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-2">
                  Have an idea that would save you hours or close more deals?
                </h2>
                <p className="text-sm text-slate-400 mt-3 leading-relaxed">
                  Drop your workflow request here. Every submission posts live
                  onto the board AND pings our founder engineering team in real
                  time—no black-hole support portals.
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      1. Same-Week Sprint Turnaround
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      High-leverage workflow upgrades (like No-Website Pitch
                      Lists, List Consolidation, and Chunked Carrier Verify)
                      routinely ship in days, not quarters.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
                    <Rocket className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      2. Built Around Real Revenue Velocity
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      We prioritize features that remove clicks between raw lead
                      discovery, live voice conversations, and booked calendar
                      appointments.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#11151A] border border-white/10 p-4 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
                    <Lightbulb className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      3. Direct Ship Notification
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Leave your email (optional) and we&apos;ll ping you the
                      moment your requested capability goes live on{" "}
                      <span className="font-mono text-[#2DD4BF]">
                        voicel.xyz
                      </span>
                      .
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmitFeatureRequest}
                className="rounded-2xl bg-[#11151A] border border-white/12 p-6 sm:p-8 space-y-5 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-white/8 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#2DD4BF]" />
                    <span className="text-sm font-extrabold text-white">
                      Submit a Feature Request
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#2DD4BF]">
                    ● INSTANT FOUNDER PING
                  </span>
                </div>

                {submittedBanner && (
                  <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/35 px-4 py-3 flex items-start justify-between gap-3 text-xs text-emerald-200">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                      <span>{submittedBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubmittedBanner(null)}
                      className="text-emerald-300 hover:text-white font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {errorBanner && (
                  <div className="rounded-xl bg-rose-500/12 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
                    {errorBanner}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Feature Title <span className="text-[#2DD4BF]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Auto-tag businesses running Google Ads with no booking widget"
                    className="w-full rounded-xl bg-[#0B0D10] border border-white/12 focus:border-[#2DD4BF] focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-200">
                      Area of Voicel
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(
                          e.target.value as Exclude<RoadmapCategory, "All">
                        )
                      }
                      className="w-full rounded-xl bg-[#0B0D10] border border-white/12 focus:border-[#2DD4BF] focus:outline-none px-3.5 py-3 text-xs font-semibold text-white"
                    >
                      <option value="Scraping & Vault">
                        Extraction &amp; Lead Vault
                      </option>
                      <option value="AI Zoe & Chloe">
                        AI Zoe &amp; AI Chloe Agents
                      </option>
                      <option value="Dialer & 6-Ch Blitz">
                        Power Dialer &amp; 6-Channel Blitz
                      </option>
                      <option value="Agency & Team">
                        Agency Cells &amp; Team Ops
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-200">
                      Workflow Impact
                    </label>
                    <select
                      value={impact}
                      onChange={(e) =>
                        setImpact(
                          e.target.value as
                            | "Saves hours every week"
                            | "Helps close more deals"
                            | "Nice workflow polish"
                        )
                      }
                      className="w-full rounded-xl bg-[#0B0D10] border border-white/12 focus:border-[#2DD4BF] focus:outline-none px-3.5 py-3 text-xs font-semibold text-white"
                    >
                      <option value="Saves hours every week">
                        Saves hours every week
                      </option>
                      <option value="Helps close more deals">
                        Helps close more deals
                      </option>
                      <option value="Nice workflow polish">
                        Nice workflow polish
                      </option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    How would you use this?{" "}
                    <span className="text-[#2DD4BF]">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Walk us through the exact workflow you want—what happens when you click it, and what result it gives your team..."
                    className="w-full rounded-xl bg-[#0B0D10] border border-white/12 focus:border-[#2DD4BF] focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-500 resize-y"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Your Email{" "}
                    <span className="text-slate-500 font-normal">
                      (optional — get notified when we ship it)
                    </span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@agency.com"
                    className="w-full rounded-xl bg-[#0B0D10] border border-white/12 focus:border-[#2DD4BF] focus:outline-none px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Saves globally &amp; alerts Founder HQ instantly</span>
                  </span>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-60 text-[#0B0D10] font-extrabold text-xs sm:text-sm px-6 py-3 transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting
                        ? "Posting Request..."
                        : "Post to Public Roadmap"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // QUICK DEEP-DIVE ARCHITECTURE LINKS
          ========================================================= */}
      <section className="border-t border-white/10 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              href="/features"
              className="group rounded-2xl bg-[#11151A] border border-white/10 hover:border-[#2DD4BF]/40 p-5 flex items-start justify-between gap-4 transition-colors"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#2DD4BF]">
                  <Zap className="w-3.5 h-3.5" />
                  OVERVIEW 01
                </span>
                <h3 className="text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                  Full Living Cell Capabilities
                </h3>
                <p className="text-xs text-slate-400">
                  Interactive tour of Lead Vault, Offer Nucleus, Power Dialer
                  &amp; AI Zoe.
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#2DD4BF] shrink-0 mt-1" />
            </Link>

            <Link
              href="/features/speed-and-reputation"
              className="group rounded-2xl bg-[#11151A] border border-white/10 hover:border-[#2DD4BF]/40 p-5 flex items-start justify-between gap-4 transition-colors"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#2DD4BF]">
                  <Building2 className="w-3.5 h-3.5" />
                  ARCHITECTURE 02
                </span>
                <h3 className="text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                  Speed-to-Lead &amp; Membrane Reputation
                </h3>
                <p className="text-xs text-slate-400">
                  $0-duplicate carrier cache, daily caller ID caps &amp;
                  landline waterfall.
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#2DD4BF] shrink-0 mt-1" />
            </Link>

            <Link
              href="/features/team"
              className="group rounded-2xl bg-[#11151A] border border-white/10 hover:border-[#2DD4BF]/40 p-5 flex items-start justify-between gap-4 transition-colors"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#2DD4BF]">
                  <Bot className="w-3.5 h-3.5" />
                  ARCHITECTURE 03
                </span>
                <h3 className="text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                  Agency 1-Click Client Cells &amp; Team Ops
                </h3>
                <p className="text-xs text-slate-400">
                  Zero-bleed client workspaces, 10s blueprint cloning &amp; rep
                  quotas.
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#2DD4BF] shrink-0 mt-1" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}