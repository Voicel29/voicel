"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

const supabaseAuth =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const LOGIN_PREVIEW_LINES = [
  { num: "(702) 800-5963", city: "Las Vegas · 18/40 cap", state: "CLEAN" },
  { num: "(210) 904-1182", city: "San Antonio · 12/40 cap", state: "CLEAN" },
  { num: "(713) 903-3599", city: "Houston · 22/40 cap", state: "CLEAN" },
];

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!supabaseAuth) {
      router.push("/dashboard");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabaseAuth.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      router.push("/dashboard");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to sign in right now."
      );
      setLoading(false);
    }
  }

  async function handlePasswordReset() {
    setErrorMsg(null);
    setStatusMsg(null);

    const targetEmail = email.trim();
    if (!targetEmail) {
      setErrorMsg("Enter your work email above first to send a reset link.");
      return;
    }

    if (!supabaseAuth) {
      setErrorMsg(
        "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to send password reset emails."
      );
      return;
    }

    setResetLoading(true);
    try {
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/dashboard`
          : undefined;
      const { error } = await supabaseAuth.auth.resetPasswordForEmail(
        targetEmail,
        { redirectTo }
      );
      if (error) {
        setErrorMsg(error.message);
      } else {
        setStatusMsg(`Password reset link sent to ${targetEmail}.`);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to send reset link."
      );
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-72px)] items-center justify-center bg-[#0B0D10] px-4 py-12 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[300px] w-[700px] rounded-full bg-[#2DD4BF]/8 blur-[140px]"
      />

      <div className="relative mx-auto grid w-full max-w-5xl gap-px overflow-hidden rounded-2xl border border-white/12 bg-white/12 shadow-2xl lg:grid-cols-12">
        {/* LEFT TELEMETRY PANEL */}
        <div className="voicel-keep-dark hidden flex-col justify-between bg-[#080A0D] p-8 text-white lg:col-span-5 lg:flex">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 border border-white/15 bg-[#11151A] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              <span className="h-1.5 w-1.5 bg-[#2DD4BF]" />
              <span>VOICEL DIALER SESSION</span>
            </div>

            <h2 className="font-mono text-2xl font-bold leading-snug tracking-tight text-white">
              Your verified queues &amp; local Twilio lines are ready.
            </h2>

            <div className="space-y-2 pt-2">
              {LOGIN_PREVIEW_LINES.map((line) => (
                <div
                  key={line.num}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#11151A] px-3 py-2.5 font-mono text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{line.num}</p>
                    <p className="text-[10px] text-slate-400">{line.city}</p>
                  </div>
                  <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 text-[9px] font-bold tracking-widest text-[#2DD4BF]">
                    {line.state}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <ul className="space-y-2.5 border-t border-white/10 pt-6 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>$0.00 unanswered ring recording</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>Permanent $0 Supabase phone lookup cache</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>4-Phone SMS Blitz Safe Launcher</span>
            </li>
          </ul>
        </div>

        {/* RIGHT SIGN-IN FORM PANEL */}
        <div className="bg-[#11151A] p-7 sm:p-10 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 00 ] // Sign in
              </p>
              <h1 className="mt-2 font-mono text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Log in to Voicel
              </h1>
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

          {statusMsg && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 py-2.5 text-xs text-[#2DD4BF]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <form onSubmit={handleSignIn} className="mt-6 space-y-4">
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
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-3 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#2DD4BF]"
                />
              </div>
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="voicel-password"
                  className="font-mono text-[11px] uppercase tracking-wider text-slate-300"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={resetLoading}
                  className="font-mono text-[11px] text-[#2DD4BF] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {resetLoading ? "Sending..." : "Forgot password?"}
                </button>
              </div>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="voicel-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-3 pl-10 pr-10 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#2DD4BF]"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2DD4BF] py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? "Signing in..." : "Sign in to Dialer"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-white/8 pt-5">
            <Link
              href="/dashboard"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-[#0B0D10] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1A2027]"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>Open Live Workspace Preview</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#2DD4BF]" />
            </Link>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-400">
              <span>
                Don&apos;t have a workspace?{" "}
                <Link
                  href="/signup"
                  className="font-semibold text-[#2DD4BF] hover:underline"
                >
                  Try Free →
                </Link>
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>Supabase Auth</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}