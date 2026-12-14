"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Building2,
  Check,
  Dna,
  Radio,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";

const CELL_ORGANELLES = [
  {
    code: "01",
    tag: "THE NUCLEUS",
    title: "One Offer Brain Powers Every Channel",
    body: "In biology, the nucleus holds the DNA that directs the entire cell. In Voicel, you enter your core offer, ICP, pain points, proof stats, and booking link once—and that single Nucleus automatically cooks platform-native outreach across 6 channels, live Power Dialer scripts, and AI Zoe's inbound voice brain.",
    icon: Dna,
  },
  {
    code: "02",
    tag: "THE MEMBRANE",
    title: "Reputation, Carrier & Velocity Protection",
    body: "A living cell survives because its membrane filters what enters and leaves. Voicel scrubs lists against a permanent $0-duplicate carrier cache to separate Mobile vs. Landline, matches local-presence area codes, and enforces daily rate guards across SMS, WhatsApp, IG, FB, TikTok, and Email.",
    icon: ShieldCheck,
  },
  {
    code: "03",
    tag: "THE RECEPTORS",
    title: "6-Channel Outbound + Sub-15s AI Zoe",
    body: "While your team attacks segmented lists through the Power Dialer and 6-Channel AI Blitz Studio, AI Zoe watches your Facebook Lead Ads, web forms, and webhooks 24/7—calling new inquiries in under 15 seconds to qualify intent and lock appointments onto your calendar.",
    icon: Bot,
  },
];

