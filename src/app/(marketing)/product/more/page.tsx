"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Database,
  FileSpreadsheet,
  Filter,
  Layers,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";

type PreviewMode = "verify" | "sms" | "zoe";

const VERIFY_SAMPLE = [
  {
    company: "Vegas Desert Home Buyers",
    phone: "+1 (702) 861-2056",
    carrier: "T-Mobile USA",
    badge: "Mobile · SMS Ready",
    cost: "$0.000 · Cached",
    tone: "text-[#2DD4BF] bg-[#2DD4BF]/15",
  },
  {
    company: "Silver State Roofing & Solar",
    phone: "+1 (725) 278-1138",
    carrier: "AT&T Wireline",
    badge: "Landline · Call Only",
    cost: "$0.004 · Live",
    tone: "text-slate-200 bg-white/8",
  },
  {
    company: "Alamo Metro Builders",
    phone: "+1 (210) 555-0199",
    carrier: "Disconnected",
    badge: "Invalid · Quarantined",
    cost: "$0.004 · Live",
    tone: "text-rose-300 bg-rose-500/15",
  },
];

const SIM_DEVICES = [
  { label: "Phone 1 · Main SIM", sent: 12, cap: 20, state: "Active Next" },
  { label: "Phone 2 · Backup SIM", sent: 11, cap: 20, state: "Healthy" },
  { label: "Phone 3 · Local NV", sent: 14, cap: 20, state: "Healthy" },
  { label: "Phone 4 · Local TX", sent: 9, cap: 20, state: "Healthy" },
];

