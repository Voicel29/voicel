"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Building2,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  Globe,
  Mail,
  MessageSquare,
  Phone,
  PhoneCall,
  PhoneOff,
  Play,
  Radio,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  TrendingUp,
  Voicemail,
  Webhook,
  X,
  Zap,
} from "lucide-react";

const INITIAL_LINES = [
  {
    id: 1,
    name: "Marcus Vance",
    roleAndCompany: "Owner · Vegas Desert Home Buyers (702 Match)",
    lineBadge: "Mobile · SMS",
    timer: "0:03",
  },
  {
    id: 2,
    name: "Elena Rostova",
    roleAndCompany: "Managing Partner · Silver State Roofing & Solar",
    lineBadge: "Landline · Call",
    timer: "0:08",
  },
  {
    id: 3,
    name: "Joshua Miller",
    roleAndCompany: "Acquisitions · We Buy Houses Houston LLC",
    lineBadge: "Mobile · SMS",
    timer: "0:08",
  },
  {
    id: 4,
    name: "Daniel Brooks",
    roleAndCompany: "Founder · Alamo Metro Restoration (210 Match)",
    lineBadge: "Mobile · SMS",
    timer: "0:07",
  },
  {
    id: 5,
    name: "Renee Okafor",
    roleAndCompany: "COO · Tallgrove Commercial Solar",
    lineBadge: "VoIP · Call",
    timer: "0:06",
  },
];

const CAPABILITIES = [
  {
    id: "power",
    tabLabel: "Power dialing",
    title: "Browser Power Dialer",
    description:
      "Work verified queues straight from Chrome with a 2-line Business Strip, [1]–[4] outcome hotkeys, and 3-second auto-advance into the next call.",
    windowTitle: "Voicel | Power Dialer Queue",
    rows: [
      {
        title: "Marcus Vance · Vegas Desert Home Buyers",
        sub: "(702) 861-2056 · From (702) 800-5963",
        badge: "Connected",
        active: true,
      },
      {
        title: "Elena Rostova · Silver State Roofing",
        sub: "(725) 278-1138 · Up next (3s auto-advance)",
        badge: "Queued",
      },
      {
        title: "Joshua Miller · Houston Home Buyers",
        sub: "(713) 471-5408 · Local 713 Caller ID ready",
        badge: "Queued",
      },
    ],
  },
  {
    id: "verify",
    tabLabel: "Carrier verify ($0 cache)",
    title: "PhoneValidator v5 + $0 Cache",
    description:
      "Scrub raw CSVs at $0.004 per new number. Every E.164 lookup is cached in your Supabase table permanently so re-uploads and duplicates cost $0.",
    windowTitle: "Voicel | Batch Carrier Check",
    rows: [
      {
        title: "+1 (702) 861-2056 · T-Mobile USA",
        sub: "Routed to Power Dialer + 4-Phone SMS",
        badge: "Mobile · $0 Cached",
        active: true,
      },
      {
        title: "+1 (725) 278-1138 · AT&T Wireline",
        sub: "Routed strictly to Voice-Only queue",
        badge: "Landline · $0.004",
      },
      {
        title: "+1 (210) 555-0199 · Disconnected",
        sub: "Auto-quarantined before first dial",
        badge: "Invalid · Skipped",
      },
    ],
  },
  {
    id: "sms",
    tabLabel: "4-Phone SMS Blitz",
    title: "4-Phone Safe Launcher",
    description:
      "Rotate 1-of-1 conversational texts across four physical SIMs with daily caps, desktop sms: launch, and 1-scan QR handoff—zero A2P 10DLC wait.",
    windowTitle: "Voicel | 4-Phone SIM Rotation",
    rows: [
      {
        title: "Phone 1 · Main SIM (••• 4812)",
        sub: "Angle: Curiosity Hook · 12 of 20 sent today",
        badge: "Active Next",
        active: true,
      },
      {
        title: "Phone 2 · Southwest SIM (••• 9034)",
        sub: "Angle: Direct Ask · 11 of 20 sent today",
        badge: "Healthy",
      },
      {
        title: "Phone 3 · Texas SIM (••• 2219)",
        sub: "Angle: Speed-to-Lead Value · 14 of 20 sent",
        badge: "Healthy",
      },
    ],
  },
  {
    id: "rotation",
    tabLabel: "Caller ID rotation",
    title: "Twilio BYOC Local Pools",
    description:
      "Bring your own Twilio numbers at wholesale rates. Voicel matches the prospect's 3-digit area code and rests any line that hits its daily spam cap.",
    windowTitle: "Voicel | Caller ID Reputation Pool",
    rows: [
      {
        title: "(702) 800-5963 · Las Vegas Pool",
        sub: "18 of 40 dials today · 24.8% 7d pickup",
        badge: "Clean",
        active: true,
      },
      {
        title: "(210) 904-1182 · San Antonio Pool",
        sub: "14 of 40 dials today · 26.4% 7d pickup",
        badge: "Clean",
      },
      {
        title: "(713) 903-3599 · Houston Pool",
        sub: "40 of 40 dials today · Auto-resting",
        badge: "Resting",
      },
    ],
  },
  {
    id: "audio",
    tabLabel: "Answer-only audio",
    title: "Record-From-Answer Billing",
    description:
      "Legacy dialers record 25 seconds of ringing on every unanswered call. Voicel starts dual-channel recording strictly on pickup—saving $0 on rings.",
    windowTitle: "Voicel | Answer-Only Audio Engine",
    rows: [
      {
        title: "Live Connect · 3m 24s talk time",
        sub: "record-from-answer-dual · Scrub at 1.5x / 2x",
        badge: "Saved Audio",
        active: true,
      },
      {
        title: "Unanswered Ring · 22s ring out",
        sub: "Zero audio recorded · $0.00 Twilio recording fee",
        badge: "$0.00 Billed",
      },
      {
        title: "Busy / Disconnected Line",
        sub: "Logged to disposition history automatically",
        badge: "$0.00 Billed",
      },
    ],
  },
];

