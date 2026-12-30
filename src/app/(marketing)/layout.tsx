"use client";

import AttributionTracker from "@/components/AttributionTracker";
import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Building2,
  ChevronDown,
  Columns,
  Compass,
  Dna,
  FileText,
  FolderKanban,
  Globe,
  Layers,
  Menu,
  PhoneCall,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import FounderTextWidget from "@/components/FounderTextWidget";

const PRODUCT_COL_ONE = [
  {
    href: "/product/dialers",
    title: "Power Dialer (Twilio WebRTC)",
    desc: "Local-presence area matching with answer-only dual recording",
    icon: PhoneCall,
  },
  {
    href: "/product/dialers",
    title: "Call via My Phone ($0)",
    desc: "Dial & text from your own SIM — zero credits or 10DLC wait",
    icon: Smartphone,
  },
  {
    href: "/product/dialers",
    title: "AI Zoe (<15s Speed-to-Lead)",
    desc: "Inbound Meta & web forms dialed and booked automatically",
    icon: Bot,
  },
  {
    href: "/product/more",
    title: "Visual CSV & Sheet Mapper",
    desc: "Auto-splits multi-URL social columns into individual lists",
    icon: Columns,
  },
];

const PRODUCT_COL_TWO = [
  {
    href: "/product/more",
    title: "6-Channel AI Blitz+",
    desc: "Gemini 3.8 cooks 1-of-1 SMS, WhatsApp, IG, FB, TikTok & Email",
    icon: Sparkles,
  },
  {
    href: "/product/more",
    title: "Unicorn Living Lead Cards",
    desc: "Opening hours, recordings, touch timeline & 25 MB Cloud Vault",
    icon: FileText,
  },
  {
    href: "/dashboard",
    title: "Webhooks & Integrations",
    desc: "Facebook Lead Ads, Zapier, Cal.com, Stripe & Vapi Voice",
    icon: Globe,
  },
];

const FEATURES_COL_ONE = [
  {
    href: "/features",
    title: "Full Living Cell Capabilities",
    desc: "Lead Extractor, Smart List Merger, No-Website Pitch Pill & Unlimited Verify",
    icon: Sparkles,
  },
  {
    href: "/features/speed-and-reputation",
    title: "$0-Duplicate Carrier Cache",
    desc: "$0.004 first lookup · $0.000 forever on repeat phone numbers",
    icon: ShieldCheck,
  },
  {
    href: "/features/speed-and-reputation",
    title: "Cell Membrane Rate Guards",
    desc: "Per-line daily call & 6-channel social DM velocity protection",
    icon: Radio,
  },
  {
    href: "/features/speed-and-reputation",
    title: "Mobile vs. Landline Waterfall",
    desc: "Never waste SMS on landlines — auto-routes to IG/FB DM Blitz",
    icon: Zap,
  },
];

