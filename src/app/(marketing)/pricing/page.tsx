"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Database,
  Loader2,
  Minus,
  Phone,
  Radio,
  ShieldCheck,
  Video,
  Wallet,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";

type BillingCycle = "monthly" | "annual";
type PlanTierId = "growth" | "scale" | "agency";

interface PricingPlan {
  id: PlanTierId;
  name: string;
  monthlyPrice: number;
  seats: string;
  popular?: boolean;
  description: string;
  ctaLabel: string;
  features: string[];
}

const PLANS: PricingPlan[] = [
  {
    id: "growth",
    name: "Growth",
    monthlyPrice: 297,
    seats: "1 Living Cell · up to 3 rep seats",
    description:
      "Complete outbound & speed-to-lead Cell for solo closers and lean teams: 6-Channel AI Blitz Cooker, Power Dialer, Lead Card Vault, and AI Zoe.",
    ctaLabel: "Launch Growth Cell",
    features: [
      "1 Living Workspace Cell + up to 3 rep seats",
      "6-Channel AI Blitz Cooker (SMS, WA, IG, FB, TikTok, Email)",
      "Offer Nucleus (1 brain powers Blitz, Dialer & AI Zoe)",
      "AI Zoe (<15s Speed-to-Lead) included — pay only usage",
      "Browser WebRTC Power Dialer + [1]–[4] hotkeys & auto-advance",
      "Slide-over Lead Cards with socials, touch notes & 25 MB file vault",
      "PhoneValidator carrier scrub + $0 duplicate cache forever",
      "Answer-only dual call recording ($0 on unanswered rings)",
      "1-Tap browser video consults with live quote push",
      "Zero-CSV Chrome lead extractor",
      "Unlimited hosted client landing pages ($0 hosting)",
      "Native calendar and demo booking",
    ],
  },
  {
    id: "scale",
    name: "Scale",
    monthlyPrice: 497,
    seats: "1 Living Cell · up to 10 rep seats",
    popular: true,
    description:
      "For active sales floors & acquisition teams scaling multi-channel outbound volume alongside 24/7 AI Zoe inbound calendar booking.",
    ctaLabel: "Launch Scale Cell",
    features: [
      "1 Living Workspace Cell + up to 10 rep seats",
      "Everything in Growth, plus:",
      "Up to 50 rented local-presence cell lines & metro groups",
      "Batch 25-Lead Gemini 3.8 Flash AI Pre-Cooker (0-wait Blitz)",
      "1-Click Channel Waterfall (Landline/No-Answer → Social DM)",
      "AI Zoe live calendar booking + missed-call SMS fallback",
      "6-Channel Membrane daily rate guards & line health pulse",
      "Editable daily rep quotas, 7-day velocity & funnel analytics",
      "1-Tap browser video consults with live quote push",
      "Zero-CSV Chrome lead extractor",
      "Unlimited hosted client landing pages ($0 hosting)",
      "Native calendar and demo booking",
    ],
  },
  {
    id: "agency",
    name: "Agency Multi-Cell",
    monthlyPrice: 797,
    seats: "Unlimited Client Cells · unlimited seats",
    description:
      "Built for agencies managing multiple client accounts. Swap into any isolated Client Cell in 1 click—or jump right back to House View.",
    ctaLabel: "Launch Agency OS",
    features: [
      "Unlimited isolated Client Cells + internal House Master Cell",
      "Unlimited rep seats across your entire agency floor",
      "1-Click Cell Switcher reloads leads, Nucleus, Blitz & Zoe",
      "10-Second Cell Blueprint Cloning across client verticals",
      "Isolated per-client local area-code number pools & webhooks",
      "Portfolio MRR, booked meetings & per-cell minute telemetry",
      "White-glove multi-tenant onboarding & direct founder channel",
      "1-Tap browser video consults with live quote push",
      "Zero-CSV Chrome lead extractor",
      "Unlimited hosted client landing pages ($0 hosting)",
      "Native calendar and demo booking",
    ],
  },
];

