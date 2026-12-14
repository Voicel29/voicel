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
  Dna,
  Radio,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";

type DemoChannel =
  | "sms"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "email";

type DemoStage = "opener" | "followup" | "closer";

const DEMO_COOKER: Record<DemoChannel, Record<DemoStage, string>> = {
  sms: {
    opener:
      "Hey Marcus — Arnold here at Voicel. Saw Vegas Desert Home Buyers scaling Meta ads in Clark County: open to seeing how our AI cell dials new seller forms in under 15 seconds?",
    followup:
      "Hey Marcus, quick bump for Vegas Desert Home Buyers — teams plugging in one Voicel Cell are booking 3.4x more seller walkthroughs without extra reps. Worth a 10-min peek?",
    closer:
      'Hey Marcus — last quick note from me! Reply "DEMO" if you want me to text over Thursday\'s 10-min walkthrough link, otherwise I\'ll close out your file for now.',
  },
  whatsapp: {
    opener:
      "Hey Marcus! Reaching out directly for Vegas Desert Home Buyers — we install an isolated outbound + sub-15s AI Zoe booking cell so no FB seller inquiry ever goes cold. Open to a quick look?",
    followup:
      "Hi Marcus — circling back on WhatsApp! Happy to show you a live 11-second AI Zoe seller booking recording from this week if helpful.",
    closer:
      "Marcus — locking our last two onboarding slots this week. Grab 10 mins anytime here if timing lines up: cal.com/voicel/15min",
  },
  instagram: {
    opener:
      "Yo Marcus! Came across @marcusbuysvegas — love the Clark County deal breakdowns. Quick q: who's catching your inbound seller forms after hours right now?",
    followup:
      "Hey Marcus — bumping this in your IG DMs real quick! Still happy to show how our AI Message Cooker + Zoe speed-to-lead runs out of one Cell.",
    closer:
      "Didn't want to crowd your DMs Marcus — want me to drop a 60-sec loom tailored to Vegas Desert Home Buyers?",
  },
  facebook: {
    opener:
      "Hi Marcus! Saw Vegas Desert Home Buyers running active Meta Lead Ads in the Ad Library — are your reps getting to every form submit in under 15 seconds right now?",
    followup:
      "Hey Marcus — following up on Messenger! We include AI Zoe speed-to-lead right inside your plan (you just cover raw minutes & rented local lines).",
    closer:
      "Last ping here Marcus — open to a quick 10-minute walkthrough this Thursday afternoon?",
  },
  tiktok: {
    opener:
      "Yo Marcus! Your Vegas off-market clips on TikTok are fire — quick question: are you guys blitzing outbound DMs + speed-to-lead calls out of one system yet?",
    followup:
      "Circling back Marcus! Built a 6-channel AI Blitz + voice cell made for creator-closers scaling acquisitions.",
    closer:
      "Open to a 10-min peek at Voicel this week Marcus? Can drop the link right here!",
  },
  email: {
    opener:
      "Subject: Sub-15s speed-to-lead for Vegas Desert Home Buyers\n\nHi Marcus,\n\nNoticed Vegas Desert Home Buyers running active seller acquisition campaigns in Las Vegas. Most teams lose 40%+ of paid inquiries simply because callbacks take hours instead of seconds.\n\nVoicel installs one living Cell: 6-channel AI outbound blitzing + AI Zoe calling every new inquiry in under 15 seconds to qualify and book your calendar.\n\nWorth a 10-minute look this Thursday?",
    followup:
      "Subject: Re: Vegas Desert Home Buyers — quick thought\n\nHi Marcus,\n\nBumping this in case speed-to-lead and multi-channel follow-up are on your Q1 roadmap. Everything is included in your plan—you only pay raw minutes and rented local numbers.\n\nGrab 10 mins here: cal.com/voicel/15min",
    closer:
      "Subject: Closing the loop for Vegas Desert Home Buyers\n\nHi Marcus,\n\nLast note from me—if your seller intake and outbound pipeline are completely dialed in, no worries at all. Otherwise my calendar is open anytime at cal.com/voicel/15min.\n\nBest,\nArnold",
  },
};

