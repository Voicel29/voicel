"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";
import AttributionTracker, {
  readStoredAttribution,
  type SignupChannelKey,
} from "@/components/AttributionTracker";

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

function SignupFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedPlanParam = (searchParams.get("plan") || "").trim().toLowerCase();

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmEmailSent, setConfirmEmailSent] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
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
    }, 60);

    return () => clearTimeout(timer);
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const sb = getBrowserSupabase();
    if (!sb) {
      setErrorMsg(
        "Supabase environment keys are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 6) {
      setErrorMsg("Enter a valid email and a password of at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const chosenPill = ATTRIBUTION_PILLS.find((p) => p.key === signupSource);
      const detailParts = [
        referralOrNote.trim(),
        utmMeta.utmSource
          ? `UTM: ${utmMeta.utmSource}${
              utmMeta.utmCampaign ? ` / ${utmMeta.utmCampaign}` : ""
            }`
          : "",
        selectedPlanParam ? `Intent: ${selectedPlanParam}` : "",
      ].filter(Boolean);

      const signupDetail =
        detailParts.join(" · ") || chosenPill?.detailHint || "Direct Web Signup";

      const redirectTarget = selectedPlanParam
        ? `${window.location.origin}/settings?plan=${encodeURIComponent(
            selectedPlanParam
          )}`
        : `${window.location.origin}/dashboard`;

      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: redirectTarget,
          data: {
            full_name: fullName.trim(),
            name: fullName.trim(),
            company_name: companyName.trim(),
            company: companyName.trim(),
            signup_source: signupSource,
            signup_detail: signupDetail,
            utm_source: utmMeta.utmSource,
            utm_medium: utmMeta.utmMedium,
            utm_campaign: utmMeta.utmCampaign,
            referrer_url: utmMeta.referrerUrl,
            intended_plan: selectedPlanParam || "growth",
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.session) {
        router.push(
          selectedPlanParam
            ? `/settings?plan=${encodeURIComponent(selectedPlanParam)}`
            : "/dashboard"
        );
        return;
      }

      setConfirmEmailSent(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to create account."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmEmailSent) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-[#2DD4BF]/35 bg-[#11151A] p-7 space-y-4 shadow-2xl text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6 text-[#2DD4BF]" />
        </div>
        <h1 className="text-xl font-extrabold text-white">
          Check your inbox to activate your Cell
        </h1>
        <p className="text-xs text-slate-300 leading-relaxed">
          We sent a 1-click confirmation link to{" "}
          <strong className="text-white font-mono">{email}</strong>. Click it to
          launch your Voicel Command Workspace immediately.
        </p>
        <div className="pt-2">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] px-5 py-2.5 text-xs font-extrabold text-[#0B0D10]"
          >
            <span>Go to Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg rounded-3xl border border-white/12 bg-[#11151A] p-6 sm:p-8 space-y-6 shadow-2xl">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
          <Sparkles className="w-3 h-3" />
          <span>
            {selectedPlanParam
              ? `Voicel Living Cell · ${selectedPlanParam.toUpperCase()}`
              : "Launch Your Revenue Cell"}
          </span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Create your Voicel account
        </h1>
        <p className="text-xs text-slate-400">
          Power Dialer, 6-Channel AI Blitz, and AI Zoe &lt;15s Speed-to-Lead in
          one workspace.
        </p>
      </div>

      <form onSubmit={handleSignup} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-1">
              Your Full Name
            </label>
            <div className="relative">
              <User className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Marcus Vance"
                className="w-full rounded-xl border border-white/12 bg-[#0B0D10] pl-8 pr-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-1">
              Company / Agency Name
            </label>
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Apex Rev Partners"
                className="w-full rounded-xl border border-white/12 bg-[#0B0D10] pl-8 pr-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-1">
            Work Email
          </label>
          <div className="relative">
            <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-xl border border-white/12 bg-[#0B0D10] pl-8 pr-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400 mb-1">
            Password (6+ characters)
          </label>
          <div className="relative">
            <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/12 bg-[#0B0D10] pl-8 pr-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
            />
          </div>
        </div>

        {/* 1-CLICK FOUNDER ATTRIBUTION PILLS */}
        <div className="space-y-2 pt-1">
          <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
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
                  className={`rounded-xl px-3 py-2 text-left text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/45"
                      : "bg-[#0B0D10] text-slate-300 border border-white/10 hover:border-white/25"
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
              className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF] mt-1.5"
            />
          )}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-60 py-3 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Provisioning Living Cell...</span>
            </>
          ) : (
            <>
              <span>Launch My Voicel Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="pt-2 border-t border-white/8 flex items-center justify-between text-xs text-slate-400">
        <span>Already have an account?</span>
        <Link
          href="/login"
          className="font-bold text-[#2DD4BF] hover:underline"
        >
          Sign in →
        </Link>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#0B0D10] text-white flex items-center justify-center px-4 py-12">
      <AttributionTracker />
      <Suspense
        fallback={
          <div className="rounded-2xl border border-white/10 bg-[#11151A] px-5 py-3 text-xs font-mono text-slate-300">
            Loading Voicel Signup...
          </div>
        }
      >
        <SignupFormInner />
      </Suspense>
    </div>
  );
}