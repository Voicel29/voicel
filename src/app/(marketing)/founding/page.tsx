"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Globe,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  Plane,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Video,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";

const SIVECTRA_CASHTAG = "$sivectra";
const SIVECTRA_HANDLE = "sivectra";

type FoundingTierKey = "operator" | "agency";
type PaymentRail = "cashapp" | "stripe";

interface VerifiedOrderState {
  tier: FoundingTierKey;
  paidUsd: number;
  buyerEmail: string;
  accountProvisioned: boolean;
}

interface CashAppReceiptState {
  tier: FoundingTierKey;
  amountUsd: number;
  senderCashtag: string;
  referenceCode: string;
  buyerEmail: string;
}

const OPERATOR_STACK = [
  {
    icon: Zap,
    title: "Lifetime Voicel Operator OS + All Future Core Features ($0/mo Forever)",
    value: "$5,964/yr value",
    desc: "1 Living Cell, up to 5 rep seats, 6-Channel Gemini AI Blitz Cooker, WebRTC Power Dialer + Call via My Phone ($0), Zero-CSV Chrome Extractor, and sub-15s AI Zoe inbound speed-to-lead. Every future core Voicel upgrade included free for life.",
  },
  {
    icon: Globe,
    title: "Done-For-You High-Converting Website / Speed-to-Lead Funnel",
    value: "$2,500 value",
    desc: "Built from scratch by Sivectra (our parent software house) and pre-wired directly to your AI Zoe webhook so every form lead gets called in under 15 seconds.",
  },
  {
    icon: Video,
    title: "1 Custom AI Character + 3 Ready-to-Run AI Video Commercials",
    value: "$1,500 value",
    desc: "Custom-built AI spokesperson avatar and 3 high-converting vertical/feed video commercials scripted directly from your Offer Nucleus for Meta, TikTok, Reels, and YouTube Shorts.",
  },
  {
    icon: Code2,
    title: "1 Done-For-You CRM / Webhook Integration + 30% Off Custom Builds",
    value: "$750 value",
    desc: "White-glove onboarding call where we wire your Meta Lead Ads, GoHighLevel, Zapier, or Cal.com webhook live—plus 30% partner pricing on any custom Sivectra dev requests.",
  },
  {
    icon: MessageSquare,
    title: "Private Founding 25 Inner Circle (Direct Founder WhatsApp + Discord)",
    value: "Priceless",
    desc: "Direct line to Arnold on WhatsApp & our private Founding 25 Discord channel for fast support, scripts, and priority voting on what we code next.",
  },
  {
    icon: Calendar,
    title: "Annual US Founder Meetup — Paid VIP Event Ticket & Hosted Meals",
    value: "$497 value",
    desc: "1 complimentary VIP admission pass + hosted founder dinners/meals at our private US Founding Partner Meetup (primary account holder; travel & lodging self-covered).",
  },
] as const;

const AGENCY_STACK = [
  {
    icon: Layers,
    title: "Lifetime Agency Multi-Cell OS — Unlimited Client Cells & Seats ($0/mo Forever)",
    value: "$9,564/yr value",
    desc:     "Replaces the $797/mo Agency plan forever. Unlimited isolated Client Cells, 1-Click Living Cell Swap, 10-Second Vertical Blueprint Cloning, unlimited rep seats, and every future Voicel feature included free for life.",
  },
  {
    icon: Globe,
    title: "Flagship Agency Website Built From Scratch + 3 Client Funnel Templates",
    value: "$6,500 value",
    desc: "Sivectra builds your agency's flagship client-acquisition site from scratch PLUS 3 cloneable niche speed-to-lead landing funnels pre-wired to AI Zoe so you can launch new retainer clients in 15 minutes.",
  },
  {
    icon: Video,
    title: "3 Custom AI Characters + 10 Done-For-You AI Video Commercials",
    value: "$4,500 value",
    desc: "10 studio-grade AI commercials + 3 custom AI spokesperson characters. Run them for your agency OR gift 1–2 AI commercials to prospects to close $2,500–$5,000/mo retainers effortlessly.",
  },
  {
    icon: Code2,
    title: "1 Custom-Branded Chrome Extension OR Custom Dashboard Feature Sprint",
    value: "$4,500 value",
    desc: "Includes ONE dedicated Sivectra engineering sprint: your own agency-branded Chrome Lead Extractor OR a custom dashboard/API workflow integration—plus 50% partner pricing on future custom apps.",
  },
  {
    icon: Building2,
    title: "White-Glove Setup of Your First 3 Client Cells + 1-on-1 Founder Speed-Dial",
    value: "$3,000 value",
    desc: "We personally configure your House Cell plus your first 3 paying Client Cells (Offer Nuclei, AI Zoe voice prompts, and Meta/web webhooks) with direct 1-on-1 Founder WhatsApp & VIP Discord access.",
  },
  {
    icon: Plane,
    title: "All-Inclusive US Private Founder Retreat (Flight + Hotel + Ticket + Meals)",
    value: "$2,500 value",
    desc: "Primary account holder receives 1 VIP Retreat Ticket, hosted founder steakhouse dinners/meals, a 2-Night Hotel Stay, AND up to a $500 Domestic US Roundtrip Flight Credit covered for our annual Founder Mastermind.",
  },
] as const;

