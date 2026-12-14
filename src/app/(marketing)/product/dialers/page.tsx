"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Building2,
  CalendarCheck,
  Check,
  Clock,
  Dna,
  Download,
  ExternalLink,
  Filter,
  Gauge,
  Globe,
  Hash,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Play,
  Radio,
  RefreshCw,
  Share2,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Target,
  Voicemail,
  Wallet,
  Zap,
} from "lucide-react";

const OUTBOUND_HERO_LINES = [
  {
    id: 1,
    name: "Marcus Vance",
    sub: "Vegas Desert Home Buyers · Local 702 Cell Match",
    state: "Live Call",
    timer: "1:42",
  },
  {
    id: 2,
    name: "Elena Rostova",
    sub: "Silver State Roofing · Landline → IG Waterfall Ready",
    state: "Up Next",
    timer: "0:00",
  },
  {
    id: 3,
    name: "Joshua Miller",
    sub: "Houston Off-Market Group · Local 713 Cell Match",
    state: "Queued",
    timer: "0:00",
  },
  {
    id: 4,
    name: "Daniel Brooks",
    sub: "Alamo Metro Restoration · Local 210 Cell Match",
    state: "Queued",
    timer: "0:00",
  },
];

const ZOE_HERO_LEADS = [
  {
    id: 1,
    name: "Ryan Castellanos · Meta Lead Ad",
    sub: "Apex Storm Roofing TX · Qualified $8k/mo spend",
    speed: "Rang in 11s",
    slot: "Booked Thu · 2:00 PM",
  },
  {
    id: 2,
    name: "Camila Reyes · Website Form",
    sub: "Alamo Luxe MedSpa Cell · Confirmed VIP Assessment",
    speed: "Rang in 9s",
    slot: "Booked Fri · 3:30 PM",
  },
  {
    id: 3,
    name: "Vanessa Cho · Pricing Inquiry",
    sub: "Glow Bar Aesthetics · Requested SMS calendar link",
    speed: "Rang in 10s",
    slot: "Callback Thu · 11:30 AM",
  },
];

const ALSO_INCLUDED = [
  {
    icon: Dna,
    title: "Offer Nucleus voice sync",
    body: "Both your live Power Dialer script drawer and AI Zoe's qualification prompt pull automatically from your Cell's central Offer Nucleus.",
  },
  {
    icon: Zap,
    title: "1-Click Channel Waterfall",
    body: "When a prospect doesn't answer or turns out to be an office landline, 1 click drops them into AI Blitz for IG, WhatsApp, SMS, or Email.",
  },
  {
    icon: Gauge,
    title: "Answer-only dual recording",
    body: "Outbound calls start dual-channel recording strictly on live pickup so unanswered rings and busy signals incur $0.00 in recording fees.",
  },
  {
    icon: ExternalLink,
    title: "2-Line Business Strip",
    body: "Company website, Google rating, street address, opening hours, and 1-click access to the full Lead Card file vault right above the call bar.",
  },
  {
    icon: PhoneIncoming,
    title: "Missed-call SMS fallback",
    body: "If an inbound form lead can't pick up AI Zoe's sub-15s call, Zoe automatically texts your booking calendar link and logs a callback.",
  },
  {
    icon: Building2,
    title: "Isolated local area pools",
    body: "Rent local area-code cell lines per territory or per Agency Client Cell (702, 210, 713, 305) with automatic 3-digit Caller ID matching.",
  },
  {
    icon: Target,
    title: "Daily goals & talk telemetry",
    body: "Track outbound dials, live pickup rates, talk minutes, and combined rep + AI Zoe booked appointments in real time.",
  },
  {
    icon: Share2,
    title: "Transcripts & audio scrubber",
    body: "Review turn-by-turn AI Zoe qualification transcripts alongside 1.25x–2x browser audio playback for every connected call.",
  },
  {
    icon: Hash,
    title: "Floating Precision Keypad",
    body: "Dial any number on the fly from the top navbar with full DTMF tones during IVR menus and automatic local-presence matching.",
  },
];

