"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Database,
  Dna,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderOpen,
  Layers,
  Paperclip,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Zap,
} from "lucide-react";

type StackPreviewTab = "cooker" | "card" | "verify";
type PreviewChannel =
  | "sms"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "email";

const PREVIEW_MESSAGES: Record<PreviewChannel, string> = {
  sms: "Hey Marcus — Arnold with Voicel. Quick question about Vegas Desert Home Buyers: open to seeing how our Cell dials new FB seller inquiries in under 15s?",
  whatsapp:
    "Hey Marcus! Reaching out directly on WhatsApp for Vegas Desert Home Buyers — we install one living Cell for 6-channel outbound + sub-15s AI Zoe booking. Worth a 10-min peek?",
  instagram:
    "Yo Marcus! Saw @marcusbuysvegas scaling Clark County deals — who's catching your after-hours seller forms right now?",
  facebook:
    "Hi Marcus! Spotted Vegas Desert Home Buyers running active Meta Lead Ads — are your reps getting to every form submit in under 15 seconds?",
  tiktok:
    "Yo Marcus! Your Vegas off-market TikToks are fire — quick q: are you guys cooking outbound DMs + speed-to-lead calls out of one Cell yet?",
  email:
    "Subject: Quick question for Vegas Desert Home Buyers\n\nHi Marcus — noticed your active Clark County campaigns. Voicel installs a 6-channel AI Blitz + sub-15s AI Zoe receptionist in one workspace. Open to a 10-min look Thursday?",
};

const STACK_MODULES = [
  {
    code: "01",
    eyebrow: "6-CHANNEL AI BLITZ STUDIO",
    title: "Select any segmented list. AI cooks the exact message per channel.",
    body: "Stop burning hours writing cold outreach or blasting generic templates that get accounts flagged. Pick any imported list, choose Direct SMS, WhatsApp, Instagram DM, Facebook DM, TikTok DM, or Email, and Voicel shapes Openers, Follow-Ups, and Closers automatically.",
    bullets: [
      "Adapts tone, character length & link safety rules per platform",
      "1-click Stage toggle: Opener → Follow-Up → Closer + 4 persuasion angles",
      "Built-in Shorten, Re-Cook AI & inline editing before every send",
    ],
    icon: Zap,
  },
  {
    code: "02",
    eyebrow: "SLIDE-OVER LEAD CARD VAULT",
    title: "Every social handle, touch note, and file on one living card.",
    body: "Click any prospect row to open its full slide-over Lead Card without losing your place in the list or Blitz queue. Edit social handles live, review chronological multi-channel touch logs, and attach proposals, ad audits, or roof reports directly to the record.",
    bullets: [
      "Holds Phone, Email, Website, IG, FB, TikTok & WhatsApp in one drawer",
      "Timestamped notes tagged by channel (Voice, SMS, IG DM, WA, Email)",
      "Built-in File Vault for attaching PDFs, audits, quotes & screenshots",
    ],
    icon: FolderOpen,
  },
  {
    code: "03",
    eyebrow: "BIOLOGICAL OFFER NUCLEUS",
    title: "Enter your offer DNA once. Sync every script and channel.",
    body: "Every workspace Cell has one central Offer Nucleus storing your ICP, core offer, pain point solved, proof stat, brand tone, and calendar link. Updating your Nucleus instantly updates all 6 AI Blitz channels, Power Dialer scripts, and AI Zoe.",
    bullets: [
      "Eliminates rewriting prompts across disconnected tools",
      "Supports Casual Peer, Direct Executive & High-Energy Closer tones",
      "100% isolated per Client Cell on the Agency Multi-Cell plan",
    ],
    icon: Dna,
  },
  {
    code: "04",
    eyebrow: "AUTO-SEGMENTATION & $0 CACHE",
    title: "Import messy CSVs once. Slice by social & carrier line in 1 click.",
    body: "Drop in raw lead spreadsheets and Voicel auto-maps contact info alongside Instagram, Facebook, TikTok, and WhatsApp columns—while checking PhoneValidator against your permanent $0-duplicate cache to separate Mobile vs. Landline.",
    bullets: [
      "1-click filter pills: SMS-Ready, Call-Only, IG, FB, TikTok, WA & Email",
      "$0.004 per brand-new phone lookup · $0.000 forever on cached repeats",
      "1-Click Channel Waterfall routes landlines straight into social DM Blitz",
    ],
    icon: Database,
  },
];

