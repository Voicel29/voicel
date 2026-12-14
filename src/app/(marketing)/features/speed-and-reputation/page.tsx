"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Filter,
  PhoneCall,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Zap,
} from "lucide-react";

const SHIELD_PILLARS = [
  {
    code: "01",
    eyebrow: "PER-NUMBER DAILY CAPS",
    title: "Automatic spam-guard throttling before carriers flag a line.",
    body: "Exceeding 50–80 cold dials per day on a single number is the fastest route to a Spam Likely label. Voicel enforces hard daily caps per Twilio number (e.g., 25–40 dials/day) and sets capped lines to Resting until midnight.",
    bullets: [
      "Customizable daily call ceiling on every individual Twilio BYOC line",
      "Least-used healthy line selection when multiple metro lines match",
      "30-day Caller ID refresh reminders for high-volume calling pools",
    ],
    icon: ShieldCheck,
  },
  {
    code: "02",
    eyebrow: "LOCAL-PRESENCE MATCHING",
    title: "Show up as a recognizable local metro number, not a toll-free blast.",
    body: "Prospects answer familiar area codes at dramatically higher rates than unknown out-of-state Caller IDs. Voicel extracts each lead's 3-digit area code and picks your healthiest matching metro line automatically.",
    bullets: [
      "Real-time 3-digit area-code matching (702, 210, 214, 713, 602 & more)",
      "Automatic fallback to your regional pod if an exact metro line is resting",
      "7-day pickup rate tracking per number so underperforming lines stand out",
    ],
    icon: Radio,
  },
  {
    code: "03",
    eyebrow: "PRE-CALL & PRE-SMS HYGIENE",
    title: "Never burn reputation texting landlines or dialing disconnected lines.",
    body: "Carrier attestation algorithms penalize high error and bounce ratios. Running lists through Voicel's $0-cached PhoneValidator v5 check strips out dead numbers and routes Landline/VoIP leads strictly to Voice.",
    bullets: [
      "Quarantines confirmed Invalid numbers before reps ever click dial",
      "Separates Mobile (SMS-Ready) from Landline & VoIP (Call-Only)",
      "Permanent Supabase E.164 cache ($0 on repeat CSV imports)",
    ],
    icon: Filter,
  },
  {
    code: "04",
    eyebrow: "4-PHONE HUMAN SMS PACING",
    title: "Natural 1-of-1 mobile follow-ups across four physical SIMs.",
    body: "Firing 200 identical link blasts off one VoIP number gets silently filtered by carriers. Voicel rotates conversational 1-of-1 texts across 4 physical SIM caps (15–25/day each) with built-in angle cycling.",
    bullets: [
      "Round-robin Phone 1 → Phone 4 rotation with live daily counters",
      "4 outreach angles (Direct, Curiosity, Value, Referral) with zero Touch #1 links",
      "Desktop sms: launch + 1-scan QR handoff—zero A2P 10DLC wait",
    ],
    icon: Smartphone,
  },
];

const CADENCE_COMPARE = [
  {
    channel: "Outbound Voice (Twilio BYOC)",
    risky: "250+ cold dials/day hammered on 1 Caller ID",
    safe: "25–40 dials/day per number across 4–6 local metro lines",
  },
  {
    channel: "Mobile SMS Follow-Up",
    risky: "Identical URL blasts from unregistered VoIP lines",
    safe: "15–25 conversational 1-of-1 texts/day per SIM across 4 phones",
  },
  {
    channel: "List Hygiene & Routing",
    risky: "Texting unverified landlines & calling disconnected numbers",
    safe: "Batch PhoneValidator v5 scrub ($0.004 new / $0 cached forever)",
  },
  {
    channel: "Call Recording Billing",
    risky: "record-from-ringing on every unanswered attempt",
    safe: "record-from-answer-dual ($0.00 audio fee on unanswered rings)",
  },
];

const REPUTATION_FAQ = [
  {
    q: "How many calls per day can I safely place on one Twilio number?",
    a: "For cold outbound calling, keeping each local number between 25 and 40 dials per day—spread evenly across business hours—keeps short-call and unanswered ratios well underneath carrier spam-flagging thresholds. Voicel enforces your per-line cap automatically.",
  },
  {
    q: "How many Twilio numbers do I need in my BYOC pool?",
    a: "Divide your daily dial target by 35. For 140 dials/day, 4 local Twilio numbers (~$4.60/mo total at ~$1.15/line wholesale) give you clean daily rotation with zero Voicel markup.",
  },
  {
    q: "What happens when a number reaches its daily cap mid-shift?",
    a: "Voicel automatically switches that line to Resting for the remainder of the day and routes subsequent dials through your remaining healthy pool numbers.",
  },
];

