"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Phone,
  PhoneOff,
  Smartphone,
  QrCode,
  Mic,
  MicOff,
  Hash,
  Voicemail,
  Zap,
  FileText,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Headphones,
  MessageSquare,
  Send,
  Loader2,
  CheckCircle2,
  Radio,
  SkipForward,
  BrainCircuit,
  ExternalLink,
  Video,
  Copy,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";
import type { CallOutcome, Prospect, VoiceCallMethod } from "@/lib/types";

type SoftphoneMode = "checking" | "webrtc_ready" | "rest_fallback";
type CallPhase = "idle" | "connecting" | "ringing" | "in_call" | "ended";

interface MinimalTwilioCall {
  disconnect: () => void;
  mute: (shouldMute?: boolean) => void;
  sendDigits: (digits: string) => void;
  accept?: () => void;
  reject?: () => void;
  parameters?: Record<string, string>;
  on: (event: string, handler: (...args: unknown[]) => void) => void;
}

interface MinimalTwilioDevice {
  register: () => Promise<void>;
  destroy: () => void;
  connect: (options?: {
    params?: Record<string, string>;
  }) => Promise<MinimalTwilioCall>;
  updateToken: (token: string) => void;
  on: (event: string, handler: (...args: unknown[]) => void) => void;
}

const QUICK_DISPOSITIONS: Array<{
  keyHint: string;
  outcome: CallOutcome;
  label: string;
  toneClass: string;
}> = [
  {
    keyHint: "1",
    outcome: "Meeting booked",
    label: "Meeting Booked",
    toneClass:
      "bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 border-[#2DD4BF]/45 text-[#2DD4BF]",
  },
  {
    keyHint: "2",
    outcome: "Interested",
    label: "Interested / Follow-Up",
    toneClass:
      "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300",
  },
  {
    keyHint: "3",
    outcome: "Left message",
    label: "Left Voicemail",
    toneClass:
      "bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/40 text-sky-300",
  },
  {
    keyHint: "4",
    outcome: "No answer",
    label: "No Answer",
    toneClass: "bg-white/6 hover:bg-white/12 border-white/12 text-slate-200",
  },
];

const SECONDARY_OUTCOMES: CallOutcome[] = [
  "Call back",
  "Not interested",
  "AI Screener",
  "Wrong person",
  "Do not call",
];