const CAPABILITY_TABS = [
  {
    id: "blitz",
    code: "01",
    label: "6-Channel AI Blitz Cooker",
    title: "Select any segmented list. Voicel cooks the message for every platform.",
    body: "Stop wasting hours writing cold texts, DMs, and emails from scratch or blasting copy-pasted templates that get accounts restricted. Pick a list, choose SMS, WhatsApp, Instagram, Facebook, TikTok, or Email, and Voicel cooks platform-native Openers, Follow-Ups, and Closers automatically.",
    bullets: [
      "Adapts tone, length & link rules per platform automatically",
      "1-click Stage switching: Opener → Follow-Up → Closer",
      "1-click Channel Waterfall when a lead is a landline or doesn't pick up",
    ],
  },
  {
    id: "zoe",
    code: "02",
    label: "AI Zoe (<15s Speed-to-Lead)",
    title: "Inbound Meta & web form leads dialed, qualified, and booked in seconds.",
    body: "Connect Facebook Lead Ads, website forms, or webhooks in one click. The moment a prospect inquires, AI Zoe calls from a local area-code line in under 15 seconds—qualifying intent and booking directly onto your calendar.",
    bullets: [
      "Included in your plan — zero per-seat AI voice upcharge",
      "Pay only for raw talk minutes & the local cell lines you rent",
      "Full turn-by-turn transcripts, summaries & instant SMS booking fallback",
    ],
  },
  {
    id: "segmentation",
    code: "03",
    label: "Auto-Segmented Lead Cards",
    title: "Import once. Slice by social handle & carrier line type in one click.",
    body: "Upload any CSV and Voicel automatically maps mobile numbers, landlines, emails, Instagram, Facebook, TikTok, and WhatsApp—while checking your permanent $0-duplicate carrier cache so you never text a landline or pay twice for validation.",
    bullets: [
      "Slide-over Lead Card holding socials, timestamped touch notes & files",
      "$0.004 first-time carrier check · $0.000 forever on cached repeats",
      "Instant segment pills: SMS-Ready, Call-Only, IG, FB, TikTok, WA & Email",
    ],
  },
  {
    id: "agency",
    code: "04",
    label: "Agency 1-Click Client Cells",
    title: "Swap between client workspaces in one click—or jump right back to House View.",
    body: "Voicel stands for Voice + Cell: both telephony and a living biological cell. Every agency client runs inside an isolated Cell with its own Offer Nucleus, lead vault, rented local numbers, Blitz queues, and AI Zoe receptionist.",
    bullets: [
      "1-click Cell Switcher reloads the entire OS into a client's isolated view",
      "10-second Cell Blueprint cloning to launch new client verticals fast",
      "Persistent 'Back to House View' strip so data never bleeds across clients",
    ],
  },
];

const COMPARE_ROWS = [
  {
    feature: "Multi-Channel Outbound (SMS, WA, IG, FB, TikTok, Email)",
    legacy: "4 separate tools + manual copy-paste spreadsheets",
    voicel: "Built-in 6-Channel AI Blitz Studio + live Message Cooker",
  },
  {
    feature: "Inbound Speed-to-Lead Voice AI",
    legacy: "$500–$1,500/mo agency add-on + complex bot builders",
    voicel: "AI Zoe (<15s) included in plan — pay only raw minutes & rented lines",
  },
  {
    feature: "Outbound Power Dialer & Caller ID Protection",
    legacy: "Marked-up VoIP minutes + burned Spam Likely numbers",
    voicel: "Local-presence area matching, daily line caps & answer-only recording",
  },
  {
    feature: "Carrier & Mobile vs. Landline Hygiene",
    legacy: "Re-billing your whole CSV every single upload",
    voicel: "Permanent E.164 cache ($0.004 new · $0.000 forever on duplicates)",
  },
  {
    feature: "Multi-Client Agency Fulfillment",
    legacy: "Logging in and out of 12 disconnected sub-accounts",
    voicel: "1-Click Living Cell Switcher + 10-second Blueprint Cloning",
  },
];