const PIPELINE_FLOW = [
  {
    step: "01",
    label: "Import Multi-Channel CSV",
    detail:
      "Auto-detects phone, email, website, notes & IG/FB/TikTok/WA handles.",
    icon: FileSpreadsheet,
  },
  {
    step: "02",
    label: "Auto-Segment & $0 Cache",
    detail:
      "Slices lists by social platform & separates Mobile vs. Landline once.",
    icon: Filter,
  },
  {
    step: "03",
    label: "Cook 6-Channel Outreach",
    detail:
      "Offer Nucleus writes tailored Openers, Follow-Ups & Closers live.",
    icon: Sparkles,
  },
  {
    step: "04",
    label: "Waterfall & Log to Card",
    detail:
      "Every touch, note & file stays synced on the slide-over Lead Card.",
    icon: RefreshCw,
  },
];

const SAMPLE_VERIFY_ROWS = [
  {
    company: "Vegas Desert Home Buyers",
    phone: "+1 (702) 861-2056",
    channels: "SMS · WA · IG · FB · TT · MAIL",
    badge: "Mobile · 6-Ch Ready",
    cost: "$0.000 (Cached)",
    isMobile: true,
    isInvalid: false,
  },
  {
    company: "Silver State Roofing & Solar",
    phone: "+1 (725) 278-1138",
    channels: "VOICE · IG · FB · MAIL",
    badge: "Landline → IG Blitz",
    cost: "$0.004 (New)",
    isMobile: false,
    isInvalid: false,
  },
  {
    company: "Alamo Metro Builders",
    phone: "+1 (210) 555-0199",
    channels: "IG · MAIL ONLY",
    badge: "Invalid # · Social Only",
    cost: "$0.004 (New)",
    isMobile: false,
    isInvalid: true,
  },
];