const VOICE_FAQ = [
  {
    q: "How do the Power Dialer and AI Zoe work together inside one Cell?",
    a: "Your team uses the browser Power Dialer to attack segmented outbound lists during calling blocks—with local area-code matching, [1]–[4] hotkeys, and 3-second auto-advance—while AI Zoe runs 24/7 in the background catching inbound Facebook Lead Ads, website forms, and missed calls in under 15 seconds to qualify and book your calendar.",
  },
  {
    q: "Is AI Zoe an extra monthly add-on?",
    a: "No. AI Zoe Speed-to-Lead is included in every Voicel plan (Growth, Scale, and Agency Multi-Cell) with zero per-seat AI voice surcharge. You simply top up your Minutes & Rented Cells Usage Wallet for the raw talk minutes used and the local cell numbers you rent.",
  },
  {
    q: "How does local-presence Caller ID rotation protect my pickup rates?",
    a: "Before placing a call, Voicel checks the prospect's 3-digit area code and selects a healthy matching local line from your Cell pool that hasn't hit its daily dial cap. Once a line reaches its daily cap, Voicel rests it automatically until midnight so no number gets burned into Spam Likely.",
  },
  {
    q: "What happens if an outbound call goes unanswered or hits a landline?",
    a: "First, answer-only recording ensures unanswered rings cost $0.00 in audio recording fees. Second, right from the disposition bar, you can click the 1-Click Channel Waterfall to drop that exact prospect into the 6-Channel AI Blitz Studio with an AI-cooked Instagram DM, WhatsApp message, SMS, or Email.",
  },
  {
    q: "Can agencies isolate phone numbers and AI Zoe webhooks per client?",
    a: "Yes. On the Agency Multi-Cell plan ($1,997/mo), every client gets an isolated Living Cell with its own dedicated inbound webhook URL, rented local number pool, Offer Nucleus, and AI Zoe booking calendar.",
  },
];

