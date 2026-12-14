"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Filter,
  PhoneCall,
  Radio,
  ShieldCheck,
  Sliders,
  Zap,
} from "lucide-react";

const MEMBRANE_PILLARS = [
  {
    code: "01",
    eyebrow: "SUB-15S AI ZOE SPEED-TO-LEAD",
    title: "Inbound inquiries dialed in seconds—before leads ever leave the page.",
    body: "Waiting even 15 minutes to call a Facebook Lead Ad or website inquiry slashes contact rates by over 70%. Each Voicel Cell exposes a dedicated inbound receptor that dispatches AI Zoe in under 15 seconds to qualify intent and book your calendar.",
    bullets: [
      "Direct webhook intake for Meta Lead Ads, Webflow, Typeform & Zapier",
      "Included in every plan — pay only raw talk minutes & rented local cells",
      "Automatic SMS booking link fallback whenever an inbound lead misses the ring",
    ],
    icon: Bot,
  },
  {
    code: "02",
    eyebrow: "PER-LINE DAILY CALL CAPS",
    title: "Automatic spam-guard throttling before carriers flag a Caller ID.",
    body: "Hammering 250 cold dials off a single line is the fastest route to a Spam Likely warning. Voicel's Cell Membrane enforces hard daily caps per rented local number (e.g., 30–40 dials/day) and sets capped lines to Resting until midnight.",
    bullets: [
      "Customizable daily call ceiling on every rented local cell line",
      "Least-used healthy line selection when multiple metro lines match",
      "Answer-only dual call recording ($0.00 audio fee on unanswered rings)",
    ],
    icon: ShieldCheck,
  },
  {
    code: "03",
    eyebrow: "LOCAL-PRESENCE AREA MATCHING",
    title: "Show up as a recognizable local metro number, not a toll-free blast.",
    body: "Prospects answer familiar area codes at dramatically higher rates than unknown out-of-state Caller IDs. Voicel extracts each lead's 3-digit area code and routes outbound calls & SMS through your healthiest matching local line.",
    bullets: [
      "Real-time 3-digit area-code matching (702, 210, 713, 305, 602 & more)",
      "Automatic fallback to your regional pod if an exact metro line is resting",
      "7-day pickup rate telemetry per number so weak lines stand out fast",
    ],
    icon: Radio,
  },
  {
    code: "04",
    eyebrow: "6-CHANNEL VELOCITY & $0 CACHE",
    title: "Zero landline SMS bounces. Zero copy-paste social DM restrictions.",
    body: "Carrier and social algorithms penalize bounce rates and identical copy-pasted spam. Voicel checks your permanent $0-duplicate carrier cache before texting and cooks unique platform-native copy under daily caps across all 6 Blitz channels.",
    bullets: [
      "Separates Mobile (SMS-Ready) from Landline/VoIP (Voice + Social DM)",
      "$0.004 first-time carrier check · $0.000 forever on cached repeat lists",
      "Daily Membrane rate guards across SMS, WhatsApp, IG, FB, TikTok & Email",
    ],
    icon: Filter,
  },
];

const CADENCE_COMPARE = [
  {
    channel: "Inbound Speed-to-Lead",
    risky: "Reps calling Facebook & web form inquiries 3–6 hours later",
    safe: "AI Zoe dials from a local cell in <15 seconds & books your calendar",
  },
  {
    channel: "Outbound Voice Caller IDs",
    risky: "250+ cold dials/day hammered on 1 unguarded number",
    safe: "25–40 dials/day per rented local cell with automatic area matching",
  },
  {
    channel: "6-Channel Outbound Messaging",
    risky: "Identical copy-paste blasts & texting unverified office landlines",
    safe: "AI Message Cooker writes unique platform copy + daily Membrane caps",
  },
  {
    channel: "Carrier Hygiene & Recording",
    risky: "Re-paying to scrub every CSV & recording 25s of dead ringing",
    safe: "Permanent $0 duplicate lookup cache + $0.00 unanswered ring audio",
  },
];