export default function ProductMorePage() {
  const [previewTab, setPreviewTab] = useState<StackPreviewTab>("cooker");
  const [channel, setChannel] = useState<PreviewChannel>("instagram");

  return (
    <div className="relative overflow-hidden bg-[#0B0D10] text-white">
      {/* SUBTLE TOP RADIAL GLOW */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-215 h-95 bg-[#2DD4BF]/8 blur-[135px] rounded-full"
      />

      {/* =========================================================
          [ 00 ] // HERO SECTION
          ========================================================= */}
      <section className="relative border-b border-white/8 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 border border-white/15 bg-[#11151A] px-3 py-1">
              <span className="h-2 w-2 bg-[#2DD4BF]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                [ 00 ] {"//"} 6-CHANNEL AI BLITZ &amp; LEAD CARDS
              </span>
            </div>

            <h1 className="font-mono text-4xl sm:text-6xl font-bold tracking-tighter text-white leading-[1.04]">
              Import once.{" "}
              <span className="text-[#2DD4BF]">
                Cook AI outreach across 6 channels.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl">
              Segment any imported list by social handle and carrier line in one
              click, open rich slide-over Lead Cards with notes and files, and
              let Voicel cook platform-native Openers, Follow-Ups, and Closers
              from your Offer Nucleus.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-extrabold px-6 py-3.5 transition-colors"
              >
                <span>Launch Your Cell</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/blitz"
                className="inline-flex items-center gap-2 rounded-full bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-5 py-3.5 transition-colors"
              >
                <span>Test Live AI Blitz Studio</span>
                <ArrowUpRight className="w-4 h-4 text-[#2DD4BF]" />
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>SMS · WA · IG · FB · TikTok · Email</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Notes &amp; File Vault on every card</span>
              </span>
            </div>
          </div>

          {/* Right Interactive 3-Tab Preview Window */}
          <div className="lg:col-span-6">
            <div className="bg-[#11151A] border border-white/12 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
                <div className="inline-flex items-center bg-[#0B0D10] border border-white/10 rounded-xl p-1">
                  {[
                    { id: "cooker" as const, label: "6-Ch AI Cooker" },
                    { id: "card" as const, label: "Lead Card Vault" },
                    { id: "verify" as const, label: "$0 Carrier Cache" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                        previewTab === tab.id
                          ? "bg-[#2DD4BF] text-[#0B0D10]"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
                  NUCLEUS SYNCED
                </span>
              </div>

              {previewTab === "cooker" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {(
                      [
                        { id: "sms", label: "SMS" },
                        { id: "whatsapp", label: "WA" },
                        { id: "instagram", label: "IG" },
                        { id: "facebook", label: "FB" },
                        { id: "tiktok", label: "TikTok" },
                        { id: "email", label: "Email" },
                      ] as { id: PreviewChannel; label: string }[]
                    ).map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setChannel(ch.id)}
                        className={`py-1.5 rounded-lg font-mono text-[11px] font-bold border cursor-pointer ${
                          channel === ch.id
                            ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/50 text-[#2DD4BF]"
                            : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                        }`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#2DD4BF]/30 bg-[#0B0D10] p-4 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span>Lead: Marcus Vance · List: Vegas Acquisitions</span>
                      <span className="text-[#2DD4BF] font-bold uppercase">
                        {channel} Opener
                      </span>
                    </div>
                    <p className="text-xs text-slate-100 whitespace-pre-line leading-relaxed">
                      {PREVIEW_MESSAGES[channel]}
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-white/8 bg-[#0B0D10] px-3.5 py-2.5 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      <span>Opener · Follow-Up · Closer cooked in 1 click</span>
                    </span>
                    <span className="font-mono text-[#2DD4BF] font-bold">
                      0 Copy-Paste
                    </span>
                  </div>
                </div>
              )}

              {previewTab === "card" && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-white">
                          Marcus Vance · Vegas Desert Home Buyers
                        </p>
                        <p className="text-[11px] text-slate-400">
                          (702) 861-2056 · @marcusbuysvegas · T-Mobile Mobile
                        </p>
                      </div>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        Connected
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {["SMS", "WA", "IG", "FB", "TT", "EMAIL"].map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-white/6 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3 space-y-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#2DD4BF]">
                      <StickyNote className="w-3 h-3" /> Timestamped Touch Note
                    </span>
                    <p className="text-[11px] text-slate-300">
                      Today · 2:14 PM [VOICE] — Running 35+ seller leads/mo on
                      FB Ads. Booked Thu 2:00 PM walkthrough.
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/8 bg-[#0B0D10] px-3.5 py-2.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-slate-200 font-medium">
                      <FileText className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      Clark_County_Ad_Funnel_Audit.pdf
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                      <Paperclip className="w-3 h-3" /> 420 KB
                    </span>
                  </div>
                </div>
              )}

              {previewTab === "verify" && (
                <div className="space-y-2.5">
                  {SAMPLE_VERIFY_ROWS.map((row) => (
                    <div
                      key={row.phone}
                      className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">
                          {row.company}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {row.phone} · {row.channels}
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                            row.isMobile
                              ? "bg-[#2DD4BF]/12 border-[#2DD4BF]/35 text-[#2DD4BF]"
                              : row.isInvalid
                                ? "bg-rose-500/12 border-rose-500/35 text-rose-300"
                                : "bg-amber-500/12 border-amber-500/35 text-amber-300"
                          }`}
                        >
                          {row.badge}
                        </span>
                        <div className="text-[10px] font-mono text-slate-500">
                          {row.cost}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // 4-STEP SEGMENT-TO-BLITZ PIPELINE
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/55 px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] {"//"} Zero-Friction Multi-Channel Pipeline
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PIPELINE_FLOW.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-[#0B0D10] border border-white/8 rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-[#2DD4BF]">
                      STEP {item.step}
                    </span>
                    <Icon className="w-4 h-4 text-[#2DD4BF]" />
                  </div>
                  <div className="font-mono text-sm font-bold text-white">
                    {item.label}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 02 ] // FOUR DEEP-DIVE MODULES
          ========================================================= */}
      <section className="border-b border-white/8 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-12">
        <div className="max-w-3xl space-y-3">
          <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 02 ] {"//"} Complete Multi-Channel Stack
          </div>
          <h2 className="font-mono text-3xl sm:text-5xl font-bold tracking-tighter text-white">
            Save hours of list slicing and{" "}
            <span className="text-[#2DD4BF]">manual message writing.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10">
          {STACK_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div key={mod.code} className="bg-[#11151A] p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold text-[#2DD4BF]">
                    [ {mod.code} ] {"//"} {mod.eyebrow}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-[#0B0D10] border border-white/10 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#2DD4BF]" />
                  </div>
                </div>

                <h3 className="font-mono text-xl font-bold tracking-tight text-white">
                  {mod.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {mod.body}
                </p>

                <ul className="space-y-2.5 pt-3 border-t border-white/8">
                  {mod.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-start gap-2.5 text-xs text-slate-200"
                    >
                      <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // NEXT CAPABILITY CTA -> CELL MEMBRANE REPUTATION
          ========================================================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-[#11151A] border border-[#2DD4BF]/30 rounded-3xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-mono font-bold text-[#2DD4BF] inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>[ 03 ] {"//"} CELL MEMBRANE PROTECTION</span>
            </div>
            <h2 className="font-mono text-2xl sm:text-4xl font-bold tracking-tight text-white">
              High outbound velocity without burning caller IDs or DM accounts.
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              See how Voicel&apos;s Cell Membrane enforces local-presence
              matching, $0-duplicate carrier hygiene, and 6-channel daily rate
              guards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/features/speed-and-reputation"
              className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-5 py-3 rounded-full transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Speed &amp; Membrane Guards</span>
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-extrabold px-6 py-3 rounded-full transition-colors"
            >
              <span>Launch Cell</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}