interface MatrixRow {
  label: string;
  growth: string | boolean;
  scale: string | boolean;
  agency: string | boolean;
}

const MATRIX_ROWS: MatrixRow[] = [
  {
    label: "Unlimited Hosted Client Landing Pages ($0 Hosting)",
    growth: true,
    scale: true,
    agency: true,
  },
  {
    label: "Native Calendar & Demo Booking",
    growth: true,
    scale: true,
    agency: true,
  },
  {
    label: "Living Workspace Cells",
    growth: "1 House Cell",
    scale: "1 House Cell",
    agency: "House + Unlimited Clients",
  },
  {
    label: "Included rep seats",
    growth: "Up to 3",
    scale: "Up to 10",
    agency: "Unlimited",
  },
  {
    label: "6-Channel AI Blitz Message Cooker (Gemini 3.8)",
    growth: true,
    scale: true,
    agency: true,
  },
  {
    label: "Offer Nucleus (Opener / Follow-Up / Closer AI)",
    growth: true,
    scale: true,
    agency: true,
  },
  {
    label: "AI Zoe (<15s Inbound Speed-to-Lead)",
    growth: "Included (Pay usage)",
    scale: "Included (Pay usage)",
    agency: "Included per Client Cell",
  },
  {
    label: "1-Tap Browser Video Consults + Live Quote Push",
    growth: "Included ($0.05/min)",
    scale: "Included ($0.05/min)",
    agency: "Included ($0.05/min)",
  },
  {
    label: "Auto-Segmented Lists & 25 MB Cloud Lead File Vault",
    growth: true,
    scale: true,
    agency: true,
  },
  {
    label: "Rented Local-Presence Cell Pool",
    growth: "Up to 15 lines",
    scale: "Up to 50 lines",
    agency: "Unlimited per Client Cell",
  },
  {
    label: "Carrier Verification + $0 Duplicate Cache",
    growth: true,
    scale: true,
    agency: true,
  },
  {
    label: "1-Click Agency Client View Swap & 10s Blueprint Clone",
    growth: false,
    scale: false,
    agency: true,
  },
];

