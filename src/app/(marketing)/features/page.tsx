"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Zap,
  Phone,
  ShieldCheck,
  Globe,
  Sparkles,
  AtSign,
  CheckCircle2,
  Columns,
  ChevronRight,
} from "lucide-react";

type FeatureTabId =
  | "extractor"
  | "vault"
  | "blitz"
  | "dialer"
  | "agents"
  | "cells";

interface FeatureModule {
  id: FeatureTabId;
  index: string;
  tag: string;
  title: string;
  headline: string;
  summary: string;
  metrics: { label: string; value: string }[];
  bullets: string[];
  terminalTitle: string;
  terminalLines: {
    label: string;
    value: string;
    accent?: "teal" | "amber" | "emerald";
  }[];
}

const FEATURE_MODULES: FeatureModule[] = [
  {
    id: "extractor",
    index: "[ 01 ]",
    tag: "ZERO-CSV CHROME EXTRACTOR",
    title: "Multi-Platform Lead Extractor",
    headline:
      "Pull enriched local businesses & creators straight into your active Cell—zero spreadsheets.",
    summary:
      "Scrape Google Maps niches by metro while Voicel's background website crawler extracts public emails and 7 social channels automatically, or clip Instagram, TikTok, and Facebook Business Pages in one click.",
    metrics: [
      { label: "Extraction Modes", value: "Maps · IG · TikTok · FB" },
      { label: "Background Crawler", value: "Email + 7 Socials" },
      { label: "CSV Mapping Needed", value: "0 Spreadsheets" },
    ],
    bullets: [
      "Auto-scrolls Google Maps searches capturing Title, Phone, Rating, Review Count, Street Address, Hours, and Website.",
      "Background enricher crawls business homepages to pull direct emails plus Instagram, Facebook, TikTok, LinkedIn, X, YouTube, and WhatsApp links.",
      "Auto-flags businesses with no website into a dedicated Website Pitch List and optionally drops no-phone rows on arrival.",
      "Hands-free AI Chloe mission mode steps through multi-query city packs and imports directly into your selected Client Cell.",
    ],
    terminalTitle: "voicel-extractor // las-vegas-pack.run",
    terminalLines: [
      {
        label: "ACTIVE CELL",
        value: "Voicel House Cell · Las Vegas, NV",
        accent: "teal",
      },
      {
        label: "EXTRACTED",
        value: "248 Businesses (Google Maps + Web Enricher)",
      },
      {
        label: "NO-PHONE SCRUB",
        value: "14 No-Phone Rows Auto-Dropped on Import",
        accent: "amber",
      },
      {
        label: "NO-WEBSITE LIST",
        value: "39 Leads → 'Med Spas · No Website' Pitch List",
        accent: "teal",
      },
      {
        label: "SOCIAL CHANNELS",
        value: "164 IG · 182 FB · 71 TikTok · 193 Direct Emails",
        accent: "emerald",
      },
    ],
  },
  {
    id: "vault",
    index: "[ 02 ]",
    tag: "AUTO-SEGMENTED LEAD VAULT",
    title: "Smart Dedupe, List Merger & Carrier Verify",
    headline:
      "Clean messy lists, isolate high-margin segments, and verify unlimited numbers with a $0 cache.",
    summary:
      "Every imported lead is deduplicated across phone, email, and domain before you spend a single lookup fraction of a cent—then segmented into 1-click channel pills and Blitz-ready sub-lists.",
    metrics: [
      { label: "Duplicate Cache", value: "$0.000 Re-Checks" },
      { label: "Batch Verification", value: "50 · 250 · 500 · Unlimited" },
      { label: "Instant Segments", value: "14 Live Filter Pills" },
    ],
    bullets: [
      "Merge & Consolidate Lists: Combine multiple city or niche scrapes into one clean master list—or rename messy imports in seconds.",
      "1-Click 'No Website' Pill & Pitch List: Filter every business lacking a website to pitch web builds, funnels, or digital presence.",
      "Unverified Filter & Unlimited Chunked Lookup: Filter unchecked numbers and verify 50, 250, 500, or all leads in rate-safe background batches.",
      "Smart Duplicate Merger: Transfers missing socials, emails, and notes onto the primary Unicorn Lead Card before removing duplicate rows.",
    ],
    terminalTitle: "lead-vault // carrier-cache-guard.sh",
    terminalLines: [
      {
        label: "LIST MERGER",
        value: "4 Vegas Lists Consolidated → 'Vegas Master Q1'",
        accent: "teal",
      },
      {
        label: "PRE-VERIFY DEDUPE",
        value: "62 Duplicates Smart-Merged (Saved $0.248)",
        accent: "amber",
      },
      {
        label: "BATCH VERIFY",
        value: "840 Unverified Queued (17 Safe 50-Lead Chunks)",
      },
      {
        label: "CACHE HITS",
        value: "190 Cached ($0.000) · 650 Live Carrier Checks",
        accent: "emerald",
      },
      {
        label: "ROUTING READY",
        value: "594 Mobile SMS · 246 Landline/VoIP Call-Only",
        accent: "teal",
      },
    ],
  },
  {
    id: "blitz",
    index: "[ 03 ]",
    tag: "6-CHANNEL AI BLITZ",
    title: "Offer-Nucleus 6-Channel Blitz Engine",
    headline:
      "Cook 1-of-1 outbound messages across 6 channels from a single Offer Brain.",
    summary:
      "Your Cell's Offer Nucleus stores your ICP, core offer, proof metrics, and CTA once—then generates tailored openers, follow-ups, and closers matched to each prospect's bio, rating, and city.",
    metrics: [
      { label: "Outbound Channels", value: "SMS · WA · IG · FB · TT · Email" },
      { label: "Message Matrix", value: "3 Stages × 4 Angles" },
      { label: "Context Injected", value: "Bio · Rating · Hours · Notes" },
    ],
    bullets: [
      "Dynamic 6-Channel Formatting: Short punchy texts for SMS & WhatsApp, conversational creator DMs for IG/FB/TikTok, and structured copy for Email.",
      "3 Stages × 4 Persuasion Angles: Switch effortlessly between Curiosity, Pain-to-Value, Social Proof, and Direct Ask.",
      "Every touchpoint logs automatically to the prospect's Unicorn Lead Card timeline so reps never double-pitch across channels.",
      "Built-in daily membrane rate guards keep outreach natural and protect account and domain reputation.",
    ],
    terminalTitle: "nucleus-cooker // 6-channel-blitz.ai",
    terminalLines: [
      {
        label: "NUCLEUS SOURCE",
        value: "ICP + Core Offer + Local Proof Loaded",
        accent: "teal",
      },
      {
        label: "TARGET LEAD",
        value: "Desert Glow Med Spa (4.9★ · 118 Reviews · No Web)",
      },
      {
        label: "CHANNEL / STAGE",
        value: "Instagram DM · Stage 1 Opener · Curiosity Angle",
      },
      {
        label: "PERSONALIZATION",
        value: "Referenced 118 Google reviews + missing booking site",
        accent: "emerald",
      },
      {
        label: "TIMELINE LOG",
        value: "Touchpoint synced to Cloud Vault & Lead Card",
        accent: "teal",
      },
    ],
  },
  {
    id: "dialer",
    index: "[ 04 ]",
    tag: "POWER DIALER & $0 MY PHONE",
    title: "WebRTC Power Dialer & Local Caller IDs",
    headline:
      "Dial from rented local area-code pools in your browser—or bridge straight through your own phone for $0.",
    summary:
      "Run high-velocity outbound sessions with instant browser audio, automatic call recording, 1-click dispositions, and live Offer Nucleus objection scripts pinned beside every call.",
    metrics: [
      { label: "Dialing Modes", value: "Browser WebRTC + $0 My Phone" },
      { label: "Caller ID Pool", value: "Local Area-Code Matching" },
      { label: "Call Logging", value: "Auto-Record + Dispositions" },
    ],
    bullets: [
      "Browser Headset Power Dialer: Rent local area-code numbers in Settings and dial single-click queues with record-from-answer playback.",
      "$0 'My Phone' Direct Launch: Trigger instant tel: calls on your personal mobile device with zero per-minute carrier fees or 10DLC wait times.",
      "Automatic Landline vs. Mobile Routing: Send landline/VoIP leads straight to the Voice Dialer while reserving verified mobiles for SMS + Voice combos.",
      "1-Click Dispositions & Callbacks: Log Connected, Call Back, Voicemail, or Bad Number and advance automatically to the next prospect.",
    ],
    terminalTitle: "voice-switchboard // power-dialer.rtc",
    terminalLines: [
      {
        label: "CALLER ID MATCH",
        value: "+1 (702) Local Presence → Las Vegas Prospect",
        accent: "teal",
      },
      {
        label: "LINE VERIFIED",
        value: "Mobile · AT&T Mobility (SMS + Voice Ready)",
        accent: "emerald",
      },
      {
        label: "AUDIO STREAM",
        value: "WebRTC Low-Latency Connected · Recording Active",
      },
      {
        label: "LIVE SCRIPT",
        value: "Offer Nucleus Opener + 3 Objection Rebuttals",
      },
      {
        label: "DISPOSITION",
        value: "Connected → Demo Booked · Follow-Up SMS Queued",
        accent: "teal",
      },
    ],
  },
  {
    id: "agents",
    index: "[ 05 ]",
    tag: "AI ZOE + AI CHLOE",
    title: "Sub-15s Voice Speed-to-Lead & Autonomous Pipeline",
    headline:
      "AI Chloe fills and verifies your vault while AI Zoe calls warm inbound leads in under 15 seconds.",
    summary:
      "Included across every plan with a transparent Usage Wallet—no bloated enterprise seats required to deploy 24/7 autonomous lead capture and voice qualification.",
    metrics: [
      { label: "AI Zoe Response", value: "< 15 Seconds 24/7" },
      { label: "AI Chloe Loop", value: "Scrape → Dedupe → Verify" },
      { label: "Billing Model", value: "Transparent Usage Wallet" },
    ],
    bullets: [
      "AI Zoe Speed-to-Lead: Calls form fills, missed calls, and webhook leads in under 15 seconds, qualifies against your Offer Nucleus, and books your calendar.",
      "Full Transcripts & Outcomes: Every AI Zoe call posts recording URLs, summaries, and minute usage directly back into Voicel via webhook.",
      "AI Chloe Pipeline Operator: Dispatches multi-query city scrapes, triggers pre-verification dedupe, and verifies mobile carriers hands-free.",
      "Pay-As-You-Go Usage Wallet: Top up only for the exact carrier lookups, rented local numbers, and AI voice minutes your Cell consumes.",
    ],
    terminalTitle: "autonomous-agents // zoe-chloe.daemon",
    terminalLines: [
      {
        label: "CHLOE MISSION",
        value: "Completed 4-Query Metro Run + Verified 150 Mobiles",
        accent: "teal",
      },
      {
        label: "INBOUND WEBHOOK",
        value: "New Form Lead: Silver State Roofing (+1 702...)",
        accent: "amber",
      },
      {
        label: "AI ZOE DISPATCH",
        value: "Outbound Voice Call Connected in 11.4 Seconds",
        accent: "emerald",
      },
      {
        label: "QUALIFICATION",
        value: "Confirmed Budget & Timeline · Calendar Invite Sent",
        accent: "teal",
      },
      {
        label: "WALLET LEDGER",
        value: "2.1 Voice Mins Logged · Full Transcript Saved",
      },
    ],
  },
  {
    id: "cells",
    index: "[ 06 ]",
    tag: "LIVING CELL ARCHITECTURE",
    title: "1-Click Multi-Cell Agency Isolation",
    headline:
      "Run your house pipeline and every agency client inside isolated, zero-bleed Living Cells.",
    summary:
      "Voicel stands for Voice + Cell. Every workspace operates like a self-contained biological cell with its own Nucleus (Offer Brain), Membrane (Number Pool & Rate Guards), and Vault (Prospects & Calls).",
    metrics: [
      { label: "Context Swap", value: "1-Click Cell Switcher" },
      { label: "Data Bleed Risk", value: "0% Strict Isolation" },
      { label: "Client Onboarding", value: "1-Click Cell Cloning" },
    ],
    bullets: [
      "Isolated Vaults: Switching from House View to a Client Cell swaps prospects, lists, call logs, rented numbers, AI Zoe prompts, and Offer Nucleus instantly.",
      "1-Click Cell Cloning: Spin up a proven niche setup (roofing, med spa, dental, B2B agency) for a new retainer client in seconds.",
      "Unicorn Lead Card Cloud Vault: Store timestamped rep notes, multi-channel touchpoints, proposals, and attachments per prospect.",
      "30-Metro Master Scrape Planner: Built-in 40,000-lead city rotation tracker and persistent daily rep scratchpad inside every workspace.",
    ],
    terminalTitle: "living-cell-os // workspace-switcher.sys",
    terminalLines: [
      {
        label: "HOUSE CELL",
        value: "Voicel House View · 14,280 Prospects · 4 Local IDs",
        accent: "teal",
      },
      {
        label: "CLIENT CELL 01",
        value: "Silver State Roofing · Isolated Nucleus & Zoe Voice",
      },
      {
        label: "CLIENT CELL 02",
        value: "Aura Med Spa · Isolated IG/SMS Blitz & Call Vault",
      },
      {
        label: "CLONE ENGINE",
        value: "Cloned 'Med Spa Blueprint' → New Miami Client Cell",
        accent: "emerald",
      },
      {
        label: "MEMBRANE GUARD",
        value: "Zero Cross-Client Number or Lead Overlap",
        accent: "teal",
      },
    ],
  },
];

