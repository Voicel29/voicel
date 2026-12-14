"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Dna,
  Sparkles,
  Zap,
  Bot,
  Phone,
  Check,
  Building2,
  ExternalLink,
  RotateCcw,
  MessageSquare,
  Mail,
  AtSign,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { OfferNucleus, BlitzChannel } from "@/lib/types";

const TONES: OfferNucleus["brandTone"][] = [
  "Casual Peer",
  "Direct Executive",
  "High-Energy Closer",
];

const PREVIEW_CHANNELS: {
  id: BlitzChannel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "sms", label: "SMS", icon: MessageSquare },
  { id: "instagram", label: "IG DM", icon: AtSign },
  { id: "whatsapp", label: "WhatsApp", icon: MessageSquare },
  { id: "email", label: "Email", icon: Mail },
];

export default function NucleusPage() {
  const { activeCell, activeNucleus, prospects, updateActiveNucleus } =
    useVoicel();

  const [form, setForm] = useState<OfferNucleus>(activeNucleus);
  const [previewChannel, setPreviewChannel] = useState<BlitzChannel>("sms");
  const [savedFlag, setSavedFlag] = useState(false);

  // Sync local form cleanly whenever user swaps Client Cells in the top bar
  const [trackedCellId, setTrackedCellId] = useState(activeCell.id);
  if (trackedCellId !== activeCell.id) {
    setTrackedCellId(activeCell.id);
    setForm(activeNucleus);
  }

  const sampleLead = prospects[0] || null;
  const sampleFirst =
    sampleLead?.name && sampleLead.name !== "(no name)"
      ? sampleLead.name.split(/[\s_]+/)[0]
      : "Marcus";
  const sampleCompany = sampleLead?.company || "Vegas Desert Home Buyers";

  const liveCookedPreview = useMemo(() => {
    const biz = form.businessName.trim() || "Voicel";
    const offer = form.coreOffer.trim().toLowerCase() || "scale booked calls";
    const proof =
      form.proofPoint.trim() || "3.4x more booked appointments in 14 days";
    const pain =
      form.painPointSolved.trim().toLowerCase() || "slow manual follow-up";
    const cta =
      form.ctaQuestion.trim() || "Worth a quick 10-minute look this week?";
    const greeting =
      form.brandTone === "Direct Executive"
        ? "Hi"
        : form.brandTone === "High-Energy Closer"
          ? "Yo"
          : "Hey";

    if (previewChannel === "email") {
      return {
        subject: `Quick question for ${sampleCompany} (${biz})`,
        body: `${greeting} ${sampleFirst},\n\nReaching out from ${biz} — most ${form.niche.toLowerCase() || "local"} teams lose high-intent inquiries to ${pain}.\n\nWe ${offer} (${proof}).\n\n${cta}\n\nBooking link: ${form.bookingLink}`,
      };
    }

    if (previewChannel === "instagram") {
      return {
        subject: "",
        body: `${greeting} ${sampleFirst}! Saw ${sampleCompany} on IG — quick question: we just hit ${proof} and wondered if you're open to ${offer}?`,
      };
    }

    if (previewChannel === "whatsapp") {
      return {
        subject: "",
        body: `${greeting} ${sampleFirst} — reaching out from ${biz} regarding ${sampleCompany}. We ${offer} (${proof}). ${cta}`,
      };
    }

    return {
      subject: "",
      body: `${greeting} ${sampleFirst} — quick question from ${biz} about ${sampleCompany}: ${cta}`,
    };
  }, [form, previewChannel, sampleCompany, sampleFirst]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateActiveNucleus(form);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleReset = () => {
    setForm(activeNucleus);
  };

  const hasUnsavedChanges =
    JSON.stringify(form) !== JSON.stringify(activeNucleus);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeCell.accentHex }}
            />
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#2DD4BF]">
              {activeCell.name} · Biological Cell Brain
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            Offer Nucleus
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Define your offer, ICP, proof &amp; booking link once per Cell. That
            single DNA automatically cooks 6-Channel AI Blitz outreach, Power
            Dialer scripts &amp; AI Zoe sub-15s inbound calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/agency"
            className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/10 text-slate-200 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Switch Client Cell</span>
          </Link>
          <Link
            href="/blitz"
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl transition-colors shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Launch AI Blitz →</span>
          </Link>
        </div>
      </div>

      {/* DOWNSTREAM RECEPTOR STRIP */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-xs space-y-0.5">
            <p className="font-bold text-white">6-Channel AI Blitz Cooker</p>
            <p className="text-slate-400 leading-relaxed">
              Adapts this Nucleus into platform-native Openers, Follow-Ups &amp;
              Closers for SMS, WhatsApp, IG, FB, TikTok &amp; Email.
            </p>
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="text-xs space-y-0.5">
            <p className="font-bold text-white">AI Zoe Speed-to-Lead</p>
            <p className="text-slate-400 leading-relaxed">
              Equips Zoe with your exact Core Offer, Proof Point &amp; Calendar
              URL when dialing inbound Meta &amp; web form leads in &lt;15s.
            </p>
          </div>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div className="text-xs space-y-0.5">
            <p className="font-bold text-white">Power Dialer &amp; Isolation</p>
            <p className="text-slate-400 leading-relaxed">
              Stays 100% isolated inside{" "}
              <strong className="text-white">{activeCell.name}</strong> so
              client messaging never crosses workspaces.
            </p>
          </div>
        </div>
      </div>

      {/* MAIN 2-COLUMN EDITOR + LIVE MULTI-CHANNEL PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-[#11151A] border border-white/8 rounded-2xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/8">
            <div className="flex items-center gap-2">
              <Dna className="w-4 h-4 text-[#2DD4BF]" />
              <span className="font-extrabold uppercase tracking-wider text-white">
                Cell DNA Fields ({activeCell.name})
              </span>
            </div>
            {hasUnsavedChanges ? (
              <span className="text-[11px] font-semibold text-amber-300">
                ● Unsaved edits
              </span>
            ) : (
              <span className="text-[11px] text-emerald-300">
                ✓ Synced live
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">
                Brand / Client Business Name
              </label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) =>
                  setForm({ ...form, businessName: e.target.value })
                }
                placeholder="e.g. Silver State Roofing & Solar"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Vertical / Niche
              </label>
              <input
                type="text"
                value={form.niche}
                onChange={(e) => setForm({ ...form, niche: e.target.value })}
                placeholder="e.g. Residential Roofing & Storm Restoration"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">
              Ideal Customer Profile (ICP)
            </label>
            <input
              type="text"
              value={form.icpSummary}
              onChange={(e) => setForm({ ...form, icpSummary: e.target.value })}
              placeholder="Who are we reaching out to or qualifying?"
              className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">
              Core Offer / Value Hook
            </label>
            <textarea
              rows={2}
              value={form.coreOffer}
              onChange={(e) => setForm({ ...form, coreOffer: e.target.value })}
              placeholder="What specific outcome or offer are we putting on the table?"
              className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">
                Primary Pain Point Solved
              </label>
              <textarea
                rows={2}
                value={form.painPointSolved}
                onChange={(e) =>
                  setForm({ ...form, painPointSolved: e.target.value })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Proof Point / Credibility Stat
              </label>
              <textarea
                rows={2}
                value={form.proofPoint}
                onChange={(e) =>
                  setForm({ ...form, proofPoint: e.target.value })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">
                Booking Calendar URL
              </label>
              <input
                type="text"
                value={form.bookingLink}
                onChange={(e) =>
                  setForm({ ...form, bookingLink: e.target.value })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Low-Friction CTA Question
              </label>
              <input
                type="text"
                value={form.ctaQuestion}
                onChange={(e) =>
                  setForm({ ...form, ctaQuestion: e.target.value })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Voice &amp; Tone</label>
              <select
                value={form.brandTone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    brandTone: e.target.value as OfferNucleus["brandTone"],
                  })
                }
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={!hasUnsavedChanges}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revert Changes</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer shadow-sm"
            >
              {savedFlag ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Nucleus Synced Across Cell!</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Save &amp; Sync Cell Nucleus</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* RIGHT COLUMN: REAL-TIME MULTI-CHANNEL + AI ZOE PREVIEW */}
        <div className="lg:col-span-5 bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#2DD4BF]">
              Live Receptor Output Preview
            </span>
            <Link
              href="/zoe"
              className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
            >
              <span>AI Zoe Hub</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          {/* Channel Switcher Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {PREVIEW_CHANNELS.map((ch) => {
              const Icon = ch.icon;
              const active = previewChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setPreviewChannel(ch.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/45 text-[#2DD4BF]"
                      : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{ch.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Blitz Output */}
          <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Cooked {previewChannel.toUpperCase()} Opener
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {liveCookedPreview.body.length} chars
              </span>
            </div>
            {liveCookedPreview.subject && (
              <p className="text-[11px] font-semibold text-white pb-1.5 border-b border-white/6">
                Subject: {liveCookedPreview.subject}
              </p>
            )}
            <p className="text-slate-200 whitespace-pre-line leading-relaxed">
              {liveCookedPreview.body}
            </p>
          </div>

          {/* Live AI Zoe Speed-to-Lead Greeting */}
          <div className="bg-[#0B0D10] border border-[#2DD4BF]/25 rounded-xl p-4 space-y-1.5 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" />
              AI Zoe (&lt;15s Form Lead Voice Opener)
            </span>
            <p className="text-slate-200 leading-relaxed">
              &ldquo;Hi {sampleFirst}! This is Zoe on the line at{" "}
              {form.businessName || "Voicel"} — you just tapped our form a few
              seconds ago about{" "}
              {(form.coreOffer || "booking an appointment").toLowerCase()}.{" "}
              {form.ctaQuestion}&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}