const PRICING_FAQ = [
  {
    q: "Is AI Zoe Speed-to-Lead really included in every plan?",
    a: "Yes. Every Voicel plan—Growth, Scale, and Agency—includes AI Zoe with zero extra AI seat fees. Connect Facebook Lead Ads, website forms, or Zapier webhooks so Zoe calls new inquiries in under 15 seconds to qualify and book appointments. You simply top up your Usage Wallet for the raw minutes used ($0.24/min) and the local cell numbers you rent ($4.50/mo).",
  },
  {
    q: "How does the Minutes & Rented Cells Usage Wallet work?",
    a: "Your monthly subscription covers the full software OS: 6-Channel AI Blitz Cooker, Offer Nucleus, Browser WebRTC Power Dialer, 25 MB Cloud Lead File Vault, AI Zoe, 1-Tap Video Consults, and Zero-CSV Chrome extraction. Variable usage—rented local area-code phone numbers, AI Zoe minutes ($0.24/min), Video Consult participant-minutes ($0.05/min), and first-time carrier checks—draws transparently from your prepaid Usage Wallet with optional off-session Stripe auto-recharge.",
  },
  {
    q: "How does the $0 duplicate carrier lookup cache save money?",
    a: "Before texting or dialing an imported list, Voicel identifies Mobile vs. Landline vs. VoIP numbers at $0.004 per brand-new lookup and stores the normalized E.164 result permanently in Supabase. Whenever overlapping leads or repeat CSVs are uploaded later, cached numbers resolve instantly for $0.000.",
  },
  {
    q: "What makes Agency Multi-Cell ($797/mo) different from Scale ($497/mo)?",
    a: "Scale runs one high-volume Cell for an internal sales team (up to 10 seats). Agency Multi-Cell unlocks unlimited isolated Client Cells alongside your internal House View—letting you swap between clients in 1 click, clone winning vertical Blueprints in 10 seconds, and keep every client's leads, Offer Nucleus, Blitz queues, and AI Zoe bookings completely separated.",
  },
  {
    q: "Why does answer-only call recording lower monthly voice spend?",
    a: "Most cold outbound calls go unanswered or hit voicemail. Dialers that record from the first ring bill audio fees on 25 seconds of dead ringing every attempt. Voicel starts dual-channel recording only after a live pickup so unanswered rings incur $0.00 in recording fees.",
  },
  {
    q: "Are there long-term contracts or lock-ins?",
    a: "No. Monthly plans run month to month with zero annual lock-in, and you can export your segmented leads, notes, call logs, and transcripts anytime. Choosing annual billing saves 15%.",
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
  return (
    <span className="font-mono text-xs font-semibold text-white">{val}</span>
  );
}

export default function PricingPage() {
  const router = useRouter();
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [loadingPlan, setLoadingPlan] = useState<PlanTierId | null>(null);

  const handleCheckout = async (planTier: PlanTierId) => {
    setLoadingPlan(planTier);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      const sb = getBrowserSupabase();
      let hasSession = false;
      if (sb) {
        const { data } = await sb.auth.getSession();
        if (data?.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`;
          hasSession = true;
        }
      }

      // If not signed in yet, send user to /signup first so their account UUID binds to Stripe
      if (!hasSession) {
        router.push(`/signup?plan=${planTier}&billing=${cycle}`);
        return;
      }

      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers,
        body: JSON.stringify({
          planTier,
          billing: cycle,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.open(String(data.url), "_self", "noopener,noreferrer");
        return;
      }

      // Clean fallback if STRIPE_SECRET_KEY has not been added to Vercel yet
      router.push(`/signup?plan=${planTier}&billing=${cycle}`);
    } catch {
      router.push(`/signup?plan=${planTier}&billing=${cycle}`);
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div>
      {/* =========================================================
          [ 00 ] // PRICING HERO
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-20 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-195 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
        />

        <div className="relative mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 00 ] {"//"} Pricing
          </p>
          <h1 className="mt-6 font-mono text-5xl font-bold tracking-tighter text-white sm:text-7xl">
            Every module included.{" "}
            <span className="text-[#2DD4BF]">Pay only raw usage.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400">
            6-Channel AI Blitz Cooker, Offer Nucleus, Power Dialer, Segmented
            Lead Cards, 1-Tap Video Consults, Zero-CSV Chrome Lead Extraction,
            and sub-15s AI Zoe Speed-to-Lead are included in your plan—you simply
            cover usage and local cells.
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
          GAP-PX 3-TIER PRICING GRID + USAGE WALLET STRIP
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-px overflow-hidden rounded-t-xl border border-white/12 bg-white/12 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const price = calcPrice(plan.monthlyPrice, cycle);
            const annualTotal =
              plan.monthlyPrice === 297
                ? 3024
                : plan.monthlyPrice === 497
                  ? 5064
                  : 8124;
            const isBusy = loadingPlan === plan.id;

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
                  {plan.seats}
                  {cycle === "annual"
                    ? ` · $${annualTotal.toLocaleString()}/yr billed annually (-15%)`
                    : " · month to month"}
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
                  <button
                    type="button"
                    disabled={loadingPlan !== null}
                    onClick={() => void handleCheckout(plan.id)}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold transition-colors disabled:opacity-60 cursor-pointer ${
                      plan.popular
                        ? "bg-[#2DD4BF] text-[#0B0D10] hover:bg-white"
                        : "border border-white/15 bg-[#11151A] text-white hover:bg-[#2DD4BF] hover:text-[#0B0D10] hover:border-transparent"
                    }`}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Opening Checkout...</span>
                      </>
                    ) : (
                      <>
                        <span>{plan.ctaLabel}</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Attached Bottom Usage Wallet Band */}
        <div className="mx-auto flex max-w-6xl flex-col gap-8 rounded-b-xl border-x border-b border-white/12 bg-[#11151A] p-8 lg:flex-row lg:items-center">
          <div className="lg:w-1/4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF] flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5" />
              <span>Usage Wallet Model</span>
            </p>
            <h2 className="mt-2 font-mono text-xs font-bold uppercase tracking-widest text-white">
              Minutes &amp; Rented Cells
            </h2>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-4xl font-bold tracking-tighter text-white sm:text-5xl">
                $0
              </span>
              <span className="font-mono text-xs text-slate-400">
                AI Zoe seat fee
              </span>
            </div>
          </div>

          <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Bot className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>AI Zoe Speed-to-Lead</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#2DD4BF]">
                $0.24 / min
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Sub-15s inbound qualification &amp; calendar booking billed only
                when Zoe talks.
              </p>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Phone className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>Rented Local Cells</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#2DD4BF]">
                $4.50 / line / mo
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Rent real local area-code lines on demand, with $0 audio fee on
                unanswered rings.
              </p>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Video className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>1-Tap Video Consults</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#2DD4BF]">
                $0.05 / participant-min
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Browser video consult minutes with live quote and estimate push.
              </p>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-white">
                <Database className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>$0 Duplicate Cache</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-[#2DD4BF]">
                $0.004 / new #
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Separate Mobile vs. Landline once — repeat numbers resolve at
                $0.000 forever.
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
                [ 01 ] {"//"} Compare Cells
              </p>
              <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
                Every Cell capability,{" "}
                <span className="text-[#2DD4BF]">side by side.</span>
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 font-mono text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" />
              <span>100% isolated data per workspace Cell</span>
            </span>
          </div>

          <div className="mt-12 overflow-hidden rounded-xl border border-white/10 bg-[#11151A]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0B0D10] font-mono text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-4 w-2/5">Capability</th>
                    <th className="px-5 py-4 text-center">Growth ($297)</th>
                    <th className="border-x border-white/8 bg-[#2DD4BF]/8 px-5 py-4 text-center font-bold text-[#2DD4BF]">
                      Scale ($497)
                    </th>
                    <th className="px-5 py-4 text-center">Agency ($797)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 text-sm">
                  {MATRIX_ROWS.map((row) => (
                    <tr
                      key={row.label}
                      className="transition-colors hover:bg-white/2"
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
                        {renderMatrixValue(row.agency)}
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
          [ 02 ] // 2-COLUMN FAQ (+ ROTATING ACCORDION)
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_2fr] lg:gap-20">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 02 ] {"//"} FAQ
            </p>
            <h2 className="mt-5 font-mono text-4xl font-bold tracking-tighter text-white sm:text-5xl">
              FAQ.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Deploying 10+ client cells or migrating an existing agency team?
              Reach out directly at{" "}
              <a
                href="mailto:arnold@voicel.xyz"
                className="text-[#2DD4BF] underline-offset-4 hover:underline"
              >
                arnold@voicel.xyz
              </a>
              .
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
          [ 03 ] // FINAL CTA BAND
          ========================================================= */}
      <section className="bg-[#11151A]/60 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] {"//"} Deploy Your Cell
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            One Offer Brain.{" "}
            <span className="text-[#2DD4BF]">Six channels &amp; AI Zoe.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Choose Growth, Scale, or Agency Multi-Cell—configure your Offer
            Nucleus once and launch outbound &amp; sub-15s inbound today.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={loadingPlan !== null}
              onClick={() => void handleCheckout("scale")}
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02] disabled:opacity-60 cursor-pointer"
            >
              <span>Launch Scale Cell</span>
              <ArrowRight className="h-4 w-4" />
            </button>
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