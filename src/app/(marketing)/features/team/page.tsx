"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Download,
  Headphones,
  Layers,
  Mic,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";

const FLOOR_REPS = [
  {
    initials: "AL",
    name: "Arnold Lemuz",
    lead: "Marcus Vance · Vegas Desert Homes",
    status: "On a call",
    live: true,
    duration: "3m 18s",
  },
  {
    initials: "MR",
    name: "Marcus Rivera",
    lead: "Clark County Sellers Queue",
    status: "Dialing",
    live: false,
    duration: "24m",
  },
  {
    initials: "EV",
    name: "Elena Vance",
    lead: "Joshua Miller · Houston Home Buyers",
    status: "On a call",
    live: true,
    duration: "1m 44s",
  },
  {
    initials: "DB",
    name: "Daniel Brooks",
    lead: "Texas Roofing & Solar Follow-Up",
    status: "4-Phone SMS",
    live: false,
    duration: "14 sent",
  },
];

const TEAM_MODULES = [
  {
    code: "01",
    eyebrow: "EDITABLE REP QUOTAS",
    title: "Live daily dial, connect, talk-minute, and meeting pacing.",
    body: "Set daily and weekly targets across outbound dials, live connects, talk minutes, booked appointments, and 4-Phone SMS touches. Reps see live progress bars advance after every disposition.",
    bullets: [
      "Editable workspace quotas in two clicks from Analytics",
      "7-day velocity bar charts toggling Dials/Connects vs. Talk Minutes",
      "5-stage conversion funnel from imported CSVs to booked deals",
    ],
    icon: Target,
  },
  {
    code: "02",
    eyebrow: "ANSWER-ONLY AUDIO COACHING",
    title: "Review real connected conversations—never scrub dead ringing.",
    body: "Because Voicel runs record-from-answer-dual on Twilio, every saved clip in your Calls tab starts the moment a human answers. Filter by outcome pill and coach at 1.25x, 1.5x, or 2x speed.",
    bullets: [
      "Segmented outcome pills (Meeting Booked, Interested, Callback, VM)",
      "Browser audio scrubber with 1x → 2x speed controls",
      "$0.00 wasted recording charges on unanswered call attempts",
    ],
    icon: Mic,
  },
  {
    code: "03",
    eyebrow: "SHARED METRO NUMBER POOLS",
    title: "Group Twilio Caller IDs by market, pod, or agency client.",
    body: "Organize local-presence numbers by metro (702, 210, 713, 602) and share healthy pools across reps—while daily per-line caps guarantee nobody accidentally hammers a shared Caller ID.",
    bullets: [
      "Group filters & instant search across dozens of BYOC lines",
      "7-day connect-rate leaderboard highlights top-performing area codes",
      "1-click daily counter reset or pause/resume per individual line",
    ],
    icon: Radio,
  },
  {
    code: "04",
    eyebrow: "UNIFIED $0 CACHE & CSV AUDITS",
    title: "Scrub a market list once across your entire organization.",
    body: "PhoneValidator v5 results live in your shared Supabase phone_lookup_cache table, so overlapping lists uploaded by different reps resolve at $0. Export filtered call logs to CSV anytime.",
    bullets: [
      "Workspace-wide E.164 deduplication & permanent line-type badges",
      "Shared live call scripts & 4 conversational SMS templates",
      "1-click CSV export of dispositions, notes & client call reports",
    ],
    icon: Layers,
  },
];

const ROLES = [
  {
    role: "Setters & SDRs",
    tag: "Hourly dial & SMS throughput",
    points: [
      "Work pre-scrubbed Call-Only or Mobile queues with [1]–[4] hotkeys",
      "Zero manual Caller ID picking—local presence rotates automatically",
      "Collapsible script drawer & 1-click SMS angle cycling",
    ],
  },
  {
    role: "Closers & Acquisitions",
    tag: "High-intent callbacks & deals",
    points: [
      "Dedicated Call Follow-Up & Interested smart lists on Home dashboard",
      "2-Line Business Strip with website, Google reviews & prior notes",
      "Instant answer-only recording playback before dialing a callback",
    ],
  },
  {
    role: "Managers & Agency Owners",
    tag: "Funnel conversion & BYOC margins",
    points: [
      "Real-time visibility into connect rates, talk time & booked meetings",
      "0% Voicel carrier minute tax as rep headcount scales to 10 or unlimited",
      "1-click filtered CSV exports for weekly client reporting",
    ],
  },
];