const GUARDRAIL_FAQS = [
  {
    q: "Why do Founding payments go to $sivectra on Cash App?",
    a: "Sivectra ($sivectra) is the parent software engineering house behind Voicel. Accepting Founding 25 payments directly via $sivectra eliminates 7–14 day processor settlement holds so we can provision your custom domain, website sprint, and dedicated telecom infrastructure the exact same day—and pass $0 card-processing markups on to you.",
  },
  {
    q: "How do I pay for AI Zoe minutes & local Twilio lines after my Lifetime unlock?",
    a: "Your one-time Founding payment permanently eliminates the $297–$797/mo software subscription forever. Once your Lifetime Cell is active, you simply add any credit or debit card inside Workspace Settings → Usage Wallet (+$25 / +$50 / Auto-Recharge) for raw carrier numbers ($4.50/mo), AI Zoe talk minutes ($0.24/min), 1-Tap Video Consult minutes ($0.05/participant-min), and first-time carrier lookups ($0.004; repeat cached lookups are $0.000).",
  },
  {
    q: "How quickly do my website, AI commercials, and custom extension ship?",
    a: "Your Lifetime Voicel workspace unlocks the same day your payment lands. Your DFY speed-to-lead website + AI commercials ship within 7–10 business days of brand intake, and Agency custom Chrome Extension / dashboard sprints (scoped to one focused workflow spec) ship within 14 business days.",
  },
  {
    q: "How does the US Private Founder Meetup & Agency Flight/Hotel package work?",
    a: "We host an annual private US Founder Mastermind for our Founding 25 cohort (60+ days advance notice). Operator members ($1,500) receive 1 paid VIP ticket + hosted group meals. Agency members ($4,000, active 60+ days) receive 1 VIP ticket, hosted meals, 2 nights at the host hotel, and domestic US economy airfare credit up to $500 for the primary account holder.",
  },
] as const;

