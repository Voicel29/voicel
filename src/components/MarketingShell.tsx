"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Menu,
  X,
  Layers,
  PhoneCall,
  Smartphone,
  Hash,
  Sparkles,
  Wrench,
  Plug,
  Zap,
  ShieldCheck,
  Shield,
  ListOrdered,
  Users,
  GraduationCap,
  ArrowRight,
  ArrowUpRight,
  Mail,
  MessageSquare,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

type OpenMenu = "product" | "features" | null;

const PRODUCT_DIALERS = [
  {
    href: "/product/dialers",
    title: "Power Dialer",
    desc: "Browser calling, 3s auto-advance & [1]–[4] hotkeys",
    icon: PhoneCall,
  },
  {
    href: "/product/dialers#byoc",
    title: "Twilio BYOC Pool",
    desc: "Wholesale carrier rates & local area-code matching",
    icon: Layers,
  },
  {
    href: "/product/more#sms",
    title: "6-Channel AI Blitz",
    desc: "Human-paced 1-of-1 SIM rotation & QR phone handoff",
    icon: Smartphone,
  },
  {
    href: "/dashboard",
    title: "Quick Dial Keypad",
    desc: "Dial any number from anywhere in the workspace",
    icon: Hash,
  },
];

const PRODUCT_MORE = [
  {
    href: "/product/more",
    title: "Carrier Verify ($0 Cache)",
    desc: "$0.004 PhoneValidator v5 + permanent duplicate cache",
    icon: Sparkles,
  },
  {
    href: "/product/more#zoe",
    title: "AI Zoe Speed-to-Lead",
    desc: "Instant qualification, call summaries & booking",
    icon: Wrench,
  },
  {
    href: "/product/more#crm",
    title: "Prospects CRM & CSV",
    desc: "Auto-mapped CSV imports, line badges & smart lists",
    icon: Plug,
  },
];

const FEATURES_SPEED = [
  {
    href: "/features/speed-and-reputation",
    title: "Zero markup BYOC",
    desc: "Direct Twilio connection, answer-only recording ($0 rings)",
    icon: Zap,
  },
  {
    href: "/features/speed-and-reputation#caps",
    title: "Spam rating guard",
    desc: "Hard per-number daily caps & local metro matching",
    icon: ShieldCheck,
  },
  {
    href: "/features/speed-and-reputation#shield",
    title: "Voicel Shield",
    desc: "Pre-call invalid blocking & automatic 30-day rest",
    icon: Shield,
  },
];

const FEATURES_TEAM = [
  {
    href: "/features/team",
    title: "Multi-channel cadences",
    desc: "Voice, Direct Mobile SMS & WhatsApp in one workflow",
    icon: ListOrdered,
  },
  {
    href: "/features/team#pools",
    title: "Shared metro pools",
    desc: "Group Caller IDs by market, pod, or client campaign",
    icon: Users,
  },
  {
    href: "/features/team#coaching",
    title: "Call review & quotas",
    desc: "1x–2x answer-only audio scrubber & live rep goals",
    icon: GraduationCap,
  },
];

const PRODUCT_PREVIEW_LINES = [
  { phone: "(702) 861-2056", state: "RINGING", live: false },
  { phone: "(210) 800-5963", state: "LIVE", live: true },
  { phone: "(713) 471-5408", state: "RINGING", live: false },
  { phone: "(214) 555-0163", state: "VOICEMAIL", live: false },
  { phone: "(602) 555-0128", state: "RINGING", live: false },
];

const FEATURES_PREVIEW_LINES = [
  { phone: "(702) 800-5963", badge: "CLEAN", clean: true },
  { phone: "(210) 904-1182", badge: "CLEAN", clean: true },
  { phone: "(713) 903-3599", badge: "RESTING", clean: false },
  { phone: "(602) 419-8820", badge: "CLEAN", clean: true },
];