export default function FeaturesTeamPage() {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<"1x" | "1.5x" | "2x">("1.5x");

  return (
    <div>
      {/* =========================================================
          [ 00 ] // SPLIT HERO + MACOS LIVE FLOOR MONITOR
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
                TEAM &amp; AGENCY OPERATIONS
              </span>
            </div>

            <h1 className="mt-8 font-mono text-4xl font-bold leading-[1.04] tracking-tighter text-white sm:text-6xl">
              Run an accountable outbound floor{" "}
              <span className="text-[#2DD4BF]">without seat bloat.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              From a 3-seat Growth desk ($697) to 10-seat Scale ($997) or
              unlimited-seat Enterprise ($1,997), Voicel aligns every rep around
              live daily quotas, answer-only recordings, shared Twilio pools,
              and a unified $0 phone cache.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup?plan=scale"
                className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02]"
              >
                <span>Launch Your Team</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#11151A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                <span>Compare Seat Tiers</span>
                <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>

          {/* Right macOS Live Monitor & Audio Scrubber Window */}
          <div className="min-w-0">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-6 shadow-2xl">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
                <div className="flex items-center justify-between border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <p className="font-mono text-[11px] text-slate-400">
                    Voicel | Floor Monitor &amp; Coaching
                  </p>
                  <span className="font-mono text-[10px] text-[#2DD4BF]">
                    4 online
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <ul className="divide-y divide-white/8 rounded-lg border border-white/8 bg-[#11151A]">
                    {FLOOR_REPS.map((rep) => (
                      <li
                        key={rep.name}
                        className="flex items-center gap-3 px-3 py-2.5"
                      >
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/8 font-mono text-[10px] font-bold text-white">
                          {rep.initials}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white">
                            {rep.name}
                          </p>
                          <p className="truncate text-[10px] text-slate-400">
                            {rep.lead}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            rep.live
                              ? "bg-[#2DD4BF]/15 text-[#2DD4BF]"
                              : "border border-white/10 text-slate-400"
                          }`}
                        >
                          {rep.live && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF] animate-pulse" />
                          )}
                          <span>{rep.status}</span>
                        </span>
                        <span className="hidden w-12 text-right font-mono text-[10px] tabular-nums text-slate-400 sm:block">
                          {rep.duration}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Answer-Only Audio Coaching Bar */}
                  <div
                    id="coaching"
                    className="rounded-lg border border-[#2DD4BF]/35 bg-[#11151A] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                        <Headphones className="h-3.5 w-3.5" />
                        Answer-Only Recording Review
                      </span>
                      <div className="flex items-center gap-1">
                        {(["1x", "1.5x", "2x"] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSpeed(s)}
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold cursor-pointer ${
                              speed === s
                                ? "bg-[#2DD4BF] text-[#0B0D10]"
                                : "bg-[#0B0D10] text-slate-400"
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPlaying((v) => !v)}
                        aria-label="Toggle sample playback"
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#2DD4BF] text-[#0B0D10] cursor-pointer"
                      >
                        {playing ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        )}
                      </button>
                      <div className="flex-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div className="h-full w-3/5 rounded-full bg-[#2DD4BF]" />
                        </div>
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-slate-300">
                        1:58 / 3:18
                      </span>
                    </div>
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
              val: "Unlimited",
              label: "Enterprise rep seats with 0% carrier minute markup.",
              icon: Users,
            },
            {
              val: "5-Stage",
              label: "Live conversion funnel from loaded CSV to booked meeting.",
              icon: BarChart3,
            },
            {
              val: "$0 Cache",
              label: "Workspace-wide E.164 phone lookup deduplication.",
              icon: ShieldCheck,
            },
            {
              val: "1-Click",
              label: "Filtered CSV exports for client & campaign reporting.",
              icon: Download,
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.val} className="px-2 py-9 sm:px-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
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
          [ 01 ] // TEAM MANAGEMENT 2x2 GAP-PX GRID
          ========================================================= */}
      <section
        id="pools"
        className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] // Team &amp; Agency Architecture
          </p>
          <h2 className="mt-4 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Visibility for managers.{" "}
            <span className="text-[#2DD4BF]">Pure speed for reps.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-2">
            {TEAM_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div key={mod.code} className="bg-[#11151A] p-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[#2DD4BF]">
                      [ {mod.code} ] // {mod.eyebrow}
                    </span>
                    <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="font-mono text-xl font-bold tracking-tight text-white">
                    {mod.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {mod.body}
                  </p>
                  <ul className="space-y-2.5 border-t border-white/8 pt-4 text-xs text-slate-200">
                    {mod.bullets.map((b) => (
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
          [ 02 ] // ROLE-BY-ROLE 3-COLUMN GAP-PX GRID
          ========================================================= */}
      <section className="border-b border-white/8 bg-[#11151A]/45 px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 02 ] // Built for every seat
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Tailored for every role{" "}
            <span className="text-[#2DD4BF]">on your floor.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 lg:grid-cols-3">
            {ROLES.map((r) => (
              <div key={r.role} className="bg-[#0B0D10] p-8 space-y-4">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#2DD4BF]">
                    {r.tag}
                  </p>
                  <h3 className="mt-2 font-mono text-2xl font-bold tracking-tight text-white">
                    {r.role}
                  </h3>
                </div>
                <ul className="space-y-3 border-t border-white/8 pt-4 text-sm text-slate-300">
                  {r.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <span className="mt-2 h-px w-3 shrink-0 bg-[#2DD4BF]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          [ 03 ] // CTA BAND
          ========================================================= */}
      <section className="bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 03 ] // Start dialing together
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Pick your seat tier and{" "}
            <span className="text-[#2DD4BF]">onboard in 15 minutes.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Growth ($697 · 3 seats), Scale ($997 · 10 seats), and Enterprise
            ($1,997 · Unlimited seats). Month to month.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>View Pricing</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <span>Open Live Workspace</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}