const HOME_FAQS = [
  {
    q: "What does Voicel stand for?",
    a: "Voicel combines Voice + Cell—representing both mobile telephony and a living biological cell. Each workspace operates as a self-contained living Cell with one central Offer Nucleus (your offer brain), a protective Membrane (daily Caller ID and channel rate guards), and sub-15-second Receptors (AI Zoe catching inbound leads).",
  },
  {
    q: "How does the 6-Channel AI Blitz Message Cooker work?",
    a: "You fill out your Offer Nucleus once (offer, ICP, proof point, tone, and booking link). When you pick a segmented lead list in AI Blitz, Voicel automatically writes platform-tailored Openers, Follow-Ups, and Closers across Direct SMS, WhatsApp, Instagram DM, Facebook Messenger, TikTok DM, and Email—saving hours of manual writing.",
  },
  {
    q: "How does AI Zoe Speed-to-Lead pricing work?",
    a: "AI Zoe is included right inside your Voicel plan with zero extra seat tax. Leads from Facebook Lead Ads, website forms, or webhooks populate automatically in your AI Zoe hub, where Zoe calls within seconds to qualify and book appointments. You simply top up your Usage Wallet for the raw minutes used and the local cell numbers you rent.",
  },
  {
    q: "How does the Agency View work for managing multiple clients?",
    a: "On the Agency plan ($1,997/mo), every client gets an isolated Client Cell. Clicking any client in the top bar reloads the entire Voicel interface—leads, notes, files, Offer Nucleus, Blitz Studio, Power Dialer, and AI Zoe—into that client's dedicated view, with a 1-click button to return to your internal House View anytime.",
  },
];

