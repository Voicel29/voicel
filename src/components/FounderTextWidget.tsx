"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { X, QrCode, Copy, Check, Smartphone, CalendarDays, MessageCircle, Send } from "lucide-react";
import { useWhiteLabel } from "@/context/WhiteLabelContext";

const FOUNDER_PHONE_E164 = "+17028612056";
const FOUNDER_PHONE_DISPLAY = "(702) 861-2056";

const AVATAR_CANDIDATES = [
  "/founder-arnold.jpg",
  "/founder-arnold.png",
  "/arnold.jpg",
];

export default function FounderTextWidget() {
  const { isWhiteLabeled } = useWhiteLabel();
  const [open, setOpen] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [message, setMessage] = useState("");
  const [launched, setLaunched] = useState(false);
  const [showQrFallback, setShowQrFallback] = useState(false);
  const [copied, setCopied] = useState(false);
  const [avatarIdx, setAvatarIdx] = useState(0);

  const composedBody = useMemo(() => {
    const cleanMsg =
      message.trim() || "Hey Arnold! Quick question about Voicel:";
    const headerParts: string[] = [];
    if (visitorName.trim()) {
      headerParts.push(`Hey Arnold, it's ${visitorName.trim()}`);
    }
    if (visitorPhone.trim()) {
      headerParts.push(`(${visitorPhone.trim()})`);
    }

    if (headerParts.length === 0) return cleanMsg;
    return `${headerParts.join(" ")} — ${cleanMsg}`;
  }, [visitorName, visitorPhone, message]);

  const nativeSmsHref = useMemo(
    () => `sms:${FOUNDER_PHONE_E164}?&body=${encodeURIComponent(composedBody)}`,
    [composedBody]
  );

  const handleLaunchNativeSms = (e: React.FormEvent) => {
    e.preventDefault();
    setLaunched(true);
    if (typeof window !== "undefined") {
      window.location.href = nativeSmsHref;
    }
  };

  const handleCopyNumberAndText = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${FOUNDER_PHONE_DISPLAY}\n${composedBody}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission warning
    }
  };

  const showPhoto = avatarIdx < AVATAR_CANDIDATES.length;
  if (isWhiteLabeled) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* =========================================================
          POPUP CARD — VOICEL TEAL OUTER BORDER & OFFSET TEAL SHADOW
          ========================================================= */}
      {open && (
        <div className="w-[calc(100vw-2.5rem)] max-w-95 rounded-3xl bg-white text-[#0B0D10] border-2 border-[#2DD4BF] ring-4 ring-[#2DD4BF]/20 shadow-[6px_6px_0px_#2DD4BF,0_18px_42px_rgba(45,212,191,0.22)] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150">
          {/* Top Founder Header */}
          <div className="bg-[#0B0D10] border-b border-[#2DD4BF]/30 px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative w-11 h-11 rounded-full border-2 border-[#2DD4BF] ring-2 ring-[#2DD4BF]/25 bg-[#2DD4BF]/15 overflow-hidden flex items-center justify-center shrink-0">
                {showPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={AVATAR_CANDIDATES[avatarIdx]}
                    alt="Arnold — Founder, Voicel"
                    onError={() => setAvatarIdx((i) => i + 1)}
                    className="w-full h-full object-cover object-top select-none"
                  />
                ) : (
                  <span className="font-mono text-sm font-extrabold text-[#2DD4BF]">
                    AL
                  </span>
                )}
              </div>
              <div>
                <div className="text-sm font-extrabold text-white leading-tight flex items-center gap-1.5">
                  <span>Arnold</span>
                  <span className="w-2 h-2 rounded-full bg-[#2DD4BF]" />
                </div>
                <div className="font-mono text-[10px] tracking-widest uppercase text-[#2DD4BF]">
                  FOUNDER, VOICEL
                </div>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close Text the Founder"
              onClick={() => {
                setOpen(false);
                setLaunched(false);
                setShowQrFallback(false);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Card Body */}
          <form onSubmit={handleLaunchNativeSms} className="p-5 space-y-4">
            <h3 className="text-xl font-extrabold tracking-tight leading-snug text-[#0B0D10]">
              Talk to the Founder{" "}
              <span className="text-[#14B8A6]">or book a demo.</span>
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <Link href="/demo" onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] px-3 text-xs font-extrabold text-[#0B0D10]">
                <CalendarDays className="h-4 w-4" /> Schedule Demo
              </Link>
              <a href={`https://wa.me/17028612056?text=${encodeURIComponent(composedBody)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-bold text-[#0B0D10] hover:bg-slate-100">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
              <a href="https://t.me/VoicelOSbot?start=ask_founder" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-bold text-[#0B0D10] hover:bg-slate-100">
                <Send className="h-4 w-4" /> Telegram
              </a>
              <a href={nativeSmsHref} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-bold text-[#0B0D10] hover:bg-slate-100">
                <Smartphone className="h-4 w-4" /> Direct SMS
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  NAME
                </label>
                <input
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Jane Smith"
                  className="w-full rounded-xl border border-slate-300 bg-slate-100/80 px-3 py-2 text-xs font-medium text-[#0B0D10] placeholder:text-slate-400 outline-none focus:border-[#2DD4BF] focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  PHONE NUMBER
                </label>
                <input
                  type="tel"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  placeholder="(555) 123-4567"
                  className="w-full rounded-xl border border-slate-300 bg-slate-100/80 px-3 py-2 text-xs font-medium text-[#0B0D10] placeholder:text-slate-400 outline-none focus:border-[#2DD4BF] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                MESSAGE
              </label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What would you like to ask?"
                className="w-full rounded-xl border border-slate-300 bg-slate-100/80 p-3 text-xs font-medium text-[#0B0D10] placeholder:text-slate-400 outline-none focus:border-[#2DD4BF] focus:bg-white resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#2DD4BF] hover:bg-[#22c1ad] text-[#0B0D10] font-extrabold text-sm py-3 px-5 transition-colors cursor-pointer shadow-xs"
            >
              Send message
            </button>

            <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-500">
              <a
                href={nativeSmsHref}
                className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Direct: {FOUNDER_PHONE_DISPLAY}</span>
              </a>

              <button
                type="button"
                onClick={() => setShowQrFallback((v) => !v)}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#0B0D10] cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>{showQrFallback ? "Hide QR" : "On PC? Scan QR"}</span>
              </button>
            </div>

            {(launched || showQrFallback) && (
              <div className="rounded-2xl border border-[#2DD4BF]/40 bg-[#F0FDFA] p-3 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=108x108&data=${encodeURIComponent(
                    nativeSmsHref
                  )}`}
                  alt="Scan to text Arnold"
                  className="w-16 h-16 rounded-lg bg-white p-1 border border-[#2DD4BF]/40 shrink-0"
                />
                <div className="space-y-1 text-[11px] text-slate-600 min-w-0">
                  <p className="font-bold text-[#0B0D10]">
                    {launched
                      ? "Opening your Messages app..."
                      : "Scan with your phone camera"}
                  </p>
                  <p className="leading-snug">
                    Pre-fills your text to{" "}
                    <strong className="text-[#0B0D10]">
                      {FOUNDER_PHONE_DISPLAY}
                    </strong>{" "}
                    instantly.
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyNumberAndText}
                    className="inline-flex items-center gap-1 font-bold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>
                      {copied
                        ? "Copied number & message!"
                        : "Copy number & text"}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <p className="text-[11px] text-center text-slate-500 leading-relaxed">
              Opens your device&apos;s SMS app directly to{" "}
              {FOUNDER_PHONE_DISPLAY}. Message and data rates may apply.{" "}
              <Link href="/about" className="underline hover:text-[#0B0D10]">
                About
              </Link>{" "}
              &amp;{" "}
              <Link href="/pricing" className="underline hover:text-[#0B0D10]">
                Pricing
              </Link>
              .
            </p>
          </form>
        </div>
      )}

      {/* =========================================================
          FLOATING PILL BUTTON — VOICEL TEAL BORDER, TINT & OFFSET SHADOW
          ========================================================= */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2.5 rounded-full bg-[#F2FFFD] hover:bg-[#E6FFFA] text-[#0B0D10] border-2 border-[#2DD4BF] ring-4 ring-[#2DD4BF]/20 shadow-[4px_4px_0px_#2DD4BF,0_8px_24px_rgba(45,212,191,0.28)] active:translate-x-px active:translate-y-px active:shadow-[2px_2px_0px_#2DD4BF] pl-2 pr-5 py-1.5 text-sm font-extrabold tracking-tight transition-all cursor-pointer select-none"
      >
        <span className="w-7 h-7 rounded-full border-[1.5px] border-[#2DD4BF] bg-[#2DD4BF]/20 overflow-hidden flex items-center justify-center shrink-0">
          {showPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={AVATAR_CANDIDATES[avatarIdx]}
              alt="Arnold"
              onError={() => setAvatarIdx((i) => i + 1)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <span className="font-mono text-[10px] font-extrabold text-[#0F766E]">
              AL
            </span>
          )}
        </span>
        <span>Talk to the founder</span>
      </button>
    </div>
  );
}