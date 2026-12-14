"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";

type PlanId = "growth" | "scale" | "agency";

interface PlanOption {
  id: PlanId;
  name: string;
  price: string;
  seats: string;
  popular?: boolean;
}

const PLAN_OPTIONS: PlanOption[] = [
  {
    id: "growth",
    name: "Growth",
    price: "$697/mo",
    seats: "1 Cell · up to 3 rep seats",
  },
  {
    id: "scale",
    name: "Scale",
    price: "$997/mo",
    seats: "1 Cell · up to 10 rep seats",
    popular: true,
  },
  {
    id: "agency",
    name: "Agency",
    price: "$1,997/mo",
    seats: "Unlimited Client Cells & seats",
  },
];

const INCLUDED = [
  "Offer Nucleus — 1 offer brain powers Blitz, Dialer & AI Zoe",
  "6-Channel AI Blitz Cooker (SMS, WA, IG, FB, TikTok & Email)",
  "AI Zoe (<15s Speed-to-Lead) included — pay only raw usage",
  "Slide-over Lead Cards with socials, touch notes & file vault",
  "Agency 1-Click Client Cell swap + $0-duplicate carrier cache",
];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

const supabaseAuth =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

function resolvePlan(raw: string | null): PlanId {
  const val = (raw || "").toLowerCase().trim();
  if (val === "growth") return "growth";
  if (val === "agency" || val === "enterprise") return "agency";
  return "scale";
}

function SignupInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedPlan, setSelectedPlan] = useState<PlanId>(() =>
    resolvePlan(searchParams.get("plan"))
  );
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState(() => searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmMsg, setConfirmMsg] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setConfirmMsg(null);

    if (!supabaseAuth) {
      router.push("/dashboard");
      return;
    }

    setLoading(true);
    try {
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/dashboard`
          : undefined;

      const { data, error } = await supabaseAuth.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            full_name: fullName.trim(),
            company_name: companyName.trim(),
            selected_plan: selectedPlan,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        return;
      }

      setConfirmMsg(
        `Workspace created for ${email.trim()}! Check your inbox to confirm your email, or open the live workspace preview below.`
      );
      setLoading(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to create workspace right now."
      );
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-72px)] items-center justify-center bg-[#0B0D10] px-4 py-12 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-195 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
      />

      <div className="relative mx-auto grid w-full max-w-5xl gap-px overflow-hidden rounded-2xl border border-white/12 bg-white/12 shadow-2xl lg:grid-cols-12">
        {/* LEFT PLAN SELECTOR PANEL */}
        <div className="voicel-keep-dark flex flex-col justify-between bg-[#080A0D] p-7 sm:p-8 text-white lg:col-span-5">
          <div className="space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 border border-white/15 bg-[#11151A] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                <span className="h-1.5 w-1.5 bg-[#2DD4BF]" />
                <span>AI ZOE INCLUDED · PAY RAW USAGE</span>
              </div>
              <h1 className="mt-4 font-mono text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
                Launch your{" "}
                <span className="text-[#2DD4BF]">Living Cell OS</span> in
                minutes.
              </h1>
            </div>

            {/* Plan Picker */}
            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                Cell Tier (Month to Month)
              </p>
              {PLAN_OPTIONS.map((plan) => {
                const active = selectedPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-[#2DD4BF] bg-[#2DD4BF]/12"
                        : "border-white/10 bg-[#11151A] hover:border-white/20"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold uppercase text-white">
                          {plan.name}
                        </span>
                        {plan.popular && (
                          <span className="border border-[#2DD4BF] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#2DD4BF]">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {plan.seats}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-white tabular-nums">
                      {plan.price}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="mt-6 space-y-2 border-t border-white/10 pt-5 text-xs text-slate-300">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* RIGHT ACCOUNT CREATION FORM */}
        <div className="bg-[#11151A] p-7 sm:p-10 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 00 ] {"//"} Launch Cell
              </p>
              <h2 className="mt-2 font-mono text-2xl font-bold tracking-tight text-white">
                Create your Voicel workspace
              </h2>
            </div>

            {!logoFailed ? (
              <Image
                src="/voicel-logo.png"
                alt="Voicel"
                width={36}
                height={36}
                onError={() => setLogoFailed(true)}
                className="h-9 w-9 object-contain"
              />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#2DD4BF]/20 font-mono text-sm font-bold text-[#2DD4BF]">
                V
              </span>
            )}
          </div>

          {errorMsg && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {confirmMsg && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-2.5 text-xs text-[#2DD4BF]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{confirmMsg}</span>
            </div>
          )}

          <form onSubmit={handleSignup} className="mt-6 space-y-4">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  Full Name
                </span>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Arnold Lemuz"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                  Company / Agency Name
                </span>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Voicel House Ops"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                Work Email
              </span>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="arnold@voicel.xyz"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
                Password
              </span>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none focus:border-[#2DD4BF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2DD4BF] py-3 text-sm font-bold text-[#0B0D10] transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
            >
              <span>
                {loading
                  ? "Creating workspace..."
                  : `Launch ${selectedPlan.toUpperCase()} Cell`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-white/8 pt-5">
            <Link
              href="/dashboard"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/12 bg-[#0B0D10] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1A2027]"
            >
              <span>Skip &amp; Explore Live Workspace Preview</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#2DD4BF]" />
            </Link>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-400">
              <span>
                Already have a workspace?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#2DD4BF] hover:underline"
                >
                  Log in →
                </Link>
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>Multi-Cell Protected</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-72px)] items-center justify-center font-mono text-xs text-slate-400">
          Loading Voicel signup...
        </div>
      }
    >
      <SignupInner />
    </Suspense>
  );
}