const DTMF_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function PowerDialerPage() {
  const router = useRouter();
  const {
    prospects,
    availableLists,
    poolNumbers,
    activeCell,
    activeNucleus,
    goals,
    activeDialerIndex,
    setActiveDialerIndex,
    selectedListFilter,
    setSelectedListFilter,
    preferredVoiceMethod,
    setPreferredVoiceMethod,
    pickOutboundNumber,
    placeOutboundCall,
    launchPersonalPhoneCall,
    logCallDisposition,
    setActiveLeadDrawerId,
    addProspectNote,
    showToast,
    viewerRole,
    memberPermissions,
  } = useVoicel();

  const deviceRef = useRef<MinimalTwilioDevice | null>(null);
  const activeCallRef = useRef<MinimalTwilioCall | null>(null);
  const incomingCallRef = useRef<MinimalTwilioCall | null>(null);

  const [softphoneMode, setSoftphoneMode] =
    useState<SoftphoneMode>("checking");
  const [webrtcIdentity, setWebrtcIdentity] = useState<string>("");
  const [callPhase, setCallPhase] = useState<CallPhase>("idle");
  const [activeCallMethod, setActiveCallMethod] =
    useState<VoiceCallMethod>(preferredVoiceMethod);
  const [showPhoneQr, setShowPhoneQr] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showKeypad, setShowKeypad] = useState<boolean>(false);
  const [dtmfSent, setDtmfSent] = useState<string>("");
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [preferredLineId, setPreferredLineId] = useState<string>("auto");
  const [activeFromNumber, setActiveFromNumber] = useState<string>("");
  const [callNotes, setCallNotes] = useState<string>("");
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [incomingCaller, setIncomingCaller] = useState<string | null>(null);

  // Direct Twilio SMS & Native Phone SMS quick-dispatch drawer inside Dialer
  const [showSmsBox, setShowSmsBox] = useState<boolean>(false);
  const [smsDraft, setSmsDraft] = useState<string>("");
  const [isSendingSms, setIsSendingSms] = useState<boolean>(false);
  const [isCreatingVideo, setIsCreatingVideo] = useState<boolean>(false);
  const [videoMenuOpen, setVideoMenuOpen] = useState<boolean>(false);
  const videoMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!videoMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        videoMenuRef.current &&
        !videoMenuRef.current.contains(event.target as Node)
      ) {
        setVideoMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVideoMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [videoMenuOpen]);

  // Dialable queue (supports both Master lists and Auto-Segmented Channel Sub-Lists)
  const dialQueue = useMemo(() => {
    return prospects.filter((p) => {
      if (!p.phone) return false;
      if (p.status === "Do not call" || p.status === "Bad number") return false;
      if (p.lineType === "invalid") return false;
      if (selectedListFilter !== "All") {
        const inMaster = p.listName === selectedListFilter;
        const inSub =
          Array.isArray(p.channelLists) &&
          p.channelLists.includes(selectedListFilter);
        if (!inMaster && !inSub) return false;
      }
      return true;
    });
  }, [prospects, selectedListFilter]);

  const safeIdx =
    dialQueue.length > 0 ? activeDialerIndex % dialQueue.length : 0;
  const currentLead: Prospect | null = dialQueue[safeIdx] || null;

  const currentPhoneDigits = (currentLead?.phone || "").replace(/\D/g, "");
  const currentE164 =
    currentPhoneDigits.length === 10
      ? `+1${currentPhoneDigits}`
      : currentPhoneDigits
        ? `+${currentPhoneDigits}`
        : "";

  const matchedOutboundLine = useMemo(() => {
    if (!currentLead) return poolNumbers[0] || null;
    if (preferredLineId !== "auto") {
      return (
        poolNumbers.find((n) => n.id === preferredLineId) ||
        pickOutboundNumber(currentLead.phone)
      );
    }
    return pickOutboundNumber(currentLead.phone);
  }, [currentLead, preferredLineId, poolNumbers, pickOutboundNumber]);

  // Initialize Twilio Browser WebRTC Device on mount
  useEffect(() => {
    let unmounted = false;

    const bootSoftphone = async () => {
      try {
        const headers: Record<string, string> = {};
        const sb = getBrowserSupabase();
        if (sb) {
          const { data } = await sb.auth.getSession();
          if (data?.session?.access_token) {
            headers.Authorization = `Bearer ${data.session.access_token}`;
          }
        }

        const res = await fetch("/api/twilio/token", { headers });
        const data = await res.json().catch(() => ({}));

        if (unmounted) return;

        if (!res.ok || !data.configured || !data.token) {
          setSoftphoneMode("rest_fallback");
          return;
        }

        const sdk = await import("@twilio/voice-sdk");
        if (unmounted) return;

        const device = new sdk.Device(String(data.token), {
          codecPreferences: [sdk.Call.Codec.Opus, sdk.Call.Codec.PCMU],
          logLevel: 1,
        }) as unknown as MinimalTwilioDevice;

        device.on("registered", () => {
          if (!unmounted) {
            setSoftphoneMode("webrtc_ready");
            setWebrtcIdentity(String(data.identity || "voicel_rep"));
          }
        });

        device.on("error", () => {
          if (!unmounted) {
            setSoftphoneMode("rest_fallback");
          }
        });

        device.on("incoming", (rawIncoming: unknown) => {
          const inc = rawIncoming as MinimalTwilioCall;
          incomingCallRef.current = inc;
          const fromCaller = inc.parameters?.From || "Inbound Caller";
          if (!unmounted) {
            setIncomingCaller(fromCaller);
          }
          inc.on("disconnect", () => {
            incomingCallRef.current = null;
            if (!unmounted) {
              setIncomingCaller(null);
              setCallPhase("idle");
            }
          });
        });

        await device.register();
        deviceRef.current = device;
      } catch {
        if (!unmounted) {
          setSoftphoneMode("rest_fallback");
        }
      }
    };

    void bootSoftphone();

    return () => {
      unmounted = true;
      try {
        activeCallRef.current?.disconnect();
        deviceRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      activeCallRef.current = null;
      deviceRef.current = null;
    };
  }, []);

  // Live call duration timer
  useEffect(() => {
    if (callPhase !== "in_call" && callPhase !== "ringing") return;
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callPhase]);

  // Mode A: Dial via Personal Phone ($0 Twilio Credits / Zero 10DLC needed)
  const handleStartPersonalPhoneCall = useCallback(() => {
    if (!currentLead) return;
    setActiveCallMethod("personal_phone");
    setActiveFromNumber("My Personal Phone ($0)");
    setElapsedSec(0);
    setIsMuted(false);
    setDtmfSent("");
    setCallPhase("in_call");

    launchPersonalPhoneCall({
      prospectId: currentLead.id,
      phone: currentLead.phone,
      prospectName: currentLead.name,
      company: currentLead.company,
    });
  }, [currentLead, launchPersonalPhoneCall]);

  // Mode B: Dial via Twilio (Browser WebRTC Headset OR Server Bridge)
  const handleStartTwilioCall = useCallback(async () => {
    if (!currentLead) return;
    const chosenLine = matchedOutboundLine;
    const fromDisplay = chosenLine?.phone || "(702) 800-5963";
    const fromE164 = chosenLine?.e164 || "+17028005963";

    setActiveCallMethod("twilio");
    setActiveFromNumber(fromDisplay);
    setElapsedSec(0);
    setIsMuted(false);
    setDtmfSent("");
    setCallPhase("connecting");

    if (softphoneMode === "webrtc_ready" && deviceRef.current) {
      try {
        const call = await deviceRef.current.connect({
          params: {
            To: currentLead.phone,
            callerId: fromE164,
            workspaceId: activeCell.id,
            prospectId: currentLead.id,
            leadName: currentLead.name,
            company: currentLead.company,
          },
        });

        activeCallRef.current = call;
        setCallPhase("ringing");

        call.on("accept", () => setCallPhase("in_call"));
        call.on("ringing", () => setCallPhase("ringing"));
        call.on("disconnect", () => {
          activeCallRef.current = null;
          setCallPhase("ended");
        });
        call.on("cancel", () => {
          activeCallRef.current = null;
          setCallPhase("ended");
        });
        call.on("error", () => {
          activeCallRef.current = null;
          setCallPhase("ended");
        });

        showToast(
          `Headset dialing ${currentLead.name} from local cell ${fromDisplay}`
        );
        return;
      } catch {
        // Smooth fallback to REST / Preview call
      }
    }

    const res = await placeOutboundCall({
      toPhone: currentLead.phone,
      fromNumber: fromE164,
    });

    setActiveFromNumber(res.fromNumber);
    setCallPhase("in_call");
    showToast(
      res.mode === "twilio"
        ? `Twilio dialing ${currentLead.name} via ${res.fromNumber}`
        : `Dialer session active with ${currentLead.name} (${res.fromNumber})`
    );
  }, [
    currentLead,
    matchedOutboundLine,
    softphoneMode,
    activeCell.id,
    placeOutboundCall,
    showToast,
  ]);

  const handlePrimaryDialClick = () => {
    if (preferredVoiceMethod === "personal_phone") {
      handleStartPersonalPhoneCall();
    } else {
      void handleStartTwilioCall();
    }
  };

  const handleHangup = useCallback(() => {
    try {
      activeCallRef.current?.disconnect();
    } catch {
      // Ignore
    }
    activeCallRef.current = null;
    setCallPhase((prev) => (prev === "idle" ? "idle" : "ended"));
  }, []);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (activeCallRef.current) {
      try {
        activeCallRef.current.mute(next);
      } catch {
        // Ignore
      }
    }
  };

  const handleSendDigit = (digit: string) => {
    setDtmfSent((prev) => `${prev}${digit}`);
    if (activeCallRef.current) {
      try {
        activeCallRef.current.sendDigits(digit);
      } catch {
        // Ignore
      }
    }
  };

  const advanceToNextLead = useCallback(() => {
    setCallPhase("idle");
    setElapsedSec(0);
    setCallNotes("");
    setDtmfSent("");
    setIsMuted(false);
    setShowPhoneQr(false);
    if (dialQueue.length > 1) {
      setActiveDialerIndex((activeDialerIndex + 1) % dialQueue.length);
    }
  }, [dialQueue.length, activeDialerIndex, setActiveDialerIndex]);

  const handleRecordOutcome = useCallback(
    (outcome: CallOutcome) => {
      if (!currentLead) return;
      if (activeCallRef.current) {
        try {
          activeCallRef.current.disconnect();
        } catch {
          // Ignore
        }
        activeCallRef.current = null;
      }

      const methodUsed =
        callPhase === "idle" ? preferredVoiceMethod : activeCallMethod;
      const fromUsed =
        methodUsed === "personal_phone"
          ? "My Personal Phone"
          : activeFromNumber || matchedOutboundLine?.phone || "(702) 800-5963";

      logCallDisposition({
        prospectId: currentLead.id,
        phone: currentLead.phone,
        prospectName: currentLead.name,
        company: currentLead.company,
        fromNumber: fromUsed,
        outcome,
        durationSec: elapsedSec,
        callMode: methodUsed,
        notes: callNotes.trim(),
      });

      if (callNotes.trim()) {
        addProspectNote(
          currentLead.id,
          callNotes.trim(),
          methodUsed === "personal_phone" ? "MY PHONE" : "VOICE"
        );
      }

      if (autoAdvance) {
        advanceToNextLead();
      } else {
        setCallPhase("idle");
        setElapsedSec(0);
        setCallNotes("");
      }
    },
    [
      currentLead,
      callPhase,
      preferredVoiceMethod,
      activeCallMethod,
      activeFromNumber,
      matchedOutboundLine,
      logCallDisposition,
      elapsedSec,
      callNotes,
      addProspectNote,
      autoAdvance,
      advanceToNextLead,
    ]
  );

  const handleVoicemailDrop = () => {
    if (!currentLead) return;
    showToast(
      `Dropped pre-recorded voicemail for ${currentLead.name} & advancing queue`
    );
    handleRecordOutcome("Left message");
  };

  // Keyboard shortcuts [1]-[4]
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "textarea" || tag === "input" || tag === "select") return;
      if (!currentLead) return;

      const hit = QUICK_DISPOSITIONS.find((d) => d.keyHint === e.key);
      if (hit) {
        e.preventDefault();
        handleRecordOutcome(hit.outcome);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentLead, handleRecordOutcome]);

  const handleAcceptIncoming = () => {
    if (!incomingCallRef.current?.accept) return;
    incomingCallRef.current.accept();
    activeCallRef.current = incomingCallRef.current;
    setIncomingCaller(null);
    setElapsedSec(0);
    setActiveCallMethod("twilio");
    setCallPhase("in_call");
  };

  const handleRejectIncoming = () => {
    incomingCallRef.current?.reject?.();
    incomingCallRef.current = null;
    setIncomingCaller(null);
  };

  const openQuickSmsDrawer = () => {
    if (!currentLead) return;
    const first =
      currentLead.name && currentLead.name !== "(no name)"
        ? currentLead.name.split(/\s+/)[0]
        : "there";
    const repFirst = goals.repName.split(" ")[0] || "Arnold";
    if (!smsDraft.trim()) {
      setSmsDraft(
        `Hey ${first} — ${repFirst} with ${activeNucleus.businessName}. Just tried giving ${currentLead.company} a quick ring. ${activeNucleus.ctaQuestion}`
      );
    }
    setShowSmsBox((v) => !v);
  };

  const handleCreateVideoConsult = async (sendSmsMode: "twilio" | "phone" | "copy" | "open") => {
    if (!currentLead) return;
    if (
      viewerRole === "client_viewer" ||
      (viewerRole === "agency_team" &&
        !memberPermissions.allowOutbound)
    ) {
      showToast("Video consult requires outbound access");
      return;
    }
    setIsCreatingVideo(true);
    try {
      const sb = getBrowserSupabase();
      const session = sb ? await sb.auth.getSession() : null;
      const token = session?.data.session?.access_token;
      if (!token) {
        showToast("Sign in to create a video consult");
        return;
      }
      const response = await fetch("/api/video/room", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workspaceId: activeCell.id,
          prospectId: currentLead.id,
          prospectName: currentLead.name,
          prospectPhone: currentLead.phone,
          sendSms: sendSmsMode === "twilio",
          quoteTitle: "Written Estimate",
          quoteLinkUrl: activeNucleus.bookingLink,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        joinUrl?: string;
        repJoinUrl?: string;
        smsHref?: string;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        showToast(data.error || "Unable to create video consult");
        return;
      }
      if (data.joinUrl && sendSmsMode !== "twilio" && sendSmsMode !== "phone") {
        await navigator.clipboard?.writeText(data.joinUrl).catch(() => undefined);
      }
      addProspectNote(
        currentLead.id,
        `[VIDEO] Consult link: ${data.joinUrl || ""}`,
        "VIDEO"
      );
      if (sendSmsMode === "phone" && data.smsHref) {
        window.location.href = data.smsHref;
      }
      if (sendSmsMode === "open" && data.repJoinUrl) {
        window.open(data.repJoinUrl, "_blank", "noopener,noreferrer");
      }
      showToast("Video consult link copied");
    } catch {
      showToast("Unable to start video consult");
    } finally {
      setIsCreatingVideo(false);
    }
  };

  const handleSendNativePhoneSms = () => {
    if (!currentLead || !currentE164) return;
    const text =
      smsDraft.trim() ||
      `Hey — just tried giving ${currentLead.company} a quick call!`;
    window.location.href = `sms:${currentE164}?&body=${encodeURIComponent(text)}`;
    addProspectNote(currentLead.id, text, "SMS (MY PHONE)");
    showToast(`Opened native SMS on your phone ($0 credits)`);
    setShowSmsBox(false);
  };

  const handleSendDirectTwilioSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLead || !smsDraft.trim()) return;

    setIsSendingSms(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const sb = getBrowserSupabase();
      if (sb) {
        const { data } = await sb.auth.getSession();
        if (data?.session?.access_token) {
          headers.Authorization = `Bearer ${data.session.access_token}`;
        }
      }

      const res = await fetch("/api/twilio/sms", {
        method: "POST",
        headers,
        body: JSON.stringify({
          to: currentLead.phone,
          body: smsDraft.trim(),
          from: matchedOutboundLine?.e164,
          workspaceId: activeCell.id,
          prospectId: currentLead.id,
          author: goals.repName,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Unable to send Twilio SMS — try My Phone SMS ($0)");
        return;
      }

      addProspectNote(currentLead.id, smsDraft.trim(), "SMS");
      showToast(
        data.mode === "twilio"
          ? `Sent live Twilio SMS to ${currentLead.name} from ${data.from}`
          : `Logged SMS follow-up for ${currentLead.name}`
      );
      setSmsDraft("");
      setShowSmsBox(false);
    } finally {
      setIsSendingSms(false);
    }
  };

  const firstName =
    currentLead?.name && currentLead.name !== "(no name)"
      ? currentLead.name.split(/\s+/)[0]
      : "there";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* INCOMING CALL BANNER */}
      {incomingCaller && (
        <div className="bg-[#2DD4BF]/15 border border-[#2DD4BF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2DD4BF] text-[#0B0D10] flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-mono font-bold uppercase text-[#2DD4BF]">
                Live Inbound Callback Ringing Headset
              </p>
              <p className="text-sm font-bold text-white">{incomingCaller}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRejectIncoming}
              className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={handleAcceptIncoming}
              className="px-4 py-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-extrabold cursor-pointer"
            >
              Answer in Headset
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          TOP HEADER BAR + CARRIER MODE TOGGLE (MY PHONE $0 vs TWILIO)
          ========================================================= */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-[#11151A] border border-white/8 rounded-2xl p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-mono text-[10px] font-bold uppercase tracking-wider">
              <Headphones className="w-3 h-3" />
              Dual-Mode Power Dialer
            </span>

            {preferredVoiceMethod === "personal_phone" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/12 border border-white/20 text-white font-mono text-[10px] font-bold">
                <Smartphone className="w-3 h-3 text-[#2DD4BF]" />
                My Phone Mode ($0 Credits · No Twilio or 10DLC Needed)
              </span>
            ) : softphoneMode === "webrtc_ready" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px] font-bold">
                <Radio className="w-3 h-3" />
                Twilio Headset Live ({webrtcIdentity})
              </span>
            ) : softphoneMode === "checking" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/6 border border-white/10 text-slate-300 font-mono text-[10px]">
                <Loader2 className="w-3 h-3 animate-spin text-[#2DD4BF]" />
                Initializing Softphone...
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono text-[10px]">
                Twilio Bridge / Preview · Answer-Only Dual Recording
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Power Dialer · {activeCell.name}
          </h1>
          <p className="text-xs text-slate-400">
            Dial free from your own phone ($0 credits / zero 10DLC wait) OR via
            Twilio Local Cell Pool · Keyboard{" "}
            <span className="font-mono text-slate-200">[1]–[4]</span> instant
            dispositions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* CARRIER TOGGLE: CALL VIA MY PHONE ($0) vs TWILIO */}
          <div className="inline-flex items-center rounded-xl bg-[#0B0D10] border border-white/12 p-1">
            <button
              type="button"
              onClick={() => setPreferredVoiceMethod("personal_phone")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                preferredVoiceMethod === "personal_phone"
                  ? "bg-white text-[#0B0D10]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Call via My Phone ($0)</span>
            </button>

            <button
              type="button"
              onClick={() => setPreferredVoiceMethod("twilio")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                preferredVoiceMethod === "twilio"
                  ? "bg-[#2DD4BF] text-[#0B0D10]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Twilio Softphone</span>
            </button>
          </div>

          <select
            value={selectedListFilter}
            onChange={(e) => {
              setSelectedListFilter(e.target.value);
              setActiveDialerIndex(0);
            }}
            className="bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF] max-w-56"
          >
            <option value="All">
              All Dialable Leads ({dialQueue.length})
            </option>
            {availableLists.masterLists.map((list) => (
              <option key={list} value={list}>
                List: {list}
              </option>
            ))}
            {availableLists.channelSubLists.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          {preferredVoiceMethod === "twilio" && (
            <select
              value={preferredLineId}
              onChange={(e) => setPreferredLineId(e.target.value)}
              className="bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
            >
              <option value="auto">Auto Local-Presence Caller ID</option>
              {poolNumbers.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.phone} ({n.dialsToday}/{n.dailyCap} today)
                </option>
              ))}
            </select>
          )}

          <label className="inline-flex items-center gap-2 bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="accent-[#2DD4BF] w-3.5 h-3.5"
            />
            <span>Auto-Next</span>
          </label>
        </div>
      </div>

      {/* MAIN 12-COL SOFTPHONE + LIVE NUCLEUS SCRIPT WORKBENCH */}
      {!currentLead ? (
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-14 text-center space-y-3">
          <p className="text-base font-bold text-white">
            No dialable leads in this segment
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Import a CSV or switch your segment filter above to load numbers
            into your Power Dialer queue.
          </p>
          <Link
            href="/prospects"
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] text-[#0B0D10] font-bold text-xs px-4 py-2 rounded-xl"
          >
            Go to Prospects →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT 7 COLS: CONSOLE + KEYPAD + DISPOSITIONS */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 sm:p-6 space-y-5">
              {/* Lead Identity Strip */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/8">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#2DD4BF]">
                      #{safeIdx + 1} / {dialQueue.length}
                    </span>
                    <h2 className="text-xl font-bold text-white">
                      {currentLead.company &&
                      currentLead.company !== "Imported Lead"
                        ? currentLead.company
                        : currentLead.name}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-white/6 border border-white/10 font-mono text-[10px] uppercase text-slate-300">
                      {currentLead.lineType}
                      {currentLead.carrier ? ` · ${currentLead.carrier}` : ""}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {currentLead.name} ·{" "}
                    <span className="font-mono text-white font-semibold">
                      {currentLead.phone}
                    </span>{" "}
                    {currentLead.address ? `· ${currentLead.address}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveLeadDrawerId(currentLead.id)}
                    className="inline-flex items-center gap-1.5 bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3 py-2 rounded-xl cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Unicorn Card</span>
                  </button>

                  <div className="inline-flex items-center rounded-xl border border-white/10 bg-[#0B0D10] p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveDialerIndex(
                          (safeIdx - 1 + dialQueue.length) % dialQueue.length
                        )
                      }
                      className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      title="Previous lead"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveDialerIndex((safeIdx + 1) % dialQueue.length)
                      }
                      className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                      title="Next lead"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Active Dialer Telemetry + Both Call Options */}
              <div className="bg-[#0B0D10] border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        callPhase === "in_call"
                          ? "bg-[#2DD4BF] animate-ping"
                          : callPhase === "ringing" ||
                              callPhase === "connecting"
                            ? "bg-amber-400 animate-pulse"
                            : "bg-slate-600"
                      }`}
                    />
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
                      {callPhase === "idle"
                        ? preferredVoiceMethod === "personal_phone"
                          ? "Ready · Personal Phone ($0)"
                          : "Ready · Twilio Local Pool"
                        : callPhase === "connecting"
                          ? "Bridging Headset..."
                          : callPhase === "ringing"
                            ? "Ringing Prospect..."
                            : callPhase === "in_call"
                              ? activeCallMethod === "personal_phone"
                                ? "Dialing on Your Phone"
                                : "Live Dual-Channel Audio"
                              : "Call Ended — Log Disposition"}
                    </span>
                  </div>
                  <div className="text-2xl font-mono font-bold text-white tabular-nums">
                    {formatClock(elapsedSec)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Line:{" "}
                    <span className="text-[#2DD4BF]">
                      {preferredVoiceMethod === "personal_phone"
                        ? "My Personal Phone / SIM ($0 Credits)"
                        : activeFromNumber ||
                          matchedOutboundLine?.phone ||
                          "(702) 800-5963"}
                    </span>
                    {dtmfSent ? ` · DTMF: ${dtmfSent}` : ""}
                  </div>
                </div>

                {/* Primary Controls: Both Options Accessible Immediately */}
                <div className="flex flex-wrap items-center gap-2">
                  {callPhase === "idle" || callPhase === "ended" ? (
                    <>
                      {/* Primary button follows selected mode */}
                      <button
                        type="button"
                        onClick={handlePrimaryDialClick}
                        className={`inline-flex items-center gap-2 font-extrabold text-sm px-5 py-3 rounded-xl shadow-lg cursor-pointer ${
                          preferredVoiceMethod === "personal_phone"
                            ? "bg-white hover:bg-slate-100 text-[#0B0D10]"
                            : "bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10]"
                        }`}
                      >
                        {preferredVoiceMethod === "personal_phone" ? (
                          <>
                            <Smartphone className="w-4 h-4" />
                            <span>Call via My Phone ($0)</span>
                          </>
                        ) : (
                          <>
                            <Phone className="w-4 h-4" />
                            <span>Dial via Twilio</span>
                          </>
                        )}
                      </button>

                      {/* Secondary quick button for the alternate method */}
                      <button
                        type="button"
                        onClick={() =>
                          preferredVoiceMethod === "personal_phone"
                            ? void handleStartTwilioCall()
                            : handleStartPersonalPhoneCall()
                        }
                        title={
                          preferredVoiceMethod === "personal_phone"
                            ? "Place this call via Twilio instead"
                            : "Place this call via your personal phone ($0) instead"
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-3 rounded-xl bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-xs font-bold text-slate-200 cursor-pointer"
                      >
                        {preferredVoiceMethod === "personal_phone" ? (
                          <>
                            <Headphones className="w-3.5 h-3.5 text-[#2DD4BF]" />
                            <span>Twilio</span>
                          </>
                        ) : (
                          <>
                            <Smartphone className="w-3.5 h-3.5 text-[#2DD4BF]" />
                            <span>My Phone ($0)</span>
                          </>
                        )}
                      </button>

                      {currentE164 && (
                        <button
                          type="button"
                          onClick={() => setShowPhoneQr((v) => !v)}
                          title="On a Windows/Desktop PC? Scan QR with your phone camera to call from your personal SIM"
                          className={`p-3 rounded-xl border cursor-pointer ${
                            showPhoneQr
                              ? "bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]"
                              : "bg-[#11151A] hover:bg-[#1A2027] border-white/12 text-slate-300"
                          }`}
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {activeCallMethod === "twilio" && (
                        <>
                          <button
                            type="button"
                            onClick={handleToggleMute}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                              isMuted
                                ? "bg-amber-500/20 border-amber-500/45 text-amber-300"
                                : "bg-[#11151A] border-white/12 text-white hover:bg-[#1A2027]"
                            }`}
                          >
                            {isMuted ? (
                              <MicOff className="w-4 h-4" />
                            ) : (
                              <Mic className="w-4 h-4 text-[#2DD4BF]" />
                            )}
                            <span>{isMuted ? "Muted" : "Mute"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleVoicemailDrop}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold cursor-pointer"
                            title="Drop pre-recorded voicemail & advance"
                          >
                            <Voicemail className="w-4 h-4" />
                            <span>VM Drop</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleHangup}
                        className="inline-flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
                      >
                        <PhoneOff className="w-4 h-4" />
                        <span>
                          {activeCallMethod === "personal_phone"
                            ? "End Timer"
                            : "Hang Up"}
                        </span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowKeypad((v) => !v)}
                    className="p-2.5 rounded-xl bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-slate-300 cursor-pointer"
                    title="Toggle DTMF Keypad"
                  >
                    <Hash className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Desktop → Mobile SIM QR Handoff */}
              {showPhoneQr && currentE164 && (
                <div className="bg-[#0B0D10] border border-[#2DD4BF]/35 rounded-2xl p-4 flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=116x116&data=${encodeURIComponent(
                      `tel:${currentE164}`
                    )}`}
                    alt={`Scan to call ${currentLead.phone}`}
                    className="w-20 h-20 rounded-xl bg-white p-1.5 shrink-0"
                  />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-white">
                      Scan with your phone camera to dial {currentLead.phone}{" "}
                      from your personal SIM ($0 credits)
                    </p>
                    <p className="text-slate-400">
                      Press <strong className="text-white">[1]–[4]</strong>{" "}
                      below right after the call to log your disposition and
                      advance automatically!
                    </p>
                  </div>
                </div>
              )}

              {/* Collapsible DTMF Keypad */}
              {showKeypad && (
                <div className="bg-[#0B0D10] border border-white/10 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2.5 text-[11px] font-mono text-slate-400">
                    <span>IVR / Extension DTMF Tones</span>
                    <span>{dtmfSent || "Press keys to send tone"}</span>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                    {DTMF_KEYS.map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handleSendDigit(digit)}
                        className="py-2 rounded-lg bg-[#11151A] hover:bg-[#2DD4BF]/20 border border-white/10 text-sm font-mono font-bold text-white cursor-pointer"
                      >
                        {digit}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Call Discovery Notes + Direct SMS / Blitz Waterfall Bar */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Live Call Notes (Auto-Syncs to Unicorn Lead Card)
                  </label>
                  <div className="flex items-center gap-3">
                    {currentLead.lineType !== "landline" && (
                      <button
                        type="button"
                        onClick={openQuickSmsDrawer}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Quick SMS (My Phone $0 or Twilio)</span>
                      </button>
                    )}

                    <div ref={videoMenuRef} className="relative z-[71]">
                      <button
                        type="button"
                        onClick={() => setVideoMenuOpen((open) => !open)}
                        disabled={
                          !currentLead.phone ||
                          isCreatingVideo ||
                          viewerRole === "client_viewer" ||
                          (viewerRole === "agency_team" &&
                            !memberPermissions.allowOutbound)
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2DD4BF] hover:underline disabled:opacity-40 cursor-pointer"
                      >
                        {isCreatingVideo ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Video className="w-3.5 h-3.5" />
                        )}
                        <span>Video Consult</span>
                      </button>
                      {videoMenuOpen && (
                        <div className="absolute left-0 top-full mt-2 z-[72] w-64 min-w-[15.5rem] max-w-[calc(100vw-2rem)] origin-top-left rounded-xl border border-white/10 bg-[#16181C] p-2 shadow-2xl">
                          <button type="button" onClick={() => { setVideoMenuOpen(false); void handleCreateVideoConsult("open"); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:bg-white/8">
                            <ExternalLink className="h-4 w-4 shrink-0" />
                            <span className="whitespace-nowrap">Open Host Room</span>
                          </button>
                          <button type="button" onClick={() => { setVideoMenuOpen(false); void handleCreateVideoConsult("copy"); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/8">
                            <Copy className="h-4 w-4 shrink-0" />
                            <span className="whitespace-nowrap">Copy Customer Link</span>
                          </button>
                          <button type="button" onClick={() => { setVideoMenuOpen(false); void handleCreateVideoConsult("twilio"); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/8">
                            <Send className="h-4 w-4 shrink-0" />
                            <span className="whitespace-nowrap">Send via Twilio SMS</span>
                          </button>
                          <button type="button" onClick={() => { setVideoMenuOpen(false); void handleCreateVideoConsult("phone"); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/8">
                            <Smartphone className="h-4 w-4 shrink-0" />
                            <span className="whitespace-nowrap">Text via My Phone ($0)</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/blitz?leadId=${currentLead.id}`)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Waterfall → 6-Channel Blitz</span>
                    </button>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={callNotes}
                  onChange={(e) => setCallNotes(e.target.value)}
                  placeholder={`Type live discovery notes for ${currentLead.name} (budget, timeline, objections)...`}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                />
              </div>

              {/* Collapsible 1-Click SMS Box (Supports BOTH My Phone $0 AND Twilio!) */}
              {showSmsBox && (
                <form
                  onSubmit={handleSendDirectTwilioSms}
                  className="bg-[#0B0D10] border border-[#2DD4BF]/35 rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#2DD4BF] font-bold uppercase">
                      Instant Follow-Up SMS → {currentLead.phone}
                    </span>
                    <span className="text-slate-400">
                      {smsDraft.length}/160 chars
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={smsDraft}
                    onChange={(e) => setSmsDraft(e.target.value)}
                    className="w-full bg-[#11151A] border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSmsBox(false)}
                      className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSendNativePhoneSms}
                      className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] font-extrabold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Send via My Phone ($0)</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                    <button
                      type="submit"
                      disabled={isSendingSms || !smsDraft.trim()}
                      className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-45 text-[#0B0D10] font-bold text-xs px-4 py-1.5 rounded-lg cursor-pointer"
                    >
                      {isSendingSms ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Send via Twilio</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Primary [1]-[4] Dispositions */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    1-Click Dispositions (Press Keyboard [1]–[4])
                  </span>
                  <button
                    type="button"
                    onClick={advanceToNextLead}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Skip Lead</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {QUICK_DISPOSITIONS.map((d) => (
                    <button
                      key={d.outcome}
                      type="button"
                      onClick={() => handleRecordOutcome(d.outcome)}
                      className={`rounded-xl px-3 py-2.5 border text-left transition-colors cursor-pointer ${d.toneClass}`}
                    >
                      <div className="font-mono text-[10px] opacity-75">
                        [{d.keyHint}]
                      </div>
                      <div className="text-xs font-bold mt-0.5">{d.label}</div>
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {SECONDARY_OUTCOMES.map((outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      onClick={() => handleRecordOutcome(outcome)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/8 text-[11px] font-medium text-slate-300 cursor-pointer"
                    >
                      {outcome}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLS: LIVE OFFER NUCLEUS VOICE PLAYBOOK + UPCOMING QUEUE */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  <BrainCircuit className="w-3.5 h-3.5" />
                  Offer Nucleus Live Talk Track
                </span>
                <Link
                  href="/nucleus"
                  className="text-[11px] text-[#2DD4BF] hover:underline font-semibold"
                >
                  Tune Nucleus →
                </Link>
              </div>

              <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 space-y-2 text-xs leading-relaxed">
                <div className="font-mono text-[10px] uppercase text-[#2DD4BF] font-bold">
                  1. Pattern-Interrupt Opener ({activeNucleus.brandTone})
                </div>
                <p className="text-slate-200">
                  &ldquo;Hey <strong className="text-white">{firstName}</strong>
                  , it&rsquo;s{" "}
                  <strong className="text-white">
                    {goals.repName.split(" ")[0] || "Arnold"}
                  </strong>{" "}
                  calling on a local line — caught you right in the middle of
                  something at{" "}
                  <strong className="text-white">{currentLead.company}</strong>,
                  or got 25 seconds so I can tell you why I rang?&rdquo;
                </p>
              </div>

              <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 space-y-2 text-xs leading-relaxed">
                <div className="font-mono text-[10px] uppercase text-[#2DD4BF] font-bold">
                  2. Pain → Core Offer + Proof
                </div>
                <p className="text-slate-200">
                  &ldquo;Most{" "}
                  <span className="text-white">{activeNucleus.niche}</span>{" "}
                  teams we talk to lose warm deals to{" "}
                  <span className="text-amber-300">
                    {activeNucleus.painPointSolved.toLowerCase()}
                  </span>
                  . We install{" "}
                  <strong className="text-white">
                    {activeNucleus.coreOffer}
                  </strong>{" "}
                  — our latest cell hit{" "}
                  <span className="text-[#2DD4BF]">
                    {activeNucleus.proofPoint}
                  </span>
                  .&rdquo;
                </p>
              </div>

              <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3.5 space-y-2 text-xs leading-relaxed">
                <div className="font-mono text-[10px] uppercase text-[#2DD4BF] font-bold">
                  3. Low-Friction Calendar Close
                </div>
                <p className="text-slate-200">
                  &ldquo;{activeNucleus.ctaQuestion}&rdquo;
                </p>
                <p className="font-mono text-[10px] text-slate-400">
                  Booking URL: {activeNucleus.bookingLink}
                </p>
              </div>

              {currentLead.notes && (
                <div className="bg-[#2DD4BF]/8 border border-[#2DD4BF]/25 rounded-xl p-3 text-xs space-y-1">
                  <div className="font-mono text-[10px] font-bold uppercase text-[#2DD4BF] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Pinned Lead Card Context
                  </div>
                  <p className="text-slate-200 whitespace-pre-line">
                    {currentLead.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Upcoming Queue Preview */}
            <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="text-white font-bold uppercase">
                  Up Next in Queue
                </span>
                <span>{dialQueue.length} total</span>
              </div>

              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {dialQueue.slice(0, 12).map((item, idx) => {
                  const active = idx === safeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveDialerIndex(idx)}
                      className={`w-full text-left rounded-xl px-3 py-2 border flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        active
                          ? "bg-[#2DD4BF]/12 border-[#2DD4BF]/45 text-white"
                          : "bg-[#0B0D10] border-white/6 text-slate-300 hover:border-white/15"
                      }`}
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold">
                          {item.company && item.company !== "Imported Lead"
                            ? item.company
                            : item.name}
                        </span>{" "}
                        <span className="text-slate-500">· {item.name}</span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {item.phone}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#2DD4BF]" />
                  {preferredVoiceMethod === "personal_phone"
                    ? "Personal Phone ($0) Active"
                    : "Local Presence Rotation Active"}
                </span>
                <span className="inline-flex items-center gap-1 text-[#2DD4BF]">
                  <CheckCircle2 className="w-3 h-3" />
                  Cloud Call Logs Synced
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}