const FEATURES_COL_TWO = [
  {
    href: "/roadmap",
    title: "Public Roadmap & Feature Requests",
    desc: "See what's shipping next, upvote milestones & request new features",
    icon: Compass,
  },
  {
    href: "/features/team",
    title: "Agency 1-Click Client Cells",
    desc: "Swap isolated client workspaces in 1 click or back to House View",
    icon: Building2,
  },
  {
    href: "/features/team",
    title: "10-Second Blueprint Cloning",
    desc: "Clone winning niche Offer Nuclei & scripts into new client cells",
    icon: Layers,
  },
  {
    href: "/pricing",
    title: "Transparent Usage Wallet",
    desc: "AI Zoe included in plan — top up only raw minutes & rented lines",
    icon: Wallet,
  },
];

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [logoFailed, setLogoFailed] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<
    "product" | "features" | null
  >(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D10] text-white selection:bg-[#2DD4BF]/25 selection:text-[#2DD4BF]">
      <header
        onMouseLeave={() => setOpenDropdown(null)}
        className="sticky top-0 z-50 border-b border-white/8 bg-[#0B0D10]/90 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            onClick={() => setOpenDropdown(null)}
            className="flex items-center gap-2.5 shrink-0 focus:outline-none"
          >
            {!logoFailed ? (
              <Image
                src="/voicel-logo.png"
                alt="Voicel"
                width={32}
                height={32}
                onError={() => setLogoFailed(true)}
                className="h-8 w-8 object-contain"
              />
            ) : (
              <svg
                viewBox="0 0 40 40"
                className="h-8 w-8 text-[#2DD4BF]"
                fill="none"
              >
                <path d="M4 10L20 34L36 10L20 26L4 10Z" fill="currentColor" />
              </svg>
            )}
            <div className="flex flex-col">
              <span className="font-mono text-sm font-bold tracking-[0.2em] text-white uppercase leading-none">
                VOICEL
              </span>
              <span className="font-mono text-[9px] tracking-[0.16em] text-[#2DD4BF] uppercase mt-0.5">
                VOICE + LIVING CELL
              </span>
            </div>
          </Link>

          {/* Desktop Center Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            <Link
              href="/"
              onMouseEnter={() => setOpenDropdown(null)}
              className={`py-2 text-[13px] font-semibold transition-colors ${
                pathname === "/"
                  ? "text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Home
            </Link>

            <Link
              href="/pricing"
              onMouseEnter={() => setOpenDropdown(null)}
              className={`py-2 text-[13px] font-semibold transition-colors ${
                pathname === "/pricing"
                  ? "text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Pricing
            </Link>

            <Link
              href="/roadmap"
              onMouseEnter={() => setOpenDropdown(null)}
              className={`py-2 text-[13px] font-semibold transition-colors ${
                pathname === "/roadmap"
                  ? "text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Roadmap
            </Link>

            <Link
              href="/about"
              onMouseEnter={() => setOpenDropdown(null)}
              className={`py-2 text-[13px] font-semibold transition-colors ${
                pathname === "/about"
                  ? "text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              About
            </Link>

            {/* Product Mega-Menu Trigger */}
            <div
              onMouseEnter={() => setOpenDropdown("product")}
              className="relative"
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) =>
                    prev === "product" ? null : "product"
                  )
                }
                className={`inline-flex items-center gap-1.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  pathname.startsWith("/product") || openDropdown === "product"
                    ? "text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>Product</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    openDropdown === "product"
                      ? "rotate-180 text-[#2DD4BF]"
                      : "text-slate-400"
                  }`}
                />
              </button>
            </div>

            {/* Features Direct Link + Mega-Menu Hover/Chevron Trigger */}
            <div
              onMouseEnter={() => setOpenDropdown("features")}
              className="relative inline-flex items-center gap-1"
            >
              <Link
                href="/features"
                onClick={() => setOpenDropdown(null)}
                className={`py-2 text-[13px] font-semibold transition-colors ${
                  pathname.startsWith("/features") ||
                  openDropdown === "features"
                    ? "text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Features
              </Link>
              <button
                type="button"
                aria-label="Toggle Features menu"
                onClick={() =>
                  setOpenDropdown((prev) =>
                    prev === "features" ? null : "features"
                  )
                }
                className="py-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    openDropdown === "features"
                      ? "rotate-180 text-[#2DD4BF]"
                      : "text-slate-400"
                  }`}
                />
              </button>
            </div>
          </nav>

          {/* Desktop Right CTAs */}
          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-full border border-white/15 bg-[#11151A] hover:border-[#2DD4BF]/45 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-4 py-2 text-xs font-extrabold text-[#0B0D10] transition-colors shadow-xs"
            >
              <span>Launch Cell</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-white/10 bg-[#11151A] p-2 text-slate-200"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* FLOATING 3-COLUMN MEGA-MENU POPOVER CARD */}
        {openDropdown && (
          <div className="hidden md:block absolute inset-x-0 top-full pt-2.5 px-4 sm:px-6 lg:px-8 pointer-events-none">
            <div className="pointer-events-auto mx-auto max-w-6xl rounded-2xl border border-white/12 bg-[#11151A] shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] overflow-hidden">
              {openDropdown === "product" ? (
                <div className="grid grid-cols-12 p-5 gap-6">
                  <div className="voicel-keep-dark col-span-4 rounded-xl bg-[#0B0D10] border border-white/10 p-5 flex flex-col justify-between gap-5 text-white">
                    <div className="space-y-1.5 font-mono text-[11px]">
                      {[
                        {
                          num: "(702) 800-5963",
                          state: "RINGING",
                          live: false,
                        },
                        {
                          num: "(210) 904-1182",
                          state: "● LIVE",
                          live: true,
                        },
                        {
                          num: "(713) 903-3599",
                          state: "AI ZOE <15S",
                          live: true,
                        },
                        {
                          num: "(305) 741-6620",
                          state: "VOICEMAIL",
                          live: false,
                        },
                        {
                          num: "(602) 518-3321",
                          state: "IG DM BLITZ",
                          live: false,
                        },
                      ].map((row) => (
                        <div
                          key={row.num}
                          className={`flex items-center justify-between rounded-lg px-3 py-2 border ${
                            row.live
                              ? "bg-[#132524] border-[#2DD4BF]/35 text-white"
                              : "bg-[#11151A] border-white/6 text-slate-400"
                          }`}
                        >
                          <span
                            className={
                              row.live
                                ? "text-white font-bold"
                                : "text-slate-300"
                            }
                          >
                            {row.num}
                          </span>
                          <span
                            className={`text-[10px] tracking-wider uppercase ${
                              row.live
                                ? "text-[#2DD4BF] font-bold"
                                : "text-slate-500"
                            }`}
                          >
                            {row.state}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-1">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#2DD4BF] block">
                        VOICE + 6-CHANNEL CELL
                      </span>
                      <h3 className="text-lg font-extrabold leading-snug text-white">
                        Dial free or via Twilio. Catch inbound leads in &lt;15s.
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        One Offer Nucleus feeds your dialer, 6-channel AI
                        Message Cooker, and AI Zoe receptionist.
                      </p>
                      <Link
                        href="/product/dialers"
                        onClick={() => setOpenDropdown(null)}
                        className="inline-flex items-center gap-1.5 pt-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:text-[#2DD4BF] transition-colors"
                      >
                        <span>LEARN MORE</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div className="col-span-4 py-1 pr-3 border-r border-white/8 space-y-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400 px-2.5">
                      / DIALERS &amp; VOICE
                    </div>
                    <div className="space-y-1">
                      {PRODUCT_COL_ONE.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.title}
                            href={item.href}
                            onClick={() => setOpenDropdown(null)}
                            className="group flex items-start gap-3.5 rounded-xl p-2.5 hover:bg-[#2DD4BF]/10 transition-colors"
                          >
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B0D10] text-white group-hover:border-[#2DD4BF]/50 group-hover:text-[#2DD4BF] transition-colors">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                                {item.title}
                              </div>
                              <p className="text-xs text-slate-400 leading-snug mt-0.5">
                                {item.desc}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div className="col-span-4 py-1 space-y-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400 px-2.5">
                      / MORE &amp; 6-CH BLITZ
                    </div>
                    <div className="space-y-1">
                      {PRODUCT_COL_TWO.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.title}
                            href={item.href}
                            onClick={() => setOpenDropdown(null)}
                            className="group flex items-start gap-3.5 rounded-xl p-2.5 hover:bg-[#2DD4BF]/10 transition-colors"
                          >
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B0D10] text-white group-hover:border-[#2DD4BF]/50 group-hover:text-[#2DD4BF] transition-colors">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                                {item.title}
                              </div>
                              <p className="text-xs text-slate-400 leading-snug mt-0.5">
                                {item.desc}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-12 p-5 gap-6">
                  <div className="voicel-keep-dark col-span-4 rounded-xl bg-[#0B0D10] border border-white/10 p-5 flex flex-col justify-between gap-5 text-white">
                    <div className="space-y-2 font-mono text-[11px]">
                      <div className="flex items-center justify-between rounded-lg px-3 py-2 bg-[#132524] border border-[#2DD4BF]/35">
                        <span className="text-white font-bold">
                          Voicel House Ops
                        </span>
                        <span className="text-[10px] text-[#2DD4BF] font-bold">
                          ● ACTIVE CELL
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg px-3 py-2 bg-[#11151A] border border-white/6">
                        <span className="text-slate-300">
                          Silver State Roofing
                        </span>
                        <span className="text-[10px] text-sky-300">
                          1-CLICK SWAP
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg px-3 py-2 bg-[#11151A] border border-white/6">
                        <span className="text-slate-300">
                          Alamo Luxe MedSpa
                        </span>
                        <span className="text-[10px] text-emerald-300">
                          34 BOOKED
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg px-3 py-2 bg-[#11151A] border border-white/6">
                        <span className="text-slate-300">
                          Public Roadmap Votes
                        </span>
                        <span className="text-[10px] text-[#2DD4BF]">
                          LIVE VOTING
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#2DD4BF]">
                        <Dna className="h-3.5 w-3.5" />
                        LIVING CELL ISOLATION
                      </span>
                      <h3 className="text-lg font-extrabold leading-snug text-white">
                        Protect caller ID health. Scale unlimited client cells.
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Every workspace runs with isolated RLS data, local
                        number caps, and permanent carrier caching.
                      </p>
                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <Link
                          href="/features"
                          onClick={() => setOpenDropdown(null)}
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:text-[#2DD4BF] transition-colors"
                        >
                          <span>ALL FEATURES</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href="/roadmap"
                          onClick={() => setOpenDropdown(null)}
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] hover:underline"
                        >
                          <span>ROADMAP ↗</span>
                        </Link>
                      </div>
                    </div>
                  </div>

                  <div className="col-span-4 py-1 pr-3 border-r border-white/8 space-y-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400 px-2.5">
                      / SPEED &amp; REPUTATION
                    </div>
                    <div className="space-y-1">
                      {FEATURES_COL_ONE.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.title}
                            href={item.href}
                            onClick={() => setOpenDropdown(null)}
                            className="group flex items-start gap-3.5 rounded-xl p-2.5 hover:bg-[#2DD4BF]/10 transition-colors"
                          >
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B0D10] text-white group-hover:border-[#2DD4BF]/50 group-hover:text-[#2DD4BF] transition-colors">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                                {item.title}
                              </div>
                              <p className="text-xs text-slate-400 leading-snug mt-0.5">
                                {item.desc}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div className="col-span-4 py-1 space-y-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400 px-2.5">
                      / ROADMAP, AGENCY &amp; WALLET
                    </div>
                    <div className="space-y-1">
                      {FEATURES_COL_TWO.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.title}
                            href={item.href}
                            onClick={() => setOpenDropdown(null)}
                            className="group flex items-start gap-3.5 rounded-xl p-2.5 hover:bg-[#2DD4BF]/10 transition-colors"
                          >
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B0D10] text-white group-hover:border-[#2DD4BF]/50 group-hover:text-[#2DD4BF] transition-colors">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                                {item.title}
                              </div>
                              <p className="text-xs text-slate-400 leading-snug mt-0.5">
                                {item.desc}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-[#0E1217] border-t border-white/8 px-6 py-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em]">
                <span className="text-slate-400">
                  AI ZOE INCLUDED · CALL VIA MY PHONE ($0) OR TWILIO · NO
                  CONTRACT.
                </span>
                <div className="flex items-center gap-5">
                  <Link
                    href="/roadmap"
                    onClick={() => setOpenDropdown(null)}
                    className="text-[#2DD4BF] hover:underline font-bold"
                  >
                    PUBLIC ROADMAP &amp; REQUESTS
                  </Link>
                  <Link
                    href="/dashboard"
                    onClick={() => setOpenDropdown(null)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    LIVE WORKSPACE DEMO
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setOpenDropdown(null)}
                    className="inline-flex items-center gap-1.5 font-bold text-white hover:text-[#2DD4BF] transition-colors"
                  >
                    <span>LAUNCH CELL</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MOBILE DRAWER */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/8 bg-[#0E1217] px-4 py-5 space-y-4">
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF] px-2">
                / Product Modules
              </p>
              {[
                ...PRODUCT_COL_ONE.slice(0, 2),
                ...PRODUCT_COL_TWO.slice(0, 2),
              ].map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl bg-[#11151A] border border-white/8 px-3.5 py-2.5"
                >
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {item.desc}
                  </p>
                </Link>
              ))}
            </div>

            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF] px-2">
                / Capabilities &amp; Roadmap
              </p>
              {[
                FEATURES_COL_TWO[0],
                ...FEATURES_COL_ONE.slice(0, 2),
                FEATURES_COL_TWO[1],
              ].map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl bg-[#11151A] border border-white/8 px-3.5 py-2.5"
                >
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {item.desc}
                  </p>
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/pricing"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/10 bg-[#11151A] py-2.5 text-center text-xs font-semibold text-white"
              >
                Pricing
              </Link>
              <Link
                href="/roadmap"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[#2DD4BF]/35 bg-[#11151A] py-2.5 text-center text-xs font-semibold text-[#2DD4BF]"
              >
                Roadmap
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/10 bg-[#11151A] py-2.5 text-center text-xs font-semibold text-slate-200"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#2DD4BF] py-2.5 text-center text-xs font-extrabold text-[#0B0D10]"
              >
                Launch Cell →
              </Link>
            </div>
          </div>
        )}
      </header>

      <AttributionTracker />
      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/8 bg-[#0B0D10] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2DD4BF]" />
              <span className="font-mono text-sm font-bold tracking-[0.2em] uppercase text-white">
                VOICEL
              </span>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              Voice + Living Cell Revenue OS. Import &amp; auto-segment lists by
              social handle and carrier line, cook 6-channel AI outreach from
              one Offer Nucleus, power-dial verified numbers, and let AI Zoe
              book inbound leads in under 15 seconds.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg border border-white/8 bg-[#11151A] px-3 py-1.5 font-mono text-[11px] text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>
                AI Zoe Included · Pay Only Raw Minutes &amp; Rented Cells
              </span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              Product
            </p>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link href="/product/dialers" className="hover:text-white">
                  Power Dialer &amp; AI Zoe
                </Link>
              </li>
              <li>
                <Link href="/product/more" className="hover:text-white">
                  6-Channel AI Blitz
                </Link>
              </li>
              <li>
                <Link href="/product/more" className="hover:text-white">
                  Lead Cards &amp; Vault
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white">
                  Live Workspace
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-xs">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              Capabilities &amp; Roadmap
            </p>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link
                  href="/roadmap"
                  className="text-[#2DD4BF] hover:underline font-semibold"
                >
                  Public Roadmap &amp; Requests
                </Link>
              </li>
              <li>
                <Link href="/features" className="hover:text-white">
                  All Features Overview
                </Link>
              </li>
              <li>
                <Link
                  href="/features/speed-and-reputation"
                  className="hover:text-white"
                >
                  $0-Duplicate Carrier Cache
                </Link>
              </li>
              <li>
                <Link href="/features/team" className="hover:text-white">
                  Agency 1-Click Client Cells
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              Company &amp; Legal
            </p>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link href="/pricing" className="hover:text-white">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white">
                  About Voicel
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white">
                  Log in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-white">
                  Create Cell
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-6xl border-t border-white/8 pt-6 space-y-3 text-[11px] text-slate-500">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                © {new Date().getFullYear()} Voicel (voicel.xyz). All rights
                reserved.
              </span>
              <span className="text-white/15">·</span>
              <Link
                href="/privacy"
                className="text-slate-400 hover:text-[#2DD4BF] transition-colors"
              >
                Privacy Policy
              </Link>
              <span className="text-white/15">·</span>
              <Link
                href="/terms"
                className="text-slate-400 hover:text-[#2DD4BF] transition-colors"
              >
                Terms of Service
              </Link>
            </div>

            <div className="flex items-center gap-4 font-mono">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Bot className="h-3.5 w-3.5 text-[#2DD4BF]" />
                Sub-15s Speed-to-Lead
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <FolderKanban className="h-3.5 w-3.5 text-[#2DD4BF]" />
                Multi-Cell Isolation
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center sm:text-left">
            SMS &amp; Carrier Compliance: Mobile opt-in data and consent are
            never shared with third parties for marketing purposes. Reply{" "}
            <code className="font-mono text-slate-400">STOP</code> anytime to
            opt out or <code className="font-mono text-slate-400">HELP</code>{" "}
            for support. Msg &amp; data rates may apply.
          </p>
        </div>
      </footer>

      <FounderTextWidget />
    </div>
  );
}