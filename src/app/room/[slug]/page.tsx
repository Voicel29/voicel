"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Copy, ExternalLink, Loader2, Send, Video } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";

interface PublicRoom {
  slug: string;
  prospectName: string;
  dailyRoomUrl: string;
  quoteTitle: string | null;
  quoteAmountUsd: number | null;
  quoteLinkUrl: string | null;
  status: string;
  brandName: string;
  accentHex: string;
  bookingLink: string | null;
}

export default function VideoRoomPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const isHost = searchParams.get("host") === "1";
  const slug = String(params.slug || "");
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [quoteTitle, setQuoteTitle] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteLink, setQuoteLink] = useState("");
  const [controlsOpen, setControlsOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(
          `/api/video/room?slug=${encodeURIComponent(slug)}`,
          { cache: "no-store" }
        );
        const data = (await response.json().catch(() => ({}))) as {
          room?: PublicRoom;
        };
        if (!cancelled && data.room) {
          setRoom(data.room);
          setQuoteTitle((current) =>
            current || data.room?.quoteTitle || ""
          );
          setQuoteAmount((current) =>
            current ||
            (typeof data.room?.quoteAmountUsd === "number"
              ? String(data.room.quoteAmountUsd)
              : "")
          );
          setQuoteLink((current) =>
            current || data.room?.quoteLinkUrl || data.room?.bookingLink || ""
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    const interval = window.setInterval(() => void load(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [slug]);

  const accent = room?.accentHex || "#2DD4BF";
  const brandName = room?.brandName || "Voicel";
  const customerInviteUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/room/${slug}`;
  }, [slug]);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(customerInviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be denied on mobile browsers.
    }
  };

  const handlePersonalSms = () => {
    if (!customerInviteUrl) return;
    const firstName = room?.prospectName?.split(/\s+/)[0] || "there";
    window.location.href = `sms:?&body=${encodeURIComponent(
      `Hi ${firstName}, tap here for our live video estimate (no app needed): ${customerInviteUrl}`
    )}`;
  };

  const handlePushQuote = async () => {
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    if (!token) return;
    await fetch("/api/video/room", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        slug,
        quoteTitle: quoteTitle.trim(),
        quoteAmountUsd: quoteAmount.trim()
          ? Number(quoteAmount)
          : null,
        quoteLinkUrl: quoteLink.trim(),
      }),
    });
  };

  const isDemo = room?.dailyRoomUrl === "demo";
  const quoteVisible =
    Boolean(room?.quoteTitle) ||
    typeof room?.quoteAmountUsd === "number";

  return (
    <main
      className="fixed inset-0 bg-[#0B0D10] text-white overflow-hidden"
    >
      <div className="absolute left-4 top-4 z-40 flex items-center gap-2 rounded-xl border border-white/10 bg-[#11151A]/95 px-3 py-2 shadow-xl">
        {room?.brandName ? (
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: accent }}
          />
        ) : null}
        <span className="text-xs font-bold">{brandName}</span>
      </div>

      {isHost && (
        <div className="absolute right-3 top-3 z-50 max-w-[calc(100%-1.5rem)]">
          <button
            type="button"
            onClick={() => setControlsOpen((open) => !open)}
            className="ml-auto flex rounded-xl border border-white/12 bg-[#11151A]/95 px-3 py-2 text-xs font-bold shadow-xl"
          >
            {controlsOpen ? "Hide Host Controls" : "Host Controls"}
          </button>
          {controlsOpen && (
            <div className="mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-white/12 bg-[#11151A]/95 p-3 shadow-2xl space-y-2 backdrop-blur-md">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyInvite()}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 px-2 py-2 text-[11px] font-bold"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copied" : "Copy Invite"}
                </button>
                <button
                  type="button"
                  onClick={handlePersonalSms}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 px-2 py-2 text-[11px] font-bold"
                >
                  <Send className="h-3.5 w-3.5" />
                  SMS via Phone
                </button>
              </div>
              <input
                value={quoteTitle}
                onChange={(e) => setQuoteTitle(e.target.value)}
                placeholder="Quote title"
                className="w-full rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-xs outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={quoteAmount}
                  onChange={(e) => setQuoteAmount(e.target.value)}
                  placeholder="Deposit USD"
                  className="w-full rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-xs outline-none"
                />
                <input
                  value={quoteLink}
                  onChange={(e) => setQuoteLink(e.target.value)}
                  placeholder="Stripe / estimate URL"
                  className="w-full rounded-lg border border-white/10 bg-[#0B0D10] px-2.5 py-2 text-xs outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void handlePushQuote()}
                className="w-full rounded-xl py-2 text-xs font-extrabold text-[#0B0D10]"
                style={{ backgroundColor: accent }}
              >
                Push Live Quote
              </button>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" style={{ color: accent }} />
        </div>
      ) : isDemo ? (
        <div className="flex h-full items-center justify-center px-5">
          <div className="max-w-md rounded-3xl border border-white/12 bg-[#11151A] p-6 text-center shadow-2xl">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border"
              style={{ borderColor: accent, backgroundColor: `${accent}18` }}
            >
              <Video className="h-7 w-7" style={{ color: accent }} />
            </div>
            <h1 className="mt-4 text-xl font-bold">Video Consult Preview</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              This link is live in demo mode. Add <code>DAILY_API_KEY</code> to
              activate real browser camera and microphone WebRTC video.
            </p>
          </div>
        </div>
      ) : (
        <iframe
          title={`${brandName} video consult`}
          src={room?.dailyRoomUrl}
          allow="camera; microphone; fullscreen; display-capture; autoplay"
          className="h-full w-full border-0"
        />
      )}

      {!isHost && quoteVisible && (
        <div className="absolute bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-white/12 bg-[#11151A]/95 p-4 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-4">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider" style={{ color: accent }}>
            Live written offer
          </div>
          <div className="mt-1 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">
                {room?.quoteTitle || "Approve & Pay Deposit"}
              </div>
              {typeof room?.quoteAmountUsd === "number" && (
                <div className="mt-0.5 font-mono text-lg font-bold">
                  ${room.quoteAmountUsd.toFixed(2)}
                </div>
              )}
            </div>
            {room?.quoteLinkUrl && (
              <a
                href={room.quoteLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold text-[#0B0D10]"
                style={{ backgroundColor: accent }}
              >
                {room.quoteAmountUsd ? "Approve & Pay Deposit" : "Open Written Estimate"}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