export default function MarketingShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement | null>(null);

  const [menuState, setMenuState] = useState<{
    menu: OpenMenu;
    path: string;
  }>({ menu: null, path: "" });
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [founderOpen, setFounderOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const openMenu: OpenMenu =
    menuState.path === pathname ? menuState.menu : null;
  const mobileOpen = mobileOpenPath === pathname;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuState({ menu: null, path: "" });
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function toggleDropdown(target: Exclude<OpenMenu, null>) {
    setMenuState((prev) =>
      prev.path === pathname && prev.menu === target
        ? { menu: null, path: "" }
        : { menu: target, path: pathname }
    );
  }

  function openDropdown(target: Exclude<OpenMenu, null>) {
    setMenuState({ menu: target, path: pathname });
  }

  function closeAllMenus() {
    setMenuState({ menu: null, path: "" });
    setMobileOpenPath(null);
  }

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D10] text-[#E2E8F0] selection:bg-[#2DD4BF]/25 selection:text-[#2DD4BF]">
      {/* STICKY OBSIDIAN NAVBAR + FULL-WIDTH MEGA MENUS */}
      <header
        ref={headerRef}
        onMouseLeave={() => setMenuState({ menu: null, path: "" })}
        className="sticky top-0 z-40 border-b border-white/8 bg-[#0B0D10]/90 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:h-[72px] lg:px-8">
          <Link
            href="/"
            onClick={closeAllMenus}
            className="flex items-center gap-2.5 shrink-0"
          >
            {!logoFailed ? (
              <Image
                src="/voicel-logo.png"
                alt="Voicel"
                width={34}
                height={34}
                priority
                onError={() => setLogoFailed(true)}
                className="h-8 w-8 object-contain lg:h-9 lg:w-9"
              />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2DD4BF]/20 font-mono text-xs font-bold text-[#2DD4BF]">
                V
              </span>
            )}
            <span className="text-[20px] font-bold tracking-tight text-white">
              Voicel
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              onMouseEnter={closeAllMenus}
              onClick={closeAllMenus}
              className={`rounded-full px-4 py-2 text-[15px] font-medium tracking-tight transition-colors ${
                pathname === "/"
                  ? "bg-[#1A2027] text-white font-semibold"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              Home
            </Link>

            <Link
              href="/pricing"
              onMouseEnter={closeAllMenus}
              onClick={closeAllMenus}
              className={`rounded-full px-4 py-2 text-[15px] font-medium tracking-tight transition-colors ${
                pathname === "/pricing"
                  ? "bg-[#1A2027] text-white font-semibold"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              Pricing
            </Link>

            <Link
              href="/demo"
              onMouseEnter={closeAllMenus}
              onClick={closeAllMenus}
              className={`rounded-full px-4 py-2 text-[15px] font-medium tracking-tight transition-colors ${
                pathname === "/demo"
                  ? "bg-[#2DD4BF] text-[#0B0D10] font-semibold"
                  : "bg-[#2DD4BF]/15 text-[#2DD4BF] hover:bg-[#2DD4BF] hover:text-[#0B0D10]"
              }`}
            >
              Schedule a Demo
            </Link>

            <Link
              href="/about"
              onMouseEnter={closeAllMenus}
              onClick={closeAllMenus}
              className={`rounded-full px-4 py-2 text-[15px] font-medium tracking-tight transition-colors ${
                pathname === "/about"
                  ? "bg-[#1A2027] text-white font-semibold"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              About
            </Link>

            <button
              type="button"
              onMouseEnter={() => openDropdown("product")}
              onClick={() => toggleDropdown("product")}
              aria-expanded={openMenu === "product"}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[15px] font-medium tracking-tight transition-colors cursor-pointer ${
                openMenu === "product" || pathname.startsWith("/product")
                  ? "bg-[#1A2027] text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span>Product</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openMenu === "product" ? "rotate-180 text-[#2DD4BF]" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onMouseEnter={() => openDropdown("features")}
              onClick={() => toggleDropdown("features")}
              aria-expanded={openMenu === "features"}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[15px] font-medium tracking-tight transition-colors cursor-pointer ${
                openMenu === "features" || pathname.startsWith("/features")
                  ? "bg-[#1A2027] text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span>Features</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  openMenu === "features" ? "rotate-180 text-[#2DD4BF]" : ""
                }`}
              />
            </button>
          </nav>

          {/* Right Controls: Theme Toggle + Log in + Try Free */}
          <div className="hidden items-center gap-2.5 md:flex">
            <ThemeToggle />
            <Link
              href="/login"
              onClick={closeAllMenus}
              className="inline-flex items-center rounded-full border border-white/12 bg-[#11151A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1A2027]"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              onClick={closeAllMenus}
              className="group inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0D10] shadow-sm transition-colors hover:bg-[#2DD4BF]"
            >
              <span>Try Free</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() =>
                setMobileOpenPath((prev) =>
                  prev === pathname ? null : pathname
                )
              }
              aria-label="Toggle menu"
              className="grid h-10 w-10 place-items-center rounded-md border border-white/10 text-white cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* MEGA MENU: PRODUCT */}
        {openMenu === "product" && (
          <div className="hidden md:block absolute inset-x-0 top-full px-4 pt-2 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-[#11151A] shadow-2xl shadow-black/60">
              <div className="grid grid-cols-12 gap-8 p-6">
                <Link
                  href="/product/dialers"
                  onClick={closeAllMenus}
                  className="voicel-keep-dark col-span-4 flex flex-col justify-between rounded-xl border border-white/8 bg-[#0B0D10] p-5 text-white group"
                >
                  <div className="space-y-2">
                    {PRODUCT_PREVIEW_LINES.map((item) => (
                      <div
                        key={item.phone}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-[11px] ${
                          item.live
                            ? "border-[#2DD4BF]/60 bg-[#2DD4BF]/15 text-white"
                            : "border-white/10 bg-white/3 text-white/55"
                        }`}
                      >
                        <span>{item.phone}</span>
                        {item.live ? (
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#2DD4BF]">
                            <span className="h-2 w-2 rounded-full bg-[#2DD4BF]" />
                            LIVE
                          </span>
                        ) : (
                          <span className="text-[10px] tracking-wider text-white/45">
                            {item.state}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2DD4BF]">
                      POWER DIALER &amp; BYOC
                    </p>
                    <p className="font-mono text-lg font-bold leading-snug tracking-tight text-white">
                      Dial clean queues. Zero carrier markup.
                    </p>
                    <p className="text-xs text-white/60">
                      Local-presence Twilio rotation + answer-only audio.
                    </p>
                    <span className="inline-flex items-center gap-1.5 pt-2 font-mono text-[11px] uppercase tracking-widest text-white/90 group-hover:text-[#2DD4BF]">
                      <span>Learn more</span>
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>

                <div className="col-span-4 space-y-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
                    <span className="text-[#2DD4BF]">/</span> DIALERS
                  </p>
                  <div className="space-y-2">
                    {PRODUCT_DIALERS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.title}
                          href={item.href}
                          onClick={closeAllMenus}
                          className="flex items-start gap-3.5 rounded-xl p-2.5 transition-colors hover:bg-[#1A2027]"
                        >
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {item.title}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="col-span-4 border-l border-white/8 pl-8 space-y-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
                    <span className="text-[#2DD4BF]">/</span> MORE
                  </p>
                  <div className="space-y-2">
                    {PRODUCT_MORE.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.title}
                          href={item.href}
                          onClick={closeAllMenus}
                          className="flex items-start gap-3.5 rounded-xl p-2.5 transition-colors hover:bg-[#1A2027]"
                        >
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {item.title}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-white/8 bg-[#0B0D10] px-6 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400">
                  ZERO CARRIER MARKUPS. MONTH TO MONTH.
                </p>
                <div className="flex items-center gap-5">
                  <Link
                    href="/about"
                    onClick={closeAllMenus}
                    className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400 hover:text-white"
                  >
                    Book a demo
                  </Link>
                  <Link
                    href="/signup"
                    onClick={closeAllMenus}
                    className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2DD4BF] hover:underline"
                  >
                    <span>Try it free</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MEGA MENU: FEATURES */}
        {openMenu === "features" && (
          <div className="hidden md:block absolute inset-x-0 top-full px-4 pt-2 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-[#11151A] shadow-2xl shadow-black/60">
              <div className="grid grid-cols-12 gap-8 p-6">
                <Link
                  href="/features/speed-and-reputation"
                  onClick={closeAllMenus}
                  className="voicel-keep-dark col-span-4 flex flex-col justify-between rounded-xl border border-white/8 bg-[#0B0D10] p-5 text-white group"
                >
                  <div className="space-y-2">
                    {FEATURES_PREVIEW_LINES.map((item) => (
                      <div
                        key={item.phone}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-white/3 px-3 py-2 font-mono text-[11px] text-white/85"
                      >
                        <span>{item.phone}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[9px] font-bold tracking-widest ${
                            item.clean
                              ? "bg-[#2DD4BF]/20 text-[#2DD4BF]"
                              : "bg-white/10 text-white/55"
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2DD4BF]">
                      VOICEL SHIELD
                    </p>
                    <p className="font-mono text-lg font-bold leading-snug tracking-tight text-white">
                      Keep your numbers off Spam Likely.
                    </p>
                    <p className="text-xs text-white/60">
                      Daily per-line caps &amp; local area-code rotation.
                    </p>
                    <span className="inline-flex items-center gap-1.5 pt-2 font-mono text-[11px] uppercase tracking-widest text-white/90 group-hover:text-[#2DD4BF]">
                      <span>Learn more</span>
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>

                <div className="col-span-4 space-y-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
                    <span className="text-[#2DD4BF]">/</span> SPEED AND
                    REPUTATION
                  </p>
                  <div className="space-y-2">
                    {FEATURES_SPEED.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.title}
                          href={item.href}
                          onClick={closeAllMenus}
                          className="flex items-start gap-3.5 rounded-xl p-2.5 transition-colors hover:bg-[#1A2027]"
                        >
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {item.title}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="col-span-4 border-l border-white/8 pl-8 space-y-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
                    <span className="text-[#2DD4BF]">/</span> TEAM
                  </p>
                  <div className="space-y-2">
                    {FEATURES_TEAM.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.title}
                          href={item.href}
                          onClick={closeAllMenus}
                          className="flex items-start gap-3.5 rounded-xl p-2.5 transition-colors hover:bg-[#1A2027]"
                        >
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#0B0D10] text-[#2DD4BF]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {item.title}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-white/8 bg-[#0B0D10] px-6 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400">
                  ZERO CARRIER MARKUPS. MONTH TO MONTH.
                </p>
                <div className="flex items-center gap-5">
                  <Link
                    href="/about"
                    onClick={closeAllMenus}
                    className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400 hover:text-white"
                  >
                    Book a demo
                  </Link>
                  <Link
                    href="/signup"
                    onClick={closeAllMenus}
                    className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2DD4BF] hover:underline"
                  >
                    <span>Try it free</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MOBILE DRAWER */}
        {mobileOpen && (
          <div className="border-t border-white/8 bg-[#11151A] px-4 py-5 space-y-4 md:hidden">
            <div className="flex flex-col gap-1">
              <Link
                href="/"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                Home
              </Link>
              <Link
                href="/pricing"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                Pricing
              </Link>
              <Link
                href="/demo"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm font-extrabold text-[#0B0D10] bg-[#2DD4BF]"
              >
                Schedule a Demo
              </Link>
              <Link
                href="/about"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-[#1A2027]"
              >
                About
              </Link>
              <Link
                href="/product/dialers"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-[#1A2027]"
              >
                Power Dialer &amp; BYOC
              </Link>
              <Link
                href="/product/more"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-[#1A2027]"
              >
                Carrier Verify, CRM &amp; Direct Mobile SMS
              </Link>
              <Link
                href="/features/speed-and-reputation"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-[#1A2027]"
              >
                Speed &amp; Reputation
              </Link>
              <Link
                href="/features/team"
                onClick={closeAllMenus}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-[#1A2027]"
              >
                Team &amp; Agency Ops
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                href="/login"
                onClick={closeAllMenus}
                className="rounded-full border border-white/12 bg-[#0B0D10] py-2.5 text-center text-sm font-semibold text-white"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={closeAllMenus}
                className="rounded-full bg-white py-2.5 text-center text-sm font-semibold text-[#0B0D10]"
              >
                Try Free →
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* OBSIDIAN SLASH-COLUMN FOOTER */}
      {!isAuthPage && (
        <footer className="relative overflow-hidden border-t border-white/8 bg-[#080A0D] text-white">
          <div className="relative z-10 mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-20">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
              <div className="flex flex-col justify-between">
                <div>
                  <Link href="/" className="inline-flex items-center gap-2.5">
                    {!logoFailed ? (
                      <Image
                        src="/voicel-logo.png"
                        alt="Voicel"
                        width={34}
                        height={34}
                        onError={() => setLogoFailed(true)}
                        className="h-8 w-8 object-contain"
                      />
                    ) : (
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2DD4BF]/20 font-mono text-sm font-bold text-[#2DD4BF]">
                        V
                      </span>
                    )}
                    <span className="text-xl font-bold tracking-tight text-white">
                      Voicel
                    </span>
                  </Link>

                  <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
                    The BYOC outbound dialer with $0-duplicate carrier
                    verification, local-presence Twilio rotation, and 4-Phone
                    SMS execution.
                  </p>

                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-5 py-2.5 text-sm font-semibold text-[#0B0D10]"
                    >
                      <span>Try it free</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/8"
                    >
                      Open Workspace
                    </Link>
                  </div>
                </div>
              </div>

              <div className="grid gap-10 sm:grid-cols-3">
                <div className="flex gap-3">
                  <span className="font-mono text-sm text-[#2DD4BF]">/</span>
                  <div>
                    <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-slate-400">
                      Product
                    </h2>
                    <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                      <li>
                        <Link
                          href="/product/dialers"
                          className="hover:text-[#2DD4BF]"
                        >
                          Power Dialer
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/product/more"
                          className="hover:text-[#2DD4BF]"
                        >
                          Carrier Verify ($0 Cache)
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/product/more#sms"
                          className="hover:text-[#2DD4BF]"
                        >
                          6-Channel AI Blitz
                        </Link>
                      </li>
                      <li>
                        <Link href="/pricing" className="hover:text-[#2DD4BF]">
                          Pricing
                        </Link>
                      </li>
                      <li>
                        <Link href="/demo" className="hover:text-[#2DD4BF]">
                          Schedule a Demo
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="flex gap-3">
                  <span className="font-mono text-sm text-[#2DD4BF]">/</span>
                  <div>
                    <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-slate-400">
                      Features
                    </h2>
                    <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                      <li>
                        <Link
                          href="/features/speed-and-reputation"
                          className="hover:text-[#2DD4BF]"
                        >
                          Speed &amp; Reputation
                        </Link>
                      </li>
                      <li>
                        <Link
                          href="/features/team"
                          className="hover:text-[#2DD4BF]"
                        >
                          Team &amp; Agency Ops
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="flex gap-3">
                  <span className="font-mono text-sm text-[#2DD4BF]">/</span>
                  <div>
                    <h2 className="font-mono text-[10px] uppercase tracking-[0.25em] text-slate-400">
                      Company
                    </h2>
                    <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                      <li>
                        <Link href="/about" className="hover:text-[#2DD4BF]">
                          About Voicel
                        </Link>
                      </li>
                      <li>
                        <Link href="/login" className="hover:text-[#2DD4BF]">
                          Log in
                        </Link>
                      </li>
                      <li>
                        <Link href="/signup" className="hover:text-[#2DD4BF]">
                          Start Free Trial
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-16 flex flex-col gap-4 border-t border-white/8 pb-12 pt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <span>arnold@voicel.xyz</span>
              <span>© {new Date().getFullYear()} Voicel</span>
            </div>
          </div>
        </footer>
      )}

      {/* FLOATING "TEXT THE FOUNDER" BUTTON + DRAWER */}
      {founderOpen && (
        <div className="fixed bottom-20 right-4 z-50 w-80 rounded-2xl border border-[#2DD4BF]/50 bg-[#11151A] p-5 shadow-2xl sm:right-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2DD4BF]">
                Direct Founder Line
              </p>
              <p className="mt-1 font-mono text-base font-bold text-white">
                Arnold Lemuz
              </p>
              <p className="text-xs text-slate-400">Founder, Voicel</p>
            </div>
            <button
              type="button"
              onClick={() => setFounderOpen(false)}
              className="rounded-md p-1 text-slate-400 hover:bg-[#1A2027] hover:text-white cursor-pointer"
              aria-label="Close founder card"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            Questions on Twilio BYOC setup, volume pricing, or custom team
            workflows go straight to Arnold.
          </p>

          <div className="mt-4 space-y-2">
            <a
              href="mailto:arnold@voicel.xyz?subject=Question%20for%20Arnold%20(Voicel)"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2DD4BF] px-4 py-2.5 text-xs font-semibold text-[#0B0D10]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Email arnold@voicel.xyz</span>
            </a>
            <Link
              href="/signup"
              onClick={() => setFounderOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-[#1A2027]"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>Or start dialing free</span>
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setFounderOpen((prev) => !prev)}
        aria-expanded={founderOpen}
        className="fixed bottom-5 right-4 z-50 inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/50 bg-[#11151A] px-5 py-3 text-xs font-semibold text-white shadow-[4px_4px_0_0_#2DD4BF] transition-all duration-150 hover:-translate-x-px hover:-translate-y-px sm:right-6 sm:text-sm cursor-pointer"
      >
        <span>Text the founder</span>
      </button>
    </div>
  );
}