const REPUTATION_FAQ = [
  {
    q: "How does AI Zoe achieve sub-15-second speed-to-lead?",
    a: "Every Voicel workspace Cell includes a unique inbound webhook endpoint. The moment a lead submits a Facebook Lead Ad, website form, or Zapier trigger, Voicel dispatches AI Zoe on a local-presence line synced to your Cell's Offer Nucleus—qualifying and booking appointments while interest is at its peak.",
  },
  {
    q: "How many calls per day can I safely place on one rented local number?",
    a: "For cold outbound calling, keeping each rented local cell between 25 and 40 dials per day—spread across business hours—keeps short-call and unanswered ratios well underneath carrier spam-flagging thresholds. Voicel enforces your per-line cap automatically.",
  },
  {
    q: "What happens when a phone line or Blitz channel reaches its daily cap?",
    a: "For voice, Voicel automatically switches capped lines to Resting for the remainder of the day and routes subsequent dials through your remaining healthy pool lines. For 6-Channel AI Blitz, live Membrane meters warn you before any SMS line, social handle, or email sender approaches platform velocity limits.",
  },
  {
    q: "How does the $0 duplicate carrier cache protect both budget and reputation?",
    a: "Texting landlines or disconnected numbers spikes carrier error ratios and wastes money. Voicel validates new numbers once at $0.004, routes landlines automatically into Voice or Social DM waterfalls, and stores normalized E.164 results forever so repeat uploads cost $0.000.",
  },
];

