"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Building2,
  Check,
  Copy,
  Dna,
  Headphones,
  Mic,
  Pause,
  Play,
  Radio,
  Target,
  Users,
} from "lucide-react";

const DEMO_CELLS = [
  {
    id: "house",
    name: "Voicel House View",
    type: "House Master Cell",
    accent: "#2DD4BF",
    offer: "6-Channel AI Blitz + Sub-15s AI Zoe Inbound Booking Cell",
    leads: 412,
    booked: 19,
    cells: 4,
    zoeMins: "342m",
  },
  {
    id: "roofing",
    name: "Silver State Roofing & Solar",
    type: "Client Cell · $3,500/mo Retainer",
    accent: "#38BDF8",
    offer: "Free 15-min drone roof inspection + zero-down storm claim check",
    leads: 680,
    booked: 27,
    cells: 5,
    zoeMins: "490m",
  },
  {
    id: "medspa",
    name: "Alamo Luxe MedSpa",
    type: "Client Cell · $3,000/mo Retainer",
    accent: "#A78BFA",
    offer: "$99 VIP New-Patient Skin Assessment + $150 treatment voucher",
    leads: 530,
    booked: 34,
    cells: 3,
    zoeMins: "285m",
  },
];

const TEAM_MODULES = [
  {
    code: "01",
    eyebrow: "1-CLICK AGENCY CELL SWAP",
    title: "Click any client—reload the entire OS into their isolated Cell.",
    body: "Agencies shouldn't juggle twelve browser profiles or risk texting Client A's pitch to Client B's leads. Select any Client Cell in the top bar and Voicel reloads leads, Lead Card files, Offer Nucleus, 6-Channel Blitz queues, rented local lines, and AI Zoe—with a 1-click button back to House View.",
    bullets: [
      "Strict biological workspace isolation across leads, notes & files",
      "Persistent 'Back to House View' banner whenever inside a Client Cell",
      "Portfolio rollup tracking client MRR, booked meetings & wallet minutes",
    ],
    icon: Building2,
  },
  {
    code: "02",
    eyebrow: "10-SECOND BLUEPRINT CLONING",
    title: "Turn a winning vertical into a repeatable client onboarding engine.",
    body: "Once your Roofing, MedSpa, Solar, or Real Estate Cell is booking appointments, clone its entire Blueprint in 10 seconds. Your new client workspace spins up pre-loaded with the vertical's Offer Nucleus, 6-Channel AI Blitz angles, and AI Zoe qualification flow.",
    bullets: [
      "Duplicates Offer Nucleus DNA, persuasion angles & Zoe rules in 1 click",
      "Onboard new retainer clients in minutes instead of days",
      "Unlimited Client Cells & unlimited rep seats on Agency ($1,997/mo)",
    ],
    icon: Copy,
  },
  {
    code: "03",
    eyebrow: "ANSWER-ONLY AUDIO COACHING",
    title: "Review real connected conversations—never scrub dead ringing.",
    body: "Because Voicel initiates dual-channel recording strictly on live pickup, every saved clip in your Calls log starts the second a human answers. Filter by outcome pill and coach reps or audit AI Zoe transcripts at 1x, 1.5x, or 2x speed.",
    bullets: [
      "Segmented outcome pills (Meeting Booked, Interested, Callback, VM)",
      "Turn-by-turn AI Zoe inbound qualification transcripts & fit scores",
      "$0.00 wasted recording charges on unanswered outbound rings",
    ],
    icon: Mic,
  },
  {
    code: "04",
    eyebrow: "REP QUOTAS & ISOLATED POOLS",
    title: "Live daily floor pacing with dedicated local area-code pools.",
    body: "Set daily targets across outbound dials, live connects, talk minutes, and booked appointments while organizing rented local-presence phone numbers per territory or per Client Cell—protected automatically by daily Membrane caps.",
    bullets: [
      "Editable daily rep quotas & 5-stage conversion funnel analytics",
      "Per-client inbound webhook URLs for Facebook Lead Ads & web forms",
      "1-click filtered CSV exports for weekly client accountability reports",
    ],
    icon: Target,
  },
];

