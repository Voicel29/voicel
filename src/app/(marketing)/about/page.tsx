import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Zap,
  Users,
  WandSparkles,
  Receipt,
  MessageSquare,
  Mail,
  Radio,
} from "lucide-react";

const BELIEFS = [
  {
    icon: Zap,
    title: "Zero dead lines",
    body: "Texting landlines wastes hours and dialing invalid numbers tanks carrier reputation. Every list gets verified once and cached at $0 forever.",
  },
  {
    icon: Users,
    title: "Reps come first",
    body: "Fewer tabs, fewer clicks, more live conversations. Our 2-Line Business Strip and [1]–[4] hotkeys earn every pixel on the screen.",
  },
  {
    icon: WandSparkles,
    title: "Automatic guardrails",
    body: "Local area-code matching, per-number daily call caps, 4-SIM SMS rotation, and answer-only audio run automatically underneath.",
  },
  {
    icon: Receipt,
    title: "One honest price",
    body: "Flat monthly workspace tiers with 0% Voicel markup on Twilio minutes or PhoneValidator checks. Month to month, zero lock-in.",
  },
];

const MEASURED_CARDS = [
  {
    title: "Zero-markup BYOC",
    body: "Direct Twilio connection (~$0.014/min) paired with record-from-answer-dual so unanswered rings and busy signals bill $0.00 in recording audio.",
    href: "/product/dialers",
    cta: "See Power Dialer",
  },
  {
    title: "Caller ID Shield",
    body: "Hard daily call caps per number (25–40 dials/day) plus 3-digit metro matching keep your outbound lines off Spam Likely labels.",
    href: "/features/speed-and-reputation",
    cta: "See Reputation Math",
  },
  {
    title: "$0 Lookup Cache",
    body: "Every E.164 PhoneValidator v5 check ($0.004 new) writes permanently to your Supabase phone_lookup_cache table so repeat uploads cost $0.",
    href: "/product/more",
    cta: "See Cache Pipeline",
  },
];

const WHAT_WE_BUILD = [
  {
    title: "Power Dialer",
    body: "Browser calling with 2-Line Business Strip, [1]–[4] hotkeys, and 3-second auto-advance.",
    href: "/product/dialers",
  },
  {
    title: "Twilio BYOC Pool",
    body: "Local area-code matching, daily spam-guard caps, and answer-only dual recording.",
    href: "/features/speed-and-reputation",
  },
  {
    title: "Carrier Verify",
    body: "$0.004 PhoneValidator v5 batch scrubbing backed by a permanent $0 Supabase cache.",
    href: "/product/more",
  },
  {
    title: "4-Phone SMS Blitz",
    body: "Human-paced 1-of-1 SIM rotation across 4 phones with QR handoff and zero 10DLC wait.",
    href: "/product/more#sms",
  },
  {
    title: "Team & AI Zoe",
    body: "Live daily rep quotas, 1x–2x audio scrubber, shared metro pools, and AI speed-to-lead.",
    href: "/features/team",
  },
];