export default function SpeedAndReputationPage() {
  const [dailyCalls, setDailyCalls] = useState(140);
  const [perLineCap, setPerLineCap] = useState(35);

  const poolCalc = useMemo(() => {
    const linesNeeded = Math.max(
      2,
      Math.ceil(dailyCalls / Math.max(perLineCap, 10))
    );
    const leaseUsd = (linesNeeded * 1.15).toFixed(2);
    const healthy = perLineCap <= 45;
    return { linesNeeded, leaseUsd, healthy };
  }, [dailyCalls, perLineCap]);

  return (
    <div>
      {/* =========================================================
          [ 00 ] // SPLIT HERO + INTERACTIVE POOL CALCULATOR WINDOW
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-16 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[340px] w-[820px] rounded-full bg-[#2DD4BF]/8 blur-[140px]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 border border-white/20 bg-[#11151A] px-3 py-1">
              <span className="h-2 w-2 bg-[#2DD4BF]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                VOICEL SHIELD · SPEED &amp; REPUTATION
              </span>
            </div>

            <h1 className="mt-8 font-mono text-4xl font-bold leading-[1.04] tracking-tighter text-white sm:text-6xl">
              Dial at high speed.{" "}
              <span className="text-[#2DD4BF]">Stay off</span> Spam Likely.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              Speed is worthless if prospects see a carrier warning when their
              phone rings. Voicel pairs 3-second Power Dialer velocity with
              per-number daily caps, local area-code matching, and pre-call
              carrier hygiene.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02]"
              >
                <span>Protect Your Pool Free</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/features/team"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#11151A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                <span>Team &amp; Agency Ops</span>
                <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>

          {/* Right macOS Pool Calculator Frame */}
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
                    <span>Voicel | BYOC Pool Sizing Simulator</span>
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
                        Daily Cap Per Twilio Line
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
                        Recommended Pool
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                        {poolCalc.linesNeeded} lines
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#2DD4BF]">
                        Auto-rotated in Voicel
                      </p>
                    </div>
                    <div className="bg-[#11151A] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Twilio Line Lease
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-[#2DD4BF] tabular-nums">
                        ${poolCalc.leaseUsd}
                        <span className="text-xs font-normal text-slate-400">
                          /mo
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        ~$1.15/line wholesale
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
                        ? `${dailyCalls} calls spread across ${poolCalc.linesNeeded} local lines keeps every Caller ID at ≤${perLineCap} dials/day—protecting pickup rates.`
                        : `Above 45 dials/day per line increases carrier attestation risk. Lower your cap to 35 and add 1–2 extra $1.15 Twilio lines.`}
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
              val: "3 sec",
              label: "Power auto-advance countdown between verified dials.",
              icon: Zap,
            },
            {
              val: "25–40",
              label: "Safe daily calls per Twilio line enforced automatically.",
              icon: ShieldCheck,
            },
            {
              val: "Local",
              label: "3-digit area-code matching across your BYOC pool.",
              icon: PhoneCall,
            },
            {
              val: "30-Day",
              label: "Monthly Caller ID refresh cycle tracking built in.",
              icon: RefreshCw,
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
          [ 01 ] // VOICEL SHIELD 2x2 GAP-PX GRID
          ========================================================= */}
      <section
        id="shield"
        className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] // Voicel Shield Architecture
          </p>
          <h2 className="mt-4 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Four automatic guardrails running{" "}
            <span className="text-[#2DD4BF]">under every call block.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-2">
            {SHIELD_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.code} className="bg-[#11151A] p-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[#2DD4BF]">
                      [ {pillar.code} ] // {pillar.eyebrow}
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
            [ 02 ] // Deliverability Playbook
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Burned-number habits vs{" "}
            <span className="text-[#2DD4BF]">Voicel Shield.</span>
          </h2>

          <div className="mt-12 overflow-hidden rounded-xl border border-white/10 bg-[#11151A]">
            <div className="grid grid-cols-2 border-b border-white/8 bg-[#0B0D10] sm:grid-cols-[1fr_1fr_1fr]">
              <div className="hidden p-4 sm:block" />
              <div className="p-4 font-mono text-[11px] uppercase tracking-widest text-rose-300">
                What Triggers Spam Flags
              </div>
              <div className="border-l border-white/8 bg-[#2DD4BF]/8 p-4 font-mono text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                Voicel Guardrail Default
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
            [ 03 ] // FAQ
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            FAQ.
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
          [ 04 ] // CTA BAND
          ========================================================= */}
      <section className="bg-[#11151A]/60 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 04 ] // Scale across your floor
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Clean pools, shared across{" "}
            <span className="text-[#2DD4BF]">every rep seat.</span>
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/features/team"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Explore Team &amp; Agency</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0D10] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <span>Start Free Trial</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}