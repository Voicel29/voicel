import React from "react";
import Link from "next/link";
import {
  Database,
  Globe,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Voicel",
  description:
    "How Voicel protects workspace data, enforces A2P 10DLC carrier privacy, and handles Chrome Extension permissions.",
};

export default function PrivacyPolicyPage() {
  return (
    <section className="relative min-h-screen bg-[#0B0D10] text-white border-b border-white/8 px-4 py-14 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-72 w-160 rounded-full bg-[#2DD4BF]/8 blur-[140px]"
      />

      <div className="relative mx-auto max-w-4xl space-y-8">
        {/* HEADER */}
        <div className="rounded-3xl border border-white/12 bg-[#11151A] p-7 sm:p-10 space-y-4 shadow-2xl">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#2DD4BF]">
            [ 01 ] {"//"} Privacy, Carrier &amp; Extension Compliance
          </p>
          <h1 className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Voicel Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Effective Date: December 23, 2026 · Last Updated: December 23, 2026
          </p>
          <p className="text-sm text-slate-300 leading-relaxed">
            Voicel (&ldquo;Voicel,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or
            &ldquo;our&rdquo;) operates{" "}
            <strong className="text-white">https://voicel.xyz</strong>, the
            Voicel Living Cell Revenue OS, and the Voicel Lead Extractor Chrome
            Extension. This Privacy Policy explains what data we collect, how we
            isolate customer workspaces, and our strict carrier and browser
            extension privacy commitments.
          </p>

          <div className="flex flex-wrap gap-2 pt-2 font-mono text-[11px]">
            <a
              href="#sms-compliance"
              className="rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-3 py-1.5 font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
            >
              A2P 10DLC &amp; SMS Privacy
            </a>
            <a
              href="#chrome-extension"
              className="rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-1.5 font-semibold text-slate-300 hover:border-white/25"
            >
              Chrome Extension Data Policy
            </a>
            <a
              href="#workspace-isolation"
              className="rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-1.5 font-semibold text-slate-300 hover:border-white/25"
            >
              Supabase RLS Isolation
            </a>
            <Link
              href="/terms"
              className="rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-1.5 font-semibold text-slate-300 hover:border-[#2DD4BF]/40 hover:text-white"
            >
              Read Terms of Service →
            </Link>
          </div>
        </div>

        {/* 1. INFORMATION WE COLLECT */}
        <div className="rounded-2xl border border-white/10 bg-[#11151A] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#2DD4BF] shrink-0" />
            <h2 className="font-mono text-lg font-bold text-white">
              1. Information We Collect
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc pl-5">
            <li>
              <strong className="text-white">Account &amp; Billing Data:</strong>{" "}
              Your name, company or agency name, work email address, encrypted
              authentication credentials, subscription tier, and payment method
              identifiers processed securely by Stripe (Voicel never stores raw
              credit card numbers on our servers).
            </li>
            <li>
              <strong className="text-white">
                Living Cell Workspace Data:
              </strong>{" "}
              Prospect records, Offer Nucleus configurations, uploaded Lead Card
              vault attachments, call outcomes, transcripts, phone line
              verification statuses, and outreach notes that you import or
              create inside your isolated Living Cell(s).
            </li>
            <li>
              <strong className="text-white">
                Telephony &amp; Usage Telemetry:
              </strong>{" "}
              Call and SMS metadata (timestamps, duration, caller ID pool line,
              delivery/opt-out status) required to route communications via
              Twilio, Vapi (AI Zoe), and PhoneValidator and to maintain accurate
              Usage Wallet balances.
            </li>
          </ul>
        </div>

        {/* 2. MANDATORY A2P 10DLC & SMS PRIVACY DISCLOSURE */}
        <div
          id="sms-compliance"
          className="rounded-2xl border border-[#2DD4BF]/35 bg-[#11151A] p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-[#2DD4BF] shrink-0" />
            <h2 className="font-mono text-lg font-bold text-white">
              2. Mobile Messaging, A2P 10DLC &amp; TCPA Privacy Commitment
            </h2>
          </div>

          <div className="rounded-xl border border-[#2DD4BF]/30 bg-[#0B0D10] p-4 text-sm text-slate-200 leading-relaxed">
            <strong className="text-[#2DD4BF]">
              Strict Mobile Non-Sharing Clause:
            </strong>{" "}
            No mobile information will be shared with third parties or
            affiliates for marketing or promotional purposes. Information
            sharing to subcontractors in support services, such as customer
            service, carrier routing, or telecommunications delivery, is
            permitted solely to provide the service. All other use case
            categories exclude text messaging originator opt-in data and
            consent; this information will not be shared with or sold to any
            third parties.
          </div>

          <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
            <li>
              <strong className="text-white">Instant Opt-Out (STOP):</strong>{" "}
              Recipients of SMS messages sent by Voicel or Voicel workspaces may
              opt out at any time by replying{" "}
              <code className="font-mono text-xs bg-[#0B0D10] px-1.5 py-0.5 rounded text-[#2DD4BF]">
                STOP
              </code>
              ,{" "}
              <code className="font-mono text-xs bg-[#0B0D10] px-1.5 py-0.5 rounded text-[#2DD4BF]">
                UNSUBSCRIBE
              </code>
              ,{" "}
              <code className="font-mono text-xs bg-[#0B0D10] px-1.5 py-0.5 rounded text-[#2DD4BF]">
                CANCEL
              </code>
              ,{" "}
              <code className="font-mono text-xs bg-[#0B0D10] px-1.5 py-0.5 rounded text-[#2DD4BF]">
                END
              </code>
              , or{" "}
              <code className="font-mono text-xs bg-[#0B0D10] px-1.5 py-0.5 rounded text-[#2DD4BF]">
                QUIT
              </code>
              . Our inbound carrier webhook automatically flags opted-out
              numbers as <em>Do Not Call / Do Not Text</em> immediately.
            </li>
            <li>
              <strong className="text-white">Help &amp; Carrier Rates:</strong>{" "}
              Reply{" "}
              <code className="font-mono text-xs bg-[#0B0D10] px-1.5 py-0.5 rounded text-[#2DD4BF]">
                HELP
              </code>{" "}
              for assistance or email{" "}
              <a
                href="mailto:getvoicel@gmail.com"
                className="text-[#2DD4BF] underline"
              >
                getvoicel@gmail.com
              </a>
              . Message frequency varies. Standard message and data rates may
              apply.
            </li>
          </ul>
        </div>

        {/* 3. CHROME WEB STORE & LEAD EXTRACTOR EXTENSION POLICY */}
        <div
          id="chrome-extension"
          className="rounded-2xl border border-white/10 bg-[#11151A] p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#2DD4BF] shrink-0" />
            <h2 className="font-mono text-lg font-bold text-white">
              3. Voicel Lead Extractor Chrome Extension Policy
            </h2>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            The Voicel Lead Extractor Chrome Extension serves a single purpose:
            allowing authenticated Voicel users to clip publicly displayed
            business contact information from supported directory and social
            pages (Google Maps, Google X-Ray Search, Instagram, Facebook, and
            TikTok) directly into their designated Voicel Living Cell list.
          </p>
          <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
            <li>
              <strong className="text-white">User-Initiated Only:</strong>{" "}
              Extraction runs strictly when you click{" "}
              <em>Start Bulk Extract</em> or <em>+1 Pass</em>. We never collect
              general web browsing history, unrelated tabs, personal passwords,
              or keystrokes.
            </li>
            <li>
              <strong className="text-white">Session Token Scope:</strong> The
              extension reads your active Voicel Supabase session token solely
              from <code className="font-mono text-xs">voicel.xyz</code> to
              authenticate direct lead imports into your own account.
            </li>
            <li>
              <strong className="text-white">Chrome Web Store Limited Use:</strong>{" "}
              Our use of information received from Google APIs and Chrome
              Extension permissions adheres strictly to the Chrome Web Store
              User Data Policy, including the Limited Use requirements. We never
              sell, rent, or transfer user-extracted leads to third-party data
              brokers or advertisers.
            </li>
          </ul>
        </div>

        {/* 4. WORKSPACE ISOLATION & SUBPROCESSORS */}
        <div
          id="workspace-isolation"
          className="rounded-2xl border border-white/10 bg-[#11151A] p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-[#2DD4BF] shrink-0" />
            <h2 className="font-mono text-lg font-bold text-white">
              4. Row-Level Security (RLS) &amp; Subprocessors
            </h2>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Every customer account and Agency Client Cell is isolated at the
            PostgreSQL database layer using Supabase Row-Level Security (RLS)
            and encrypted in transit (TLS 1.2+) and at rest (AES-256). We never
            co-mingle or resell your prospect lists across other customer
            accounts.
          </p>
          <p className="text-sm text-slate-300 leading-relaxed">
            To deliver live telephony, AI voice/copy generation, line
            verification, and billing, we process necessary operational payloads
            through vetted infrastructure providers: Supabase (database &amp;
            storage), Vercel (application hosting), Stripe (PCI-DSS Level 1
            billing), Twilio (voice &amp; SMS carrier delivery), Vapi (sub-15s
            AI voice orchestration), Google Gemini API (AI message generation),
            and PhoneValidator (line-type lookup).
          </p>
        </div>

        {/* 5. DATA RETENTION, RIGHTS & CONTACT */}
        <div className="rounded-2xl border border-white/10 bg-[#11151A] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#2DD4BF] shrink-0" />
            <h2 className="font-mono text-lg font-bold text-white">
              5. Your Data Rights, Retention &amp; Contact
            </h2>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            You retain full ownership of all leads, files, and configurations
            stored inside your Voicel workspace. You may export your leads as
            CSV or permanently delete individual prospects, lists, or your
            entire account at any time. To request full account erasure, data
            portability, or privacy support, contact us directly:
          </p>

          <div className="rounded-xl border border-white/10 bg-[#0B0D10] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="inline-flex items-center gap-2 text-slate-200 font-mono">
              <Mail className="w-4 h-4 text-[#2DD4BF]" />
              <span>Voicel Privacy &amp; Compliance Desk:</span>
              <a
                href="mailto:getvoicel@gmail.com"
                className="font-bold text-[#2DD4BF] hover:underline"
              >
                getvoicel@gmail.com
              </a>
            </div>
            <span className="text-slate-400">San Antonio, TX · USA</span>
          </div>
        </div>
      </div>
    </section>
  );
}