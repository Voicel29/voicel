"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Building2,
  Check,
  Eye,
  EyeOff,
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
import AttributionTracker, {
  readStoredAttribution,
  type SignupChannelKey,
} from "@/components/AttributionTracker";
import { useWhiteLabel } from "@/context/WhiteLabelContext";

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

const ATTRIBUTION_PILLS: {
  key: SignupChannelKey;
  label: string;
  detailHint: string;
}[] = [
  {
    key: "cold_call",
    label: "Voicel Outbound Call",
    detailHint: "Outbound Dialer Call",
  },
  {
    key: "six_channel_blitz",
    label: "IG / SMS / WhatsApp Blitz",
    detailHint: "6-Channel Blitz Touch",
  },
  {
    key: "build_in_public",
    label: "X / YouTube / LinkedIn",
    detailHint: "Build-in-Public Social",
  },
  {
    key: "chrome_organic",
    label: "Google / Chrome Extension",
    detailHint: "Organic Search / Extension",
  },
  {
    key: "referral",
    label: "Friend / Agency Referral",
    detailHint: "Member Referral",
  },
  {
    key: "founder_sms",
    label: "Texted the Founder",
    detailHint: "Direct Founder SMS",
  },
];

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { brand, isWhiteLabeled } = useWhiteLabel();
  const accent = isWhiteLabeled && brand ? brand.accentHex : "#2DD4BF";
  const brandName = isWhiteLabeled && brand ? brand.brandName : "Voicel";

  const qPlan = (searchParams.get("plan") || "").toLowerCase().trim();
  const qBilling = (searchParams.get("billing") || "").toLowerCase().trim();
  const qEmail = searchParams.get("email") || "";
  const qInvite = searchParams.get("invite") || "";

  const [selectedPlan, setSelectedPlan] = useState<PlanTierId>(() =>
    qPlan === "growth" || qPlan === "scale" || qPlan === "agency"
      ? qPlan
      : qPlan === "enterprise"
        ? "agency"
        : "scale"
  );
  const [billing, setBilling] = useState<BillingCycle>(() =>
    qBilling === "annual" || qBilling === "yearly" ? "annual" : "monthly"
  );

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState(() => qEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Founder HQ First-Touch & Self-Reported Attribution
  const [signupSource, setSignupSource] =
    useState<SignupChannelKey>("chrome_organic");
  const [referralOrNote, setReferralOrNote] = useState("");
  const [utmMeta, setUtmMeta] = useState({
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    referrerUrl: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readStoredAttribution();
      if (!stored) return;

      setSignupSource(stored.inferredChannel);
      setUtmMeta({
        utmSource: stored.utmSource,
        utmMedium: stored.utmMedium,
        utmCampaign: stored.utmCampaign,
        referrerUrl: stored.referrerUrl,
      });
      if (stored.referralCode) {
        setReferralOrNote(`Ref: ${stored.referralCode}`);
      }
    }, 50);

    return () => window.clearTimeout(timer);
  }, []);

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
          email: email.trim().toLowerCase(),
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

    const cleanEmail = email.trim().toLowerCase();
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

      const chosenPill = ATTRIBUTION_PILLS.find((p) => p.key === signupSource);
      const detailParts = [
        referralOrNote.trim(),
        utmMeta.utmSource
          ? `UTM: ${utmMeta.utmSource}${
              utmMeta.utmCampaign ? ` / ${utmMeta.utmCampaign}` : ""
            }`
          : "",
        `Plan: ${activePlan.name} (${billing})`,
      ].filter(Boolean);

      const signupDetail =
        detailParts.join(" · ") ||
        chosenPill?.detailHint ||
        "Direct Web Signup";

      const resolvedName = fullName.trim() || "Cell Operator";
      const resolvedCompany = companyName.trim() || "Living Cell Workspace";

      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${origin}/dashboard?welcome=1&plan=${selectedPlan}`,
          data: {
            full_name: resolvedName,
            name: resolvedName,
            company_name: resolvedCompany,
            company: resolvedCompany,
            selected_plan: selectedPlan,
            intended_plan: selectedPlan,
            billing_cycle: billing,
            signup_source: signupSource,
            signup_detail: signupDetail,
            utm_source: utmMeta.utmSource,
            utm_medium: utmMeta.utmMedium,
            utm_campaign: utmMeta.utmCampaign,
            referrer_url: utmMeta.referrerUrl,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      const sessionToken = data?.session?.access_token || null;

      if (sessionToken) {
        if (qInvite) {
          await fetch("/api/white-label/members", {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${sessionToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ inviteToken: qInvite }),
          }).catch(() => null);
        }
        await fetch("/api/workspaces", {
          headers: { Authorization: `Bearer ${sessionToken}` },
        }).catch(() => null);

        await launchStripeOrDashboard(sessionToken);
        return;
      }

      setInfoMsg(
        `Account created! Check ${cleanEmail} to confirm your email, or sign in once confirmed.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative min-h-[calc(100vh-4rem)] border-b border-white/8 bg-[#0B0D10] px-4 py-12 sm:px-6 lg:px-8 flex items-center">
      <AttributionTracker />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-180 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
      />

      <div className="relative mx-auto grid w-full max-w-6xl overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] shadow-2xl lg:grid-cols-12">
        {/* LEFT 5 COLS: SELECTED CELL PLAN + INCLUDED MODULES */}
        <div className="flex flex-col justify-between border-b border-white/8 bg-[#0E1217] p-8 sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="space-y-6">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 00 ] {"//"} Deploy Living Cell
            </p>

            <div>
              <h1 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Spin up your{" "}
                <span style={{ color: accent }}>
                  {brandName} Cell OS.
                </span>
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

                <div className="inline-flex items-center rounded-full border border-white/12 bg-[#11151A] p-0.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => setBilling("monthly")}
                    className={`rounded-full px-2.5 py-1 font-bold cursor-pointer transition-colors ${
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
                    className={`rounded-full px-2.5 py-1 font-bold cursor-pointer transition-colors ${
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
                          ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/12"
                          : "border-white/10 bg-[#11151A] hover:border-white/25"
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
            <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-300">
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
                  Call via My Phone ($0) + Browser WebRTC Twilio Softphone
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

        {/* RIGHT 7 COLS: ACCOUNT CREATION, ATTRIBUTION & STRIPE CHECKOUT HANDOFF */}
        <div className="bg-[#11151A] p-8 sm:p-10 lg:col-span-7 flex flex-col justify-center">
          <div className="mx-auto w-full max-w-md space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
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
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs text-rose-300">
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
                      className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Agency / Company
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Voicel Growth Ops"
                      className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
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
                    className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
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
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pr-9 pl-9 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* 1-CLICK FOUNDER HQ ATTRIBUTION PILLS */}
              <div className="space-y-2 pt-0.5">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  How did you first hear about Voicel?
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {ATTRIBUTION_PILLS.map((pill) => {
                    const active = signupSource === pill.key;
                    return (
                      <button
                        key={pill.key}
                        type="button"
                        onClick={() => setSignupSource(pill.key)}
                        className={`rounded-xl border px-3 py-2 text-left text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/12 text-[#2DD4BF]"
                            : "border-white/10 bg-[#0B0D10] text-slate-300 hover:border-white/25"
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                {(signupSource === "referral" || referralOrNote) && (
                  <input
                    type="text"
                    value={referralOrNote}
                    onChange={(e) => setReferralOrNote(e.target.value)}
                    placeholder="Who referred you? (Give a month, get a month)"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#22c1ad] px-6 py-3.5 text-sm font-extrabold text-[#0B0D10] transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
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