export default function MarketingHomePage() {
  const router = useRouter();
  const [heroEmail, setHeroEmail] = useState("");
  const [demoChannel, setDemoChannel] = useState<DemoChannel>("instagram");
  const [demoStage, setDemoStage] = useState<DemoStage>("opener");
  const [activeCapTab, setActiveCapTab] = useState(CAPABILITY_TABS[0].id);

  const activeCapability =
    CAPABILITY_TABS.find((t) => t.id === activeCapTab) || CAPABILITY_TABS[0];

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroEmail.trim()
      ? `?email=${encodeURIComponent(heroEmail.trim())}`
      : "";
    router.push(`/signup${q}`);
  };

  return (
    <div className="bg-[#0B0D10] text-white">
      {/* =========================================================
          [ 00 ] // CENTERED EDITORIAL HERO + INTERACTIVE CELL OS STAGE
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 px-4 pt-16 pb-20 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-95 w-230 rounded-full bg-[#2DD4BF]/10 blur-[150px]"
        />

        <div className="relative mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 border border-white/15 bg-[#11151A] px-3.5 py-1.5">
            <span className="h-2 w-2 bg-[#2DD4BF]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white">
              [ 00 ] {'//'} VOICEL · VOICE + LIVING CELL REVENUE OS
            </span>
          </div>

          <h1 className="mt-8 font-mono text-4xl font-bold leading-[1.03] tracking-tighter text-white sm:text-6xl lg:text-[74px]">
            One Offer Nucleus.{" "}
            <span className="text-[#2DD4BF]">Six Blitz Channels.</span>{" "}
            Sub-15s AI Voice.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Import and auto-segment leads by carrier and social handle, let AI
            cook platform-native outreach across{" "}
            <span className="text-slate-200 font-medium">
              SMS, WhatsApp, IG, FB, TikTok &amp; Email
            </span>
            , power-dial verified lines, and let{" "}
            <span className="text-slate-200 font-medium">AI Zoe</span> book
            inbound inquiries in under 15 seconds.
          </p>

          {/* Pill Email Capture Bar */}
          <form
            onSubmit={handleHeroSubmit}
            className="mx-auto mt-9 flex max-w-md flex-col sm:flex-row items-center gap-2 rounded-2xl sm:rounded-full border border-white/15 bg-[#11151A] p-1.5 shadow-2xl"
          >
            <input
              type="email"
              value={heroEmail}
              onChange={(e) => setHeroEmail(e.target.value)}
              placeholder="Enter work email..."
              className="w-full bg-transparent px-4 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none"
            />
            <button
              type="submit"
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl sm:rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-5 py-2.5 text-xs font-extrabold text-[#0B0D10] transition-colors cursor-pointer"
            >
              <span>Launch Your Cell</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-400">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-semibold text-[#2DD4BF] hover:underline"
            >
              <span>Explore Live Interactive Workspace</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <span>·</span>
            <span>AI Zoe included in plan (pay only minutes &amp; rented cells)</span>
          </div>
        </div>

        {/* INTERACTIVE MACOS WINDOW: 6-CHANNEL AI BLITZ COOKER + AI ZOE FEED */}
        <div className="relative mx-auto mt-14 max-w-6xl">
          <div className="rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-5 shadow-2xl">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
              {/* Window Titlebar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-[#11151A] px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  voicel.xyz {'//'} Active Cell: House Ops · Offer Nucleus Synced
                </span>
                <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                  ● AI ZOE &lt;15s LIVE
                </span>
              </div>

              {/* Interactive Split Inside Window */}
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/8">
                {/* Left 7 Cols: Live 6-Channel AI Message Cooker */}
                <div className="lg:col-span-7 p-5 sm:p-6 space-y-4 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#2DD4BF]" />
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                        Interactive 6-Channel AI Message Cooker
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      Segment: Vegas Acquisitions (142 Leads)
                    </span>
                  </div>

                  {/* 6 Channel Buttons */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {(
                      [
                        { id: "sms", label: "SMS" },
                        { id: "whatsapp", label: "WhatsApp" },
                        { id: "instagram", label: "IG DM" },
                        { id: "facebook", label: "FB DM" },
                        { id: "tiktok", label: "TikTok" },
                        { id: "email", label: "Email" },
                      ] as { id: DemoChannel; label: string }[]
                    ).map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setDemoChannel(ch.id)}
                        className={`py-2 px-2 rounded-lg font-mono text-[11px] font-bold border transition-all cursor-pointer ${
                          demoChannel === ch.id
                            ? "bg-[#2DD4BF] text-[#0B0D10] border-[#2DD4BF]"
                            : "bg-[#11151A] text-slate-300 border-white/10 hover:text-white"
                        }`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>

                  {/* Stage Selector */}
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { id: "opener", label: "1. Opener" },
                        { id: "followup", label: "2. Follow-Up" },
                        { id: "closer", label: "3. Closer" },
                      ] as { id: DemoStage; label: string }[]
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setDemoStage(st.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          demoStage === st.id
                            ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/45 text-[#2DD4BF]"
                            : "bg-[#11151A] border-white/8 text-slate-400 hover:text-white"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {/* Cooked Output Box */}
                  <div className="rounded-xl border border-[#2DD4BF]/30 bg-[#11151A] p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>
                        Lead: Marcus Vance · Vegas Desert Home Buyers
                      </span>
                      <span className="text-[#2DD4BF]">
                        Tailored for {demoChannel.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-100 whitespace-pre-line leading-relaxed">
                      {DEMO_COOKER[demoChannel][demoStage]}
                    </p>
                  </div>
                </div>

                {/* Right 5 Cols: Live AI Zoe Speed-to-Lead & Wallet Feed */}
                <div className="lg:col-span-5 p-5 sm:p-6 space-y-4 text-left bg-[#0E1217]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-[#2DD4BF]" />
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                        AI Zoe Speed-to-Lead
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-300">
                      ⚡ Avg 11s Ring
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-3.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">
                          Ryan Castellanos · FB Lead Ad
                        </span>
                        <span className="font-mono text-[10px] text-emerald-300">
                          Rang in 11s
                        </span>
                      </div>
                      <p className="text-slate-300">
                        Qualified $8k/mo ad spend &amp; booked{" "}
                        <strong className="text-white">
                          Tomorrow · 2:00 PM CST
                        </strong>
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/8 bg-[#11151A] p-3.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">
                          Camila Reyes · Website Form
                        </span>
                        <span className="font-mono text-[10px] text-[#2DD4BF]">
                          Rang in 9s
                        </span>
                      </div>
                      <p className="text-slate-400">
                        Client Cell: Alamo Luxe MedSpa · Booked{" "}
                        <strong className="text-slate-200">
                          Friday · 3:30 PM
                        </strong>
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/8 bg-[#11151A] px-3.5 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-[#2DD4BF]" />
                        <span className="text-slate-300 font-medium">
                          Minutes &amp; Rented Cells Wallet
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[#2DD4BF]">
                        $0 Seat Add-On
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          DIVIDED 4-METRIC PROOF STRIP
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl divide-y divide-white/8 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {[
            {
              val: "6 Channels",
              label: "SMS, WhatsApp, IG, FB, TikTok & Email cooked by AI.",
              icon: Zap,
            },
            {
              val: "< 15 sec",
              label: "AI Zoe inbound speed-to-lead qualification & booking.",
              icon: Bot,
            },
            {
              val: "$0 Cache",
              label: "Permanent carrier verification memory on repeat lists.",
              icon: ShieldCheck,
            },
            {
              val: "1-Click",
              label: "Agency Client Cell workspace swap & House View return.",
              icon: Building2,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.val} className="px-2 py-9 sm:px-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-3xl sm:text-4xl font-bold tracking-tighter text-white">
                    {stat.val}
                  </span>
                  <Icon className="h-4 w-4 text-[#2DD4BF]" />
                </div>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // THE BIOLOGICAL CELL ARCHITECTURE (3 PILLARS)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] {'//'} Voice + Biological Cell Architecture
          </p>
          <h2 className="mt-4 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Every business workspace runs as a{" "}
            <span className="text-[#2DD4BF]">self-contained living Cell.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-3">
            {[
              {
                icon: Dna,
                code: "NUCLEUS",
                title: "One Offer Brain Powers Every Touch",
                body: "Enter your offer, ICP, pain points, proof, and calendar link once. Your Nucleus automatically feeds all 6 AI Blitz channels, live Power Dialer scripts, and AI Zoe's voice qualification brain.",
              },
              {
                icon: ShieldCheck,
                code: "MEMBRANE",
                title: "Reputation & Carrier Rate Guards",
                body: "Automatic mobile vs. landline carrier segmentation, local-presence area-code caller ID matching, and daily channel caps protect your lines and social accounts from spam flags.",
              },
              {
                icon: Radio,
                code: "RECEPTORS",
                title: "Outbound Velocity + Inbound Zoe",
                body: "Attack cold lists across Voice and 6 messaging channels by day while AI Zoe catches every Facebook Ad and website inquiry 24/7—booking qualified appointments straight onto your calendar.",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.code} className="bg-[#11151A] p-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                      {'//'} {card.code}
                    </span>
                    <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="font-mono text-xl font-bold tracking-tight text-white">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 02 ] // VERTICAL-TAB CAPABILITIES EXPLORER
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 02 ] {'//'} Core Platform Modules
          </p>
          <h2 className="mt-4 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Stop stitching five tools together.{" "}
            <span className="text-[#2DD4BF]">Run one Cell.</span>
          </h2>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10">
            {/* Left Tabs */}
            <div className="lg:col-span-4 bg-[#0B0D10] divide-y divide-white/8">
              {CAPABILITY_TABS.map((tab) => {
                const active = tab.id === activeCapability.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCapTab(tab.id)}
                    className={`w-full p-5 text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      active
                        ? "bg-[#11151A] text-white"
                        : "text-slate-400 hover:text-white hover:bg-white/3"
                    }`}
                  >
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-widest text-[#2DD4BF] block">
                        [ {tab.code} ]
                      </span>
                      <span className="font-mono text-sm font-bold">
                        {tab.label}
                      </span>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#2DD4BF]" : "text-slate-600"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Right Active Content */}
            <div className="lg:col-span-8 bg-[#11151A] p-8 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#2DD4BF]">
                  [ {activeCapability.code} ] {'//'} {activeCapability.label}
                </span>
                <h3 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {activeCapability.title}
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                  {activeCapability.body}
                </p>

                <ul className="space-y-3 pt-3 border-t border-white/8">
                  {activeCapability.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200"
                    >
                      <Check className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-5 py-2.5 text-xs font-extrabold text-[#0B0D10]"
                >
                  <span>Start Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0B0D10] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1A2027]"
                >
                  <span>See Plans ($697 / $997 / $1,997)</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // COMPARISON MATRIX
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] {'//'} Stack Consolidation
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Duct-taped outbound tools vs{" "}
            <span className="text-[#2DD4BF]">Voicel.</span>
          </h2>

          <div className="mt-12 overflow-hidden rounded-xl border border-white/10 bg-[#11151A]">
            <div className="grid grid-cols-2 border-b border-white/8 bg-[#0B0D10] sm:grid-cols-[1.1fr_1fr_1.1fr]">
              <div className="hidden p-4 sm:block font-mono text-[11px] uppercase tracking-widest text-slate-400">
                Capability
              </div>
              <div className="p-4 font-mono text-[11px] uppercase tracking-widest text-rose-300">
                Old Fragmented Stack
              </div>
              <div className="border-l border-white/8 bg-[#2DD4BF]/8 p-4 font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                Voicel Living Cell OS
              </div>
            </div>

            {COMPARE_ROWS.map((row) => (
              <div
                key={row.feature}
                className="grid grid-cols-2 border-b border-white/8 last:border-b-0 sm:grid-cols-[1.1fr_1fr_1.1fr]"
              >
                <div className="col-span-2 px-4 pt-4 font-mono text-xs font-bold text-white sm:col-span-1 sm:py-5">
                  {row.feature}
                </div>
                <div className="p-4 text-xs sm:text-sm text-slate-400 sm:py-5">
                  {row.legacy}
                </div>
                <div className="flex items-start gap-2 border-l border-white/8 bg-[#2DD4BF]/8 p-4 text-xs sm:text-sm font-medium text-white sm:py-5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" />
                  <span>{row.voicel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 04 ] {'//'} FAQ ACCORDION
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/40 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 04 ] {'//'} FAQ
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Questions, answered.
          </h2>

          <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {HOME_FAQS.map((item) => (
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
          [ 05 ] // FINAL CTA BAND
          ========================================================= */}
      <section className="bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 05 ] {'//'} Deploy Your First Cell Today
          </p>
          <h2 className="font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Let AI cook the outreach and{" "}
            <span className="text-[#2DD4BF]">catch every inbound lead.</span>
          </h2>
          <p className="mx-auto max-w-xl text-sm sm:text-base text-slate-400">
            Growth ($697/mo), Scale ($997/mo), and Agency Multi-Cell
            ($1,997/mo) — with AI Zoe included and transparent pay-as-you-go
            minutes &amp; rented local lines.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-7 py-3.5 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Try Voicel Free</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] hover:bg-[#1A2027] px-7 py-3.5 text-sm font-semibold text-white"
            >
              <span>Compare Plans</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}