const ROLES = [
  {
    role: "Agency Founders & Operators",
    tag: "Multi-client fulfillment out of 1 login",
    points: [
      "Swap between internal House View and unlimited Client Cells in 1 click",
      "Clone proven vertical Blueprints to launch new retainers in 10 seconds",
      "AI Zoe included per Cell — clients or wallet cover raw minutes & lines",
    ],
  },
  {
    role: "Outbound Setters & SDRs",
    tag: "6-Channel Blitz + Power Dialer speed",
    points: [
      "Select any segmented list and let AI cook SMS, WA, IG, FB, TT & Email",
      "Power-dial verified queues with [1]–[4] hotkeys & 3s auto-advance",
      "1-Click Channel Waterfall routes landlines straight into social DM Blitz",
    ],
  },
  {
    role: "Closers & Account Managers",
    tag: "Booked calendars & full Lead Cards",
    points: [
      "Wake up to qualified appointments booked overnight by sub-15s AI Zoe",
      "Open slide-over Lead Cards with socials, touch history & file audits",
      "Scrub answer-only call recordings at 1.5x speed before key callbacks",
    ],
  },
];

export default function FeaturesTeamPage() {
  const [selectedCellIdx, setSelectedCellIdx] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<"1x" | "1.5x" | "2x">("1.5x");

  const activeDemoCell = DEMO_CELLS[selectedCellIdx] || DEMO_CELLS[0];

  return (
    <div className="bg-[#0B0D10] text-white">
      {/* =========================================================
          [ 00 ] // SPLIT HERO + INTERACTIVE AGENCY CELL SWITCHER
          ========================================================= */}
      <section className="relative overflow-hidden border-b border-white/8 bg-[#0B0D10] px-4 pt-16 pb-16 sm:px-6 sm:pt-24 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-85 w-205 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 border border-white/20 bg-[#11151A] px-3 py-1">
              <span className="h-2 w-2 bg-[#2DD4BF]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-white">
                [ 00 ] {"//"} AGENCY CLIENT CELLS &amp; TEAM OPS
              </span>
            </div>

            <h1 className="mt-8 font-mono text-4xl font-bold leading-[1.04] tracking-tighter text-white sm:text-6xl">
              Swap client workspaces in{" "}
              <span className="text-[#2DD4BF]">one click.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              Run an internal sales floor on Growth ($697) or Scale ($997)—or
              unlock unlimited isolated{" "}
              <strong className="text-slate-200">Client Cells</strong> on Agency
              ($1,997) to reload leads, Offer Nucleus, 6-Channel AI Blitz, and
              AI Zoe per client in one click.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup?plan=agency"
                className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-6 py-3 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02]"
              >
                <span>Launch Agency OS</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/agency"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#11151A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                <span>Preview Live Agency View</span>
                <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>

          {/* Right Interactive macOS Agency Cell Switcher & Coaching Window */}
          <div className="min-w-0">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-5 shadow-2xl">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
                <div className="flex items-center justify-between border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>
                  <p className="font-mono text-[11px] text-slate-400">
                    Voicel {"//"} 1-Click Living Cell Switcher
                  </p>
                  {selectedCellIdx !== 0 ? (
                    <button
                      type="button"
                      onClick={() => setSelectedCellIdx(0)}
                      className="inline-flex items-center gap-1 rounded bg-white/10 hover:bg-white/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF] cursor-pointer"
                    >
                      <ArrowLeft className="h-2.5 w-2.5" />
                      <span>House View</span>
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] text-[#2DD4BF]">
                      House Active
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-3.5">
                  {/* Cell Switcher Tabs */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {DEMO_CELLS.map((cell, idx) => {
                      const active = idx === selectedCellIdx;
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          onClick={() => setSelectedCellIdx(idx)}
                          className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? "border-[#2DD4BF]/55 bg-[#1A2027]"
                              : "border-white/8 bg-[#11151A] hover:border-white/18"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: cell.accent }}
                            />
                            <span className="truncate font-mono text-[11px] font-bold text-white">
                              {cell.name}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[10px] text-slate-400">
                            {cell.booked} booked · {cell.cells} lines
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Isolated Cell Snapshot */}
                  <div className="rounded-xl border border-white/8 bg-[#11151A] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-white">
                          {activeDemoCell.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {activeDemoCell.type}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                        <Dna className="h-3 w-3" /> Isolated DNA
                      </span>
                    </div>

                    <p className="rounded-lg border border-white/8 bg-[#0B0D10] p-2.5 text-xs text-slate-200">
                      Nucleus Offer: {activeDemoCell.offer}
                    </p>

                    <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
                      <div className="rounded-lg bg-[#0B0D10] py-2">
                        <p className="font-bold text-white">
                          {activeDemoCell.leads}
                        </p>
                        <p className="text-[9px] text-slate-400">LEADS</p>
                      </div>
                      <div className="rounded-lg bg-[#0B0D10] py-2">
                        <p className="font-bold text-[#2DD4BF]">
                          {activeDemoCell.booked}
                        </p>
                        <p className="text-[9px] text-slate-400">BOOKED</p>
                      </div>
                      <div className="rounded-lg bg-[#0B0D10] py-2">
                        <p className="font-bold text-white">
                          {activeDemoCell.cells}
                        </p>
                        <p className="text-[9px] text-slate-400">CELLS</p>
                      </div>
                      <div className="rounded-lg bg-[#0B0D10] py-2">
                        <p className="font-bold text-white">
                          {activeDemoCell.zoeMins}
                        </p>
                        <p className="text-[9px] text-slate-400">ZOE MINS</p>
                      </div>
                    </div>
                  </div>

                  {/* Answer-Only Audio Coaching Bar */}
                  <div className="rounded-xl border border-[#2DD4BF]/35 bg-[#11151A] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                        <Headphones className="h-3.5 w-3.5" />
                        Answer-Only Call &amp; AI Zoe Audio Review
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
              val: "1-Click",
              label: "Swap between Agency Client Cells & internal House View.",
              icon: Building2,
            },
            {
              val: "10 sec",
              label: "Clone a winning vertical Cell Blueprint for a new client.",
              icon: Copy,
            },
            {
              val: "Unlimited",
              label: "Client Cells & rep seats on the $1,997/mo Agency plan.",
              icon: Users,
            },
            {
              val: "< 15s",
              label: "Dedicated AI Zoe inbound webhook per isolated Client Cell.",
              icon: Bot,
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
          [ 01 ] // AGENCY & TEAM ARCHITECTURE (2x2 GAP-PX GRID)
          ========================================================= */}
      <section
        id="pools"
        className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] {"//"} Agency &amp; Floor Architecture
          </p>
          <h2 className="mt-4 max-w-3xl font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Multi-client isolation for agencies.{" "}
            <span className="text-[#2DD4BF]">Pure speed for reps.</span>
          </h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:grid-cols-2">
            {TEAM_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div key={mod.code} className="bg-[#11151A] p-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[#2DD4BF]">
                      [ {mod.code} ] {"//"} {mod.eyebrow}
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
            [ 02 ] {"//"} Built For Every Seat
          </p>
          <h2 className="mt-4 font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Tailored for every role{" "}
            <span className="text-[#2DD4BF]">on your desk.</span>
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
            [ 03 ] {"//"} Deploy Your Floor Or Agency
          </p>
          <h2 className="mt-6 font-mono text-4xl font-bold tracking-tighter text-white sm:text-6xl">
            Pick your Cell tier and{" "}
            <span className="text-[#2DD4BF]">launch in minutes.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Growth ($697 · 3 seats), Scale ($997 · 10 seats), and Agency
            Multi-Cell ($1,997 · Unlimited Client Cells &amp; seats).
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-6 py-3 text-sm font-extrabold text-[#0B0D10] transition-transform hover:scale-[1.02]"
            >
              <span>Compare Plans</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/agency"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#11151A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <Radio className="h-4 w-4 text-[#2DD4BF]" />
              <span>Open Live Agency View</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}