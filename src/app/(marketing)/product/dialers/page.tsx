"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Gauge,
  Globe,
  Hash,
  ListTodo,
  Mail,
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
  X,
  Zap,
} from "lucide-react";

const HERO_LINES = [
  {
    id: 1,
    name: "Marcus Vance",
    sub: "Owner · Vegas Desert Home Buyers (702 Match)",
    state: "Live Match",
    timer: "0:03",
    active: true,
  },
  {
    id: 2,
    name: "Elena Rostova",
    sub: "Managing Partner · Silver State Roofing",
    state: "Queued",
    timer: "0:08",
    active: false,
  },
  {
    id: 3,
    name: "Joshua Miller",
    sub: "Acquisitions · We Buy Houses Houston LLC",
    state: "Queued",
    timer: "0:08",
    active: false,
  },
  {
    id: 4,
    name: "Daniel Brooks",
    sub: "Founder · Alamo Metro Restoration",
    state: "Queued",
    timer: "0:07",
    active: false,
  },
];

const ALSO_INCLUDED = [
  {
    icon: PhoneIncoming,
    title: "Inbound callbacks",
    body: "When a prospect calls your local Twilio line back, it routes cleanly to your rep number or lands directly in your callback queue.",
  },
  {
    icon: Target,
    title: "Daily goals & talk time",
    body: "Editable daily dial, connect, talk-minute, and booked-meeting quotas tracked live across Today and 7-day Analytics.",
  },
  {
    icon: Gauge,
    title: "Answer-only recording",
    body: "Every outbound call runs record-from-answer-dual so unanswered rings and busy signals cost $0.00 in Twilio recording fees.",
  },
  {
    icon: ExternalLink,
    title: "2-Line Business Strip",
    body: "Company website, Google Maps rating/reviews, street address, and collapsible opening hours right above the call bar.",
  },
  {
    icon: Filter,
    title: "Smart line-type filters",
    body: "Filter queues by Mobile (SMS-Ready), Landline/VoIP (Call-Only), Industry tag, or prior disposition in one click.",
  },
  {
    icon: Building2,
    title: "Metro pool groups",
    body: "Organize Twilio BYOC numbers by city or client pod (702, 210, 713, 602) with automatic 3-digit area-code matching.",
  },
  {
    icon: Share2,
    title: "1x–2x audio scrubber",
    body: "Review real connected conversations inside the browser at 1.25x, 1.5x, or 2x speed without scrubbing through dead ringing.",
  },
  {
    icon: Hash,
    title: "Floating Quick Dial",
    body: "Dial any number on the fly from the top navbar modal—with full DTMF keypad tones and automatic local Caller ID matching.",
  },
  {
    icon: Globe,
    title: "$0 duplicate lookup cache",
    body: "Every verified E.164 number is stored permanently in your private Supabase table so re-imports never double-bill.",
  },
];

const DIALER_FAQ = [
  {
    q: "How is Voicel's BYOC Power Dialer different from legacy SaaS dialers?",
    a: "Most dialers lock your phone numbers inside a proprietary carrier bundle and mark up voice minutes 2x–4x. Voicel connects directly to your own Twilio account so you own every Caller ID, pay raw wholesale (~$0.014/min), and keep unanswered call recording costs at $0.00.",
  },
  {
    q: "How does local-presence Caller ID matching work?",
    a: "Before placing a call, Voicel extracts the prospect's 3-digit area code and selects the healthiest matching Twilio number in your pool that still has daily call capacity remaining. If no exact metro line exists, it picks your least-used healthy fallback line.",
  },
  {
    q: "What happens when one of my Twilio numbers hits its daily call cap?",
    a: "Voicel automatically sets that number to Resting for the remainder of the day and rotates outbound calls across your remaining healthy lines so no single Caller ID gets hammered into Spam Likely flags.",
  },
  {
    q: "Do I need desk phones or SIP softphone installs?",
    a: "No. Voicel runs right inside Chrome on macOS or Windows. Drop in your Twilio credentials in Settings, upload a CSV, and start dialing.",
  },
  {
    q: "What does it cost?",
    a: "Growth is $697/mo (up to 3 seats), Scale is $997/mo (up to 10 seats + AI Zoe workflows), and Enterprise is $1,997/mo (unlimited seats). Every plan is month to month with 0% Voicel carrier markup.",
  },
];