const COMPARISON_ROWS = [
  {
    capability: "Google Maps + IG / TikTok / FB Lead Extraction",
    legacy: "$99–$199/mo external scraper + manual CSV cleanup",
    voicel:
      "Built-in Zero-CSV Chrome Extractor + Background Email/Social Crawler",
  },
  {
    capability: "Duplicate Scrubbing, List Merging & 'No-Website' Lists",
    legacy: "Hours in Excel VLOOKUPs & messy duplicate spreadsheets",
    voicel:
      "Automatic Pre-Verify Smart Merger, List Consolidator & No-Website Pitch Pill",
  },
  {
    capability: "Mobile vs. Landline Carrier Verification",
    legacy: "50-row caps or paying twice for duplicate phone numbers",
    voicel: "Unlimited Chunked Batch Verify + $0.000 Global Duplicate Cache",
  },
  {
    capability: "Multi-Channel Copywriting (SMS, WA, IG, FB, TT, Email)",
    legacy: "Generic merge-tag blasts that get flagged as spam",
    voicel: "Offer Nucleus AI Cooker (6 Channels × 3 Stages × 4 Angles)",
  },
  {
    capability: "Outbound Calling & Local Presence",
    legacy: "$150+/seat dialer with no $0 personal mobile bridge",
    voicel:
      "WebRTC Browser Power Dialer + Local Number Pool + $0 My Phone Bridge",
  },
  {
    capability: "24/7 AI Inbound Speed-to-Lead Voice Agent",
    legacy: "$300–$500/mo add-on voice bot bolted onto Zapier",
    voicel:
      "AI Zoe Sub-15s Voice Agent Included in Every Plan via Usage Wallet",
  },
  {
    capability: "Multi-Client Agency Management",
    legacy: "Separate logins, mixed caller IDs, and cross-client CSV leaks",
    voicel: "1-Click Isolated Living Cells + Instant Client Blueprint Cloning",
  },
];

