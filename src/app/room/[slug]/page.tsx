"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Daily, {
  type DailyCall,
  type DailyParticipant,
  type DailyEventObjectParticipants,
} from "@daily-co/daily-js";
import {
  Camera,
  CameraOff,
  Copy,
  ExternalLink,
  FlipHorizontal2,
  Loader2,
  LockKeyhole,
  Mic,
  MicOff,
  Minus,
  MonitorUp,
  PhoneOff,
  ReceiptText,
  Send,
  Share2,
  UserPlus,
  Video,
  VideoOff,
  X,
  Circle,
  PencilRuler,
  NotebookTabs,
  WandSparkles,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";
import VideoWhiteboard from "@/components/VideoWhiteboard";

interface PublicRoom {
  slug: string;
  prospectId: string | null;
  prospectName: string;
  prospectPhone: string;
  dailyRoomUrl: string;
  quoteTitle: string | null;
  quoteAmountUsd: number | null;
  quoteLinkUrl: string | null;
  status: string;
  brandName: string;
  accentHex: string;
  bookingLink: string | null;
  callNotes: string;
  transcriptText: string;
  aiSummary: string;
}

function initialFor(name: string) {
  return name.trim().charAt(0).toUpperCase() || "V";
}

function VideoTile({
  participant,
  name,
  local = false,
  remoteVideo = false,
  compact = false,
}: {
  participant?: DailyParticipant;
  name: string;
  local?: boolean;
  remoteVideo?: boolean;
  compact?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const track =
    participant?.tracks?.video?.persistentTrack ||
    participant?.tracks?.video?.track ||
    participant?.videoTrack ||
    undefined;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (track) {
      video.srcObject = new MediaStream([track]);
    } else {
      video.srcObject = null;
    }
  }, [track]);

  const muted =
    participant?.tracks?.audio?.state === "off" ||
    participant?.tracks?.audio?.state === "blocked";
  const hasVideo =
    track && participant?.tracks?.video?.state !== "off";

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#22252A]">
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={local}
          data-remote-video={remoteVideo ? "true" : undefined}
          className={`h-full w-full ${remoteVideo ? "object-cover sm:object-contain" : "object-cover"}`}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={`${compact ? "h-12 w-12 text-lg" : "h-20 w-20 text-2xl"} flex items-center justify-center rounded-full bg-zinc-700/80 font-semibold text-white`}>
            {initialFor(name)}
          </div>
        </div>
      )}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-black/60 px-2.5 py-1 text-xs text-white backdrop-blur">
        {muted && <MicOff className="h-3.5 w-3.5 text-red-400" />}
        <span className="max-w-32 truncate">{name}</span>
      </div>
    </div>
  );
}

function RemoteAudio({ participant }: { participant: DailyParticipant }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const track =
      participant.tracks?.audio?.persistentTrack ||
      participant.tracks?.audio?.track ||
      participant.audioTrack ||
      undefined;
    if (audioRef.current) {
      audioRef.current.srcObject = track ? new MediaStream([track]) : null;
    }
  }, [participant]);
  return <audio ref={audioRef} autoPlay playsInline />;
}

function PreviewTile({
  stream,
  name,
  compact = false,
}: {
  stream: MediaStream | null;
  name: string;
  compact?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  const hasVideo = stream?.getVideoTracks().some((track) => track.enabled);
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#22252A]">
      {hasVideo ? (
        <video ref={ref} autoPlay playsInline muted className="h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={`${compact ? "h-12 w-12 text-lg" : "h-20 w-20 text-2xl"} flex items-center justify-center rounded-full bg-zinc-700/80 font-semibold`}>
            {initialFor(name)}
          </div>
        </div>
      )}
      <div className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2.5 py-1 text-xs">{name}</div>
    </div>
  );
}