export default function ProductDialersPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [heroMode, setHeroMode] = useState<"dialer" | "zoe">("dialer");
  const [selectedLine, setSelectedLine] = useState(0);

  function handleDemoSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push(
      email.trim()
        ? `/signup?plan=scale&email=${encodeURIComponent(email.trim())}`
        : "/signup?plan=scale"
    );
  }

  return (
    <div className="bg-[#0B0D10] text-white">
      {/* =========================================================
          [ 00 ] // SPLIT PRODUCT HERO: POWER DIALER + AI ZOE (<15s)
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 px-4 pt-16 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-85 w-205 rounded-full bg-[#2DD4BF]/10 blur-[140px]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          {/* Left Copy */}
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 border border-white/15 bg-[#11151A] px-3 py-1">
              <span className="h-2 w-2 bg-[#2DD4BF]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                [ 00 ] {"//"} POWER DIALER + AI ZOE (&lt;15s)
              </span>
            </div>

            <h1 className="mt-7 font-mono text-4xl font-bold leading-[1.04] tracking-tighter text-white sm:text-6xl">
              High-velocity outbound meets{" "}
              <span className="text-[#2DD4BF]">sub-15s AI voice.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              Power-dial verified lists from Chrome with local-presence Caller
              ID matching and answer-only recording—while{" "}
              <strong className="text-slate-200">AI Zoe</strong> dials inbound
              Facebook &amp; website inquiries in under 15 seconds to qualify
              and book your calendar.
            </p>

            <form
              onSubmit={handleDemoSubmit}
              className="mt-8 flex w-full max-w-md items-center gap-1 rounded-full border border-white/15 bg-[#11151A] p-1.5 pl-5 shadow-lg"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter work email..."
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-5 py-3 text-xs font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02] cursor-pointer"
              >
                Launch Voice Cell
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-4 pl-2 text-xs text-slate-400">
              <Link
                href="/dialer"
                className="inline-flex items-center gap-1 font-semibold text-[#2DD4BF] hover:underline"
              >
                <span>Test Live Power Dialer</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <span>·</span>
              <Link
                href="/zoe"
                className="inline-flex items-center gap-1 font-semibold text-slate-300 hover:text-white hover:underline"
              >
                <span>Preview AI Zoe Hub</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>

          {/* Right Interactive macOS Dual-Voice Window */}
          <div className="min-w-0">
            <div className="relative w-full overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-5 shadow-2xl">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
                {/* Window Header */}
                <div className="flex items-center justify-between gap-3 border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>

                  <div className="inline-flex rounded-lg border border-white/10 bg-[#0B0D10] p-0.5 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setHeroMode("dialer")}
                      className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                        heroMode === "dialer"
                          ? "bg-[#2DD4BF] text-[#0B0D10]"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Power Dialer
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroMode("zoe")}
                      className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                        heroMode === "zoe"
                          ? "bg-[#2DD4BF] text-[#0B0D10]"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      AI Zoe (&lt;15s)
                    </button>
                  </div>
                </div>

                {heroMode === "dialer" ? (
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedLine(
                            (p) => (p + 1) % OUTBOUND_HERO_LINES.length
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-2 py-2 text-[11px] font-bold text-[#0B0D10] hover:bg-[#2DD4BF] cursor-pointer"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>Call / Next</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedLine(
                            (p) => (p + 1) % OUTBOUND_HERO_LINES.length
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#11151A] px-2 py-2 text-[11px] text-slate-200 hover:bg-[#1A2027] cursor-pointer"
                      >
                        <Voicemail className="h-3.5 w-3.5 text-[#2DD4BF]" />
                        <span>VM Drop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroMode("zoe")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#11151A] px-2 py-2 text-[11px] text-slate-200 hover:bg-[#1A2027] cursor-pointer"
                      >
                        <PhoneOff className="h-3.5 w-3.5 text-slate-400" />
                        <span>View AI Zoe</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Local Cell Pool · Area Auto-Matched
                      </p>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/45 bg-[#2DD4BF]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                        <span className="h-2 w-2 rounded-full bg-[#2DD4BF] animate-pulse" />
                        $0.00 ring audio
                      </span>
                    </div>

                    <ul className="space-y-1.5">
                      {OUTBOUND_HERO_LINES.map((row, idx) => {
                        const active = idx === selectedLine;
                        return (
                          <li
                            key={row.id}
                            onClick={() => setSelectedLine(idx)}
                            className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                              active
                                ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/10"
                                : "border-white/8 bg-[#11151A]"
                            }`}
                          >
                            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/8 font-mono text-[10px] font-bold text-white">
                              {row.id}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-white">
                                {row.name}
                              </p>
                              <p className="truncate text-[10px] text-slate-400">
                                {row.sub}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p
                                className={`text-[10px] font-bold ${
                                  active ? "text-[#2DD4BF]" : "text-slate-400"
                                }`}
                              >
                                {active ? "Connected" : row.state}
                              </p>
                              <p className="font-mono text-[10px] tabular-nums text-slate-500">
                                {active ? "1:42" : row.timer}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                        <Bot className="h-3.5 w-3.5" />
                        Inbound Receptor Active · Meta &amp; Webhooks
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        $0 Plan Seat Fee
                      </span>
                    </div>

                    <ul className="space-y-2">
                      {ZOE_HERO_LEADS.map((lead) => (
                        <li
                          key={lead.id}
                          className="rounded-xl border border-white/8 bg-[#11151A] p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-white truncate">
                              {lead.name}
                            </p>
                            <span className="font-mono text-[10px] font-bold text-emerald-300 shrink-0">
                              ⚡ {lead.speed}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {lead.sub}
                          </p>
                          <div className="flex items-center justify-between pt-1 text-[10px]">
                            <span className="rounded bg-[#2DD4BF]/15 px-2 py-0.5 font-bold text-[#2DD4BF]">
                              {lead.slot}
                            </span>
                            <span className="font-mono text-slate-400">
                              Synced to Calendar
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          3-COLUMN DIVIDED METRICS STRIP
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl divide-y divide-white/8 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-[#2DD4BF] sm:text-6xl">
              &lt; 15 sec
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              AI Zoe inbound speed-to-lead from form submit to live ring.
            </p>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl">
              $0.00
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Audio recording fee on unanswered outbound rings &amp; busy lines.
            </p>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl">
              3 sec
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Power auto-advance countdown after [1]–[4] dispositions.
            </p>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // 3-CARD VOICE CELL ARCHITECTURE
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 01 ] {"//"} Unified Voice Architecture
            </p>
            <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
              Outbound attack by day.{" "}
              <span className="text-[#2DD4BF]">AI Zoe intake 24/7.</span>
            </h2>
            <p className="mt-5 text-base leading-relaxed text-slate-400">
              Most sales teams buy one dialer for cold outbound and pay a
              separate agency $1,500/mo for an inbound speed-to-lead voice bot.
              Voicel runs both off your Cell&apos;s single Offer Nucleus and
              Usage Wallet.
            </p>
          </div>

          <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-3">
            {[
              {
                icon: Radio,
                title: "Browser Power Dialer",
                body: "Minimalist 2-Line Business Strip, [1]–[4] disposition hotkeys, 3s auto-advance, and live Offer Nucleus scripts tucked cleanly in drawers.",
              },
              {
                icon: Bot,
                title: "AI Zoe Speed-to-Lead",
                body: "Catches Facebook Lead Ads, website forms, and Zapier webhooks in seconds—qualifying budget/timeline and booking your calendar.",
              },
              {
                icon: Wallet,
                title: "Minutes & Cells Wallet",
                body: "AI Zoe is included in every plan. Rent local area-code cell lines and pay strictly for raw talk minutes with zero seat bloat.",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="bg-[#11151A] p-8">
                  <div className="grid h-10 w-10 place-items-center rounded-lg border border-white/12 text-[#2DD4BF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-6 font-mono text-lg font-bold tracking-tight text-white">
                    {card.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 02 ] // ALTERNATING ROWS: AI ZOE -> LOCAL POOLS -> WRAP & WATERFALL
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/40 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-24">
          {/* ROW 1: AI ZOE SPEED-TO-LEAD */}
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 02.A ] {"//"} Inbound Speed-to-Lead
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Form submitted at 9:04:00. Phone ringing at 9:04:11.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                Waiting even 15 minutes to call a Facebook or website inquiry
                slashes contact rates by over 70%. Each Voicel Cell exposes a
                dedicated webhook endpoint that dispatches AI Zoe immediately—so
                prospects are qualified and booked while still holding their
                phone.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "Direct webhook intake for Meta Lead Ads, Webflow, Typeform & Zapier",
                  "Qualifies leads using your Cell's Offer Nucleus & books your calendar",
                  "Included in Growth, Scale & Agency — pay only raw minutes & rented lines",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#11151A] shadow-2xl">
              <div className="flex items-center gap-3 border-b border-white/8 bg-[#0B0D10] px-3.5 py-2.5">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <p className="flex-1 text-center font-mono text-[11px] text-slate-400">
                  Voicel {"//"} AI Zoe Live Qualification
                </p>
                <span className="w-8" />
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Ryan Castellanos · Apex Storm Roofing
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Source: Facebook Lead Ad · Fit Score 96/100
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                    <Clock className="h-3 w-3" /> 11s Ring
                  </span>
                </div>

                <div className="space-y-2 rounded-lg border border-white/8 bg-[#0B0D10] p-3 text-xs">
                  <div className="rounded-lg border border-[#2DD4BF]/25 bg-[#0E191B] p-2.5 text-slate-100">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#2DD4BF] block">
                      Zoe AI
                    </span>
                    Hey Ryan! You just tapped our roofing speed-to-lead form a
                    few seconds ago—do tomorrow at 2:00 PM or 4:30 PM CST work
                    to map your Cell?
                  </div>
                  <div className="rounded-lg border border-white/8 bg-[#11151A] p-2.5 text-slate-300">
                    <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
                      Lead
                    </span>
                    Whoa that was fast—2:00 PM CST tomorrow works great.
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-white">
                    <CalendarCheck className="h-4 w-4 text-emerald-400" />
                    Appointment Locked: Tomorrow · 2:00 PM CST
                  </span>
                  <span className="font-mono text-[11px] text-emerald-300">
                    Calendar + SMS Sent
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 2: RENTED LOCAL NUMBER POOLS */}
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="lg:order-2 space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 02.B ] {"//"} Rented Local Cell Pools
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Local Caller IDs, kept clean by the Cell Membrane.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                Rent local area-code lines right inside your Cell workspace.
                Voicel matches your prospect&apos;s 3-digit area code
                automatically, enforces daily per-line call caps, and rests
                lines before carriers ever flag them as spam.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "Automatic 3-digit local-presence area code matching",
                  "Hard daily call caps per line keep volume safely distributed",
                  "Isolated per-client number pools on Agency Multi-Cell",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:order-1 overflow-hidden rounded-xl border border-white/10 bg-[#11151A] shadow-2xl">
              <div className="flex items-center gap-3 border-b border-white/8 bg-[#0B0D10] px-3.5 py-2.5">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <p className="flex-1 text-center font-mono text-[11px] text-slate-400">
                  Voicel {"//"} Rented Cell Pool &amp; Membrane Guard
                </p>
                <span className="w-8" />
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Active Local Presence Pool
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Area match on · 40 dials/day cap per line
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/45 bg-[#2DD4BF]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                    <ShieldCheck className="h-3 w-3" /> Membrane Active
                  </span>
                </div>

                <ul className="divide-y divide-white/8 rounded-lg border border-white/8 bg-[#0B0D10]">
                  {[
                    {
                      num: "(702) 800-5963",
                      sub: "Las Vegas · 14 of 40 dials today",
                      pct: "35%",
                      status: "Healthy",
                      active: true,
                    },
                    {
                      num: "(210) 904-1182",
                      sub: "San Antonio · 11 of 40 dials today",
                      pct: "28%",
                      status: "Healthy",
                      active: true,
                    },
                    {
                      num: "(713) 903-3599",
                      sub: "Houston · 40 of 40 dials today",
                      pct: "100%",
                      status: "Resting",
                      active: false,
                    },
                  ].map((line) => (
                    <li key={line.num} className="p-3 space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#11151A] text-[#2DD4BF]">
                          <Shuffle className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs font-bold text-white">
                            {line.num}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {line.sub}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            line.active
                              ? "bg-[#2DD4BF]/15 text-[#2DD4BF]"
                              : "border border-white/10 text-slate-400"
                          }`}
                        >
                          {line.status}
                        </span>
                      </div>
                      <div className="pl-10">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                          <div
                            className={`h-full rounded-full ${
                              line.active ? "bg-[#2DD4BF]" : "bg-slate-500"
                            }`}
                            style={{ width: line.pct }}
                          />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* ROW 3: LOG, AUDIO & 1-CLICK CHANNEL WATERFALL */}
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 02.C ] {"//"} Wrap-Up &amp; 6-Channel Waterfall
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                One hotkey logged. Zero dead leads left behind.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                Tap [1]–[4] to log the outcome, save notes directly onto the
                Lead Card, and trigger a 3-second auto-advance into your next
                call—or drop unanswered calls and landlines straight into the
                6-Channel AI Blitz Studio in one click.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "Hotkeys [1] Booked, [2] VM & Next, [3] No Answer, [4] Callback",
                  "Answer-only dual recording scrubber inside Calls & Lead Cards",
                  "1-click drop into AI-cooked IG DM, WhatsApp, SMS, FB, TikTok or Email",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#11151A] shadow-2xl">
              <div className="flex items-center gap-3 border-b border-white/8 bg-[#0B0D10] px-3.5 py-2.5">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <p className="flex-1 text-center font-mono text-[11px] text-slate-400">
                  Voicel {"//"} Disposition &amp; Waterfall
                </p>
                <span className="w-8" />
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#2DD4BF]/20 font-mono text-[10px] font-bold text-[#2DD4BF]">
                      MV
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">
                        Marcus Vance · Vegas Desert Homes
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Connected · 3m 04s · Answer-Only Dual Audio
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#2DD4BF]">
                    Meeting Booked [1]
                  </span>
                </div>

                <div className="rounded-lg border border-[#2DD4BF]/35 bg-[#2DD4BF]/8 p-2.5 text-xs text-slate-200">
                  <p className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    <Sparkles className="h-3 w-3" /> Synced to Lead Card Vault
                  </p>
                  <p className="mt-1">
                    Walkthrough booked Thursday 2:00 PM. Ad funnel audit PDF
                    attached to card.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 rounded-md border border-white/10 bg-[#0B0D10] px-3 py-2 text-white">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#2DD4BF] text-[#0B0D10]">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                  <span className="font-mono text-[10px] tabular-nums">
                    1:12
                  </span>
                  <div className="flex-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-2/5 rounded-full bg-[#2DD4BF]" />
                    </div>
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-slate-400">
                    3:04
                  </span>
                  <Download className="h-3.5 w-3.5 text-slate-400" />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white px-2 py-2 text-[11px] font-bold text-[#0B0D10]">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Auto-Dial Next (3s)
                  </span>
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#0B0D10] px-2 py-2 text-[11px] font-semibold text-[#2DD4BF]">
                    <Filter className="h-3.5 w-3.5" />
                    Drop to 6-Ch Blitz
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // ALSO IN EVERY CELL (3x3 GAP-PX GRID)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] {"//"} Built Into Every Voice Cell
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            The details you appreciate{" "}
            <span className="text-[#2DD4BF]">in week two.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {ALSO_INCLUDED.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="bg-[#11151A] p-6">
                  <Icon className="h-5 w-5 text-[#2DD4BF]" />
                  <h3 className="mt-4 font-mono text-sm font-bold tracking-tight text-white">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 04 ] // FAQ (+ ROTATING ACCORDION)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 04 ] {"//"} FAQ
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Voice &amp; AI Zoe FAQ.
          </h2>

          <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {VOICE_FAQ.map((item) => (
              <details
                key={item.q}
                className="group py-6 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-mono text-base font-bold tracking-tight text-white">
                  <span>{item.q}</span>
                  <span className="shrink-0 font-mono text-xl text-[#2DD4BF] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-4 text-sm leading-relaxed text-slate-400">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 05 ] // NEXT MODULE CTA -> 6-CHANNEL AI BLITZ & LEAD CARDS
          ========================================================= */}
      <section className="bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 05 ] {"//"} Pair Voice With Multi-Channel Blitz
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Pair voice with{" "}
            <span className="text-[#2DD4BF]">
              6-Channel AI Blitz &amp; Lead Cards.
            </span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            See how Voicel auto-segments lists by social handle &amp; carrier
            line and cooks platform-native messages across SMS, WhatsApp, IG,
            FB, TikTok &amp; Email.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-6 py-3 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Launch Your Cell</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/product/more"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] hover:bg-[#1A2027] px-6 py-3 text-sm font-semibold text-white"
            >
              <span>Explore 6-Channel AI Blitz →</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}