export default function FeaturesPage() {
  const [activeTab, setActiveTab] = useState<FeatureTabId>("extractor");

  const currentModule =
    FEATURE_MODULES.find((m) => m.id === activeTab) || FEATURE_MODULES[0];

  return (
    <div className="min-h-screen bg-[#0B0D10] text-white selection:bg-[#2DD4BF] selection:text-[#0B0D10]">
      {/* =========================================================
          00 // EDITORIAL HERO BAND
          ========================================================= */}
      <section className="relative border-b border-white/10 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(45,212,191,0.12),transparent_55%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-16 sm:pt-24 sm:pb-20 relative">
          <div className="flex flex-wrap items-center gap-2.5 mb-6">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF] px-2.5 py-1 rounded-md bg-[#2DD4BF]/10 border border-[#2DD4BF]/30">
              [ 00 ] {"//"} VOICEL LIVING CELL OS · FULL CAPABILITIES
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              VOICE + CELL ARCHITECTURE
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-5xl leading-[1.04]">
            One Living Cell for scraping, carrier verification,{" "}
            <span className="text-[#2DD4BF]">6-channel blitz</span>, and AI
            voice.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
            Stop duct-taping scrapers, messy CSVs, carrier validators, DM tools,
            and voice bots together. Voicel unites lead extraction, smart list
            consolidation, power dialing, 6-channel AI outreach, and
            sub-15-second AI Zoe calls inside isolated Living Cells.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-sm px-6 py-3.5 transition-colors shadow-sm"
            >
              <span>Launch Your First Cell</span>
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-white font-semibold text-sm px-6 py-3.5 transition-colors"
            >
              <span>View Plans &amp; Usage Wallet</span>
            </Link>
          </div>

          {/* Divided 4-Stat Proof Strip */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10 rounded-2xl overflow-hidden">
            <div className="bg-[#0E1217] p-5 sm:p-6">
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                DUPLICATE LOOKUP COST
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#2DD4BF] mt-1 font-mono">
                $0.000
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Pre-verify dedupe + cached carrier shield
              </div>
            </div>

            <div className="bg-[#0E1217] p-5 sm:p-6">
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                OUTBOUND RECEPTORS
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1 font-mono">
                Voice + 6
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Power Dialer + SMS, WA, IG, FB, TT &amp; Email
              </div>
            </div>

            <div className="bg-[#0E1217] p-5 sm:p-6">
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                AI ZOE SPEED-TO-LEAD
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[#2DD4BF] mt-1 font-mono">
                &lt; 15s
              </div>
              <div className="text-xs text-slate-400 mt-1">
                24/7 inbound voice qualification &amp; booking
              </div>
            </div>

            <div className="bg-[#0E1217] p-5 sm:p-6">
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                AGENCY WORKSPACE BLEED
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1 font-mono">
                0.0%
              </div>
              <div className="text-xs text-slate-400 mt-1">
                1-click isolated House &amp; Client Cells
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          01 // INTERACTIVE CAPABILITIES SWITCHBOARD
          ========================================================= */}
      <section className="border-b border-white/10 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                [ 01 ] {"//"} INTERACTIVE SYSTEM EXPLORER
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mt-2">
                Inspect Every Organelle Inside Voicel
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md">
              Select any subsystem below to see how data moves from raw local
              search to booked calendar appointments without leaving your
              browser.
            </p>
          </div>

          {/* Module Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
            {FEATURE_MODULES.map((mod) => {
              const active = mod.id === activeTab;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveTab(mod.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? "bg-[#2DD4BF] border-[#2DD4BF] text-[#0B0D10] shadow-sm"
                      : "bg-[#11151A] border-white/10 text-slate-300 hover:text-white hover:border-white/25"
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">
                    {mod.index}
                  </span>
                  <span>{mod.title}</span>
                </button>
              );
            })}
          </div>

          {/* Split Interactive Explorer Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-white/10 border border-white/10 rounded-2xl overflow-hidden">
            {/* Left Detail Column */}
            <div className="lg:col-span-7 bg-[#0E1217] p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  <span>{currentModule.index}</span>
                  <span>{"//"}</span>
                  <span>{currentModule.tag}</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-white mt-2 leading-snug">
                  {currentModule.headline}
                </h3>

                <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                  {currentModule.summary}
                </p>

                <ul className="mt-6 space-y-3">
                  {currentModule.bullets.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-white/10">
                {currentModule.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl bg-[#0B0D10] border border-white/8 p-3"
                  >
                    <div className="font-mono text-[10px] uppercase text-slate-400">
                      {m.label}
                    </div>
                    <div className="font-mono text-xs sm:text-sm font-extrabold text-[#2DD4BF] mt-1">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right macOS Live Telemetry Stage */}
            <div className="lg:col-span-5 bg-[#0B0D10] p-6 sm:p-8 flex flex-col justify-between">
              <div className="rounded-2xl bg-[#11151A] border border-white/12 overflow-hidden shadow-2xl">
                <div className="px-4 py-3 bg-[#0E1217] border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {currentModule.terminalTitle}
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-3 font-mono text-xs">
                  {currentModule.terminalLines.map((line, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-[#0B0D10] border border-white/8 px-3.5 py-2.5"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        {line.label}
                      </div>
                      <div
                        className={`mt-0.5 font-semibold ${
                          line.accent === "teal"
                            ? "text-[#2DD4BF]"
                            : line.accent === "amber"
                              ? "text-amber-300"
                              : line.accent === "emerald"
                                ? "text-emerald-300"
                                : "text-slate-200"
                        }`}
                      >
                        {line.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-[#0E181B] border border-[#2DD4BF]/30 px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-200">
                  Every module shares the same{" "}
                  <strong className="text-white">Offer Nucleus</strong> &amp;{" "}
                  <strong className="text-[#2DD4BF]">Unicorn Lead Card</strong>.
                </span>
                <Link
                  href="/signup"
                  className="font-mono font-bold text-[#2DD4BF] hover:underline whitespace-nowrap"
                >
                  Try Live →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          02 // HIGH-MARGIN LEAD VAULT UPGRADES (BENTO GRID)
          ========================================================= */}
      <section className="border-b border-white/10 py-16 sm:py-24 bg-[#0D1015]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              [ 02 ] {"//"} PRECISION VAULT HYGIENE &amp; NICHE PITCHING
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mt-2">
              Engineered for Clean Lists &amp; Instant Pitch Angles
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-3">
              Messy lead lists slow reps down and burn verification credits.
              Voicel cleans, consolidates, and segments every prospect on
              arrival.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-white/10 border border-white/10 rounded-2xl overflow-hidden">
            <div className="bg-[#11151A] p-6 sm:p-7 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF]">
                <Columns className="w-4 h-4" />
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#2DD4BF]">
                LIST CONSOLIDATOR
              </div>
              <h3 className="text-lg font-bold text-white">
                Merge, Rename &amp; Consolidate Lists
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Combine scattered city or keyword scrapes into a single clean
                master list—or rename existing lists in one click without losing
                channel sub-lists or call history.
              </p>
            </div>

            <div className="bg-[#11151A] p-6 sm:p-7 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-400/35 flex items-center justify-center text-purple-300">
                <Globe className="w-4 h-4" />
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-purple-300">
                HIGH-CONVERSION PITCH SEGMENT
              </div>
              <h3 className="text-lg font-bold text-white">
                &ldquo;No Website&rdquo; Pill &amp; Auto-Pitch List
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Automatically isolates local businesses operating without a
                website into a dedicated <strong>No Website</strong> filter pill
                and pitch list—ideal for web design, funnel, and agency offers.
              </p>
            </div>

            <div className="bg-[#11151A] p-6 sm:p-7 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                <Phone className="w-4 h-4" />
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-amber-300">
                IMPORT HYGIENE GUARD
              </div>
              <h3 className="text-lg font-bold text-white">
                Auto-Drop No-Phone Leads on Import
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Running a voice-first or SMS campaign? Enable the No-Phone
                Auto-Scrub toggle to automatically discard leads missing phone
                numbers right as they import.
              </p>
            </div>

            <div className="bg-[#11151A] p-6 sm:p-7 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-emerald-300">
                UNLIMITED CHUNKED VERIFY
              </div>
              <h3 className="text-lg font-bold text-white">
                Unverified Filter &amp; Custom Batch Scaling
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Filter strictly to unverified phone leads and verify 50, 100,
                250, 500, a custom count, or your entire vault in rate-safe
                background batches with live progress.
              </p>
            </div>

            <div className="bg-[#11151A] p-6 sm:p-7 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-pink-500/15 border border-pink-400/35 flex items-center justify-center text-pink-300">
                <AtSign className="w-4 h-4" />
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-pink-300">
                MULTI-URL SOCIAL SPLITTER
              </div>
              <h3 className="text-lg font-bold text-white">
                7-Platform Auto-Segmentation
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Paste a combined socials column or push from Chrome—Voicel
                splits Instagram, Facebook, TikTok, WhatsApp, LinkedIn, X, and
                YouTube URLs into dedicated Blitz sub-lists automatically.
              </p>
            </div>

            <div className="bg-[#11151A] p-6 sm:p-7 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-sky-300">
                30-METRO ROTATION ENGINE
              </div>
              <h3 className="text-lg font-bold text-white">
                40,000-Lead Master Scrape Planner
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Built-in 30-city rotation blueprint, 8-query niche packs,
                1-click Google Maps &amp; IG X-Ray launchers, and an auto-saving
                daily rep scratchpad.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          03 // STACK REPLACEMENT COMPARISON TABLE
          ========================================================= */}
      <section className="border-b border-white/10 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              [ 03 ] {"//"} ARCHITECTURE COMPARISON
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mt-2">
              Replace Seven Disconnected Subscriptions With One Living Cell
            </h2>
          </div>

          <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#11151A]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0E1217] border-b border-white/10 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-4 px-5">Revenue Capability</th>
                    <th className="py-4 px-5">Fragmented Legacy Stack</th>
                    <th className="py-4 px-5 text-[#2DD4BF]">
                      Voicel Living Cell OS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 text-xs sm:text-sm">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.capability} className="hover:bg-white/3">
                      <td className="py-4 px-5 font-bold text-white">
                        {row.capability}
                      </td>
                      <td className="py-4 px-5 text-slate-400">{row.legacy}</td>
                      <td className="py-4 px-5 text-slate-100 font-semibold">
                        <span className="inline-flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                          <span>{row.voicel}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          04 // FINAL CALL TO ACTION
          ========================================================= */}
      <section className="py-16 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-linear-to-br from-[#0E1A1D] via-[#11151A] to-[#0B0D10] border border-[#2DD4BF]/35 p-8 sm:p-12 text-center space-y-6">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              [ 04 ] {"//"} DEPLOY IN UNDER 3 MINUTES
            </span>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Ready to spin up your first Living Cell?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
              Configure your Offer Nucleus once, pull your first enriched local
              market with the Chrome Extractor, and launch coordinated voice,
              SMS, social DM, and AI Zoe speed-to-lead campaigns today.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-sm px-7 py-3.5 transition-colors"
              >
                <Zap className="w-4 h-4" />
                <span>Start Building in Voicel</span>
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/15 text-slate-200 font-semibold text-sm px-6 py-3.5 transition-colors"
              >
                <span>Read the Living Cell Story</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}