const STACK_CELLS = [
  { name: "Twilio BYOC", icon: Phone },
  { name: "PhoneValidator v5", icon: ShieldCheck },
  { name: "Supabase $0 Cache", icon: Database },
  { name: "CSV Auto-Mapper", icon: FileSpreadsheet },
  { name: "4-Phone SMS Blitz", icon: Smartphone },
  { name: "WhatsApp Handoff", icon: MessageSquare },
  { name: "Google Business Data", icon: Globe },
  { name: "AI Zoe / Vapi", icon: Bot },
  { name: "REST & Webhooks", icon: Webhook },
];

const COMPARE_ROWS = [
  {
    label: "Voice minutes & numbers",
    typical: "Marked up 2x–4x inside walled-garden bundles",
    voicel: "Bring your own Twilio at raw wholesale (~$0.014/min)",
  },
  {
    label: "Unanswered call recordings",
    typical: "Records ringing & dead air on every single dial",
    voicel: "Record-from-answer-dual ($0.00 on unanswered rings)",
  },
  {
    label: "Phone list verification",
    typical: "Pay full lookup price every time you upload a CSV",
    voicel: "$0.004 per new lookup, $0 forever in your Supabase cache",
  },
  {
    label: "Mobile SMS outreach",
    typical: "Blocked for weeks by A2P 10DLC carrier paperwork",
    voicel: "4-Phone Safe Launcher rotates 1-of-1 texts today",
  },
  {
    label: "Commitment & onboarding",
    typical: "Annual seat minimums and mandatory sales calls",
    voicel: "Month-to-month flat tiers ($697+), live in 15 minutes",
  },
];

const FAQ_ITEMS = [
  {
    q: "Do I pay Voicel a markup on Twilio minutes or phone numbers?",
    a: "No. You drop your own Twilio Account SID and Auth Token into Settings. You own every phone number directly and pay Twilio's raw wholesale rates while Voicel handles area-code matching, daily spam caps, and 1-click browser dialing.",
  },
  {
    q: "How does the $0 duplicate phone lookup cache work?",
    a: "When you verify a list in Prospects, Voicel normalizes every number to E.164 and checks your private Supabase phone_lookup_cache table first. Previously checked numbers resolve instantly for $0; brand-new numbers query PhoneValidator v5 at $0.004 and cache permanently.",
  },
  {
    q: "Why does answer-only recording lower my carrier bill?",
    a: "Roughly 75%–85% of outbound cold dials go unanswered. Voicel configures Twilio with record-from-answer-dual so recording only starts when a human or voicemail answers—unanswered rings cost $0 in audio fees.",
  },
  {
    q: "How does the 4-Phone SMS Blitz work without A2P 10DLC?",
    a: "Voicel routes confirmed Mobile leads into a human-paced Safe Launcher that rotates across up to four physical SIM phones with strict daily caps (e.g., 20 texts/phone/day), 4 conversational angles, desktop sms: links, and instant QR phone handoff.",
  },
  {
    q: "What does Voicel cost?",
    a: "Growth is $697/mo (up to 3 seats), Scale is $997/mo (up to 10 seats + AI Zoe workflows), and Enterprise is $1,997/mo (unlimited seats + white-glove multi-market setup). Every plan is month to month.",
  },
];