export default function ProductDialersPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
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
    <div>
      {/* =========================================================
          SPLIT CALLCLOUD-STYLE PRODUCT HERO
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-16 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[340px] w-[820px] rounded-full bg-[#2DD4BF]/8 blur-[140px]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          {/* Left Copy */}
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 border border-white/20 bg-[#11151A] px-3 py-1">
              <span className="h-2 w-2 bg-[#2DD4BF]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                VOICEL POWER DIALER &amp; BYOC
              </span>
            </div>

            <h1 className="mt-8 font-mono text-4xl font-bold leading-[1.04] tracking-tighter text-white sm:text-6xl">
              The browser Power Dialer with{" "}
              <span className="text-[#2DD4BF]">zero</span> carrier markup.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              Dial verified queues directly from Chrome using your own Twilio
              local-presence pool. Auto-match area codes, enforce daily spam
              caps, log outcomes with [1]–[4] hotkeys, and pay $0.00 on
              unanswered call recordings.
            </p>

            <form
              onSubmit={handleDemoSubmit}
              className="mt-8 flex w-full max-w-md items-center gap-1 rounded-full border border-white/15 bg-[#11151A] p-1.5 pl-5 shadow-lg"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your work email here"
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#2DD4BF] px-5 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02] cursor-pointer"
              >
                Start Dialing
              </button>
            </form>

            <Link
              href="/dashboard"
              className="mt-4 inline-flex items-center gap-1 pl-5 text-sm text-slate-400 underline-offset-4 hover:text-white hover:underline"
            >
              <span>Or test the live dialer workspace</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#2DD4BF]" />
            </Link>
          </div>

          {/* Right macOS Dialer Window */}
          <div className="min-w-0">
            <div className="relative w-full overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-6 shadow-2xl">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
                <div className="flex items-center gap-3 border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <p className="flex-1 truncate text-center font-mono text-[11px] text-slate-400">
                    Voicel | Dialing · Southwest Sellers
                  </p>
                  <span className="w-8" />
                </div>

                <div className="p-4">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedLine((p) => (p + 1) % HERO_LINES.length)
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white px-2 py-2 text-[11px] font-semibold text-[#0B0D10] hover:bg-[#2DD4BF] cursor-pointer"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>Call / Next</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedLine((p) => (p + 1) % HERO_LINES.length)
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#11151A] px-2 py-2 text-[11px] text-slate-200 hover:bg-[#1A2027] cursor-pointer"
                    >
                      <Voicemail className="h-3.5 w-3.5 text-[#2DD4BF]" />
                      <span>VM Drop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedLine((p) => (p + 1) % HERO_LINES.length)
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#11151A] px-2 py-2 text-[11px] text-slate-200 hover:bg-[#1A2027] cursor-pointer"
                    >
                      <PhoneOff className="h-3.5 w-3.5 text-slate-400" />
                      <span>Skip</span>
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-slate-400">
                      Local Presence · Auto-Matched
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/45 bg-[#2DD4BF]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2DD4BF]">
                      <span className="h-2 w-2 rounded-full bg-[#2DD4BF] animate-pulse" />
                      $0.00 ring recording
                    </span>
                  </div>

                  <ul className="mt-2.5 space-y-1.5">
                    {HERO_LINES.map((row, idx) => {
                      const active = idx === selectedLine;
                      return (
                        <li
                          key={row.id}
                          onClick={() => setSelectedLine(idx)}
                          className={`flex items-center gap-3 rounded-lg border px-3 py-2 cursor-pointer ${
                            active
                              ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/10"
                              : "border-white/8 bg-[#11151A]"
                          }`}
                        >
                          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/8 font-mono text-[9px] font-bold text-white">
                            {row.id}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-white">
                              {row.name}
                            </p>
                            <p className="truncate text-[10px] text-slate-400">
                              {row.sub}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p
                              className={`text-[10px] font-semibold ${
                                active ? "text-[#2DD4BF]" : "text-slate-400"
                              }`}
                            >
                              {active ? "Connected" : row.state}
                            </p>
                            <p className="font-mono text-[10px] tabular-nums text-slate-500">
                              {row.timer}
                            </p>
                          </div>
                          <X className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        </li>
                      );
                    })}
                  </ul>
                </div>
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
              ~$0.014
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Per outbound minute direct to Twilio. Zero Voicel markup.
            </p>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl">
              $0.00
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Recording cost on unanswered rings &amp; busy signals.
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
          3-CARD ARCHITECTURE BAND
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
              Stop paying carrier taxes on{" "}
              <span className="text-[#2DD4BF]">every dial block.</span>
            </h2>
            <p className="mt-6 text-base leading-relaxed text-slate-400">
              Legacy dialers charge triple on voice minutes and record 25
              seconds of dead ringing on every unanswered attempt. Voicel gives
              you pure browser speed on top of your own wholesale Twilio pipes.
            </p>
          </div>

          <div className="mt-16 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-3">
            {[
              {
                icon: Radio,
                title: "Direct BYOC ownership",
                body: "Connect your own Twilio SID in Settings. You own every local Caller ID permanently with zero porting hostage fees.",
              },
              {
                icon: ShieldCheck,
                title: "Record-from-answer TwiML",
                body: "Dual-channel recording starts strictly on live pickup. Unanswered calls never add a cent of recording overhead.",
              },
              {
                icon: Zap,
                title: "Zero screen clutter",
                body: "Our 2-Line Business Strip keeps company, rating, website, and hours clear while scripts and DTMF stay tucked in clean drawers.",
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
          ALTERNATING CALLCLOUD FEATURE ROWS: LOAD -> NUMBERS -> LOG -> REVIEW
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/40 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-24">
          {/* ROW 1: LOAD */}
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                Load
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                CSV in. Clean call queues out.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                Drop any raw lead sheet into Prospects. Voicel auto-maps columns,
                normalizes phone numbers to E.164, runs $0-cached carrier
                verification, and skips bad numbers before your first ring.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "RFC-4180 CSV auto-mapper for company, phone, website & reviews",
                  "Splits Mobile (SMS-Ready) vs. Landline & VoIP (Call-Only)",
                  "Invalid & DNC numbers quarantined automatically",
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
                  Voicel | Campaigns · Queue Prep
                </p>
                <span className="w-8" />
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Clark County Sellers
                    </p>
                    <p className="text-[11px] text-slate-400">
                      3 sources · 1,420 prospects · Verified
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0B0D10]">
                    Start dialing
                  </span>
                </div>
                <ul className="divide-y divide-white/8 rounded-lg border border-white/8 bg-[#0B0D10]">
                  <li className="flex items-center gap-3 px-3 py-2.5">
                    <FileSpreadsheet className="h-4 w-4 text-[#2DD4BF] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        Vegas_Sellers_Dec.csv
                      </p>
                      <p className="text-[10px] text-slate-400">
                        980 rows · 964 valid numbers
                      </p>
                    </div>
                    <span className="rounded-full bg-[#2DD4BF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
                      Verified
                    </span>
                  </li>
                  <li className="flex items-center gap-3 px-3 py-2.5">
                    <Database className="h-4 w-4 text-[#2DD4BF] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        Supabase $0 Lookup Cache
                      </p>
                      <p className="text-[10px] text-slate-400">
                        412 repeat numbers resolved at $0.00
                      </p>
                    </div>
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                      Cached
                    </span>
                  </li>
                  <li className="flex items-center gap-3 px-3 py-2.5">
                    <ListTodo className="h-4 w-4 text-[#2DD4BF] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        Callbacks Due Today
                      </p>
                      <p className="text-[10px] text-slate-400">
                        28 high-intent follow-ups queued first
                      </p>
                    </div>
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                      Ready
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* ROW 2: NUMBERS */}
          <div
            id="byoc"
            className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16"
          >
            <div className="lg:order-2 space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                Numbers
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Clean Caller IDs, kept clean.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                Every workspace gets automatic local area-code rotation, hard
                daily call caps per Twilio line, and 7-day pickup telemetry so
                aging numbers rest before carriers ever flag them.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "Matches 3-digit prospect area codes automatically",
                  "Daily per-number caps keep call volume flat across your pool",
                  "Capped lines auto-rest until midnight reset",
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
                  Voicel | Twilio BYOC Pool
                </p>
                <span className="w-8" />
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Caller ID Pool
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Local match on · 40 dials/day cap
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/45 bg-[#2DD4BF]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2DD4BF]">
                    <ShieldCheck className="h-3 w-3" /> Spam Guard On
                  </span>
                </div>

                <ul className="divide-y divide-white/8 rounded-lg border border-white/8 bg-[#0B0D10]">
                  {[
                    {
                      num: "(702) 800-5963",
                      sub: "Las Vegas · 18 of 40 dials today",
                      pct: "45%",
                      status: "Active",
                      active: true,
                    },
                    {
                      num: "(210) 904-1182",
                      sub: "San Antonio · 12 of 40 dials today",
                      pct: "30%",
                      status: "Active",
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
                          <p className="font-mono text-xs font-semibold text-white">
                            {line.num}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {line.sub}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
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

          {/* ROW 3: LOG & REVIEW */}
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                Log &amp; Review
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                One click logged. Answer-only audio saved.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                Press [1]–[4] to tag the disposition, save timestamped notes,
                and auto-advance into the next call. Every live answer records
                crisp dual-channel audio ready for 1.5x–2x playback.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "Hotkeys [1] Booked, [2] VM & Next, [3] No Answer, [4] Callback",
                  "Answer-only recording scrubber inside Calls tab",
                  "Instant handoff to 4-Phone SMS Blitz for mobile leads",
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
                  Voicel | Wrap-Up &amp; Audio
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
                        Connected · 3m 18s · Dual Audio
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
                    Meeting Booked
                  </span>
                </div>

                <div className="rounded-lg border border-[#2DD4BF]/35 bg-[#2DD4BF]/8 p-2.5 text-xs text-slate-200">
                  <p className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    <Sparkles className="h-3 w-3" /> Call Note
                  </p>
                  <p className="mt-1">
                    Walkthrough booked Thursday 2:00 PM CST. Sending confirmation
                    via Phone 1 SIM.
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
                      <div className="h-full w-1/3 rounded-full bg-[#2DD4BF]" />
                    </div>
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-slate-400">
                    3:18
                  </span>
                  <Download className="h-3.5 w-3.5 text-slate-400" />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white px-2 py-2 text-[11px] font-semibold text-[#0B0D10]">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Hang up + Next (3s)
                  </span>
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#0B0D10] px-2 py-2 text-[11px] text-slate-300">
                    <Mail className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    Send Follow-Up
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 09 ] // ALSO IN EVERY WORKSPACE (3x3 GAP-PX GRID)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 04 ] // Also in every seat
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
          [ 05 ] // FAQ (+ ROTATING DETAILS ACCORDION)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 05 ] // FAQ
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            FAQ.
          </h2>

          <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {DIALER_FAQ.map((item) => (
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
          [ 06 ] // START DIALING CTA
          ========================================================= */}
      <section className="bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 06 ] // Start dialing
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Pair the dialer with{" "}
            <span className="text-[#2DD4BF]">$0-cache verify &amp; SMS.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Explore how Voicel scrubs mobile vs. landline numbers once and
            rotates 1-of-1 texts across 4 SIMs.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Start dialing</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/product/more"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <span>Explore CRM &amp; 4-Phone SMS</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}