const OPERATING_PRINCIPLES = [
  {
    title: "Zero Blank-Page Friction",
    desc: "Reps shouldn't burn two hours a morning writing cold DMs or blasting copy-paste spam. Select any segmented list and let the AI Message Cooker shape Openers, Follow-Ups, and Closers to the exact channel.",
  },
  {
    title: "AI Zoe Included — Pay Only Raw Usage",
    desc: "Speed-to-lead shouldn't cost a $1,500/mo agency add-on. AI Zoe is built into every Voicel plan; you simply top up your Usage Wallet for the raw minutes used and the local cell numbers you rent.",
  },
  {
    title: "Never Pay Twice for the Same Data",
    desc: "Carrier validation runs once at $0.004 per new number and caches permanently in E.164 format so repeat imports resolve at $0.000 forever—and answer-only call recording bills $0 on unanswered rings.",
  },
  {
    title: "True Multi-Cell Isolation for Agencies",
    desc: "Agencies shouldn't juggle twelve browser profiles. Every client operates as an isolated Living Cell—swap views in 1 click, clone winning vertical Blueprints in 10 seconds, or return to House View anytime.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-[#0B0D10] text-white">
      {/* =========================================================
          [ 00 ] // EDITORIAL HERO — THE MEANING OF VOICEL
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 px-4 pt-20 pb-20 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-85 w-205 rounded-full bg-[#2DD4BF]/10 blur-[150px]"
        />

        <div className="relative mx-auto max-w-5xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 00 ] {"//"} About Voicel · Voice + Living Cell
          </p>

          <h1 className="mt-6 font-mono text-4xl font-bold leading-[1.05] tracking-tighter text-white sm:text-6xl lg:text-7xl">
            Built like a <span className="text-[#2DD4BF]">living cell.</span>{" "}
            Engineered to book calendars.
          </h1>

          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <p className="lg:col-span-7 text-base sm:text-lg leading-relaxed text-slate-300">
              <strong className="text-white">Voicel</strong> stands for{" "}
              <span className="text-[#2DD4BF] font-semibold">Voice + Cell</span>{" "}
              — representing both direct mobile communication and the biology of
              a self-contained living cell. Instead of duct-taping a dialer, a
              CSV scrubber, five social DM tabs, and an overpriced voice bot
              together, Voicel unifies outbound velocity and sub-15-second
              inbound speed-to-lead inside one organism.
            </p>

            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-3">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-[#2DD4BF]">
                <span>{"//"} Etymology</span>
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div className="space-y-2 text-xs text-slate-300">
                <p>
                  <strong className="text-white font-mono">VOICE:</strong>{" "}
                  Local-presence Power Dialing + sub-15s AI Zoe inbound voice
                  qualification.
                </p>
                <p>
                  <strong className="text-white font-mono">
                    CELL (TELEPHONY):
                  </strong>{" "}
                  Verified mobile routing, rented local area-code lines &amp;
                  6-channel messaging.
                </p>
                <p>
                  <strong className="text-white font-mono">
                    CELL (BIOLOGY):
                  </strong>{" "}
                  Isolated living workspaces powered by one central Offer
                  Nucleus.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          4-STAT ARCHITECTURE STRIP
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl divide-y divide-white/8 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {[
            {
              val: "1 Nucleus",
              sub: "Single offer brain feeds every script, DM & AI call.",
              icon: Dna,
            },
            {
              val: "6 Channels",
              sub: "SMS, WhatsApp, IG, FB, TikTok & Email cooked by AI.",
              icon: Zap,
            },
            {
              val: "< 15 Sec",
              sub: "AI Zoe inbound speed-to-lead qualification & booking.",
              icon: Bot,
            },
            {
              val: "$0 Seat Tax",
              sub: "AI Zoe included in plan — pay only raw minutes & lines.",
              icon: Wallet,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.val} className="px-2 py-8 sm:px-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-3xl font-bold tracking-tighter text-white">
                    {item.val}
                  </span>
                  <Icon className="h-4 w-4 text-[#2DD4BF]" />
                </div>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
                  {item.sub}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================
          [ 01 ] // ANATOMY OF A VOICEL LIVING CELL
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] {"//"} Cellular Anatomy
          </p>
          <h2 className="mt-4 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            How every workspace{" "}
            <span className="text-[#2DD4BF]">thinks, protects, and books.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 lg:grid-cols-3">
            {CELL_ORGANELLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.code}
                  className="bg-[#11151A] p-8 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#2DD4BF]">
                        [ {item.code} ] {"//"} {item.tag}
                      </span>
                      <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <h3 className="font-mono text-xl font-bold tracking-tight text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-400">
                      {item.body}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/8 font-mono text-[11px] text-slate-400">
                    Isolated per workspace Cell
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 02 ] // OPERATING PRINCIPLES & AGENCY MULTI-CELL VISION
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl grid gap-12 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
              [ 02 ] {"//"} Engineering Philosophy
            </p>
            <h2 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
              Why we killed per-seat AI bloat and fragmented tabs.
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Most outbound and speed-to-lead stacks punish growing teams twice:
              first by charging steep markups on every AI minute and carrier
              lookup, and second by forcing reps to manually rewrite messages
              across six disconnected channels.
            </p>

            <div className="rounded-2xl border border-[#2DD4BF]/30 bg-[#11151A] p-5 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Building2 className="h-4 w-4" />
                <span>Built for House Teams &amp; Multi-Client Agencies</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                Run a single high-output House Cell on Growth or Scale, or
                unlock unlimited isolated Client Cells on Agency—swapping entire
                client environments in 1 click without a single lead, note,
                file, or caller ID ever crossing accounts.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
            {OPERATING_PRINCIPLES.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl border border-white/8 bg-[#11151A] p-6 space-y-2.5"
              >
                <div className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#2DD4BF]/15 text-[#2DD4BF]">
                  <Check className="h-4 w-4" />
                </div>
                <h3 className="font-mono text-base font-bold text-white">
                  {p.title}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                  {p.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // FINAL CTA BAND
          ========================================================= */}
      <section className="bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center space-y-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] {"//"} Step Inside Voicel
          </p>
          <h2 className="font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Configure your Nucleus once.{" "}
            <span className="text-[#2DD4BF]">Scale every channel.</span>
          </h2>
          <p className="mx-auto max-w-xl text-sm sm:text-base text-slate-400">
            Explore the live interactive workspace right now or spin up your
            own Living Cell in under two minutes.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-7 py-3.5 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Launch Your Cell</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] hover:bg-[#1A2027] px-7 py-3.5 text-sm font-semibold text-white"
            >
              <Radio className="h-4 w-4 text-[#2DD4BF]" />
              <span>Preview Live Workspace</span>
              <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}