export default function VideoRoomPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const isHost = searchParams.get("host") === "1";
  const slug = String(params.slug || "");
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState(isHost ? "Host" : "");
  const [inCall, setInCall] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const callRef = useRef<DailyCall | null>(null);
  const [callObject, setCallObject] = useState<DailyCall | null>(null);
  const [participants, setParticipants] = useState<DailyParticipant[]>([]);
  const [localParticipant, setLocalParticipant] = useState<DailyParticipant | null>(null);
  const [viewMode, setViewMode] = useState<"speaker" | "gallery">("speaker");
  const [elapsed, setElapsed] = useState(0);
  const [drawer, setDrawer] = useState<"invite" | "quote" | "notes" | null>(null);
  const [quoteMinimized, setQuoteMinimized] = useState(false);
  const [quoteTitle, setQuoteTitle] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteLink, setQuoteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareActive, setShareActive] = useState(false);
  const [joining, setJoining] = useState(false);
  const [callError, setCallError] = useState("");
  const [recordingActive, setRecordingActive] = useState(false);
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordingFallback, setRecordingFallback] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const fallbackChunksRef = useRef<Blob[]>([]);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [callNotes, setCallNotes] = useState("");
  const [transcriptText, setTranscriptText] = useState("");
  const [aiSummary, setAiSummary] = useState("");
  const [notesTab, setNotesTab] = useState<"notes" | "ai">("notes");
  const [transcriptLive, setTranscriptLive] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const speechRef = useRef<{ stop: () => void } | null>(null);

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
          setName((current) =>
            current === "Host" || current
              ? current
              : isHost
                ? "Host"
                : data.room?.prospectName || ""
          );
          setQuoteTitle((current) => current || data.room?.quoteTitle || "");
          setQuoteAmount((current) =>
            current || (typeof data.room?.quoteAmountUsd === "number" ? String(data.room.quoteAmountUsd) : "")
          );
          setQuoteLink((current) => current || data.room?.quoteLinkUrl || data.room?.bookingLink || "");
          setCallNotes((current) => current || data.room?.callNotes || "");
          setTranscriptText((current) => current || data.room?.transcriptText || "");
          setAiSummary((current) => current || data.room?.aiSummary || "");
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
  }, [slug, isHost]);

  const brandName = room?.brandName || "Voicel";
  const customerInviteUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/room/${slug}`;
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    const getPreview = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        setPreviewStream(stream);
      } catch {
        setCameraEnabled(false);
        setMicEnabled(false);
      }
    };
    void getPreview();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (previewRef.current) previewRef.current.srcObject = previewStream;
  }, [previewStream, inCall]);

  useEffect(() => {
    if (!inCall) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [inCall]);

  useEffect(() => {
    return () => {
      const call = callRef.current;
      if (call && !call.isDestroyed()) {
        void call.leave().catch(() => undefined).finally(() => void call.destroy().catch(() => undefined));
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      previewStream?.getTracks().forEach((track) => track.stop());
    };
  }, [previewStream]);

  const refreshParticipants = (call: DailyCall) => {
    const all = Object.values(call.participants());
    setParticipants(all.filter((participant) => !participant.local));
    setLocalParticipant(all.find((participant) => participant.local) || null);
  };

  const startFallbackRecording = async () => {
    if (typeof MediaRecorder === "undefined") {
      setCallError("Local recording is not supported by this browser.");
      return;
    }
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      const canvasStream = canvas.captureStream(30);
      const mixed = new MediaStream(canvasStream.getVideoTracks());

      const audioTracks = [
        ...(previewStream?.getAudioTracks() || []),
        ...participants
          .map((participant) => participant.tracks?.audio?.persistentTrack || participant.tracks?.audio?.track)
          .filter((track): track is MediaStreamTrack => Boolean(track)),
      ];
      audioTracks.forEach((track) => mixed.addTrack(track));

      const recorder = new MediaRecorder(mixed, {
        mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
          ? "video/webm;codecs=vp9,opus"
          : "video/webm",
      });
      fallbackChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) fallbackChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(fallbackChunksRef.current, { type: "video/webm" });
        setRecordingBlob(blob);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `voicel-call-${slug}-${Date.now()}.webm`;
        link.click();
        URL.revokeObjectURL(url);
      };
      const remoteVideo = document.querySelector<HTMLVideoElement>("video[data-remote-video='true']");
      const draw = () => {
        if (!ctx || recorder.state === "inactive") return;
        ctx.fillStyle = "#16171A";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (remoteVideo && remoteVideo.readyState >= 2) {
          ctx.drawImage(remoteVideo, 0, 0, canvas.width, canvas.height);
        }
        requestAnimationFrame(draw);
      };
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setRecordingFallback(true);
      setRecordingActive(true);
      draw();
    } catch {
      setCallError("Local recording could not start in this browser.");
    }
  };

  const joinCall = async () => {
    if (!room) return;
    setJoining(true);
    setCallError("");
    try {
      if (room.dailyRoomUrl === "demo") {
        setInCall(true);
        return;
      }

      const existing = Daily.getCallInstance();
      const call =
        existing && !existing.isDestroyed()
          ? existing
          : Daily.createCallObject({
              allowMultipleCallInstances: false,
              strictMode: true,
              videoSource: previewStream?.getVideoTracks()[0] || true,
              audioSource: previewStream?.getAudioTracks()[0] || true,
            });
      callRef.current = call;
      setCallObject(call);

      const sync = () => refreshParticipants(call);
      call.on("joined-meeting", (event: DailyEventObjectParticipants) => {
        const all = Object.values(event.participants);
        setParticipants(all.filter((participant) => !participant.local));
        setLocalParticipant(all.find((participant) => participant.local) || null);
        setInCall(true);
      });
      call.on("left-meeting", () => {
        setInCall(false);
        setParticipants([]);
      });
      call.on("participant-joined", () => sync());
      call.on("participant-updated", () => sync());
      call.on("participant-left", () => sync());
      call.on("track-started", () => sync());
      call.on("track-stopped", () => sync());
      call.on("error", () => setCallError("The call encountered an error. Please try again."));
      call.on("recording-started", () => setRecordingActive(true));
      call.on("recording-stopped", () => setRecordingActive(false));
      call.on("recording-error", () => {
        setRecordingActive(false);
        void startFallbackRecording();
      });
      call.on("app-message", (event: { data?: unknown }) => {
        const data = event.data as Record<string, unknown> | undefined;
        if (data?.kind === "wb_toggle") setWhiteboardOpen(Boolean(data.open));
      });

      await call.join({
        url: room.dailyRoomUrl,
        userName: name.trim() || (isHost ? "Host" : "Guest"),
        startVideoOff: !cameraEnabled,
        startAudioOff: !micEnabled,
      });
      previewStream?.getTracks().forEach((track) => track.stop());
    } catch {
      setCallError("Unable to join this call. Check your camera and microphone permissions.");
    } finally {
      setJoining(false);
    }
  };

  useEffect(() => {
    const call = callRef.current;
    if (!call) return;
    call.setLocalAudio(micEnabled);
  }, [micEnabled]);

  useEffect(() => {
    const call = callRef.current;
    if (!call) return;
    call.setLocalVideo(cameraEnabled);
  }, [cameraEnabled]);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(customerInviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handlePersonalSms = () => {
    if (!customerInviteUrl) return;
    const firstName = room?.prospectName?.split(/\s+/)[0] || "there";
    window.location.href = `sms:${room?.prospectPhone?.replace(/[^\d+]/g, "") || ""}?&body=${encodeURIComponent(
      `Hi ${firstName}, tap here for our live video estimate (no app needed): ${customerInviteUrl}`
    )}`;
  };

  const handleTwilioSms = async () => {
    if (!room?.prospectPhone) return;
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    if (!token) return;
    await fetch("/api/twilio/sms", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        to: room.prospectPhone,
        body: `Hi ${room.prospectName || "there"}, tap here for our live video consultation: ${customerInviteUrl}`,
        workspaceId: "",
      }),
    });
  };

  const handlePushQuote = async () => {
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    if (!token) return;
    await fetch("/api/video/room", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        quoteTitle: quoteTitle.trim(),
        quoteAmountUsd: quoteAmount.trim() ? Number(quoteAmount) : null,
        quoteLinkUrl: quoteLink.trim(),
      }),
    });
  };

  const toggleMic = () => {
    const next = !micEnabled;
    setMicEnabled(next);
    if (previewStream) previewStream.getAudioTracks().forEach((track) => { track.enabled = next; });
  };

  const toggleCamera = () => {
    const next = !cameraEnabled;
    setCameraEnabled(next);
    if (previewStream) previewStream.getVideoTracks().forEach((track) => { track.enabled = next; });
  };

  const flipCamera = async () => {
    const call = callRef.current;
    if (call) {
      await call.cycleCamera({ preferDifferentFacingMode: true }).catch(() => undefined);
      return;
    }
    if (!previewStream) return;
    const current = previewStream.getVideoTracks()[0]?.getSettings().facingMode;
    const nextFacing = current === "environment" ? "user" : "environment";
    try {
      const replacement = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: nextFacing } },
        audio: false,
      });
      previewStream.getVideoTracks().forEach((track) => track.stop());
      previewStream.getAudioTracks().forEach((track) => track.stop());
      setPreviewStream(replacement);
    } catch {
      // Facing mode may be unavailable on desktop cameras.
    }
  };

  const toggleShare = () => {
    const call = callRef.current;
    if (!call) return;
    if (shareActive) {
      call.stopScreenShare();
      setShareActive(false);
    } else {
      call.startScreenShare();
      setShareActive(true);
    }
  };

  const toggleRecording = () => {
    if (recordingActive) {
      if (recordingFallback) {
        mediaRecorderRef.current?.stop();
        setRecordingFallback(false);
      } else {
        callRef.current?.stopRecording();
      }
      setRecordingActive(false);
      return;
    }
    if (!room || room.dailyRoomUrl === "demo") {
      void startFallbackRecording();
      return;
    }
    try {
      callRef.current?.startRecording();
      setRecordingActive(true);
    } catch {
      void startFallbackRecording();
    }
  };

  const uploadRecording = async () => {
    if (!recordingBlob || !room?.prospectId) return;
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    if (!token) {
      setCallError("Sign in to upload the recording to the Lead Card.");
      return;
    }
    const form = new FormData();
    form.set("file", new File([recordingBlob], `call-recording-${slug}-${Date.now()}.webm`, { type: "video/webm" }));
    const res = await fetch(`/api/prospects/${room.prospectId}/files`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (res.ok) setRecordingBlob(null);
    else setCallError("Unable to upload the recording.");
  };

  const toggleWhiteboard = (open: boolean) => {
    setWhiteboardOpen(open);
    callRef.current?.sendAppMessage({ kind: "wb_toggle", open });
  };

  const toggleTranscript = () => {
    if (transcriptLive) {
      speechRef.current?.stop();
      speechRef.current = null;
      setTranscriptLive(false);
      return;
    }
    const SpeechRecognitionCtor =
      (window as typeof window & {
        SpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (event: {
            resultIndex: number;
            results: ArrayLike<{ isFinal: boolean; [index: number]: { transcript: string } }>;
          }) => void;
          onerror: () => void;
          start: () => void;
          stop: () => void;
        };
        webkitSpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (event: {
            resultIndex: number;
            results: ArrayLike<{ isFinal: boolean; [index: number]: { transcript: string } }>;
          }) => void;
          onerror: () => void;
          start: () => void;
          stop: () => void;
        };
      }).SpeechRecognition ||
      (window as typeof window & {
        webkitSpeechRecognition?: new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: (event: unknown) => void;
          onerror: () => void;
          start: () => void;
          stop: () => void;
        };
      }).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setCallError("Live speech capture is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const pieces: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) pieces.push(result[0].transcript);
      }
      if (pieces.length) {
        setTranscriptText((current) =>
          `${current}${current ? "\n" : ""}[${duration}] ${pieces.join(" ").trim()}`
        );
      }
    };
    recognition.onerror = () => setTranscriptLive(false);
    recognition.start();
    speechRef.current = recognition;
    setTranscriptLive(true);
  };

  const saveNotes = async (runSummary = false) => {
    if (runSummary) setSummaryLoading(true);
    else setSavingNotes(true);
    try {
      const sb = getBrowserSupabase();
      const session = sb ? await sb.auth.getSession() : null;
      const token = session?.data.session?.access_token;
      if (!token) {
        setCallError("Sign in to save notes to the Lead Card.");
        return;
      }
      if (runSummary) {
        const res = await fetch("/api/video/summarize", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ slug, callNotes, transcriptText, durationSec: elapsed }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.aiSummary) setAiSummary(String(data.aiSummary));
        else setCallError(data.error || "Unable to generate summary.");
      } else {
        const res = await fetch("/api/video/summarize", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ slug, callNotes, transcriptText, durationSec: elapsed, generateSummary: false }),
        });
        if (!res.ok) setCallError("Unable to save call notes.");
      }
    } finally {
      setSummaryLoading(false);
      setSavingNotes(false);
    }
  };

  const snapshotRemote = () => {
    const video = document.querySelector<HTMLVideoElement>("video[data-remote-video='true']");
    if (!video || video.readyState < 2) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `video-consult-${slug}-${Date.now()}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  const leaveCall = async () => {
    if (isHost) {
      const sb = getBrowserSupabase();
      const session = sb ? await sb.auth.getSession() : null;
      const token = session?.data.session?.access_token;
      if (token) {
        await fetch("/api/video/room", {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ slug, callNotes, transcriptText, status: "ended" }),
        }).catch(() => undefined);
      }
    }
    const call = callRef.current;
    if (call && !call.isDestroyed()) {
      await call.leave().catch(() => undefined);
    }
    setInCall(false);
    setParticipants([]);
  };

  const duration = `${Math.floor(elapsed / 60).toString().padStart(2, "0")}:${(elapsed % 60).toString().padStart(2, "0")}`;
  const remoteCount = participants.length;
  const participantCount = remoteCount + 1;
  const quoteVisible = Boolean(room?.quoteTitle && room?.quoteLinkUrl);

  if (loading) {
    return (
      <main className="h-[100dvh] w-screen overflow-hidden bg-[#16171A] text-white flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0E71EB]" />
      </main>
    );
  }

  if (!inCall) {
    return (
      <main className="h-[100dvh] w-screen overflow-hidden bg-[#16171A] text-white">
        <div className="h-full w-full flex items-center justify-center p-5">
          <div className="w-full max-w-5xl grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem] items-center">
            <div className="mx-auto w-full max-w-xl">
              <div className="aspect-video w-full overflow-hidden rounded-2xl bg-[#22252A] border border-white/10 shadow-2xl">
                {cameraEnabled ? (
                  <video ref={previewRef} autoPlay playsInline muted className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center">
                    <div className="h-24 w-24 rounded-full bg-zinc-700/80 flex items-center justify-center text-3xl font-semibold">
                      {initialFor(name)}
                    </div>
                  </div>
                )}
              </div>
              <div className="-mt-14 relative z-10 flex justify-center gap-2 pb-3">
                <button type="button" onClick={toggleMic} className="h-11 px-3 rounded-xl border border-white/10 bg-[#22252A]/95 backdrop-blur flex items-center gap-2 text-xs font-medium shadow-lg">
                  {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-red-400" />}
                  {micEnabled ? "Mute" : "Unmute"}
                </button>
                <button type="button" onClick={toggleCamera} className="h-11 px-3 rounded-xl border border-white/10 bg-[#22252A]/95 backdrop-blur flex items-center gap-2 text-xs font-medium shadow-lg">
                  {cameraEnabled ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4 text-red-400" />}
                  {cameraEnabled ? "Stop video" : "Start video"}
                </button>
                <button type="button" onClick={() => void flipCamera()} className="h-11 px-3 rounded-xl border border-white/10 bg-[#22252A]/95 backdrop-blur flex items-center gap-2 text-xs font-medium shadow-lg sm:hidden">
                  <FlipHorizontal2 className="h-4 w-4" /> Flip
                </button>
              </div>
            </div>

            <div className="w-full max-w-sm mx-auto space-y-4">
              <div>
                <label htmlFor="join-name" className="mb-2 block text-xs font-medium text-zinc-300">Name</label>
                <input id="join-name" value={name} onChange={(event) => setName(event.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-[#22252A] px-3 text-sm text-white outline-none focus:border-[#0E71EB] focus:ring-2 focus:ring-[#0E71EB]/25" />
              </div>
              <button type="button" disabled={joining} onClick={() => void joinCall()} className="h-12 w-full rounded-xl bg-[#0E71EB] hover:bg-[#0B5FCC] disabled:opacity-60 font-semibold shadow-lg shadow-blue-950/20 flex items-center justify-center gap-2">
                {joining ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
                Join Video Call
              </button>
              <div className="flex items-center justify-center gap-2 text-xs text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Camera and microphone ready
              </div>
              {callError && <p className="text-center text-xs text-red-400">{callError}</p>}
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="h-[100dvh] w-screen overflow-hidden bg-[#16171A] text-white flex flex-col">
      <header className="h-12 shrink-0 px-4 flex items-center justify-between border-b border-white/10 bg-[#1C1E22]">
        <div className="flex items-center gap-2 min-w-0">
          <LockKeyhole className="h-4 w-4 text-emerald-400" />
          <span className="truncate text-sm font-semibold">{brandName} · Video Consultation</span>
          <span className="ml-1 rounded-md bg-white/5 px-2 py-1 font-mono text-xs text-zinc-300">{duration}</span>
          {recordingActive && (
            <span className="ml-1 rounded-md border border-red-400/30 bg-red-500/15 px-2 py-1 font-mono text-xs font-bold text-red-300">
              <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              REC {duration}
            </span>
          )}
          {recordingBlob && isHost && (
            <button type="button" onClick={() => void uploadRecording()} className="ml-1 rounded-md border border-white/10 bg-[#22252A] px-2 py-1 text-xs text-zinc-200 hover:bg-white/10">
              Upload Recording
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setViewMode((mode) => mode === "speaker" ? "gallery" : "speaker")} className="h-8 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-medium text-zinc-200">
            {viewMode === "speaker" ? "Gallery" : "Speaker"}
          </button>
          <span className="h-8 min-w-8 rounded-lg border border-white/10 bg-white/5 px-2 flex items-center justify-center text-xs">{participantCount}</span>
        </div>
      </header>

      <div className="relative flex-1 min-h-0 flex">
        <section className="flex-1 min-w-0 p-3 sm:p-5 overflow-hidden relative bg-[#16171A]">
          {remoteCount === 0 ? (
            <div className="h-full w-full relative overflow-hidden rounded-2xl border border-white/10 bg-[#22252A]">
              {room?.dailyRoomUrl === "demo" ? (
                <PreviewTile stream={previewStream} name={name || "You"} />
              ) : localParticipant ? (
                <VideoTile participant={localParticipant} name={name || "You"} local remoteVideo />
              ) : (
                <PreviewTile stream={previewStream} name={name || "You"} />
              )}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-200 backdrop-blur-xl whitespace-nowrap">
                <span>Waiting for participant to join...</span>
                {isHost && (
                  <>
                    <button type="button" onClick={() => void handleCopyInvite()} className="rounded-md border border-white/10 px-2 py-1 hover:bg-white/10">{copied ? "Copied" : "Copy Link"}</button>
                    <button type="button" onClick={handlePersonalSms} className="rounded-md border border-white/10 px-2 py-1 hover:bg-white/10">Text Link</button>
                  </>
                )}
              </div>
            </div>
          ) : viewMode === "gallery" ? (
            <div className="h-full w-full grid grid-cols-1 grid-rows-2 sm:grid-cols-2 sm:grid-rows-1 gap-3 sm:gap-4">
              {participants.map((participant) => (
                <VideoTile key={participant.session_id} participant={participant} name={participant.user_name || "Participant"} remoteVideo />
              ))}
              {room?.dailyRoomUrl === "demo" ? (
                <PreviewTile stream={previewStream} name={name || "You"} />
              ) : localParticipant ? (
                <VideoTile participant={localParticipant} name={name || "You"} local />
              ) : (
                <PreviewTile stream={previewStream} name={name || "You"} />
              )}
            </div>
          ) : (
            <>
              <div className="h-full w-full overflow-hidden rounded-2xl border border-white/10 bg-[#202227]">
                <VideoTile participant={participants[0]} name={participants[0].user_name || "Participant"} remoteVideo />
              </div>
              <div className="absolute bottom-4 right-4 z-20 w-32 sm:w-52 aspect-video overflow-hidden rounded-xl border border-white/15 bg-[#22252A] shadow-2xl">
                {room?.dailyRoomUrl === "demo" ? (
                  <PreviewTile stream={previewStream} name={name || "You"} compact />
                ) : localParticipant ? (
                  <VideoTile participant={localParticipant} name={name || "You"} local compact />
                ) : (
                  <PreviewTile stream={previewStream} name={name || "You"} compact />
                )}
              </div>
            </>
          )}

          {participants.map((participant) => (
            <RemoteAudio key={`audio-${participant.session_id}`} participant={participant} />
          ))}

          {!quoteMinimized && !isHost && quoteVisible && (
            <div className="absolute bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-white/15 bg-[#22252A]/95 p-4 shadow-2xl backdrop-blur-xl">
              <button type="button" onClick={() => setQuoteMinimized(true)} className="absolute right-3 top-3 text-zinc-400 hover:text-white" aria-label="Minimize quote"><Minus className="h-4 w-4" /></button>
              <p className="pr-8 text-sm font-semibold">{room?.quoteTitle}</p>
              {typeof room?.quoteAmountUsd === "number" && <p className="mt-1 font-mono text-lg font-bold">${room.quoteAmountUsd.toFixed(2)}</p>}
              {room?.quoteLinkUrl && (
                <a href={room.quoteLinkUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0E71EB] px-4 text-xs font-semibold hover:bg-[#0B5FCC]">
                  View &amp; Approve Estimate <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}
          {whiteboardOpen && (
            <VideoWhiteboard
              call={callObject}
              isHost={isHost}
              prospectId={room?.prospectId || null}
              slug={slug}
              onClose={() => toggleWhiteboard(false)}
            />
          )}
        </section>

        {drawer && (
          <aside className="absolute right-0 top-0 z-40 h-full w-80 sm:w-96 border-l border-white/10 bg-[#1F2227] shadow-2xl">
            <div className="h-12 px-4 flex items-center justify-between border-b border-white/10">
              <h2 className="text-sm font-semibold">{drawer === "invite" ? "Invite participant" : drawer === "notes" ? "Notes & AI" : "Offer / Quote"}</h2>
              <button type="button" onClick={() => setDrawer(null)} className="h-8 w-8 rounded-lg hover:bg-white/5 flex items-center justify-center"><X className="h-4 w-4" /></button>
            </div>
            {drawer === "invite" ? (
              <div className="p-4 space-y-3">
                <button type="button" onClick={() => void handleCopyInvite()} className="w-full h-11 rounded-xl border border-white/10 bg-white/5 px-3 flex items-center gap-2 text-sm hover:bg-white/10"><Copy className="h-4 w-4" />{copied ? "Link copied" : "Copy Link"}</button>
                <button type="button" onClick={() => void handleTwilioSms()} className="w-full h-11 rounded-xl border border-white/10 bg-white/5 px-3 flex items-center gap-2 text-sm hover:bg-white/10"><Send className="h-4 w-4" />Twilio SMS</button>
                <button type="button" onClick={handlePersonalSms} className="w-full h-11 rounded-xl border border-white/10 bg-white/5 px-3 flex items-center gap-2 text-sm hover:bg-white/10"><Share2 className="h-4 w-4" />$0 My Phone SMS</button>
              </div>
            ) : drawer === "notes" ? (
              <div className="flex h-[calc(100%-3rem)] flex-col">
                <div className="flex border-b border-white/10 p-2">
                  <button type="button" onClick={() => setNotesTab("notes")} className={`h-8 flex-1 rounded-lg text-xs font-semibold ${notesTab === "notes" ? "bg-[#0E71EB] text-white" : "text-zinc-300"}`}>Live Notes</button>
                  <button type="button" onClick={() => setNotesTab("ai")} className={`h-8 flex-1 rounded-lg text-xs font-semibold ${notesTab === "ai" ? "bg-[#0E71EB] text-white" : "text-zinc-300"}`}>AI Summary</button>
                </div>
                {notesTab === "notes" ? (
                  <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {["Pain Point", "Budget / Quote", "Next Step"].map((template) => (
                        <button key={template} type="button" onClick={() => setCallNotes((current) => `${current}${current ? "\n" : ""}• ${template}: `)} className="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-zinc-300 hover:bg-white/5">
                          {template}
                        </button>
                      ))}
                      <button type="button" onClick={() => setCallNotes((current) => `${current}${current ? "\n" : ""}[${duration}] `)} className="rounded-lg border border-[#0E71EB]/40 px-2 py-1.5 text-[10px] text-sky-300">+ Stamp {duration}</button>
                    </div>
                    <textarea value={callNotes} onChange={(event) => setCallNotes(event.target.value)} placeholder="Live call notes..." className="h-44 w-full resize-none rounded-xl border border-white/10 bg-[#16171A] p-3 text-sm leading-relaxed outline-none focus:border-[#0E71EB]" />
                    <button type="button" onClick={toggleTranscript} className={`h-10 w-full rounded-xl border text-xs font-semibold ${transcriptLive ? "border-red-400/40 bg-red-500/10 text-red-300" : "border-white/10 hover:bg-white/5"}`}>
                      {transcriptLive ? "Stop Live Transcript" : "Start Live Transcript (Mic)"}
                    </button>
                    <textarea value={transcriptText} onChange={(event) => setTranscriptText(event.target.value)} placeholder="Live transcript..." className="h-36 w-full resize-none rounded-xl border border-white/10 bg-[#16171A] p-3 text-sm leading-relaxed outline-none focus:border-[#0E71EB]" />
                    <button type="button" onClick={() => void saveNotes(false)} disabled={savingNotes} className="h-10 w-full rounded-xl border border-white/10 text-xs font-semibold hover:bg-white/5">
                      {savingNotes ? "Saving..." : "Save Notes to Lead Card"}
                    </button>
                  </div>
                ) : (
                  <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3">
                    <button type="button" onClick={() => void saveNotes(true)} disabled={summaryLoading} className="h-11 w-full rounded-xl bg-[#0E71EB] text-xs font-semibold hover:bg-[#0B5FCC] flex items-center justify-center gap-2">
                      <WandSparkles className="h-4 w-4" /> {summaryLoading ? "Generating..." : "Generate Gemini Summary"}
                    </button>
                    {aiSummary ? (
                      <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-[#16171A] p-3 text-xs leading-relaxed text-zinc-200">{aiSummary}</pre>
                    ) : (
                      <div className="rounded-xl border border-white/10 bg-[#16171A] p-4 text-xs text-zinc-400">
                        Generate an executive summary, key pain points, pricing, and next steps.
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 space-y-3">
                <input value={quoteTitle} onChange={(event) => setQuoteTitle(event.target.value)} placeholder="Quote title" className="h-11 w-full rounded-xl border border-white/10 bg-[#16171A] px-3 text-sm outline-none focus:border-[#0E71EB]" />
                <input type="number" value={quoteAmount} onChange={(event) => setQuoteAmount(event.target.value)} placeholder="Amount USD" className="h-11 w-full rounded-xl border border-white/10 bg-[#16171A] px-3 text-sm outline-none focus:border-[#0E71EB]" />
                <input value={quoteLink} onChange={(event) => setQuoteLink(event.target.value)} placeholder="Estimate or payment URL" className="h-11 w-full rounded-xl border border-white/10 bg-[#16171A] px-3 text-sm outline-none focus:border-[#0E71EB]" />
                <button type="button" onClick={() => void handlePushQuote()} className="h-11 w-full rounded-xl bg-[#0E71EB] text-sm font-semibold hover:bg-[#0B5FCC]">Push / Update Quote</button>
                <button type="button" onClick={() => { setQuoteTitle(""); setQuoteAmount(""); setQuoteLink(""); void handlePushQuote(); }} className="h-11 w-full rounded-xl border border-white/10 text-sm text-zinc-300 hover:bg-white/5">Clear Quote</button>
              </div>
            )}
          </aside>
        )}
      </div>

      <footer className="h-20 shrink-0 border-t border-white/10 bg-[#1C1E22]/95 px-4 flex items-center">
        <div className="w-full flex items-center justify-center gap-1 sm:gap-3">
          <button type="button" onClick={toggleMic} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5">
            {micEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5 text-red-400" />}<span>{micEnabled ? "Mute" : "Unmute"}</span>
          </button>
          <button type="button" onClick={toggleCamera} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5">
            {cameraEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5 text-red-400" />}<span>{cameraEnabled ? "Stop Video" : "Start Video"}</span>
          </button>
          <button type="button" onClick={() => void flipCamera()} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5">
            <FlipHorizontal2 className="h-5 w-5" /><span>Flip Cam</span>
          </button>
          <button type="button" onClick={toggleShare} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5">
            <MonitorUp className="h-5 w-5" /><span>{shareActive ? "Stop Share" : "Share"}</span>
          </button>
          {isHost && (
            <>
              <button type="button" onClick={toggleRecording} className={`h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium hover:bg-white/5 ${recordingActive ? "text-red-300" : "text-zinc-300"}`}>
                <Circle className={`h-5 w-5 ${recordingActive ? "fill-red-500 text-red-500" : ""}`} /><span>{recordingActive ? "Stop Rec" : "Record"}</span>
              </button>
              <button type="button" onClick={() => toggleWhiteboard(!whiteboardOpen)} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5">
                <PencilRuler className="h-5 w-5" /><span>Whiteboard</span>
              </button>
              <button type="button" onClick={() => setDrawer(drawer === "notes" ? null : "notes")} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5">
                <NotebookTabs className="h-5 w-5" /><span>Notes &amp; AI</span>
              </button>
              <button type="button" onClick={snapshotRemote} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5"><Camera className="h-5 w-5" /><span>Snapshot</span></button>
              <button type="button" onClick={() => setDrawer(drawer === "invite" ? null : "invite")} className="h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5"><UserPlus className="h-5 w-5" /><span>Invite</span></button>
              <button type="button" onClick={() => setDrawer(drawer === "quote" ? null : "quote")} className="relative h-14 min-w-14 sm:min-w-16 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-300 hover:bg-white/5"><ReceiptText className="h-5 w-5" /><span>Offer / Quote</span></button>
            </>
          )}
          {!isHost && quoteVisible && <span className="mx-1 h-2 w-2 rounded-full bg-[#0E71EB]" title="Active quote" />}
        </div>
        <button type="button" onClick={() => void leaveCall()} className="absolute right-4 bottom-[18px] h-10 rounded-xl bg-[#E02828] hover:bg-[#C81E1E] px-5 text-sm font-semibold flex items-center gap-2">
          <PhoneOff className="h-4 w-4" />{isHost ? "End" : "Leave"}
        </button>
      </footer>
      {callError && <div className="absolute left-1/2 top-14 z-50 -translate-x-1/2 rounded-lg bg-red-950/90 px-3 py-2 text-xs">{callError}</div>}
    </main>
  );
}
