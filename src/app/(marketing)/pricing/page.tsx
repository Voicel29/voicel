"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  Phone,
  Database,
  Smartphone,
  ShieldCheck,
  Radio,
} from "lucide-react";

type BillingCycle = "monthly" | "annual";

interface PricingPlan {
  id: string;
  name: string;
  monthlyPrice: number;
  seats: string;
  popular?: boolean;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  features: string[];
}

const PLANS: PricingPlan[] = [
  {
    id: "growth",
    name: "Growth",
    monthlyPrice: 697,
    seats: "/ workspace / mo · up to 3 seats",
    description:
      "Voicel's browser Power Dialer, BYOC Twilio local-presence rotation, $0 duplicate carrier cache, and 4-Phone SMS Blitz.",
    ctaLabel: "Start Growth",
    ctaHref: "/signup?plan=growth",
    features: [
      "Up to 3 rep seats included",
      "Browser Power Dialer + [1]–[4] hotkeys",
      "Bring Your Own Twilio (up to 15 local lines)",
      "Per-number daily spam-guard call caps",
      "PhoneValidator v5 scrub + $0 Supabase cache",
      "4-Phone SMS Blitz Safe Launcher",
      "Answer-only dual recording ($0 on no-answers)",
      "CSV auto-mapper & segmented call logs",
    ],
  },
  {
    id: "scale",
    name: "Scale",
    monthlyPrice: 997,
    seats: "/ workspace / mo · up to 10 seats",
    popular: true,
    description:
      "For active sales floors & acquisition desks running multi-metro calling pools, rep quotas, and AI Zoe speed-to-lead.",
    ctaLabel: "Start Scale",
    ctaHref: "/signup?plan=scale",
    features: [
      "Up to 10 rep seats included",
      "Everything in Growth, plus:",
      "Up to 50 Twilio BYOC lines & metro pod groups",
      "AI Zoe speed-to-lead qualification & callbacks",
      "Editable daily rep quotas & 5-stage funnel KPIs",
      "1x–2x answer-only audio coaching scrubber",
      "Automated 30-day Caller ID rest scheduling",
      "Priority area-code pool blueprint & support",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    monthlyPrice: 1997,
    seats: "/ workspace / mo · unlimited seats",
    description:
      "Unlimited seats and unlimited local Twilio pools for high-volume outbound floors and multi-client lead gen agencies.",
    ctaLabel: "Launch Enterprise",
    ctaHref: "/signup?plan=enterprise",
    features: [
      "Unlimited rep seats — zero per-seat tax",
      "Unlimited Twilio BYOC numbers & client groups",
      "White-glove Supabase, Twilio & validator setup",
      "Custom TwiML bridge & webhook status routing",
      "Multi-market agency workspace isolation",
      "Custom CSV & external CRM webhook mapping",
      "Dedicated founder engineering channel",
    ],
  },
];

interface MatrixRow {
  label: string;
  growth: string | boolean;
  scale: string | boolean;
  enterprise: string | boolean;
}

const MATRIX_ROWS: MatrixRow[] = [
  {
    label: "Included rep seats",
    growth: "Up to 3",
    scale: "Up to 10",
    enterprise: "Unlimited",
  },
  {
    label: "Twilio BYOC local-presence lines",
    growth: "Up to 15",
    scale: "Up to 50",
    enterprise: "Unlimited",
  },
  {
    label: "Voicel markup on Twilio minutes",
    growth: "$0 (0%)",
    scale: "$0 (0%)",
    enterprise: "$0 (0%)",
  },
  {
    label: "Answer-only dual call recording",
    growth: true,
    scale: true,
    enterprise: true,
  },
  {
    label: "PhoneValidator v5 + $0 duplicate cache",
    growth: true,
    scale: true,
    enterprise: true,
  },
  {
    label: "4-Phone SMS Blitz Safe Launcher",
    growth: true,
    scale: true,
    enterprise: true,
  },
  {
    label: "AI Zoe speed-to-lead workflows",
    growth: false,
    scale: true,
    enterprise: true,
  },
  {
    label: "Editable rep goals & funnel analytics",
    growth: "Core KPIs",
    scale: "Full Funnel",
    enterprise: "Full + Custom",
  },
  {
    label: "White-glove carrier & database setup",
    growth: false,
    scale: "Guided Call",
    enterprise: "Done-With-You",
  },
];

const PRICING_FAQ = [
  {
    q: "Are Twilio minutes or PhoneValidator lookups marked up?",
    a: "Never. You drop your own Twilio and PhoneValidator v5 keys into Settings so you pay raw wholesale carrier costs directly (~$0.014/min outbound voice, ~$1.15/mo per local number, and $0.004 per brand-new phone lookup, with $0 forever on cached duplicates).",
  },
  {
    q: "What is the difference between Growth ($697) and Scale ($997)?",
    a: "Both share the exact same browser Power Dialer, $0 lookup cache, answer-only recording engine, and 4-Phone SMS Blitz. Scale expands your workspace from 3 seats to 10 seats, increases local Twilio pool groups to 50 lines, and unlocks AI Zoe speed-to-lead qualification plus full team quota analytics.",
  },
  {
    q: "Why does answer-only recording save so much on my monthly Twilio bill?",
    a: "Roughly 75%–85% of cold outbound dials go unanswered or hit busy/disconnected tones. Dialers that record from ring charge you for 20–30 seconds of dead ringing on every attempt. Voicel configures Twilio with record-from-answer-dual so unanswered rings cost $0.00 in recording fees.",
  },
  {
    q: "How does the $0 duplicate phone lookup cache work across my team?",
    a: "Every verified phone number is normalized to E.164 (+1XXXXXXXXXX) and saved to your private Supabase phone_lookup_cache table. If any rep on your team re-imports an overlapping market CSV next week or next year, Voicel resolves already-checked numbers from Supabase for $0.",
  },
  {
    q: "Can I switch between Growth, Scale, and Enterprise later?",
    a: "Yes. Upgrading or adjusting tiers takes one click and preserves your entire Supabase prospect database, verified phone cache, call recordings, dispositions, and Twilio BYOC number pool with zero downtime.",
  },
  {
    q: "Is there an annual lock-in or seat contract?",
    a: "No. Monthly billing is strictly month to month with no long-term lock-in, and you own your Twilio account, phone numbers, and exported CSV data at all times. Optional annual billing saves 15%.",
  },
];

function calcPrice(base: number, cycle: BillingCycle): number {
  return cycle === "monthly" ? base : Math.round(base * 0.85);
}

function renderMatrixValue(val: string | boolean) {
  if (val === true) {
    return <Check className="mx-auto h-4 w-4 text-[#2DD4BF]" />;
  }
  if (val === false) {
    return <Minus className="mx-auto h-4 w-4 text-slate-600" />;
  }
  return <span className="font-mono text-xs font-semibold text-white">{val}</span>;
}

export default function PricingPage() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");

  return (
    <div>
      {/* =========================================================
          [ 00 ] // PRICING HERO
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-20 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[320px] w-[780px] rounded-full bg-[#2DD4BF]/8 blur-[140px]"
        />

        <div className="relative mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-slate-400">
            [ 00 ] // Pricing
          </p>
          <h1 className="mt-6 font-mono text-5xl font-bold tracking-tighter text-white sm:text-7xl">
            Flat software pricing.{" "}
            <span className="text-[#2DD4BF]">Zero carrier tax.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400">
            Every plan is month to month. Bring your own Twilio lines at raw
            wholesale, cache carrier lookups at $0 forever, and scale seats
            without per-minute markups.
          </p>

          {/* Monthly / Annual Pill Switch */}
          <div className="mt-8 inline-flex items-center rounded-full border border-white/12 bg-[#11151A] p-1">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`rounded-full px-4 py-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                cycle === "monthly"
                  ? "bg-white text-[#0B0D10]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Month to month
            </button>
            <button
              type="button"
              onClick={() => setCycle("annual")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                cycle === "annual"
                  ? "bg-white text-[#0B0D10]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <span>Annual</span>
              <span className="rounded-full bg-[#2DD4BF]/20 px-2 py-0.5 text-[10px] font-bold text-[#2DD4BF]">
                -15%
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================
          CALLCLOUD-STYLE GAP-PX 3-TIER PRICING GRID + BYOC STRIP
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-px overflow-hidden rounded-t-xl border border-white/12 bg-white/12 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const price = calcPrice(plan.monthlyPrice, cycle);
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col p-8 ${
                  plan.popular
                    ? "bg-[#11151A] ring-1 ring-inset ring-[#2DD4BF]/45"
                    : "bg-[#0B0D10]"
                }`}
              >
                {plan.popular && (
                  <span className="absolute right-6 top-6 inline-flex border border-[#2DD4BF] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                    Most Popular
                  </span>
                )}

                <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-white">
                  {plan.name}
                </h2>

                <div className="mt-6 flex flex-wrap items-baseline gap-1.5">
                  <span className="font-mono text-5xl font-bold tracking-tighter text-white sm:text-6xl tabular-nums">
                    ${price.toLocaleString()}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    / mo
                  </span>
                </div>

                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
                  {plan.seats.replace("/ workspace / mo · ", "")}
                  {cycle === "annual" ? " · billed annually" : " · month to month"}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-slate-400">
                  {plan.description}
                </p>

                <ul className="mt-7 space-y-3 text-sm text-slate-200">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-3">
                      <span className="mt-2.5 h-px w-3 shrink-0 bg-[#2DD4BF]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-8">
                  <Link
                    href={plan.ctaHref}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
                      plan.popular
                        ? "bg-[#2DD4BF] text-[#0B0D10] hover:bg-white"
                        : "border border-white/15 bg-[#11151A] text-white hover:bg-[#2DD4BF] hover:text-[#0B0D10] hover:border-transparent"
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Attached Bottom BYOC Pass-Through Bar (Matches CallCloud+ Add-On Band) */}
        <div className="mx-auto flex max-w-6xl flex-col gap-8 rounded-b-xl border-x border-b border-white/12 bg-[#11151A] p-8 lg:flex-row lg:items-center">
          <div className="lg:w-1/4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              Direct BYOC Economics
            </p>
            <h2 className="mt-2 font-mono text-xs font-bold uppercase tracking-widest text-white">
              Wholesale Pass-Through
            </h2>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-bold tracking-tighter text-white sm:text-5xl">
                0%
              </span>
              <span className="font-mono text-xs text-slate-400">
                Voicel markup
              </span>
            </div>
          </div>

          <div className="grid flex-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Phone className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>Twilio Voice</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#2DD4BF]">
                ~$0.014 / min
              </p>
              <p className="mt-1 text-xs text-slate-400">
                ~$1.15/mo per local line. $0 audio fee on unanswered rings.
              </p>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Database className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>PhoneValidator v5</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#2DD4BF]">
                $0.004 / new #
              </p>
              <p className="mt-1 text-xs text-slate-400">
                $0.00 forever on repeat &amp; cached numbers in Supabase.
              </p>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Smartphone className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>4-Phone SMS Blitz</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#2DD4BF]">
                $0 / text fee
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Rotates 1-of-1 texts across your 4 physical SIM plans.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // SIDE-BY-SIDE CAPABILITY MATRIX
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 01 ] // Compare tiers
              </p>
              <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
                Every seat capability,{" "}
                <span className="text-[#2DD4BF]">side by side.</span>
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 font-mono text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" />
              <span>You own every Twilio number in your pool</span>
            </span>
          </div>

          <div className="mt-12 overflow-hidden rounded-xl border border-white/10 bg-[#11151A]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0B0D10] font-mono text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-4 w-2/5">Capability</th>
                    <th className="px-5 py-4 text-center">Growth ($697)</th>
                    <th className="border-x border-white/8 bg-[#2DD4BF]/8 px-5 py-4 text-center font-bold text-[#2DD4BF]">
                      Scale ($997)
                    </th>
                    <th className="px-5 py-4 text-center">
                      Enterprise ($1,997)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 text-sm">
                  {MATRIX_ROWS.map((row) => (
                    <tr
                      key={row.label}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4 font-medium text-white">
                        {row.label}
                      </td>
                      <td className="px-5 py-4 text-center">
                        {renderMatrixValue(row.growth)}
                      </td>
                      <td className="border-x border-white/8 bg-[#2DD4BF]/5 px-5 py-4 text-center">
                        {renderMatrixValue(row.scale)}
                      </td>
                      <td className="px-5 py-4 text-center">
                        {renderMatrixValue(row.enterprise)}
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
          [ 02 ] // 2-COLUMN CALLCLOUD-STYLE FAQ (+ ROTATING ACCORDION)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_2fr] lg:gap-20">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 02 ] // FAQ
            </p>
            <h2 className="mt-5 font-mono text-4xl font-bold tracking-tighter text-white sm:text-5xl">
              FAQ.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Need a custom multi-market agency pool or volume quote? Email{" "}
              <a
                href="mailto:arnold@voicel.xyz"
                className="text-[#2DD4BF] underline-offset-4 hover:underline"
              >
                arnold@voicel.xyz
              </a>{" "}
              directly.
            </p>
          </div>

          <div className="divide-y divide-white/10 border-y border-white/10">
            {PRICING_FAQ.map((item) => (
              <details
                key={item.q}
                className="group [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5">
                  <span className="font-mono text-sm font-semibold uppercase tracking-tight text-white">
                    {item.q}
                  </span>
                  <span className="shrink-0 font-mono text-xl text-[#2DD4BF] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pb-6 text-sm leading-relaxed text-slate-400">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // START DIALING CTA BAND
          ========================================================= */}
      <section className="bg-[#11151A]/60 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] // Start dialing
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            The zero markup{" "}
            <span className="text-[#2DD4BF]">outbound dialer.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Pick your workspace seat tier, plug in your Twilio lines, and dial
            your first verified list in under 15 minutes.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup?plan=scale"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Start dialing</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0D10] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <Radio className="h-4 w-4 text-[#2DD4BF]" />
              <span>Open Live Workspace</span>
              <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}