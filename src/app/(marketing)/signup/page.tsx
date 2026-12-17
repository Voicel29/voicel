"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Check,
  Layers,
  Loader2,
  Lock,
  Mail,
  Radio,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";

type PlanTierId = "growth" | "scale" | "agency";
type BillingCycle = "monthly" | "annual";

interface PlanSummary {
  id: PlanTierId;
  name: string;
  monthlyUsd: number;
  annualMonthlyUsd: number;
  tagline: string;
}

const PLAN_OPTIONS: PlanSummary[] = [
  {
    id: "growth",
    name: "Growth Cell",
    monthlyUsd: 697,
    annualMonthlyUsd: 592,
    tagline: "1 Living Cell · up to 3 rep seats · AI Zoe included",
  },
  {
    id: "scale",
    name: "Scale Cell",
    monthlyUsd: 997,
    annualMonthlyUsd: 847,
    tagline: "1 Living Cell · up to 10 rep seats · 25-Lead Batch AI Cooker",
  },
  {
    id: "agency",
    name: "Agency Multi-Cell",
    monthlyUsd: 1997,
    annualMonthlyUsd: 1697,
    tagline: "Unlimited Isolated Client Cells · 1-Click Cell Swap & Clone",
  },
];

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedPlan, setSelectedPlan] = useState<PlanTierId>("scale");
  const [billing, setBilling] = useState<BillingCycle>("monthly");

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const qPlan = (searchParams.get("plan") || "").toLowerCase();
    const qBilling = (searchParams.get("billing") || "").toLowerCase();

    if (qPlan === "growth" || qPlan === "scale" || qPlan === "agency") {
      setSelectedPlan(qPlan);
    }
    if (qBilling === "annual" || qBilling === "yearly") {
      setBilling("annual");
    } else if (qBilling === "monthly") {
      setBilling("monthly");
    }
  }, [searchParams]);

  const activePlan =
    PLAN_OPTIONS.find((p) => p.id === selectedPlan) || PLAN_OPTIONS[1];
  const displayPrice =
    billing === "annual"
      ? activePlan.annualMonthlyUsd
      : activePlan.monthlyUsd;

  const launchStripeOrDashboard = async (accessToken: string | null) => {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers,
        body: JSON.stringify({
          planTier: selectedPlan,
          billing,
          email: email.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.href = String(data.url);
        return;
      }
    } catch {
      // Fall through cleanly to workspace dashboard if Stripe secret key isn't live yet
    }

    router.push(`/dashboard?welcome=1&plan=${selectedPlan}`);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 6) {
      setErrorMsg("Enter a valid work email and a password (6+ characters).");
      return;
    }

    setIsSubmitting(true);
    try {
      const sb = getBrowserSupabase();
      if (!sb) {
        router.push(`/dashboard?welcome=1&plan=${selectedPlan}`);
        return;
      }

      const origin =
        typeof window !== "undefined" && window.location?.origin
          ? window.location.origin
          : "https://voicel.xyz";

      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${origin}/dashboard`,
          data: {
            full_name: fullName.trim() || "Cell Operator",
            company_name: companyName.trim() || "Living Cell Workspace",
            selected_plan: selectedPlan,
            billing_cycle: billing,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const sessionToken = data?.session?.access_token || null;

      if (sessionToken) {
        // Bootstrap default House Cell in Supabase before redirecting to Stripe Checkout
        await fetch("/api/workspaces", {
          headers: { Authorization: `Bearer ${sessionToken}` },
        }).catch(() => null);

        await launchStripeOrDashboard(sessionToken);
        return;
      }

      // If Supabase "Confirm Email" is enabled, guide user clearly & still offer Stripe or Login
      setInfoMsg(
        `Account created! Check ${cleanEmail} to confirm your email, or sign in once confirmed.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative min-h-[calc(100vh-4rem)] border-b border-white/8 bg-[#0B0D10] px-4 py-16 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-180 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
      />

      <div className="relative mx-auto grid max-w-6xl gap-px overflow-hidden rounded-2xl border border-white/12 bg-white/12 lg:grid-cols-12">
        {/* =========================================================
            LEFT 5 COLS: SELECTED CELL PLAN + INCLUDED MODULES
            ========================================================= */}
        <div className="flex flex-col justify-between bg-[#11151A] p-8 sm:p-10 lg:col-span-5">
          <div className="space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 00 ] {"//"} Deploy Living Cell
            </p>

            <div>
              <h1 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Spin up your{" "}
                <span className="text-[#2DD4BF]">Voicel Cell OS.</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                One Offer Nucleus powers your 6-Channel AI Blitz Cooker,
                local-presence WebRTC Power Dialer, and sub-15s AI Zoe inbound
                bookings.
              </p>
            </div>

            {/* Plan Selector Pills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Selected Architecture
                </span>

                <div className="inline-flex items-center rounded-full border border-white/12 bg-[#0B0D10] p-0.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => setBilling("monthly")}
                    className={`rounded-full px-2.5 py-1 font-bold cursor-pointer ${
                      billing === "monthly"
                        ? "bg-white text-[#0B0D10]"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBilling("annual")}
                    className={`rounded-full px-2.5 py-1 font-bold cursor-pointer ${
                      billing === "annual"
                        ? "bg-[#2DD4BF] text-[#0B0D10]"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Annual -15%
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {PLAN_OPTIONS.map((p) => {
                  const active = p.id === selectedPlan;
                  const price =
                    billing === "annual" ? p.annualMonthlyUsd : p.monthlyUsd;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlan(p.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/10"
                          : "border-white/8 bg-[#0B0D10] hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold uppercase text-white">
                          {p.name}
                        </span>
                        <span className="font-mono text-sm font-bold text-[#2DD4BF] tabular-nums">
                          ${price.toLocaleString()}/mo
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{p.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Included Checklist */}
            <ul className="space-y-2.5 pt-2 text-xs text-slate-300">
              <li className="flex items-center gap-2.5">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                <span>
                  6-Channel Gemini 3.8 Flash AI Blitz Cooker (SMS, WA, IG, FB,
                  TT, Email)
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                <span>
                  Browser WebRTC Headset Softphone + Answer-Only Dual Recording
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Bot className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                <span>
                  Sub-15s AI Zoe Inbound Speed-to-Lead ($0 seat fee · $0.24/min)
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                <span>
                  25 MB Cloud Lead Vault + $0 Duplicate PhoneValidator Cache
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-8 border-t border-white/8 pt-5 flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
              <Layers className="h-3.5 w-3.5 text-[#2DD4BF]" />
              Isolated Supabase RLS
            </span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-semibold text-[#2DD4BF] hover:underline"
            >
              <Radio className="h-3.5 w-3.5" />
              <span>Explore Live Workspace First →</span>
            </Link>
          </div>
        </div>

        {/* =========================================================
            RIGHT 7 COLS: ACCOUNT CREATION & STRIPE CHECKOUT HANDOFF
            ========================================================= */}
        <div className="bg-[#0B0D10] p-8 sm:p-10 lg:col-span-7 flex flex-col justify-center">
          <div className="mx-auto w-full max-w-md space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Sparkles className="h-3 w-3" />
                <span>
                  {activePlan.name} · ${displayPrice.toLocaleString()}/mo
                </span>
              </div>
              <h2 className="mt-3 font-mono text-2xl font-bold tracking-tight text-white">
                Create your operator credentials
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Already have a Living Cell workspace?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#2DD4BF] hover:underline"
                >
                  Sign in here →
                </Link>
              </p>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-3 text-xs text-[#2DD4BF] space-y-2">
                <p>{infoMsg}</p>
                <div className="flex items-center gap-3 pt-1">
                  <Link
                    href="/login"
                    className="underline font-bold text-white"
                  >
                    Go to Sign In →
                  </Link>
                  <Link
                    href="/dashboard"
                    className="underline font-bold text-[#2DD4BF]"
                  >
                    Open Sandbox Workspace →
                  </Link>
                </div>
              </div>
            )}

            <form onSubmit={handleSignup} className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Your Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Arnold Lemuz"
                      className="w-full rounded-xl border border-white/10 bg-[#11151A] py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Agency / Company
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Voicel Growth Ops"
                    className="w-full rounded-xl border border-white/10 bg-[#11151A] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="arnold@voicel.xyz"
                    className="w-full rounded-xl border border-white/10 bg-[#11151A] py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Password (6+ characters)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-white/10 bg-[#11151A] py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3.5 text-sm font-extrabold text-[#0B0D10] transition-colors hover:bg-white disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Provisioning Cell &amp; Checkout...</span>
                  </>
                ) : (
                  <>
                    <span>
                      Create Account &amp; Launch {activePlan.name} ($
                      {displayPrice.toLocaleString()}/mo)
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-[11px] leading-relaxed text-slate-500">
              Month-to-month flexibility on monthly plans. Cancel or switch Cell
              tiers anytime inside Workspace Settings.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#0B0D10] flex items-center justify-center text-xs font-mono text-slate-400">
          Loading Living Cell Provisioner...
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  );
}