export default function AboutPage() {
  return (
    <div>
      {/* =========================================================
          [ 00 ] // ABOUT HERO
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-24 pb-16 sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[300px] w-[760px] rounded-full bg-[#2DD4BF]/8 blur-[140px]"
        />
        <div className="relative mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-slate-400">
            [ 00 ] // About
          </p>
          <h1 className="mt-6 font-mono text-5xl font-bold tracking-tighter text-white sm:text-7xl">
            Built for closers who actually{" "}
            <span className="text-[#2DD4BF]">make the calls.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400">
            Voicel started as an internal outbound engine to make our own daily
            call blocks faster, cleaner, and dramatically cheaper. Today teams
            use it to verify lists once, rotate local Twilio lines safely, and
            work voice + 4-Phone SMS in one place.
          </p>
        </div>
      </section>

      {/* =========================================================
          3-COLUMN DIVIDED METRICS STRIP
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl divide-y divide-white/8 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-[#2DD4BF] sm:text-6xl">
              100%
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              BYOC number ownership. Zero carrier minute markups.
            </p>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl">
              $0.00
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Billed on unanswered ring audio or cached duplicate lookups.
            </p>
          </div>
          <div className="px-2 py-10 sm:px-8">
            <div className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl">
              4 SIMs
            </div>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Safe-paced 1-of-1 mobile SMS rotation built right in.
            </p>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // OUR STORY + [ 02 ] // WHAT WE BELIEVE (2x2 GAP-PX)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 01 ] // Our story
            </p>
            <h2 className="mt-5 font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
              The outbound stack we wanted to use.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-slate-300">
              We spent hours every day running cold outreach blocks and hated
              watching three different tools eat our margins. One platform
              charged every time we re-uploaded a CSV to check mobile vs.
              landline numbers. Another marked up Twilio voice minutes 3× while
              recording 25 seconds of dead ringing on every unanswered dial.
            </p>
            <p className="mt-4 text-base leading-relaxed text-slate-400">
              Worse, blasting hundreds of calls off a single unguarded number
              guaranteed a{" "}
              <span className="font-semibold text-white">Spam Likely</span> flag
              within a week—and waiting weeks on A2P 10DLC paperwork stalled
              simple 1-of-1 text follow-ups to verified cell owners.
            </p>
            <p className="mt-4 text-base leading-relaxed text-slate-400">
              So we built Voicel from the ground up: permanent $0 Supabase
              phone-lookup caching, wholesale Twilio BYOC pools with automatic
              area-code matching and daily caps, answer-only dual recordings,
              and a 4-Phone Safe Launcher in one high-contrast dark workspace.
            </p>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 02 ] // What we believe
            </p>
            <div className="mt-5 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2">
              {BELIEFS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="bg-[#11151A] p-6">
                    <Icon className="h-5 w-5 text-[#2DD4BF]" />
                    <h3 className="mt-4 font-mono text-sm font-bold uppercase tracking-widest text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // ENGINEERED, NOT PROMISED (3-CARD GAP-PX BAND)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/50 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] // Engineered, not promised
          </p>
          <h2 className="mt-5 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Every economic claim on this site runs{" "}
            <span className="text-[#2DD4BF]">directly in code.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-3">
            {MEASURED_CARDS.map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="group bg-[#0B0D10] p-8 transition-colors hover:bg-[#11151A]"
              >
                <h3 className="font-mono text-lg font-bold tracking-tight text-white">
                  {card.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  {card.body}
                </p>
                <span className="mt-5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-[#2DD4BF]">
                  <span>{card.cta}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 04 ] // WHAT WE BUILD (5-COLUMN GAP-PX STRIP)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-slate-400">
            [ 04 ] // What we build
          </p>
          <h2 className="mt-5 font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
            One workspace to{" "}
            <span className="text-[#2DD4BF]">work the phones.</span>
          </h2>

          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-5">
            {WHAT_WE_BUILD.map((mod) => (
              <Link
                key={mod.title}
                href={mod.href}
                className="group flex flex-col justify-between bg-[#11151A] p-7 transition-colors hover:bg-[#1A2027]"
              >
                <div>
                  <h3 className="font-mono text-sm font-bold uppercase tracking-tight text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    {mod.body}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#2DD4BF]">
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 05 ] // TALK TO THE FOUNDER (ARNOLD LEMUZ)
          ========================================================= */}
      <section
        id="founder"
        className="border-b border-white/8 bg-[#11151A] px-4 py-24 sm:px-6 lg:px-8"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="flex items-center gap-5">
            <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full border-2 border-[#2DD4BF]/50 bg-[#0B0D10] font-mono text-2xl font-bold text-[#2DD4BF] ring-4 ring-[#2DD4BF]/15">
              AL
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 05 ] // Talk to the founder
              </p>
              <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-white">
                Arnold Lemuz
              </p>
              <p className="text-sm text-slate-400">
                Founder, Voicel · Texas, USA
              </p>
            </div>
          </div>

          <div>
            <p className="text-base leading-relaxed text-slate-300">
              There is no gatekept enterprise sales team between you and the
              person who built Voicel. The{" "}
              <span className="font-semibold text-white">
                &ldquo;Text the founder&rdquo;
              </span>{" "}
              button on the bottom right of every page and{" "}
              <a
                href="mailto:arnold@voicel.xyz"
                className="font-mono text-[#2DD4BF] underline-offset-4 hover:underline"
              >
                arnold@voicel.xyz
              </a>{" "}
              go directly to Arnold. Twilio BYOC pool sizing, area-code
              strategy, or a custom workflow your floor needs: ask directly.
            </p>

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#2DD4BF]" />
                <span>Text the founder — bottom right of any page</span>
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-4 text-sm">
              <a
                href="mailto:arnold@voicel.xyz?subject=Voicel%20Workspace%20Walkthrough"
                className="inline-flex items-center gap-1.5 font-semibold text-[#2DD4BF] underline-offset-4 hover:underline"
              >
                <Mail className="h-4 w-4" />
                <span>Email arnold@voicel.xyz</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1 font-semibold text-white underline-offset-4 hover:text-[#2DD4BF] hover:underline"
              >
                <span>See plans ($697 / $997 / $1,997)</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 06 ] // START DIALING CTA BAND
          ========================================================= */}
      <section className="bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 06 ] // Start dialing
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            The zero markup{" "}
            <span className="text-[#2DD4BF]">outbound dialer.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Upload your first CSV, scrub carrier types once, and dial with local
            presence in minutes.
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
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <Radio className="h-4 w-4 text-[#2DD4BF]" />
              <span>Open Live Workspace</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}