export default function MarketingHomePage() {
  const router = useRouter();
  const [workEmail, setWorkEmail] = useState("");
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [queueRemaining, setQueueRemaining] = useState(2617);
  const [switchboardNotice, setSwitchboardNotice] = useState(
    "Local 702 Caller ID matched · $0 billed until prospect answers"
  );
  const [activeCapIdx, setActiveCapIdx] = useState(0);

  const activeCap = CAPABILITIES[activeCapIdx];

  function handleHeroSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = workEmail.trim()
      ? `/signup?plan=scale&email=${encodeURIComponent(workEmail.trim())}`
      : "/signup?plan=scale";
    router.push(target);
  }

  function handleSwitchboardAction(action: "Connect" | "Voicemail" | "Skip") {
    const current = INITIAL_LINES[activeLineIdx];
    const nextIdx = (activeLineIdx + 1) % INITIAL_LINES.length;
    setActiveLineIdx(nextIdx);
    setQueueRemaining((prev) => (prev > 1 ? prev - 1 : 2617));
    if (action === "Connect") {
      setSwitchboardNotice(
        `Connected live with ${current.name} · Dual answer-only recording active`
      );
    } else if (action === "Voicemail") {
      setSwitchboardNotice(
        `Logged Voicemail for ${current.name} → auto-advanced to ${INITIAL_LINES[nextIdx].name}`
      );
    } else {
      setSwitchboardNotice(
        `Skipped ${current.name} ($0 audio fee) → dialing ${INITIAL_LINES[nextIdx].name}`
      );
    }
  }

  return (
    <div>
      {/* [ 00 ] // CENTERED CALLCLOUD-STYLE HERO IN OBSIDIAN DARK */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-16 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[380px] bg-[#2DD4BF]/8 blur-[140px] rounded-full"
        />

        <div className="relative mx-auto max-w-6xl text-center">
          <div className="mx-auto inline-flex items-center gap-2 border border-white/20 bg-[#11151A] px-3 py-1">
            <span className="h-2 w-2 bg-[#2DD4BF]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
              ZERO MARKUP BYOC = CLEAN CALLER IDS = MORE LIVE CONNECTS
            </span>
          </div>

          <h1 className="mt-9 font-mono text-5xl font-bold leading-[1.02] tracking-[-0.04em] text-white sm:text-7xl lg:text-[82px]">
            The <span className="text-[#2DD4BF]">zero markup</span>
            <br className="hidden sm:block" /> outbound dialer
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-slate-400">
            Dial verified lists on your own Twilio local-presence pool, cache
            PhoneValidator carrier lookups at $0 forever, and rotate 1-of-1
            texts across 4 SIMs—all in one dark browser workspace.
          </p>

          <form
            onSubmit={handleHeroSubmit}
            className="mx-auto mt-9 flex w-full max-w-md items-center gap-1 rounded-full border border-white/15 bg-[#11151A] p-1.5 pl-5 shadow-lg"
          >
            <input
              type="email"
              value={workEmail}
              onChange={(e) => setWorkEmail(e.target.value)}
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
            className="mt-4 inline-flex items-center gap-1 text-sm text-slate-400 underline-offset-4 hover:text-white hover:underline"
          >
            <span>Or open the live workspace preview, no card needed</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#2DD4BF]" />
          </Link>

          <div className="mt-6">
            <div className="mx-auto inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-white/10 bg-[#11151A] px-3.5 py-1.5 text-xs">
              <span className="flex items-center gap-0.5 text-amber-400">
                <Star className="h-3.5 w-3.5 fill-current" />
                <Star className="h-3.5 w-3.5 fill-current" />
                <Star className="h-3.5 w-3.5 fill-current" />
                <Star className="h-3.5 w-3.5 fill-current" />
                <Star className="h-3.5 w-3.5 fill-current" />
              </span>
              <span className="font-semibold text-white">
                Twilio BYOC &amp; PhoneValidator v5
              </span>
              <span className="text-slate-400">
                · Built for closers &amp; agencies
              </span>
            </div>
          </div>

          {/* INTERACTIVE MACOS SWITCHBOARD STAGE */}
          <div className="relative mx-auto mt-14 max-w-5xl overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-8 text-left shadow-2xl">
            <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
              <div className="flex items-center gap-3 border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                <div className="flex shrink-0 gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <p className="min-w-0 flex-1 truncate text-center font-mono text-[11px] text-slate-400">
                  Voicel | Power Dialing · Southwest Acquisitions
                </p>
                <span className="w-10 shrink-0" />
              </div>

              <div className="p-3.5 sm:p-5">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchboardAction("Connect")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white px-2 py-2 text-[11px] font-semibold text-[#0B0D10] hover:bg-[#2DD4BF] transition-colors cursor-pointer"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Connect</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchboardAction("Voicemail")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#11151A] px-2 py-2 text-[11px] font-medium text-slate-200 hover:bg-[#1A2027] transition-colors cursor-pointer"
                  >
                    <Voicemail className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    <span>Voicemail</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchboardAction("Skip")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#11151A] px-2 py-2 text-[11px] font-medium text-slate-200 hover:bg-[#1A2027] transition-colors cursor-pointer"
                  >
                    <PhoneOff className="h-3.5 w-3.5 text-slate-400" />
                    <span>Skip</span>
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Verified Queue · 4 Local Twilio Lines Active
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2DD4BF]">
                    <span className="h-2 w-2 rounded-full bg-[#2DD4BF] animate-pulse" />
                    Answer-only audio ($0 rings)
                  </span>
                </div>

                <ul className="mt-2.5 space-y-1.5">
                  {INITIAL_LINES.map((line, idx) => {
                    const isCurrent = idx === activeLineIdx;
                    return (
                      <li
                        key={line.id}
                        onClick={() => setActiveLineIdx(idx)}
                        className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                          isCurrent
                            ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/10"
                            : "border-white/8 bg-[#11151A] hover:bg-[#1A2027]"
                        } ${idx >= 3 ? "hidden sm:flex" : "flex"}`}
                      >
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/8 font-mono text-[9px] font-bold text-white">
                          {line.id}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-xs font-semibold text-white">
                              {line.name}
                            </p>
                            <span className="hidden rounded border border-white/10 bg-[#0B0D10] px-1.5 py-0.5 font-mono text-[9px] text-slate-300 sm:inline">
                              {line.lineBadge}
                            </span>
                          </div>
                          <p className="truncate text-[10px] text-slate-400">
                            {line.roleAndCompany}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={`text-[10px] font-semibold ${
                              isCurrent ? "text-[#2DD4BF]" : "text-slate-400"
                            }`}
                          >
                            {isCurrent ? "Live Match" : "Queued"}
                          </p>
                          <p className="font-mono text-[10px] tabular-nums text-slate-500">
                            {line.timer}
                          </p>
                        </div>
                        <X className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      </li>
                    );
                  })}
                </ul>

                <p className="mt-3 text-center font-mono text-[10px] text-slate-400">
                  {switchboardNotice} · Up next:{" "}
                  {queueRemaining.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-COLUMN DIVIDED METRICS STRIP */}
      <section className="border-b border-white/8 bg-[#11151A] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl divide-y divide-white/8 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-[#2DD4BF] sm:text-6xl">
              $0.00
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Billed on unanswered ring audio or duplicate phone lookups.
            </p>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl">
              0% tax
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              On Twilio BYOC minutes &amp; $0.004 PhoneValidator checks.
            </p>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl">
              4 SIMs
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Human-paced 1-of-1 SMS Blitz rotation with zero 10DLC wait.
            </p>
          </div>
        </div>
      </section>

      {/* 3-CARD ARCHITECTURE BAND */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
              High-speed dialing doesn&apos;t have to{" "}
              <span className="text-[#2DD4BF]">burn your numbers.</span>
            </h2>
            <p className="mt-6 text-base leading-relaxed text-slate-400">
              Voicel pairs wholesale Bring-Your-Own-Carrier Twilio pipes with
              automatic metro matching, per-line daily spam caps, and permanent
              $0 lookup caching.
            </p>
          </div>

          <div className="mt-16 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-3">
            {[
              {
                icon: Zap,
                title: "Wholesale BYOC pipes",
                body: "Plug in your own Twilio SID and pay raw carrier rates (~$0.014/min) with dual recording that starts strictly on answer.",
              },
              {
                icon: ShieldCheck,
                title: "Numbers that stay clean",
                body: "Automatic 3-digit area-code matching pairs with hard daily per-line caps (25–40 dials/day) so aging numbers rest automatically.",
              },
              {
                icon: TrendingUp,
                title: "Verified Mobile → SMS",
                body: "Split Landline/VoIP leads into Call-Only queues while verified Mobile prospects flow straight into your 4-Phone SMS Blitz runner.",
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

      {/* SPLIT FEATURE ROWS: DIAL + PICKUP/VERIFY + REVIEW */}
      <section className="border-b border-white/8 bg-[#11151A]/50 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-24">
          {/* Row A: Pickup & Verify */}
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                Pickup &amp; Verify
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Know the business &amp; carrier before you say hello.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                The minimalist 2-Line Business Strip surfaces company website,
                Google rating, street address, carrier badge, and your
                collapsible script without cluttered CRM fields.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "Mobile, Landline, VoIP, or Invalid verified before dialing",
                  "Website, Google rating, address & opening hours on 2 lines",
                  "Permanent $0 Supabase lookup cache across every CSV import",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{b}</span>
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
                  Voicel | On a Live Call
                </p>
                <span className="w-8" />
              </div>
              <div className="p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    <span className="h-2 w-2 rounded-full bg-[#2DD4BF]" />
                    Answered · Recording Live
                  </span>
                  <span className="font-mono text-sm font-bold text-white">
                    0:42
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#2DD4BF]/20 font-mono text-xs font-bold text-[#2DD4BF]">
                    MV
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-white">
                        Marcus Vance
                      </p>
                      <span className="rounded-full bg-[#2DD4BF]/15 px-2 py-0.5 font-mono text-[9px] font-bold text-[#2DD4BF]">
                        Mobile · T-Mobile ($0 Cached)
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                      <Building2 className="h-3 w-3 shrink-0" />
                      <span>Vegas Desert Home Buyers · 4.9★ (64 reviews)</span>
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-[#2DD4BF]" /> (702)
                        861-2056
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3 text-[#2DD4BF]" />{" "}
                        marcus@vegasdeserthomes.com
                      </span>
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-[#2DD4BF]/35 bg-[#2DD4BF]/8 p-3">
                  <p className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    <Sparkles className="h-3 w-3" /> Live Call Opener
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    &ldquo;Hey Marcus, Arnold here with Voicel—following up on
                    Clark County seller intake. Catch you with 30 seconds?&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Row B: Review & Answer-Only Audio */}
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="lg:order-2 space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                Review &amp; 4-Phone SMS
              </p>
              <h3 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Log in one click. Scrub real conversations.
              </h3>
              <p className="text-base leading-relaxed text-slate-400">
                Tag outcomes with [1]–[4] hotkeys, launch 1-of-1 SMS follow-ups
                across 4 rotated SIM caps, and review answer-only dual audio at
                1.5x or 2x speed.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "1x–2x browser audio scrubber on every answered call",
                  "4-Phone SIM round-robin with 4 conversational SMS angles",
                  "Segmented outcome pills & 1-click CSV audit exports",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{b}</span>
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
                  Calls | Answer-Only Recording
                </p>
                <span className="w-8" />
              </div>
              <div className="p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">
                      Marcus Vance · Vegas Desert Home Buyers
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Arnold L. · Outbound (702) · 3m 24s
                    </p>
                  </div>
                  <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
                    Meeting Booked
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2.5 text-white">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#2DD4BF] text-[#0B0D10]">
                    <Play className="h-3 w-3 fill-current" />
                  </span>
                  <span className="font-mono text-[10px] tabular-nums">
                    0:48
                  </span>
                  <div className="flex-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-2/5 rounded-full bg-[#2DD4BF]" />
                    </div>
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-slate-400">
                    3:24
                  </span>
                  <Download className="h-3.5 w-3.5 text-slate-400" />
                  <Share2 className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white px-2 py-2 text-[11px] font-semibold text-[#0B0D10]">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Save + Next Dial (3s)
                  </span>
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#0B0D10] px-2 py-2 text-[11px] font-semibold text-white">
                    <Smartphone className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    Phone 1 SIM SMS
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* [ 06 ] // INTERACTIVE CAPABILITIES EXPLORER */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 06 ] // Capabilities
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Everything an outbound block{" "}
            <span className="text-[#2DD4BF]">needs.</span>
          </h2>

          <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0 no-scrollbar">
              {CAPABILITIES.map((cap, idx) => {
                const selected = idx === activeCapIdx;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => setActiveCapIdx(idx)}
                    className={`shrink-0 rounded-lg border px-4 py-3 text-left font-mono text-sm transition-colors cursor-pointer ${
                      selected
                        ? "border-[#2DD4BF]/60 bg-[#11151A] text-white font-semibold"
                        : "border-white/8 text-slate-400 hover:text-white"
                    }`}
                  >
                    {cap.tabLabel}
                  </button>
                );
              })}
            </div>

            <div className="min-w-0 rounded-xl border border-white/10 bg-[#11151A] p-6 sm:p-10">
              <h3 className="font-mono text-2xl font-bold tracking-tight text-white">
                {activeCap.title}
              </h3>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
                {activeCap.description}
              </p>

              <div className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
                <div className="flex items-center gap-3 border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <p className="flex-1 truncate text-center font-mono text-[11px] text-slate-400">
                    {activeCap.windowTitle}
                  </p>
                  <span className="w-8" />
                </div>

                <ul className="divide-y divide-white/8">
                  {activeCap.rows.map((r) => (
                    <li
                      key={r.title}
                      className="flex items-center gap-3 px-4 py-3.5 text-xs"
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#11151A] text-[#2DD4BF]">
                        <PhoneCall className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-white">
                          {r.title}
                        </p>
                        <p className="truncate text-[10px] text-slate-400">
                          {r.sub}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                          r.active
                            ? "bg-[#2DD4BF]/15 text-[#2DD4BF]"
                            : "bg-white/6 text-slate-300"
                        }`}
                      >
                        {r.badge}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* [ 07 ] // STACK GRID */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 07 ] // Built-In Stack
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Plugs straight into{" "}
            <span className="text-[#2DD4BF]">your carrier pipes.</span>
          </h2>

          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-5">
            {STACK_CELLS.map((cell) => {
              const Icon = cell.icon;
              return (
                <div
                  key={cell.name}
                  className="flex items-center gap-3 bg-[#0B0D10] p-5 transition-colors hover:bg-[#11151A]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 bg-[#11151A] text-[#2DD4BF]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                    {cell.name}
                  </span>
                </div>
              );
            })}
            <Link
              href="/dashboard"
              className="flex items-center justify-between gap-3 bg-[#0B0D10] p-5 transition-colors hover:bg-[#11151A]"
            >
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#2DD4BF]">
                Open Workspace
              </span>
              <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
            </Link>
          </div>
        </div>
      </section>

      {/* [ 08 ] // COMPARE MATRIX */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 08 ] // Compare
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            A typical dialer platform vs{" "}
            <span className="text-[#2DD4BF]">Voicel.</span>
          </h2>

          <div className="mt-12 overflow-hidden rounded-xl border border-white/10 bg-[#11151A]">
            <div className="grid grid-cols-2 border-b border-white/8 sm:grid-cols-[1fr_1fr_1fr]">
              <div className="hidden p-4 sm:block" />
              <div className="p-4 font-mono text-[11px] uppercase tracking-widest text-slate-400">
                Typical SaaS Dialer
              </div>
              <div className="border-l border-white/8 bg-[#2DD4BF]/8 p-4 font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                Voicel BYOC
              </div>
            </div>

            {COMPARE_ROWS.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-2 border-b border-white/8 last:border-b-0 sm:grid-cols-[1fr_1fr_1fr]"
              >
                <div className="col-span-2 px-4 pt-4 font-mono text-xs font-bold uppercase tracking-tight text-white sm:col-span-1 sm:py-5 sm:text-sm">
                  {row.label}
                </div>
                <div className="p-4 text-sm text-slate-400 sm:py-5">
                  {row.typical}
                </div>
                <div className="flex items-start gap-2 border-l border-white/8 bg-[#2DD4BF]/8 p-4 text-sm font-medium text-white sm:py-5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" />
                  <span>{row.voicel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* [ 09 ] // FAQ */}
      <section className="border-b border-white/8 bg-[#11151A]/50 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 09 ] // FAQ
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            FAQ.
          </h2>

          <div className="mt-12 divide-y divide-white/8 border-y border-white/8">
            {FAQ_ITEMS.map((item) => (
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

      {/* [ 10 ] // FINAL CTA BAND */}
      <section className="bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 10 ] // Start dialing
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            The zero markup{" "}
            <span className="text-[#2DD4BF]">outbound dialer.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Bring your own Twilio pool, scrub lists once with $0 duplicate
            caching, and work voice + 4-Phone SMS from one dark workspace.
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
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <Radio className="h-4 w-4 text-[#2DD4BF]" />
              <span>See Pricing ($697+)</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}