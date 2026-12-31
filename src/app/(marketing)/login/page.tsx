"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Building2,
  Check,
  Dna,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Radio,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";
import { useWhiteLabel } from "@/context/WhiteLabelContext";

const CELL_CHECKLIST = [
  "Offer Nucleus — 1 offer brain feeds all 6 channels & voice",
  "6-Channel AI Blitz Cooker (SMS, WA, IG, FB, TikTok & Email)",
  "AI Zoe (<15s Speed-to-Lead) included — pay only raw usage",
  "Slide-over Lead Cards with socials, touch notes & file vault",
  "Agency 1-Click Client Cell swap + $0-duplicate carrier cache",
];

export default function LoginPage() {
  const router = useRouter();
  const { brand, isWhiteLabeled } = useWhiteLabel();
  const accent = isWhiteLabeled && brand ? brand.accentHex : "#2DD4BF";
  const brandName =
    isWhiteLabeled && brand ? brand.brandName : "Voicel";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const sb = getBrowserSupabase();
      if (sb) {
        const { error } = await sb.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          setSubmitting(false);
          return;
        }
      }
      router.push("/dashboard");
    } catch {
      router.push("/dashboard");
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#0B0D10] px-4 py-12 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-190 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
      />

      <div className="relative mx-auto grid w-full max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-[#11151A] shadow-2xl lg:grid-cols-12">
        {/* LEFT 6 COLS: LIVING CELL OS BRIEFING (NOW SEAMLESS IN BOTH LIGHT & DARK MODE) */}
        <div className="flex flex-col justify-between gap-8 border-b border-white/8 bg-[#0E1217] p-8 sm:p-10 lg:col-span-6 lg:border-b-0 lg:border-r">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#11151A] px-3 py-1">
              {isWhiteLabeled && brand?.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.logoUrl} alt={brandName} className="h-5 w-5 rounded object-contain" />
              ) : (
                <span
                  className="h-6 w-6 rounded-md flex items-center justify-center text-[10px] font-black text-[#0B0D10]"
                  style={{ backgroundColor: accent }}
                >
                  {brandName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                [ AUTH ] {"//"} {brandName} WORKSPACE
              </span>
            </div>

            <h1 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
              Step back inside{" "}
              <span style={{ color: accent }}>your active Cell.</span>
            </h1>

            <p className="text-sm leading-relaxed text-slate-400">
              Your segmented lead lists, Offer Nucleus, 6-Channel AI Blitz
              queues, rented local number pools, and AI Zoe inbound calendar
              bookings are synced and ready.
            </p>

            <ul className="space-y-3 pt-2 text-xs font-medium text-slate-200">
              {CELL_CHECKLIST.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Mini Organelle Status Strip */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/8 font-mono text-[10px]">
            <div className="rounded-xl border border-white/8 bg-[#11151A] p-2.5 space-y-1">
              <Dna className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <p className="font-bold text-white">Nucleus</p>
              <p className="text-slate-400">Offer Brain</p>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#11151A] p-2.5 space-y-1">
              <Zap className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <p className="font-bold text-white">6-Ch Blitz</p>
              <p className="text-slate-400">AI Cooker</p>
            </div>
            <div className="rounded-xl border border-white/8 bg-[#11151A] p-2.5 space-y-1">
              <Bot className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <p className="font-bold text-white">AI Zoe</p>
              <p className="text-slate-400">&lt;15s Intake</p>
            </div>
          </div>
        </div>

        {/* RIGHT 6 COLS: SIGN-IN FORM */}
        <div className="p-8 sm:p-10 lg:col-span-6 flex flex-col justify-center bg-[#11151A]">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#2DD4BF]">
              Workspace Sign In
            </p>
            <h2 className="font-mono text-2xl font-bold tracking-tight text-white">
              Log in to {brandName}
            </h2>
            {!isWhiteLabeled && (
              <p className="text-xs text-slate-400">
                Don&apos;t have a Cell yet?{" "}
                <Link
                  href="/signup"
                  className="font-semibold text-[#2DD4BF] hover:underline"
                >
                  Create your workspace →
                </Link>
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-semibold text-slate-300">
                Work Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pl-10 pr-3.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="font-semibold text-slate-300">Password</label>
                <span className="text-[11px] text-slate-400">
                  Supabase SSL Protected
                </span>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-white/10 bg-[#0B0D10] py-2.5 pl-10 pr-10 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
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
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl disabled:opacity-50 py-3 text-xs font-extrabold text-[#0B0D10] transition-colors cursor-pointer shadow-xs"
              style={{ backgroundColor: accent }}
            >
              <span>
                {submitting ? "Signing in..." : "Enter Workspace Cell"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {!isWhiteLabeled && <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/8" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
              or instant sandbox
            </span>
            <div className="h-px flex-1 bg-white/8" />
          </div>}

          {!isWhiteLabeled && <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0E1217] hover:bg-[#1A2027] py-2.5 px-3 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Radio className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>House View Demo</span>
            </button>

            <button
              type="button"
              onClick={() => router.push("/agency")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0E1217] hover:bg-[#1A2027] py-2.5 px-3 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>Agency Cells Demo</span>
            </button>
          </div>}

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF]" />
            <span>Isolated multi-cell workspace architecture</span>
          </div>
        </div>
      </div>
    </div>
  );
}