function FoundingPageInner() {
  const searchParams = useSearchParams();
  const successFlag = searchParams.get("success") === "1";
  const sessionIdParam = searchParams.get("session_id") || "";

  const [paymentRail, setPaymentRail] = useState<PaymentRail>("cashapp");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSignedInUser, setIsSignedInUser] = useState(false);

  // Cash App Instant Modal State
  const [cashAppModalTier, setCashAppModalTier] =
    useState<FoundingTierKey | null>(null);
  const [senderCashtag, setSenderCashtag] = useState("");
  const [referenceCode, setReferenceCode] = useState("SVC-1500");
  const [copiedField, setCopiedField] = useState<"tag" | "memo" | null>(null);
  const [qrFailed, setQrFailed] = useState(false);
  const [submittingCashApp, setSubmittingCashApp] = useState(false);
  const [cashAppError, setCashAppError] = useState<string | null>(null);
  const [cashAppReceipt, setCashAppReceipt] =
    useState<CashAppReceiptState | null>(null);

  // Optional Stripe Fallback State
  const [loadingStripeTier, setLoadingStripeTier] =
    useState<FoundingTierKey | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [verifiedOrder, setVerifiedOrder] =
    useState<VerifiedOrderState | null>(null);
  const [verifyingSession, setVerifyingSession] = useState(false);

  useEffect(() => {
    let mounted = true;
    const sb = getBrowserSupabase();

    if (sb) {
      sb.auth.getSession().then(({ data }) => {
        if (!mounted || !data?.session) return;
        setAccessToken(data.session.access_token);
        setIsSignedInUser(true);
        if (data.session.user?.email) {
          setEmail((prev) => prev || data.session.user.email || "");
        }
      });
    }

    if (successFlag && sessionIdParam) {
      Promise.resolve()
        .then(() => {
          if (mounted) setVerifyingSession(true);
          return fetch(
            `/api/stripe/founding-checkout?session_id=${encodeURIComponent(
              sessionIdParam
            )}`,
            { cache: "no-store" }
          );
        })
        .then((res) => res.json())
        .then((payload: Record<string, unknown>) => {
          if (!mounted) return;
          if (payload.ok) {
            setVerifiedOrder({
              tier: payload.tier === "agency" ? "agency" : "operator",
              paidUsd: Number(payload.paidUsd || 0),
              buyerEmail: String(payload.buyerEmail || ""),
              accountProvisioned: Boolean(payload.accountProvisioned),
            });
          }
        })
        .catch(() => null)
        .finally(() => {
          if (mounted) setVerifyingSession(false);
        });
    }

    return () => {
      mounted = false;
    };
  }, [successFlag, sessionIdParam]);

  const openCashAppModal = (tier: FoundingTierKey) => {
    const amount = tier === "agency" ? 4000 : 1500;
    const codeSuffix = Date.now().toString(36).slice(-4).toUpperCase();
    setReferenceCode(`SVC-${amount}-${codeSuffix}`);
    setCashAppError(null);
    setQrFailed(false);
    setCashAppModalTier(tier);
  };

  const handleCopyText = async (text: string, field: "tag" | "memo") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleConfirmCashAppPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashAppModalTier) return;
    setCashAppError(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanTag = senderCashtag.trim();

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setCashAppError("Enter your work email so we can unlock your account.");
      return;
    }
    if (!cleanTag) {
      setCashAppError(
        "Enter the Cash App $cashtag you sent payment from so we can verify instantly."
      );
      return;
    }
    if (!isSignedInUser && password.trim().length > 0 && password.length < 6) {
      setCashAppError("Password must be at least 6 characters.");
      return;
    }

    setSubmittingCashApp(true);
    try {
      let currentToken = accessToken;
      const sb = getBrowserSupabase();

      // Auto-create their Voicel operator account if they entered a password & aren't logged in yet
      if (sb && !isSignedInUser && password.length >= 6) {
        const { data: signUpData } = await sb.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim() || "Founding Partner",
              company_name: companyName.trim() || "Founding Cell",
              signup_source: "founder_sms",
              signup_detail: `Cash App ${SIVECTRA_CASHTAG} (${cashAppModalTier})`,
            },
          },
        });
        if (signUpData?.session?.access_token) {
          currentToken = signUpData.session.access_token;
          setAccessToken(currentToken);
          setIsSignedInUser(true);
          await fetch("/api/workspaces", {
            headers: { Authorization: `Bearer ${currentToken}` },
          }).catch(() => null);
        }
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (currentToken) {
        headers.Authorization = `Bearer ${currentToken}`;
      }

      const res = await fetch("/api/founding/cashapp", {
        method: "POST",
        headers,
        body: JSON.stringify({
          tier: cashAppModalTier,
          fullName: fullName.trim(),
          companyName: companyName.trim(),
          email: cleanEmail,
          senderCashtag: cleanTag,
          referenceCode,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        amountUsd?: number;
        senderCashtag?: string;
        referenceCode?: string;
        buyerEmail?: string;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        setCashAppError(
          payload.error || "Unable to submit confirmation. Please try again."
        );
        return;
      }

      setCashAppReceipt({
        tier: cashAppModalTier,
        amountUsd:
          payload.amountUsd || (cashAppModalTier === "agency" ? 4000 : 1500),
        senderCashtag: payload.senderCashtag || cleanTag,
        referenceCode: payload.referenceCode || referenceCode,
        buyerEmail: payload.buyerEmail || cleanEmail,
      });
      setCashAppModalTier(null);
    } catch (err) {
      setCashAppError(
        err instanceof Error ? err.message : "Network error submitting claim."
      );
    } finally {
      setSubmittingCashApp(false);
    }
  };

  const handleLaunchStripeCheckout = async (tier: FoundingTierKey) => {
    setCheckoutError(null);
    setLoadingStripeTier(tier);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch("/api/stripe/founding-checkout", {
        method: "POST",
        headers,
        body: JSON.stringify({
          tier,
          email: email.trim(),
          fullName: fullName.trim(),
          companyName: companyName.trim(),
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };

      if (!res.ok || !payload.url) {
        setCheckoutError(
          payload.error ||
            "Stripe Checkout unavailable — switch to Instant Cash App ($sivectra) above for immediate activation!"
        );
        return;
      }

      window.location.href = payload.url;
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Network error opening Stripe Checkout."
      );
    } finally {
      setLoadingStripeTier(null);
    }
  };

  const handleClaimTierClick = (tier: FoundingTierKey) => {
    if (paymentRail === "cashapp") {
      openCashAppModal(tier);
    } else {
      void handleLaunchStripeCheckout(tier);
    }
  };

  const activeModalAmount = cashAppModalTier === "agency" ? 4000 : 1500;
  const cashAppPayUrl = `https://cash.app/$${SIVECTRA_HANDLE}/${activeModalAmount}`;
  const cashAppQrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(
    cashAppPayUrl
  )}`;

  return (
    <section className="relative min-h-screen bg-[#0B0D10] text-white border-b border-white/8 px-4 py-12 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-96 w-190 rounded-full bg-[#2DD4BF]/10 blur-[150px]"
      />

      <div className="relative mx-auto max-w-6xl space-y-10">
        {/* CASH APP SUBMISSION CONFIRMATION BANNER */}
        {cashAppReceipt && (
          <div className="rounded-3xl border-2 border-[#00D632]/55 bg-[#11151A] p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#00D632]/15 border border-[#00D632]/40 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-[#00D632]" />
              </div>
              <div className="space-y-1.5">
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#00D632]">
                  Cash App Claim Logged in Founder HQ · Ref{" "}
                  {cashAppReceipt.referenceCode}
                </div>
                <h2 className="text-2xl font-extrabold text-white">
                  Sent ${cashAppReceipt.amountUsd.toLocaleString()} to{" "}
                  {SIVECTRA_CASHTAG} from {cashAppReceipt.senderCashtag}!
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Your Founding{" "}
                  <strong className="text-white">
                    {cashAppReceipt.tier === "agency"
                      ? "Agency Multi-Cell ($4,000)"
                      : "Operator ($1,500)"}
                  </strong>{" "}
                  claim for{" "}
                  <strong className="font-mono text-white">
                    {cashAppReceipt.buyerEmail}
                  </strong>{" "}
                  is now sitting at the top of Arnold&apos;s Founder HQ queue.
                  Tap the SMS button below to buzz Arnold&apos;s cell phone for
                  same-hour Lifetime activation &amp; onboarding kickoff!
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`sms:+17028612056?&body=${encodeURIComponent(
                  `Hey Arnold! Just sent $${cashAppReceipt.amountUsd} to $sivectra on Cash App from ${cashAppReceipt.senderCashtag} (Email: ${cashAppReceipt.buyerEmail} · Ref: ${cashAppReceipt.referenceCode}). Ready to unlock my Founding Lifetime Cell!`
                )}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#00D632] hover:bg-[#00bf2d] px-6 py-3 text-xs font-extrabold text-[#0B0D10]"
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  Text Arnold Now for Instant Unlock: (702) 861-2056 →
                </span>
              </a>

              <Link
                href={
                  isSignedInUser
                    ? "/dashboard"
                    : `/signup?email=${encodeURIComponent(
                        cashAppReceipt.buyerEmail
                      )}&plan=${
                        cashAppReceipt.tier === "agency" ? "agency" : "scale"
                      }`
                }
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0D10] hover:border-[#2DD4BF]/50 px-5 py-3 text-xs font-bold text-white"
              >
                <span>
                  {isSignedInUser
                    ? "Enter Workspace Dashboard"
                    : "Finish Creating Login"}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#2DD4BF]" />
              </Link>
            </div>
          </div>
        )}

        {/* STRIPE POST-CHECKOUT SUCCESS BANNER */}
        {(successFlag || verifyingSession) && (
          <div className="rounded-3xl border border-emerald-400/45 bg-[#11151A] p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-400/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
                {verifyingSession ? (
                  <Loader2 className="w-5 h-5 animate-spin text-emerald-300" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-emerald-300" />
                )}
              </div>
              <div className="space-y-1.5">
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Welcome to the Voicel Founding 25 Cohort
                </div>
                <h2 className="text-2xl font-extrabold text-white">
                  {verifyingSession
                    ? "Confirming your Founding Partner license..."
                    : `Your Founding ${
                        verifiedOrder?.tier === "agency"
                          ? "Agency Multi-Cell ($4,000)"
                          : "Operator ($1,500)"
                      } Spot is Locked!`}
                </h2>
              </div>
            </div>
          </div>
        )}

        {/* HERO HEADER & PARENT COMPANY BADGE */}
        <div className="text-center max-w-4xl mx-auto space-y-5">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Crown className="w-3.5 h-3.5" />
            <span>
              Founding 25 Cohort · Engineered by Sivectra ({SIVECTRA_CASHTAG})
            </span>
          </div>

          <h1 className="font-mono text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Kill your monthly software bill forever.{" "}
            <span className="text-[#2DD4BF]">
              We build your site, AI ads &amp; revenue OS.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-3xl mx-auto leading-relaxed">
            Public Voicel plans run{" "}
            <strong className="text-white">$297 to $797 every month</strong>.
            For our first{" "}
            <strong className="text-amber-300">25 Founding Partners</strong>,
            lock in{" "}
            <strong className="text-white">Lifetime Software OS access</strong>{" "}
            plus a Done-For-You Speed-to-Lead Website, Custom AI Video
            Commercials, Custom Sivectra Engineering, Direct Founder
            WhatsApp/Discord access, and our US Private Founder Meetup for{" "}
            <strong className="text-[#2DD4BF]">one single payment</strong>.
          </p>

          {/* PAYMENT RAIL SWITCHER: INSTANT CASH APP ($sivectra) PRIMARY */}
          <div className="mx-auto max-w-2xl rounded-2xl border border-white/12 bg-[#11151A] p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-left px-2">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#00D632]">
                Fastest Same-Hour Activation ($0 Fee)
              </div>
              <div className="text-xs text-slate-300">
                Direct to parent studio{" "}
                <strong className="font-mono text-white">
                  {SIVECTRA_CASHTAG}
                </strong>{" "}
                · Add card later in Settings for Usage Wallet
              </div>
            </div>

            <div className="inline-flex items-center rounded-xl border border-white/12 bg-[#0B0D10] p-1 shrink-0">
              <button
                type="button"
                onClick={() => setPaymentRail("cashapp")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs font-extrabold transition-colors cursor-pointer ${
                  paymentRail === "cashapp"
                    ? "bg-[#00D632] text-[#0B0D10]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Cash App ({SIVECTRA_CASHTAG})</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentRail("stripe")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs font-bold transition-colors cursor-pointer ${
                  paymentRail === "stripe"
                    ? "bg-[#2DD4BF] text-[#0B0D10]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Card / ACH</span>
              </button>
            </div>
          </div>

          {checkoutError && (
            <div className="mx-auto max-w-2xl rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-2.5 text-xs text-rose-200">
              {checkoutError}
            </div>
          )}
        </div>

        {/* SIDE-BY-SIDE GRAND SLAM TIER CARDS ($1,500 vs $4,000) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT 6 COLS: FOUNDING OPERATOR ($1,500 ONE-TIME) */}
          <div className="lg:col-span-6 rounded-3xl border border-white/12 bg-[#11151A] p-7 sm:p-8 flex flex-col justify-between space-y-6 shadow-2xl">
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  15 Spots Total · Solo &amp; Local Businesses
                </span>
                <h2 className="mt-2.5 font-mono text-2xl font-extrabold text-white">
                  Founding Operator
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Replaces $497/mo Scale Plan ($5,964/yr) — pays for itself in
                  6 weeks.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0B0D10] p-4 flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-mono text-4xl font-extrabold text-white tabular-nums">
                    $1,500
                  </span>
                  <span className="font-mono text-xs text-[#2DD4BF] font-bold ml-2">
                    ONE-TIME · $0/MO SOFTWARE FOREVER
                  </span>
                </div>
                <span className="font-mono text-xs line-through text-slate-500">
                  $5,964+ stack
                </span>
              </div>

              <div className="space-y-3">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  [ Everything Included in Your $1,500 Stack ]
                </div>

                {OPERATOR_STACK.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-white/8 bg-[#0B0D10] p-3.5 flex items-start gap-3"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 text-[#2DD4BF]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-extrabold text-white">
                            {item.title}
                          </span>
                          <span className="rounded-md bg-white/6 px-2 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                            {item.value}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                disabled={loadingStripeTier !== null}
                onClick={() => handleClaimTierClick("operator")}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-full py-4 px-6 text-sm font-extrabold transition-colors cursor-pointer shadow-xs disabled:opacity-60 ${
                  paymentRail === "cashapp"
                    ? "bg-[#00D632] hover:bg-[#00bf2d] text-[#0B0D10]"
                    : "bg-[#2DD4BF] hover:bg-[#22c1ad] text-[#0B0D10]"
                }`}
              >
                {loadingStripeTier === "operator" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Opening Checkout...</span>
                  </>
                ) : paymentRail === "cashapp" ? (
                  <>
                    <QrCode className="w-4 h-4" />
                    <span>
                      Pay $1,500 Instantly via Cash App ({SIVECTRA_CASHTAG})
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>Claim Founding Operator — $1,500 via Card / ACH</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <p className="text-center font-mono text-[10px] text-slate-400">
                1 Living Cell · 5 Rep Seats · Instant Activation via{" "}
                {SIVECTRA_CASHTAG}
              </p>
            </div>
          </div>

          {/* RIGHT 6 COLS: FOUNDING AGENCY MULTI-CELL ($4,000 ONE-TIME) */}
          <div className="lg:col-span-6 rounded-3xl border-2 border-amber-400/55 bg-[#11151A] p-7 sm:p-8 flex flex-col justify-between space-y-6 shadow-2xl relative">
            <div className="space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 border border-amber-400/45 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>
                    10 Spots Only · Agencies, Multi-Location &amp; White-Glove
                  </span>
                </span>
                <h2 className="mt-2.5 font-mono text-2xl font-extrabold text-white">
                  Founding Agency Multi-Cell
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Replaces $797/mo Agency OS ($9,564/yr) — equals just 5
                  months of standard billing.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-400/35 bg-[#0B0D10] p-4 flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-mono text-4xl font-extrabold text-amber-300 tabular-nums">
                    $4,000
                  </span>
                  <span className="font-mono text-xs text-white font-bold ml-2">
                    ONE-TIME · UNLIMITED CLIENT CELLS
                  </span>
                </div>
                <span className="font-mono text-xs line-through text-slate-500">
                  $44,964+ stack
                </span>
              </div>

              <div className="space-y-3">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  [ Everything in Operator PLUS Full Agency &amp; Retreat Stack ]
                </div>

                {AGENCY_STACK.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-amber-400/20 bg-[#0B0D10] p-3.5 flex items-start gap-3"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-extrabold text-white">
                            {item.title}
                          </span>
                          <span className="rounded-md bg-amber-400/12 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                            {item.value}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                disabled={loadingStripeTier !== null}
                onClick={() => handleClaimTierClick("agency")}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-amber-300 hover:bg-amber-200 disabled:opacity-60 py-4 px-6 text-sm font-extrabold text-[#0B0D10] transition-colors cursor-pointer shadow-xs"
              >
                {loadingStripeTier === "agency" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Opening Checkout...</span>
                  </>
                ) : paymentRail === "cashapp" ? (
                  <>
                    <QrCode className="w-4 h-4" />
                    <span>
                      Pay $4,000 Instantly via Cash App ({SIVECTRA_CASHTAG})
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>
                      Claim Agency Multi-Cell — $4,000 via Card / ACH
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <p className="text-center font-mono text-[10px] text-amber-200/80">
                Unlimited Client Cells · Custom Extension/Code Sprint · US
                Flight (up to $500) + 2-Night Hotel Covered
              </p>
            </div>
          </div>
        </div>

        {/* TRANSPARENT USAGE WALLET & LIVE TEST CALL STRIP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#11151A] p-6 space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#2DD4BF]">
              <Wallet className="w-4 h-4" />
              <span>How Your Card Links Later for Usage Wallet Credits</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Paying via{" "}
              <strong className="font-mono text-white">
                {SIVECTRA_CASHTAG}
              </strong>{" "}
              wipes out your monthly software license forever. Once inside your
              workspace, you can attach any Visa/Mastercard/Amex inside{" "}
              <strong className="text-white">
                Settings → Usage Wallet (+$25 / +$50 / Auto-Recharge)
              </strong>{" "}
              strictly for raw wholesale-plus carrier utilities:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 font-mono text-xs">
              <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-3">
                <div className="text-[10px] text-slate-400">CALL MY PHONE</div>
                <div className="text-sm font-extrabold text-[#2DD4BF] mt-0.5">
                  $0.00 / min
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Dial via your own SIM free
                </div>
              </div>
              <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-3">
                <div className="text-[10px] text-slate-400">AI ZOE &lt;15S</div>
                <div className="text-sm font-extrabold text-white mt-0.5">
                  $0.24 / min
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  $0 seat fee · raw talk time
                </div>
              </div>
              <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-3">
                <div className="text-[10px] text-slate-400">CARRIER CACHE</div>
                <div className="text-sm font-extrabold text-emerald-300 mt-0.5">
                  $0.000 repeat
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  $0.004 first lookup only
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#2DD4BF]/35 bg-[#11151A] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#2DD4BF]">
                <Bot className="w-4 h-4" />
                <span>Want Proof Before Sending Payment?</span>
              </div>
              <h3 className="text-lg font-extrabold text-white">
                Hear AI Zoe ring your cell phone in 12 seconds live.
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Text Arnold directly right now. We&apos;ll hop on a 10-minute
                Zoom, scrape your city live with the Zero-CSV Chrome Extractor,
                and trigger AI Zoe straight to your phone before you spend a
                dime.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="sms:+17028612056?&body=Hey%20Arnold!%20Interested%20in%20a%20Voicel%20Founding%2025%20spot%20—%20can%20we%20run%20a%20quick%2010-min%20live%20AI%20Zoe%20demo?"
                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-100 px-5 py-2.5 text-xs font-extrabold text-[#0B0D10]"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Text Arnold: (702) 861-2056</span>
              </a>

              <Link
                href="/pricing"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2DD4BF] hover:underline"
              >
                <span>Compare vs. Monthly Plans →</span>
              </Link>
            </div>
          </div>
        </div>

        {/* FOUNDING PARTNER TERMS & FAQ */}
        <div className="rounded-3xl border border-white/10 bg-[#11151A] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#2DD4BF]">
                [ 03 ] {"//"} Founding Partner Terms &amp; Sivectra Parent
                House Guarantee
              </div>
              <h2 className="text-xl font-extrabold text-white mt-1">
                Crystal-Clear Deliverables, Zero Fine-Print Surprises
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
              <span>14-Day Working-System Guarantee</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GUARDRAIL_FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-white/8 bg-[#0B0D10] p-4 space-y-1.5"
              >
                <h3 className="text-xs font-extrabold text-white flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                  <span>{item.q}</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed pl-6">
                  {item.a}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>
                Voicel is a proprietary SaaS house of{" "}
                <strong className="text-slate-300">
                  Sivectra ({SIVECTRA_CASHTAG})
                </strong>
              </span>
            </span>
            <div className="flex items-center gap-3">
              <Link href="/terms" className="hover:text-slate-300 underline">
                Terms of Service
              </Link>
              <Link href="/privacy" className="hover:text-slate-300 underline">
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          INSTANT CASH APP ($sivectra) CHECKOUT & AUTO-ACCOUNT LINK MODAL
          ===================================================================== */}
      {cashAppModalTier && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-[#00D632]/45 bg-[#11151A] p-6 sm:p-7 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D632]/15 border border-[#00D632]/40 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#00D632]">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    Instant Founding Settlement · Parent Company: Sivectra
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-white">
                  {cashAppModalTier === "agency"
                    ? "Founding Agency Multi-Cell — $4,000 One-Time"
                    : "Founding Operator — $1,500 One-Time"}
                </h2>
                <p className="text-xs text-slate-400">
                  Step 1: Send{" "}
                  <strong className="text-white font-mono">
                    ${activeModalAmount.toLocaleString()}
                  </strong>{" "}
                  to{" "}
                  <strong className="text-[#00D632] font-mono">
                    {SIVECTRA_CASHTAG}
                  </strong>{" "}
                  on Cash App. Step 2: Submit your{" "}
                  <code className="text-slate-200">$cashtag</code> below so we
                  unlock your Lifetime Cell right away.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCashAppModalTier(null)}
                className="p-2 rounded-xl bg-[#0B0D10] border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* STEP 1: QR CODE + DIRECT CASH APP DEEP LINK + COPY CASHTAG/MEMO */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0D10] p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 flex flex-col items-center justify-center">
                {!qrFailed ? (
                  <div className="rounded-2xl bg-white p-2.5 shadow-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cashAppQrSrc}
                      alt={`Scan to pay ${SIVECTRA_CASHTAG} $${activeModalAmount}`}
                      onError={() => setQrFailed(true)}
                      className="w-36 h-36 object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-36 h-36 rounded-2xl border border-[#00D632]/40 bg-[#11151A] flex flex-col items-center justify-center text-center p-3">
                    <QrCode className="w-8 h-8 text-[#00D632] mb-1" />
                    <span className="font-mono text-xs font-bold text-white">
                      {SIVECTRA_CASHTAG}
                    </span>
                  </div>
                )}
                <span className="font-mono text-[10px] text-slate-400 mt-2">
                  Scan with Phone Camera
                </span>
              </div>

              <div className="sm:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#11151A] px-3.5 py-2.5">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-slate-400">
                      Official Sivectra Cashtag
                    </div>
                    <div className="font-mono text-lg font-extrabold text-[#00D632]">
                      {SIVECTRA_CASHTAG}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(SIVECTRA_CASHTAG, "tag")
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-[#0B0D10] hover:border-[#00D632]/50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-white cursor-pointer"
                    >
                      {copiedField === "tag" ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#00D632]" />
                          <span className="text-[#00D632]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#00D632]" />
                          <span>Copy Tag</span>
                        </>
                      )}
                    </button>

                    <a
                      href={cashAppPayUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#00D632] hover:bg-[#00bf2d] px-3 py-1.5 font-mono text-[11px] font-extrabold text-[#0B0D10]"
                    >
                      <span>
                        Open Cash App (${activeModalAmount.toLocaleString()})
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#11151A] px-3.5 py-2">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-slate-400">
                      Include Reference Note in Cash App &ldquo;For&rdquo; Line
                    </div>
                    <div className="font-mono text-xs font-bold text-white">
                      {referenceCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyText(referenceCode, "memo")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-[#0B0D10] px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    {copiedField === "memo" ? (
                      <span className="text-[#00D632]">Copied!</span>
                    ) : (
                      <span>Copy Note</span>
                    )}
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Daily Cash App limit tip: If your personal Cash App cap is
                  $2,500/day on the $4,000 Agency tier, you can send $2,500 +
                  $1,500 using the same reference code{" "}
                  <strong className="font-mono text-slate-200">
                    {referenceCode}
                  </strong>{" "}
                  or switch to Card / ACH.
                </p>
              </div>
            </div>

            {/* STEP 2: ACCOUNT CREATION & SENDER $CASHTAG CONFIRMATION FORM */}
            <form onSubmit={handleConfirmCashAppPayment} className="space-y-3.5">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                Step 2 · Link Your Voicel Login &amp; Confirm Sender $Cashtag
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Marcus Vance"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#00D632]"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Agency / Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Apex Rev Partners"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#00D632]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                    Work Email (Your Voicel Login)
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#00D632]"
                  />
                </div>

                {!isSignedInUser ? (
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
                      Create Workspace Password (6+ chars)
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Auto-creates your Voicel Cell"
                      className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#00D632]"
                    />
                  </div>
                ) : (
                  <div className="flex items-end">
                    <div className="w-full rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 font-mono text-[11px] text-emerald-300">
                      ✓ Signed in — will link directly to your Cell
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[#00D632] font-bold mb-1">
                  Your Cash App $Cashtag (That You Sent $
                  {activeModalAmount.toLocaleString()} From)
                </label>
                <input
                  type="text"
                  required
                  value={senderCashtag}
                  onChange={(e) => setSenderCashtag(e.target.value)}
                  placeholder="$yourcashtag"
                  className="w-full rounded-xl border border-[#00D632]/45 bg-[#0B0D10] px-3.5 py-2.5 font-mono text-sm font-bold text-white placeholder:text-slate-500 outline-none focus:border-[#00D632]"
                />
              </div>

              {cashAppError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
                  {cashAppError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const tier = cashAppModalTier;
                    setCashAppModalTier(null);
                    setPaymentRail("stripe");
                    void handleLaunchStripeCheckout(tier);
                  }}
                  className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                >
                  Prefer Card / US Bank instead?
                </button>

                <button
                  type="submit"
                  disabled={submittingCashApp}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#00D632] hover:bg-[#00bf2d] disabled:opacity-60 px-6 py-3 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
                >
                  {submittingCashApp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Logging Claim in Founder HQ...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        I Sent ${activeModalAmount.toLocaleString()} to{" "}
                        {SIVECTRA_CASHTAG} — Activate My Spot
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default function FoundingCohortPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0D10] flex items-center justify-center font-mono text-xs text-slate-400">
          Loading Founding 25 Partner Vault...
        </div>
      }
    >
      <FoundingPageInner />
    </Suspense>
  );
}