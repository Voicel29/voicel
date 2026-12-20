"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Building2,
  ChevronDown,
  Dna,
  FolderKanban,
  Menu,
  Radio,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import FounderTextWidget from "@/components/FounderTextWidget";

const PRODUCT_MENU_ITEMS = [
  {
    href: "/product/dialers",
    title: "Power Dialer & AI Zoe (<15s)",
    desc: "Outbound local-presence voice dialing paired with sub-15s inbound AI Zoe qualification & calendar booking.",
    badge: "VOICE + ZOE",
    icon: Radio,
  },
  {
    href: "/product/more",
    title: "6-Channel AI Blitz & Lead Cards",
    desc: "AI Message Cooker across SMS, WhatsApp, IG, FB, TikTok & Email — fed by one Offer Nucleus and slide-over Lead Cards.",
    badge: "6-CH BLITZ",
    icon: Zap,
  },
];

const FEATURE_MENU_ITEMS = [
  {
    href: "/features/speed-and-reputation",
    title: "Speed-to-Lead & Cell Membrane Guards",
    desc: "Permanent $0-duplicate carrier cache, Mobile vs. Landline routing, local caller ID pools & 6-channel daily rate caps.",
    badge: "REPUTATION",
    icon: ShieldCheck,
  },
  {
    href: "/features/team",
    title: "Agency Client Cells & Team Ops",
    desc: "Swap into isolated client workspaces in 1 click, clone winning vertical Blueprints in 10s, or return to House View.",
    badge: "AGENCY OS",
    icon: Building2,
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
      {/* =========================================================
          TOP MARKETING NAVBAR + MEGA-MENUS
          ========================================================= */}
      <header
        onMouseLeave={() => setOpenDropdown(null)}
        className="sticky top-0 z-50 border-b border-white/8 bg-[#0B0D10]/90 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            href="/"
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
          <nav className="hidden md:flex items-center gap-1">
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
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  pathname.startsWith("/product") || openDropdown === "product"
                    ? "text-white bg-white/5"
                    : "text-slate-300 hover:text-white hover:bg-white/4"
                }`}
              >
                <span>Product</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    openDropdown === "product" ? "rotate-180 text-[#2DD4BF]" : ""
                  }`}
                />
              </button>
            </div>

            {/* Features Mega-Menu Trigger */}
            <div
              onMouseEnter={() => setOpenDropdown("features")}
              className="relative"
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) =>
                    prev === "features" ? null : "features"
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  pathname.startsWith("/features") ||
                  openDropdown === "features"
                    ? "text-white bg-white/5"
                    : "text-slate-300 hover:text-white hover:bg-white/4"
                }`}
              >
                <span>Features</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    openDropdown === "features"
                      ? "rotate-180 text-[#2DD4BF]"
                      : ""
                  }`}
                />
              </button>
            </div>

            <Link
              href="/pricing"
              onMouseEnter={() => setOpenDropdown(null)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                pathname === "/pricing"
                  ? "text-white bg-white/5"
                  : "text-slate-300 hover:text-white hover:bg-white/4"
              }`}
            >
              Pricing
            </Link>

            <Link
              href="/about"
              onMouseEnter={() => setOpenDropdown(null)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                pathname === "/about"
                  ? "text-white bg-white/5"
                  : "text-slate-300 hover:text-white hover:bg-white/4"
              }`}
            >
              About
            </Link>
          </nav>

          {/* Desktop Right CTAs */}
          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2DD4BF] hover:bg-[#26bba8] px-4 py-2 text-xs font-extrabold text-[#0B0D10] transition-colors shadow-sm"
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

        {/* DESKTOP PRODUCT MEGA-DROPDOWN */}
        {openDropdown === "product" && (
          <div className="hidden md:block border-t border-white/8 bg-[#0E1217]/98 backdrop-blur-xl">
            <div className="mx-auto max-w-6xl px-6 py-6 grid grid-cols-12 gap-6">
              <div className="col-span-8 grid grid-cols-2 gap-4">
                {PRODUCT_MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className="group rounded-2xl border border-white/8 bg-[#11151A] hover:border-[#2DD4BF]/45 p-5 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="rounded bg-[#2DD4BF]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                          {item.badge}
                        </span>
                      </div>
                      <h3 className="font-mono text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {item.desc}
                      </p>
                    </Link>
                  );
                })}
              </div>

              {/* Right Callout Card inside Product Mega-Menu */}
              <div className="col-span-4 rounded-2xl border border-[#2DD4BF]/25 bg-[#11151A] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                    <Dna className="h-3.5 w-3.5" />
                    One Offer Nucleus
                  </span>
                  <p className="font-mono text-sm font-bold text-white">
                    Configure your offer brain once per Cell.
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Automatically feeds 6-channel AI Blitz messages, live voice
                    scripts, and AI Zoe inbound booking calls.
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  onClick={() => setOpenDropdown(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2DD4BF] hover:underline"
                >
                  <span>Preview Live Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* DESKTOP FEATURES MEGA-DROPDOWN */}
        {openDropdown === "features" && (
          <div className="hidden md:block border-t border-white/8 bg-[#0E1217]/98 backdrop-blur-xl">
            <div className="mx-auto max-w-6xl px-6 py-6 grid grid-cols-12 gap-6">
              <div className="col-span-8 grid grid-cols-2 gap-4">
                {FEATURE_MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className="group rounded-2xl border border-white/8 bg-[#11151A] hover:border-[#2DD4BF]/45 p-5 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="rounded bg-[#2DD4BF]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                          {item.badge}
                        </span>
                      </div>
                      <h3 className="font-mono text-sm font-bold text-white group-hover:text-[#2DD4BF] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {item.desc}
                      </p>
                    </Link>
                  );
                })}
              </div>

              {/* Right Callout Card inside Features Mega-Menu */}
              <div className="col-span-4 rounded-2xl border border-white/10 bg-[#11151A] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                    <Wallet className="h-3.5 w-3.5" />
                    Transparent Usage Wallet
                  </span>
                  <p className="font-mono text-sm font-bold text-white">
                    AI Zoe is included in every plan.
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Zero extra AI seat fees — simply top up raw talk minutes and
                    the local area-code cell lines you rent.
                  </p>
                </div>
                <Link
                  href="/pricing"
                  onClick={() => setOpenDropdown(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2DD4BF] hover:underline"
                >
                  <span>Compare Growth, Scale &amp; Agency</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* MOBILE DRAWER */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/8 bg-[#0E1217] px-4 py-5 space-y-4">
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF] px-2">
                Product Modules
              </p>
              {PRODUCT_MENU_ITEMS.map((item) => (
                <Link
                  key={item.href}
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
                Capabilities
              </p>
              {FEATURE_MENU_ITEMS.map((item) => (
                <Link
                  key={item.href}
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
                href="/about"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/10 bg-[#11151A] py-2.5 text-center text-xs font-semibold text-white"
              >
                About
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

      {/* =========================================================
          ACTIVE MARKETING PAGE BODY
          ========================================================= */}
      <main className="flex-1">{children}</main>

      {/* =========================================================
          PUBLIC FOOTER
          ========================================================= */}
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
              Capabilities
            </p>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link
                  href="/features/speed-and-reputation"
                  className="hover:text-white"
                >
                  $0-Duplicate Carrier Cache
                </Link>
              </li>
              <li>
                <Link
                  href="/features/speed-and-reputation"
                  className="hover:text-white"
                >
                  Cell Membrane Rate Guards
                </Link>
              </li>
              <li>
                <Link href="/features/team" className="hover:text-white">
                  Agency 1-Click Client Cells
                </Link>
              </li>
              <li>
                <Link href="/features/team" className="hover:text-white">
                  10s Cell Blueprint Cloning
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-xs">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              Company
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
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-6xl border-t border-white/8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <span>
            © {new Date().getFullYear()} Voicel (voicel.xyz). All rights
            reserved.
          </span>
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
      </footer>

      {/* FLOATING "TEXT THE FOUNDER" BUTTON & NATIVE SMS CARD (+17028612056) */}
      <FounderTextWidget />
    </div>
  );
}