export default function ProductMorePage() {
  const [mode, setMode] = useState<PreviewMode>("verify");

  return (
    <div>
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
                CRM · $0 CACHE VERIFY · 4-PHONE SMS · AI ZOE
              </span>
            </div>

            <h1 className="mt-8 font-mono text-4xl font-bold leading-[1.04] tracking-tighter text-white sm:text-6xl">
              Clean carrier data in.{" "}
              <span className="text-[#2DD4BF]">Multi-channel</span> deals out.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              Everything surrounding your dialer lives natively inside Voicel:
              batch carrier verification with permanent $0 duplicate caching,
              human-paced 4-Phone SMS rotation, RFC-4180 CSV auto-mapping, and
              AI Zoe speed-to-lead.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10] transition-transform hover:scale-[1.02]"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#11151A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                <span>Open Live Workspace</span>
                <ArrowUpRight className="h-4 w-4 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>

          <div className="min-w-0">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#11151A] p-3 sm:p-6 shadow-2xl">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0D10]">
                <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#11151A] px-3.5 py-2.5">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  </div>

                  <div className="flex items-center gap-1">
                    {[
                      { id: "verify" as const, label: "Verify ($0 Cache)" },
                      { id: "sms" as const, label: "4-Phone SMS" },
                      { id: "zoe" as const, label: "AI Zoe" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMode(t.id)}
                        className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                          mode === t.id
                            ? "bg-[#2DD4BF] text-[#0B0D10]"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4">
                  {mode === "verify" && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        <span>PhoneValidator v5 Batch</span>
                        <span className="text-[#2DD4BF]">
                          No re-check lock active
                        </span>
                      </div>
                      {VERIFY_SAMPLE.map((row) => (
                        <div
                          key={row.phone}
                          className="flex items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#11151A] px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                              {row.company}
                            </p>
                            <p className="font-mono text-[10px] text-slate-400">
                              {row.phone} · {row.carrier}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.tone}`}
                            >
                              {row.badge}
                            </span>
                            <p className="mt-0.5 font-mono text-[9px] text-slate-500">
                              {row.cost}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {mode === "sms" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        {SIM_DEVICES.map((sim, i) => (
                          <div
                            key={sim.label}
                            className={`rounded-lg border p-3 ${
                              i === 0
                                ? "border-[#2DD4BF]/50 bg-[#2DD4BF]/8"
                                : "border-white/8 bg-[#11151A]"
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-white">
                                {sim.label}
                              </span>
                              <span className="font-mono text-[10px] text-[#2DD4BF]">
                                {sim.sent}/{sim.cap}
                              </span>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                              <div
                                className="h-full rounded-full bg-[#2DD4BF]"
                                style={{
                                  width: `${Math.round((sim.sent / sim.cap) * 100)}%`,
                                }}
                              />
                            </div>
                            <p className="mt-1.5 font-mono text-[9px] uppercase tracking-wider text-slate-400">
                              {sim.state}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-white/8 bg-[#11151A] px-3 py-2 text-[11px] text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <QrCode className="h-3.5 w-3.5 text-[#2DD4BF]" />
                          <span>Desktop sms: + 1-scan QR phone handoff</span>
                        </span>
                        <span className="font-mono text-[10px] text-[#2DD4BF]">
                          4 Angles
                        </span>
                      </div>
                    </div>
                  )}

                  {mode === "zoe" && (
                    <div className="space-y-3 rounded-lg border border-white/8 bg-[#11151A] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                          <Sparkles className="h-3.5 w-3.5" /> AI Zoe Qualification
                        </span>
                        <span className="rounded-full bg-[#2DD4BF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#2DD4BF]">
                          18s response
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-white">
                        Inbound Lead · Marcus Vance (Vegas Desert Homes)
                      </p>
                      <p className="text-xs leading-relaxed text-slate-400">
                        Qualified monthly seller lead volume (35+/mo), confirmed
                        decision-maker, and booked 15-min walkthrough Thursday
                        2:00 PM CST.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-white/8 bg-[#11151A] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] // End-to-End Lead Flow
          </p>
          <div className="mt-6 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                icon: FileSpreadsheet,
                title: "Import Raw CSV",
                body: "Auto-detects company, contact, phone, email, website, rating & address.",
              },
              {
                step: "02",
                icon: Filter,
                title: "Batch Verify ($0 Cache)",
                body: "Verify by batch size or industry ($0.004 new / $0 cached forever).",
              },
              {
                step: "03",
                icon: Layers,
                title: "Route By Line Type",
                body: "Landline & VoIP → Power Dialer. Mobile → 4-Phone SMS Blitz.",
              },
              {
                step: "04",
                icon: RefreshCw,
                title: "Sync Every Touch",
                body: "Dispositions, SMS sends & AI Zoe summaries write straight to CRM.",
              },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="bg-[#0B0D10] p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#2DD4BF]">
                      STEP {s.step}
                    </span>
                    <Icon className="h-4 w-4 text-[#2DD4BF]" />
                  </div>
                  <h3 className="mt-4 font-mono text-base font-bold text-white">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {s.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="crm"
        className="border-b border-white/8 bg-[#0B0D10] px-4 py-24 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-6xl space-y-24">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 02 ] // Prospects CRM &amp; $0 Cache
              </p>
              <h2 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Verify by batch or industry. Never pay twice.
              </h2>
              <p className="text-base leading-relaxed text-slate-400">
                Select Next 50, 100, 250, or filter by industry tag before
                verifying. Once a phone number is checked, its carrier badge
                locks in permanently with zero re-check button.
              </p>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  "Live cost preview ($0.004/new lookup) before running any batch",
                  "Permanent E.164 deduplication in Supabase phone_lookup_cache",
                  "1-click segment routing to Power Dialer or 4-Phone SMS Blitz",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#11151A] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/8 pb-3">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                  Bulk Verify Toolbar
                </span>
                <span className="font-mono text-xs text-[#2DD4BF]">
                  Est. $0.40 · 100 new #s
                </span>
              </div>
              <div className="flex flex-wrap gap-2 font-mono text-xs">
                {["Next 50", "Next 100", "Next 250", "Roofing Tag"].map(
                  (preset, i) => (
                    <span
                      key={preset}
                      className={`rounded-lg border px-3 py-1.5 ${
                        i === 1
                          ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF] font-bold"
                          : "border-white/10 bg-[#0B0D10] text-slate-300"
                      }`}
                    >
                      {preset}
                    </span>
                  )
                )}
              </div>
              <div className="rounded-lg border border-white/8 bg-[#0B0D10] p-4 space-y-2">
                <div className="flex justify-between font-mono text-[10px] uppercase text-slate-400">
                  <span>Batch Progress</span>
                  <span className="text-[#2DD4BF]">100 / 100 Complete</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                  <div className="h-full w-full bg-[#2DD4BF]" />
                </div>
                <p className="font-mono text-[11px] text-slate-300 pt-1">
                  68 Mobile (SMS) · 25 Landline/VoIP · 7 Invalid Quarantined
                </p>
              </div>
            </div>
          </div>

          <div
            id="sms"
            className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16"
          >
            <div className="lg:order-2 space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
                [ 03 ] // 4-Phone SMS Blitz
              </p>
              <h2 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-4xl">
                Human-paced 1-of-1 mobile SMS across four SIMs.
              </h2>
              <p className="text-base leading-relaxed text-slate-400">
                Keep SIMs under carrier spam filters by capping each phone at
                15–25 conversational texts per day, rotating outreach angles
                automatically, and skipping links on Touch #1.
              </p>
            </div>

            <div className="lg:order-1 rounded-xl border border-white/10 bg-[#11151A] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold text-white">
                  <Smartphone className="h-4 w-4 text-[#2DD4BF]" />
                  Safe Launcher · Phone 1 Assigned
                </span>
                <span className="rounded-full bg-[#2DD4BF]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2DD4BF]">
                  Angle: Curiosity
                </span>
              </div>
              <div className="rounded-lg border border-white/8 bg-[#0B0D10] p-4 text-xs leading-relaxed text-slate-200">
                &ldquo;Hey Marcus — Arnold here. Saw Vegas Desert Home Buyers in
                Clark County. Are you taking on extra off-market seller
                appointments this month or already at capacity?&rdquo;
              </div>
            </div>
          </div>

          <div id="zoe" className="grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2">
            <div className="bg-[#11151A] p-6">
              <Bot className="h-5 w-5 text-[#2DD4BF]" />
              <h3 className="mt-4 font-mono text-sm font-bold uppercase tracking-wider text-white">
                AI Zoe Instant Dispatch
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Qualifies fresh inbound inquiries and missed callbacks in
                seconds on Scale ($997) and Enterprise ($1,997).
              </p>
            </div>
            <div className="bg-[#11151A] p-6">
              <ShieldCheck className="h-5 w-5 text-[#2DD4BF]" />
              <h3 className="mt-4 font-mono text-sm font-bold uppercase tracking-wider text-white">
                Accurate CRM Sync
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Writes call summaries, qualification notes, and next steps
                directly to your workspace records.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#11151A]/60 px-4 py-20 sm:px-6 lg:px-8 text-center">
        <div className="mx-auto max-w-4xl space-y-5">
          <h2 className="font-mono text-3xl font-bold tracking-tighter text-white sm:text-5xl">
            Ready to scrub once and{" "}
            <span className="text-[#2DD4BF]">dial clean?</span>
          </h2>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-semibold text-[#0B0D10]"
            >
              <span>Start Free Trial</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/features/speed-and-reputation"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0D10] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1A2027]"
            >
              <span>Speed &amp; Reputation</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}