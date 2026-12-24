"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Layers,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";

function ChromeMark({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <line x1="21.17" y1="8" x2="12" y2="8" />
      <line x1="3.95" y1="6.06" x2="8.54" y2="14" />
      <line x1="10.88" y1="21.94" x2="15.46" y2="14" />
    </svg>
  );
}

export default function ChromeExtractorButton() {
  const { activeCell, showToast } = useVoicel();
  const [open, setOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [checkingZip, setCheckingZip] = useState(false);

  const handleCopyExtensionsUrl = async () => {
    try {
      await navigator.clipboard.writeText("chrome://extensions");
      setCopiedUrl(true);
      showToast("Copied chrome://extensions — paste into your Chrome URL bar!");
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      showToast("Type chrome://extensions in a new Chrome tab");
    }
  };

  const handleDownloadExtensionZip = async () => {
    setCheckingZip(true);
    try {
      const res = await fetch("/voicel-chrome-extractor.zip", {
        method: "HEAD",
      });
      if (res.ok) {
        const a = document.createElement("a");
        a.href = "/voicel-chrome-extractor.zip";
        a.download = "voicel-chrome-extractor.zip";
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast("Downloading voicel-chrome-extractor.zip...");
      } else {
        showToast(
          "Extension zip not found in /public yet — run Compress-Archive on voicel-extension or Load Unpacked directly!"
        );
      }
    } catch {
      showToast("Starting Chrome Extractor download...");
    } finally {
      setCheckingZip(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 bg-[#2DD4BF]/12 hover:bg-[#2DD4BF]/22 border border-[#2DD4BF]/40 text-[#2DD4BF] font-bold text-xs px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
      >
        <ChromeMark className="w-3.5 h-3.5" />
        <span>Get Chrome Extractor</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-white/12 bg-[#11151A] p-6 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            {/* MODAL HEADER */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    Zero-CSV Lead Harvester · Synced to {activeCell.name}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-white tracking-tight">
                  Install Voicel Chrome Extractor in 30 Seconds
                </h2>
                <p className="text-xs text-slate-400">
                  Pull 150–500+ leads from Google Maps (zero scrolling), enrich
                  websites for emails &amp; 7 social channels, and push straight
                  into <strong className="text-white">{activeCell.name}</strong>{" "}
                  with 0 CSV mapping.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-xl bg-[#0B0D10] border border-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* CAPABILITY PILLS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3 space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#2DD4BF]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Maps 2-Phase Bulk</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  150 / 300 / 500+ local leads per run with zero page scrolling.
                </p>
              </div>

              <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3 space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#2DD4BF]">
                  <Zap className="w-3.5 h-3.5" />
                  <span>8x Website Enricher</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Auto-crawls business websites for direct emails + IG, FB, TT,
                  WA, LI, X &amp; YT.
                </p>
              </div>

              <div className="rounded-xl border border-white/8 bg-[#0B0D10] p-3 space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#2DD4BF]">
                  <Layers className="w-3.5 h-3.5" />
                  <span>1-Click Cell Push</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Auto-detects your signed-in Voicel session &amp; Agency Client
                  Cells.
                </p>
              </div>
            </div>

            {/* 30-SECOND 3-STEP VISUAL GUIDE */}
            <div className="space-y-2.5">
              {/* STEP 1 */}
              <div className="rounded-2xl border border-white/10 bg-[#0B0D10] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#2DD4BF] text-[#0B0D10] font-mono text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Download &amp; Unzip the Extension Folder
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Download{" "}
                      <code className="font-mono text-slate-200">
                        voicel-chrome-extractor.zip
                      </code>{" "}
                      and right-click →{" "}
                      <strong className="text-slate-200">Extract All</strong> on
                      your computer.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={checkingZip}
                  onClick={() => void handleDownloadExtensionZip()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-60 px-4 py-2 text-xs font-extrabold text-[#0B0D10] shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .ZIP</span>
                </button>
              </div>

              {/* STEP 2 */}
              <div className="rounded-2xl border border-white/10 bg-[#0B0D10] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#2DD4BF]/20 border border-[#2DD4BF]/40 text-[#2DD4BF] font-mono text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Open{" "}
                      <code className="font-mono text-[#2DD4BF]">
                        chrome://extensions
                      </code>{" "}
                      &amp; Toggle Developer Mode ON
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Paste{" "}
                      <code className="font-mono text-slate-200">
                        chrome://extensions
                      </code>{" "}
                      in a new Chrome tab, flip{" "}
                      <strong className="text-slate-200">Developer mode</strong>{" "}
                      ON (top-right), click{" "}
                      <strong className="text-slate-200">Load unpacked</strong>{" "}
                      (top-left), and select the unzipped folder.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyExtensionsUrl()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#11151A] hover:border-[#2DD4BF]/50 px-3.5 py-2 font-mono text-[11px] font-bold text-white shrink-0 cursor-pointer"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      <span className="text-[#2DD4BF]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#2DD4BF]" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
              </div>

              {/* STEP 3 */}
              <div className="rounded-2xl border border-white/10 bg-[#0B0D10] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#2DD4BF]/20 border border-[#2DD4BF]/40 text-[#2DD4BF] font-mono text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Search Any Niche &amp; Click &ldquo;Import Directly to
                      Voicel →&rdquo;
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      The floating{" "}
                      <strong className="text-white">Voicel</strong> panel pops
                      up automatically on Google Maps, Instagram, Facebook &amp;
                      TikTok and syncs straight to your signed-in Cell.
                    </p>
                  </div>
                </div>

                <a
                  href="https://www.google.com/maps/search/roofers+in+San+Antonio+TX"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 hover:bg-[#2DD4BF]/20 px-3.5 py-2 text-xs font-bold text-[#2DD4BF] shrink-0"
                >
                  <span>Test on Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* FOOTER */}
            <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                Already installed? Keep this Voicel tab open once so your Cell
                session syncs automatically.
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl bg-white/8 hover:bg-white/14 px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}