export default function SpeedAndReputationPage() {
  const [dailyCalls, setDailyCalls] = useState(160);
  const [perLineCap, setPerLineCap] = useState(35);

  const poolCalc = useMemo(() => {
    const linesNeeded = Math.max(
      2,
      Math.ceil(dailyCalls / Math.max(perLineCap, 10))
    );
    const healthy = perLineCap <= 45;
    return { linesNeeded, healthy };
  }, [dailyCalls, perLineCap]);

  return (
    <div className="bg-[#0B0D10] text-white">
      {/* =========================================================
          [ 00 ] // SPLIT HERO + INTERACTIVE CELL MEMBRANE SIMULATOR
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-16 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-85 w-205 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 border border-white/20 bg-[#11151A] px-3 py-1">
              <span className="h-2 w-2 bg-[#2DD4BF]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                [ 00 ] {"//"} SPEED-TO-LEAD &amp; CELL MEMBRANE
              </span>
            </div>

            <h1 className="mt-8 font-mono text-4xl font-bold leading-[1.04] tracking-tighter text-white sm:text-6xl">
              Sub-15s speed.{" "}
              <span className="text-[#2DD4BF]">Zero burned</span> Caller IDs.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              Catch inbound inquiries in under 15 seconds with{" "}
              <strong className="text-slate-200">AI Zoe</strong> while
              attacking outbound lists at full velocity—protected by local area
              matching, $0-cached carrier hygiene, and 6-channel Membrane rate
              guards.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-6 py-3 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02]"
              >
                <span>Launch Protected Cell</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/features/team"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#11151A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                <span>Agency Client Cells</span>
                <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>

          {/* Right macOS Cell Membrane Pool Sizing Simulator */}
          <div id="caps" className="min-w-0">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-6 shadow-2xl">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
                <div className="flex items-center justify-between border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <p className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                    <Sliders className="h-3 w-3 text-[#2DD4BF]" />
                    <span>Voicel {"//"} Cell Membrane Pool Simulator</span>
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                      poolCalc.healthy
                        ? "bg-[#2DD4BF]/15 text-[#2DD4BF]"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {poolCalc.healthy ? "Clean Zone" : "High Volume"}
                  </span>
                </div>

                <div className="p-5 space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">
                        Daily Outbound Calls
                      </span>
                      <span className="font-mono font-bold text-white tabular-nums">
                        {dailyCalls} dials / day
                      </span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={600}
                      step={20}
                      value={dailyCalls}
                      onChange={(e) => setDailyCalls(Number(e.target.value))}
                      className="w-full accent-[#2DD4BF] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">
                        Daily Cap Per Rented Cell Line
                      </span>
                      <span className="font-mono font-bold text-[#2DD4BF] tabular-nums">
                        {perLineCap} max dials / line
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={85}
                      step={5}
                      value={perLineCap}
                      onChange={(e) => setPerLineCap(Number(e.target.value))}
                      className="w-full accent-[#2DD4BF] cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10">
                    <div className="bg-[#11151A] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Recommended Cell Pool
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                        {poolCalc.linesNeeded} local lines
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#2DD4BF]">
                        Auto-rotated &amp; area-matched
                      </p>
                    </div>
                    <div className="bg-[#11151A] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Inbound Speed-to-Lead
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-[#2DD4BF] tabular-nums">
                        &lt; 15 sec
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        AI Zoe included in plan
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg border border-white/8 bg-[#11151A] p-3 text-xs text-slate-300">
                    {poolCalc.healthy ? (
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    )}
                    <span>
                      {poolCalc.healthy
                        ? `${dailyCalls} calls distributed across ${poolCalc.linesNeeded} rented local cells keeps every Caller ID at ≤${perLineCap} dials/day—protecting live answer rates.`
                        : `Above 45 dials/day per line increases carrier spam attestation risk. Lower your per-line cap to 35 and rent 1–2 extra local cells in your Usage Wallet.`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          4-METRIC DIVIDED STRIP
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl divide-y divide-white/8 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {[
            {
              val: "< 15s",
              label: "AI Zoe inbound speed-to-lead from form submit to ring.",
              icon: Bot,
            },
            {
              val: "25–40",
              label: "Safe daily calls per rented local line enforced by cap.",
              icon: ShieldCheck,
            },
            {
              val: "Local",
              label: "3-digit area-code matching across your Cell number pool.",
              icon: PhoneCall,
            },
            {
              val: "6-Ch",
              label: "Daily Membrane velocity guards across SMS, DMs & Email.",
              icon: Zap,
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.val} className="px-2 py-9 sm:px-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-4xl font-bold tracking-tighter text-white">
                    {m.val}
                  </span>
                  <Icon className="h-4 w-4 text-[#2DD4BF]" />
                </div>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
                  {m.label}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // CELL MEMBRANE 2x2 GAP-PX GRID
          ========================================================= */}
      <section
        id="shield"
        className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] {"//"} Cell Membrane Architecture
          </p>
          <h2 className="mt-4 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Four automatic guardrails running{" "}
            <span className="text-[#2DD4BF]">inside every living Cell.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-2">
            {MEMBRANE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.code} className="bg-[#11151A] p-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[#2DD4BF]">
                      [ {pillar.code} ] {"//"} {pillar.eyebrow}
                    </span>
                    <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  <h3 className="font-mono text-xl font-bold tracking-tight text-white">
                    {pillar.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-slate-400">
                    {pillar.body}
                  </p>

                  <ul className="space-y-2.5 border-t border-white/8 pt-4 text-xs text-slate-200">
                    {pillar.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 02 ] // COMPARE CADENCE MATRIX
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 02 ] {"//"} Deliverability &amp; Intake Playbook
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Burned-account habits vs{" "}
            <span className="text-[#2DD4BF]">Voicel Cell Membrane.</span>
          </h2>

          <div className="mt-12 overflow-hidden rounded-xl border border-white/10 bg-[#11151A]">
            <div className="grid grid-cols-2 border-b border-white/8 bg-[#0B0D10] sm:grid-cols-[1fr_1fr_1fr]">
              <div className="hidden p-4 sm:block font-mono text-[11px] uppercase tracking-widest text-slate-400">
                Layer
              </div>
              <div className="p-4 font-mono text-[11px] uppercase tracking-widest text-rose-300">
                What Burns Leads &amp; Lines
              </div>
              <div className="border-l border-white/8 bg-[#2DD4BF]/8 p-4 font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                Voicel Cell Default
              </div>
            </div>

            {CADENCE_COMPARE.map((row) => (
              <div
                key={row.channel}
                className="grid grid-cols-2 border-b border-white/8 last:border-b-0 sm:grid-cols-[1fr_1fr_1fr]"
              >
                <div className="col-span-2 px-4 pt-4 font-mono text-xs font-bold uppercase tracking-tight text-white sm:col-span-1 sm:py-5 sm:text-sm">
                  {row.channel}
                </div>
                <div className="p-4 text-sm text-slate-400 sm:py-5">
                  {row.risky}
                </div>
                <div className="flex items-start gap-2 border-l border-white/8 bg-[#2DD4BF]/8 p-4 text-sm font-medium text-white sm:py-5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" />
                  <span>{row.safe}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // FAQ
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] {"//"} FAQ
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Speed &amp; Reputation FAQ.
          </h2>
          <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {REPUTATION_FAQ.map((item) => (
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
          [ 04 ] // CTA BAND -> AGENCY CLIENT CELLS
          ========================================================= */}
      <section className="bg-[#11151A]/60 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 04 ] {"//"} Scale Across Clients &amp; Reps
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Isolated Membrane pools for{" "}
            <span className="text-[#2DD4BF]">every Agency Client Cell.</span>
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/features/team"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-6 py-3 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Explore Agency Client Cells →</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0D10] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <span>Launch Your Cell</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}