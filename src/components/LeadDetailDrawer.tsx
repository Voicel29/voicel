"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  PhoneCall,
  Smartphone,
  MessageSquare,
  Globe,
  MapPin,
  Clock,
  Star,
  Upload,
  FileText,
  Trash2,
  ExternalLink,
  StickyNote,
  Send,
  Zap,
  ShieldCheck,
  Loader2,
  Check,
  Building2,
  Headphones,
  Bot,
  QrCode,
  Sparkles,
  CalendarClock,
  Activity,
  Edit3,
  Copy,
  Video,
  CalendarDays,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";
import { matchScrapeCategoryToTemplate } from "@/lib/siteTemplates/registry";
import type {
  CallOutcome,
  ProspectStatus,
  TouchpointKind,
} from "@/lib/types";

const STATUS_OPTIONS: ProspectStatus[] = [
  "New",
  "Contacted",
  "Connected",
  "Call back",
  "Do not call",
  "Bad number",
];

const QUICK_OUTCOMES: CallOutcome[] = [
  "Meeting booked",
  "Interested",
  "Call back",
  "Left message",
  "No answer",
];

const NOTE_CHANNELS = [
  "Note",
  "VOICE",
  "MY PHONE",
  "SMS",
  "WHATSAPP",
  "INSTAGRAM",
  "FACEBOOK",
  "TIKTOK",
  "LINKEDIN",
  "X",
  "EMAIL",
];

function cleanWebsiteHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "#";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function buildSocialHref(
  platform:
    | "instagram"
    | "facebook"
    | "tiktok"
    | "whatsapp"
    | "linkedin"
    | "x"
    | "youtube",
  rawVal: string,
  fallbackPhone = ""
): string {
  const val = rawVal.trim();
  if (!val && platform !== "whatsapp") return "#";

  if (/^https?:\/\//i.test(val)) return val;

  if (platform === "instagram") {
    const h = val.replace(/^@/, "").split(/[/?#]/)[0];
    return h ? `https://ig.me/m/${h}` : "https://instagram.com";
  }
  if (platform === "facebook") {
    const slug = val
      .replace(/^(www\.)?(facebook\.com|fb\.com)\//i, "")
      .split(/[/?#]/)[0];
    return slug ? `https://www.facebook.com/${slug}` : "https://facebook.com";
  }
  if (platform === "tiktok") {
    const h = val.replace(/^@/, "").split(/[/?#]/)[0];
    return h ? `https://www.tiktok.com/@${h}` : "https://www.tiktok.com";
  }
  if (platform === "whatsapp") {
    const digits = (val || fallbackPhone).replace(/\D/g, "");
    const e164 = digits.length === 10 ? `1${digits}` : digits;
    return e164 ? `https://wa.me/${e164}` : "https://web.whatsapp.com";
  }
  if (platform === "linkedin") {
    return val.includes("linkedin.com")
      ? `https://${val.replace(/^https?:\/\//i, "")}`
      : `https://www.linkedin.com/in/${val.replace(/^@/, "")}`;
  }
  if (platform === "x") {
    const h = val
      .replace(/^@/, "")
      .replace(/^(www\.)?(x\.com|twitter\.com)\//i, "")
      .split(/[/?#]/)[0];
    return h ? `https://x.com/${h}` : "https://x.com";
  }
  return val.includes("youtube.com") || val.includes("youtu.be")
    ? `https://${val.replace(/^https?:\/\//i, "")}`
    : `https://www.youtube.com/@${val.replace(/^@/, "")}`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

export default function LeadDetailDrawer() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    prospects,
    allProspects,
    activeLeadDrawerId,
    setActiveLeadDrawerId,
    updateProspect,
    addProspectNote,
    logDirectChannelLaunch,
    getProspectCallHistory,
    getProspectZoeCalls,
    uploadProspectFile,
    removeProspectAttachment,
    placeOutboundCall,
    launchPersonalPhoneCall,
    logCallDisposition,
    setSelectedListFilter,
    isCloudSynced,
    showToast,
    activeCell,
    activeNucleus,
    viewerRole,
    memberPermissions,
  } = useVoicel();

  const lead = useMemo(() => {
    if (!activeLeadDrawerId) return null;
    return (
      prospects.find((p) => p.id === activeLeadDrawerId) ||
      allProspects.find((p) => p.id === activeLeadDrawerId) ||
      null
    );
  }, [activeLeadDrawerId, prospects, allProspects]);

  const [activeTab, setActiveTab] = useState<
    "unicorn" | "calls" | "timeline" | "files"
  >("unicorn");

  const [noteDraft, setNoteDraft] = useState("");
  const [noteChannel, setNoteChannel] = useState("Note");
  const [isUploading, setIsUploading] = useState(false);
  const [isDialingTwilio, setIsDialingTwilio] = useState(false);
  const [videoMenuOpen, setVideoMenuOpen] = useState(false);
  const [isCreatingVideo, setIsCreatingVideo] = useState(false);
  const videoMenuRef = useRef<HTMLDivElement>(null);
  const [bookSlotOpen, setBookSlotOpen] = useState(false);
  const [bookingStart, setBookingStart] = useState("");
  const [bookingSaving, setBookingSaving] = useState(false);
  const [showPhoneQr, setShowPhoneQr] = useState(false);
  const [expandedZoeId, setExpandedZoeId] = useState<string | null>(null);
  const [quickOutcomeMode, setQuickOutcomeMode] = useState<
    "personal_phone" | "twilio" | null
  >(null);
  const [pitchSiteBuilding, setPitchSiteBuilding] = useState(false);
  const [pitchSite, setPitchSite] = useState<{ slug: string; publicUrl: string } | null>(null);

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

  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftCompany, setDraftCompany] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [draftWebsite, setDraftWebsite] = useState("");
  const [draftAddress, setDraftAddress] = useState("");
  const [draftRating, setDraftRating] = useState("");
  const [draftReviews, setDraftReviews] = useState("");
  const [draftHoursText, setDraftHoursText] = useState("");
  const [draftNextStep, setDraftNextStep] = useState("");
  const [draftFollowUpAt, setDraftFollowUpAt] = useState("");
  const [draftIg, setDraftIg] = useState("");
  const [draftFb, setDraftFb] = useState("");
  const [draftTt, setDraftTt] = useState("");
  const [draftWa, setDraftWa] = useState("");
  const [draftLi, setDraftLi] = useState("");
  const [draftX, setDraftX] = useState("");
  const [draftYt, setDraftYt] = useState("");

  if (!lead) return null;

  const isEditingThisLead = editingLeadId === lead.id;
  const callHistory = getProspectCallHistory(lead);
  const zoeCalls = getProspectZoeCalls(lead);
  const attachments = lead.attachments || [];
  const noteHistory = lead.noteHistory || [];
  const touchpoints = lead.touchpoints || [];
  const totalRecordingsCount =
    callHistory.filter((c) => c.hasRecording || Boolean(c.recordingUrl)).length +
    zoeCalls.length;

  const phoneDigits = (lead.phone || "").replace(/\D/g, "");
  const e164Phone =
    phoneDigits.length === 10
      ? `+1${phoneDigits}`
      : phoneDigits
        ? `+${phoneDigits}`
        : "";

  const startEditingLead = () => {
    setEditingLeadId(lead.id);
    setDraftName(lead.name || "");
    setDraftCompany(lead.company || "");
    setDraftPhone(lead.phone || "");
    setDraftEmail(lead.email || "");
    setDraftWebsite(lead.website || "");
    setDraftAddress(lead.address || "");
    setDraftRating(lead.rating || "4.8");
    setDraftReviews(String(lead.reviewCount ?? 0));
    setDraftHoursText((lead.openingHours || []).join("\n"));
    setDraftNextStep(lead.nextStep || "");
    setDraftFollowUpAt(lead.followUpAt || "");
    setDraftIg(lead.socials?.instagram || "");
    setDraftFb(lead.socials?.facebook || "");
    setDraftTt(lead.socials?.tiktok || "");
    setDraftWa(lead.socials?.whatsapp || "");
    setDraftLi(lead.socials?.linkedin || "");
    setDraftX(lead.socials?.x || "");
    setDraftYt(lead.socials?.youtube || "");
  };

  const saveLeadEdits = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedHours = draftHoursText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    updateProspect(lead.id, {
      name: draftName.trim() || "(no name)",
      company: draftCompany.trim() || "Imported Business",
      phone: draftPhone.trim(),
      email: draftEmail.trim(),
      website: draftWebsite.trim(),
      address: draftAddress.trim(),
      rating: draftRating.trim() || "4.8",
      reviewCount: Math.max(0, parseInt(draftReviews, 10) || 0),
      openingHours:
        parsedHours.length > 0
          ? parsedHours
          : ["Mon–Fri: 8:00 AM – 6:00 PM"],
      nextStep: draftNextStep.trim(),
      followUpAt: draftFollowUpAt.trim() || undefined,
      socials: {
        instagram: draftIg.trim() || undefined,
        facebook: draftFb.trim() || undefined,
        tiktok: draftTt.trim() || undefined,
        whatsapp: draftWa.trim() || undefined,
        linkedin: draftLi.trim() || undefined,
        x: draftX.trim() || undefined,
        youtube: draftYt.trim() || undefined,
      },
    });
    setEditingLeadId(null);
    showToast("Updated Living Lead Card");
  };

  const handleCallViaMyPhone = () => {
    if (!lead.phone) {
      showToast("Add a phone number on this Lead Card first");
      return;
    }
    launchPersonalPhoneCall({
      prospectId: lead.id,
      phone: lead.phone,
      prospectName: lead.name,
      company: lead.company,
    });
    setQuickOutcomeMode("personal_phone");
  };

  const handleCallViaTwilio = async () => {
    if (!lead.phone) {
      showToast("Add a phone number on this Lead Card first");
      return;
    }
    setIsDialingTwilio(true);
    try {
      const res = await placeOutboundCall({ toPhone: lead.phone });
      logDirectChannelLaunch({
        prospectId: lead.id,
        kind: "call_twilio",
        label: `Twilio Dial Placed (${res.fromNumber})`,
        destination: `Mode: ${res.mode === "twilio" ? "Live Twilio Carrier" : "Browser Softphone Preview"}`,
      });
      showToast(
        res.mode === "twilio"
          ? `Dialing ${lead.name} via Twilio (${res.fromNumber})`
          : `Dialing ${lead.name} from ${res.fromNumber} (Softphone Preview)`
      );
      setQuickOutcomeMode("twilio");
    } finally {
      setIsDialingTwilio(false);
    }
  };

  const handleBuildPitchSite = async () => {
    setPitchSiteBuilding(true);
    try {
      const sb = getBrowserSupabase();
      const session = sb ? await sb.auth.getSession() : null;
      const token = session?.data.session?.access_token;
      if (!token) {
        showToast("Sign in to build a pitch site");
        return;
      }
      const categorySource = [
        lead.campaign,
        lead.tags?.join(" "),
        lead.notes,
        activeNucleus.niche,
      ]
        .filter(Boolean)
        .join(" ");
      const matchedTemplate = matchScrapeCategoryToTemplate(categorySource);
      const pitchNiche =
        matchedTemplate.scrapeQuerySlug ||
        lead.campaign ||
        lead.tags?.[0] ||
        activeNucleus.niche ||
        "Local Services";
      const response = await fetch("/api/sites/generate", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workspaceId: activeCell.id,
          mode: "prospect",
          prospectId: lead.id,
          autoSave: true,
          businessName: lead.company,
          niche: pitchNiche,
          city: lead.address,
          phone: lead.phone,
          rating: lead.rating,
          reviewCount: lead.reviewCount,
          hours: lead.openingHours.join("\n"),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        showToast(data.error || "Unable to build pitch site");
        return;
      }
      const slug = String(data.site?.slug || "").trim();
      const publicUrl = String(data.publicUrl || (slug ? `${window.location.origin}/p/${slug}` : ""));
      setPitchSite({ slug, publicUrl });
      showToast("Pitch site published");
    } catch {
      showToast("Unable to build pitch site");
    } finally {
      setPitchSiteBuilding(false);
    }
  };

  const handleCreateVideoConsult = async (sendSmsMode: "twilio" | "phone" | "copy" | "open") => {
    if (!lead) return;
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
          prospectId: lead.id,
          prospectName: lead.name,
          prospectPhone: lead.phone,
          sendSms: sendSmsMode === "twilio",
          quoteTitle: "Written Estimate",
          quoteAmountUsd: null,
          quoteLinkUrl: activeNucleus.bookingLink,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        joinUrl?: string;
        repJoinUrl?: string;
        smsHref?: string;
        error?: string;
        demoMode?: boolean;
      };
      if (!response.ok || !data.ok) {
        showToast(data.error || "Unable to create video consult");
        return;
      }
      if (data.joinUrl && sendSmsMode !== "twilio" && sendSmsMode !== "phone") {
        await navigator.clipboard?.writeText(data.joinUrl).catch(() => undefined);
      }
      logDirectChannelLaunch({
        prospectId: lead.id,
        kind: "note",
        label: `[VIDEO] Consult link: ${data.joinUrl || ""}`,
        destination: data.joinUrl,
      });
      if (sendSmsMode === "phone" && data.smsHref) {
        window.location.href = data.smsHref;
      }
      if (sendSmsMode === "open" && data.repJoinUrl) {
        window.open(data.repJoinUrl, "_blank", "noopener,noreferrer");
      }
      showToast(
        data.demoMode
          ? "Demo video room created and link copied"
          : "Video consult created and link copied"
      );
    } catch {
      showToast("Unable to start video consult");
    } finally {
      setIsCreatingVideo(false);
      setVideoMenuOpen(false);
    }
  };

  const handleBookLeadSlot = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!lead || !bookingStart) return;
    setBookingSaving(true);
    try {
      const sb = getBrowserSupabase();
      const session = sb ? await sb.auth.getSession() : null;
      const token = session?.data.session?.access_token;
      if (!token) {
        showToast("Sign in to book a calendar slot");
        return;
      }
      const response = await fetch("/api/calendar", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workspaceId: activeCell.id,
          prospectId: lead.id,
          guestName: lead.name,
          guestEmail: lead.email,
          guestPhone: lead.phone,
          startsAt: new Date(bookingStart).toISOString(),
          durationMin: 15,
          title: "Video Consultation",
          guestNotes: lead.nextStep || "",
          booked_by: "host",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        showToast(data.error || "Unable to book slot");
        return;
      }
      showToast("Lead booked and video room created");
      setBookSlotOpen(false);
    } finally {
      setBookingSaving(false);
    }
  };

  const handleQuickLogOutcome = (outcome: CallOutcome) => {
    logCallDisposition({
      prospectId: lead.id,
      phone: lead.phone,
      prospectName: lead.name,
      company: lead.company,
      fromNumber:
        quickOutcomeMode === "personal_phone"
          ? "My Personal Phone"
          : "(Local Cell Pool)",
      outcome,
      durationSec: outcome === "No answer" ? 18 : 95,
      callMode: quickOutcomeMode || "personal_phone",
      notes: `Logged from Living Lead Card (${
        quickOutcomeMode === "personal_phone" ? "My Phone" : "Twilio"
      })`,
    });
    setQuickOutcomeMode(null);
  };

  const handleLaunchExternal = (
    kind: TouchpointKind,
    label: string,
    href: string
  ) => {
    if (!href || href === "#") return;
    logDirectChannelLaunch({
      prospectId: lead.id,
      kind,
      label,
      destination: href,
    });
    if (
      href.startsWith("mailto:") ||
      href.startsWith("sms:") ||
      href.startsWith("tel:")
    ) {
      window.location.href = href;
    } else {
      window.open(href, "_blank", "noopener,noreferrer");
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteDraft.trim()) return;
    addProspectNote(lead.id, noteDraft, noteChannel);
    setNoteDraft("");
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        await uploadProspectFile(lead.id, files[i]);
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const lineBadgeClass =
    lead.lineType === "mobile"
      ? "bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#2DD4BF]"
      : lead.lineType === "landline" || lead.lineType === "voip"
        ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
        : lead.lineType === "invalid"
          ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
          : "bg-white/6 border-white/12 text-slate-300";

  const socialChannelsList = [
    {
      key: "sms" as const,
      kind: "sms" as TouchpointKind,
      label: "Native SMS ($0 Phone)",
      value: lead.phone || "",
      href: e164Phone ? `sms:${e164Phone}` : "#",
      accent: "border-[#2DD4BF]/35 text-[#2DD4BF] bg-[#2DD4BF]/10",
    },
    {
      key: "whatsapp" as const,
      kind: "whatsapp" as TouchpointKind,
      label: "WhatsApp Direct",
      value: lead.socials?.whatsapp || (e164Phone ? e164Phone : ""),
      href: buildSocialHref("whatsapp", lead.socials?.whatsapp || "", lead.phone),
      accent: "border-emerald-400/35 text-emerald-300 bg-emerald-500/10",
    },
    {
      key: "instagram" as const,
      kind: "instagram" as TouchpointKind,
      label: "Instagram DM",
      value: lead.socials?.instagram || "",
      href: buildSocialHref("instagram", lead.socials?.instagram || ""),
      accent: "border-pink-400/35 text-pink-300 bg-pink-500/10",
    },
    {
      key: "facebook" as const,
      kind: "facebook" as TouchpointKind,
      label: "Facebook / Messenger",
      value: lead.socials?.facebook || "",
      href: buildSocialHref("facebook", lead.socials?.facebook || ""),
      accent: "border-sky-400/35 text-sky-300 bg-sky-500/10",
    },
    {
      key: "tiktok" as const,
      kind: "tiktok" as TouchpointKind,
      label: "TikTok Profile / DM",
      value: lead.socials?.tiktok || "",
      href: buildSocialHref("tiktok", lead.socials?.tiktok || ""),
      accent: "border-purple-400/35 text-purple-300 bg-purple-500/10",
    },
    {
      key: "linkedin" as const,
      kind: "linkedin" as TouchpointKind,
      label: "LinkedIn",
      value: lead.socials?.linkedin || "",
      href: buildSocialHref("linkedin", lead.socials?.linkedin || ""),
      accent: "border-blue-400/35 text-blue-300 bg-blue-500/10",
    },
    {
      key: "x" as const,
      kind: "x" as TouchpointKind,
      label: "X / Twitter",
      value: lead.socials?.x || "",
      href: buildSocialHref("x", lead.socials?.x || ""),
      accent: "border-slate-400/35 text-slate-200 bg-white/8",
    },
    {
      key: "youtube" as const,
      kind: "youtube" as TouchpointKind,
      label: "YouTube Channel",
      value: lead.socials?.youtube || "",
      href: buildSocialHref("youtube", lead.socials?.youtube || ""),
      accent: "border-rose-400/35 text-rose-300 bg-rose-500/10",
    },
    {
      key: "email" as const,
      kind: "email" as TouchpointKind,
      label: "Direct Email",
      value: lead.email || "",
      href: lead.email ? `mailto:${lead.email}` : "#",
      accent: "border-amber-400/35 text-amber-300 bg-amber-500/10",
    },
    {
      key: "website" as const,
      kind: "website_visit" as TouchpointKind,
      label: "Business Website",
      value: lead.website || "",
      href: lead.website ? cleanWebsiteHref(lead.website) : "#",
      accent: "border-cyan-400/35 text-cyan-300 bg-cyan-500/10",
    },
  ];

  const unifiedFeedCount =
    touchpoints.length + noteHistory.length + callHistory.length + zoeCalls.length;

  return (
    <div className="fixed inset-0 z-70 flex justify-end bg-black/70 backdrop-blur-xs">
      <button
        type="button"
        aria-label="Close Unicorn Lead Card"
        onClick={() => setActiveLeadDrawerId(null)}
        className="flex-1 cursor-default focus:outline-none"
      />

      <aside className="relative w-full max-w-full sm:max-w-xl lg:max-w-2xl bg-[#0A0A0A] border-l border-[#262626] h-full max-h-[100dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="sticky top-0 z-10 px-4 sm:px-6 py-3 sm:py-4 bg-[#0A0A0A] border-b border-[#262626] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                  Unicorn Living Lead Card
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase ${lineBadgeClass}`}
                >
                  {lead.lineType}
                  {lead.carrier ? ` · ${lead.carrier}` : ""}
                </span>
                {lead.rating && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/12 border border-amber-500/30 text-[10px] font-mono font-bold text-amber-300">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {lead.rating}
                    {lead.reviewCount > 0 ? ` (${lead.reviewCount})` : ""}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 text-[10px] font-mono font-bold text-[#2DD4BF]">
                  <Sparkles className="w-2.5 h-2.5" />
                  Fit {lead.leadScore ?? 85}/99
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-white truncate">
                {lead.company && lead.company !== "Imported Lead"
                  ? lead.company
                  : lead.name}
              </h2>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 text-slate-200 font-medium">
                  <Building2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  {lead.name}
                </span>
                {lead.phone && (
                  <>
                    <span className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={handleCallViaMyPhone}
                      title="Click to dial via your device phone ($0 credits)"
                      className="font-mono text-[#2DD4BF] hover:underline cursor-pointer"
                    >
                      {lead.phone}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(lead.phone);
                        showToast("Copied phone number");
                      }}
                      title="Copy phone"
                      className="text-slate-500 hover:text-white cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </>
                )}
                {lead.website && (
                  <>
                    <span className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleLaunchExternal(
                          "website_visit",
                          `Visited Website → ${lead.website}`,
                          cleanWebsiteHref(lead.website)
                        )
                      }
                      className="inline-flex items-center gap-1 font-mono text-sky-300 hover:underline cursor-pointer truncate max-w-48"
                    >
                      <Globe className="w-3 h-3 shrink-0" />
                      <span className="truncate">{lead.website}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  isEditingThisLead ? setEditingLeadId(null) : startEditingLead()
                }
                title="Edit all Lead Card fields"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/12 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>{isEditingThisLead ? "Close Edit" : "Edit"}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveLeadDrawerId(null)}
                className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={lead.status}
              onChange={(e) =>
                updateProspect(lead.id, {
                  status: e.target.value as ProspectStatus,
                })
              }
              className="bg-[#0B0D10] border border-white/12 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-[#2DD4BF]"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleBuildPitchSite()}
              disabled={pitchSiteBuilding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#A78BFA]/35 bg-[#A78BFA]/10 px-3 py-1.5 text-xs font-extrabold text-[#C4B5FD] disabled:opacity-60"
            >
              {pitchSiteBuilding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{pitchSiteBuilding ? "Building..." : "Build Pitch Site"}</span>
            </button>

            <button
              type="button"
              onClick={handleCallViaMyPhone}
              disabled={!lead.phone}
              title="Dial directly from your personal phone/SIM or Mac FaceTime — $0 Twilio credits & zero 10DLC needed"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-40 text-[#0B0D10] text-xs font-extrabold px-3 py-1.5 transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#0B0D10]" />
              <span>Call via My Phone ($0)</span>
            </button>

            {e164Phone && (
              <button
                type="button"
                onClick={() => setShowPhoneQr((v) => !v)}
                title="On a Windows/Desktop PC? Scan QR with your iPhone/Android camera to dial or text from your personal SIM immediately"
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  showPhoneQr
                    ? "bg-[#2DD4BF]/20 border-[#2DD4BF] text-[#2DD4BF]"
                    : "bg-[#0B0D10] border-white/12 text-slate-300 hover:text-white"
                }`}
              >
                <QrCode className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span className="hidden sm:inline">QR Sim</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleCallViaTwilio()}
              disabled={!lead.phone || isDialingTwilio}
              title="Call using your Voicel Twilio Local Cell Pool with automatic recording"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] disabled:opacity-40 border border-[#2DD4BF]/40 text-[#2DD4BF] text-xs font-bold px-3 py-1.5 transition-colors cursor-pointer"
            >
              {isDialingTwilio ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <PhoneCall className="w-3.5 h-3.5" />
              )}
              <span>Call via Twilio</span>
            </button>

            <button
              type="button"
              onClick={() => setBookSlotOpen(true)}
              disabled={!lead.phone}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#11151A] px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] disabled:opacity-40"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              <span>Book Slot</span>
            </button>

            <div ref={videoMenuRef} className="relative z-71">
              <button
                type="button"
                onClick={() => setVideoMenuOpen((open) => !open)}
                disabled={
                  !lead.phone ||
                  isCreatingVideo ||
                  viewerRole === "client_viewer" ||
                  (viewerRole === "agency_team" &&
                    !memberPermissions.allowOutbound)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 disabled:opacity-40 border border-[#2DD4BF]/40 text-[#2DD4BF] text-xs font-bold px-3 py-1.5 cursor-pointer"
              >
                {isCreatingVideo ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Video className="w-3.5 h-3.5" />
                )}
                <span>Video Consult</span>
              </button>
              {videoMenuOpen && (
                <div className="absolute left-0 top-full mt-2 z-72 w-64 min-w-62 max-w-[calc(100vw-2rem)] origin-top-left rounded-xl border border-white/10 bg-[#16181C] p-2 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => void handleCreateVideoConsult("open")}
                    className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:bg-white/8"
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">Open Host Room</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreateVideoConsult("copy")}
                    className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/8"
                  >
                    <Copy className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">Copy Customer Link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreateVideoConsult("twilio")}
                    className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/8"
                  >
                    <Send className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">Send via Twilio SMS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreateVideoConsult("phone")}
                    className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/8"
                  >
                    <Smartphone className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">Text via My Phone ($0)</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (lead.listName) setSelectedListFilter(lead.listName);
                setActiveLeadDrawerId(null);
                router.push("/blitz");
              }}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-extrabold px-3.5 py-1.5 transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>AI Blitz</span>
            </button>
          </div>

          {pitchSite && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#A78BFA]/30 bg-[#A78BFA]/10 p-2.5">
              <span className="truncate rounded-lg bg-[#0B0D10] px-2.5 py-1.5 font-mono text-xs text-[#C4B5FD]">
                voicel.xyz/p/{pitchSite.slug}
              </span>
              <button
                type="button"
                onClick={() => window.open(pitchSite.publicUrl, "_blank", "noopener,noreferrer")}
                className="inline-flex items-center gap-1 text-xs font-bold text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open Preview
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(pitchSite.publicUrl).catch(() => undefined);
                  showToast("Pitch link copied");
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-300"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Pitch Link
              </button>
              <button
                type="button"
                onClick={() => router.push("/sites")}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#2DD4BF]"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit in Sites
              </button>
            </div>
          )}

          {showPhoneQr && e164Phone && (
            <div className="rounded-xl border border-[#2DD4BF]/35 bg-[#0B0D10] p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(
                    `tel:${e164Phone}`
                  )}`}
                  alt={`Scan to call ${lead.phone}`}
                  className="w-16 h-16 rounded-lg bg-white p-1 shrink-0"
                />
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-white">
                    Scan with your phone camera to dial {lead.phone}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Uses your own cell plan ($0 Twilio credits, zero 10DLC needed).
                    Click an outcome below right after you hang up!
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {QUICK_OUTCOMES.map((out) => (
                      <button
                        key={out}
                        type="button"
                        onClick={() => {
                          setQuickOutcomeMode("personal_phone");
                          logCallDisposition({
                            prospectId: lead.id,
                            phone: lead.phone,
                            prospectName: lead.name,
                            company: lead.company,
                            fromNumber: "My Personal Phone",
                            outcome: out,
                            durationSec: 90,
                            callMode: "personal_phone",
                            notes: "Dialed via Mobile QR Handoff",
                          });
                          setShowPhoneQr(false);
                        }}
                        className="px-2 py-0.5 rounded-md bg-white/8 hover:bg-[#2DD4BF]/20 text-[10px] font-semibold text-slate-200 hover:text-[#2DD4BF] cursor-pointer"
                      >
                        Log: {out}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPhoneQr(false)}
                className="text-slate-400 hover:text-white self-start cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {quickOutcomeMode && (
            <div className="rounded-xl border border-[#2DD4BF]/40 bg-[#0E191B] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[11px] font-bold text-[#2DD4BF]">
                Log Call Outcome (
                {quickOutcomeMode === "personal_phone" ? "My Phone" : "Twilio"}
                ):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_OUTCOMES.map((out) => (
                  <button
                    key={out}
                    type="button"
                    onClick={() => handleQuickLogOutcome(out)}
                    className="px-2.5 py-1 rounded-lg bg-[#11151A] hover:bg-[#2DD4BF] border border-white/10 text-[11px] font-bold text-white hover:text-[#0B0D10] transition-colors cursor-pointer"
                  >
                    {out}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setQuickOutcomeMode(null)}
                  className="text-slate-400 hover:text-white px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-0.5">
            {(
              [
                { id: "unicorn", label: "Business & All Channels" },
                {
                  id: "calls",
                  label: `Calls & Audio (${totalRecordingsCount}/${
                    callHistory.length + zoeCalls.length
                  })`,
                },
                {
                  id: "timeline",
                  label: `Notes & Touchpoints (${unifiedFeedCount})`,
                },
                {
                  id: "files",
                  label: `25 MB File Vault (${attachments.length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {isEditingThisLead && (
            <form
              onSubmit={saveLeadEdits}
              className="rounded-2xl border border-[#2DD4BF]/40 bg-[#11151A] p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Edit Unicorn Lead Card Fields
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-3 py-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save All Changes</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-slate-400 block mb-1">
                    Business / Title
                  </label>
                  <input
                    type="text"
                    value={draftCompany}
                    onChange={(e) => setDraftCompany(e.target.value)}
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">
                    Contact / Owner Name
                  </label>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Email</label>
                  <input
                    type="email"
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Website</label>
                  <input
                    type="text"
                    value={draftWebsite}
                    onChange={(e) => setDraftWebsite(e.target.value)}
                    placeholder="https://company.com"
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">
                    Address / Street
                  </label>
                  <input
                    type="text"
                    value={draftAddress}
                    onChange={(e) => setDraftAddress(e.target.value)}
                    placeholder="1620 E Sahara Ave, Las Vegas, NV"
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">
                      Google Rating
                    </label>
                    <input
                      type="text"
                      value={draftRating}
                      onChange={(e) => setDraftRating(e.target.value)}
                      placeholder="4.9"
                      className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Reviews</label>
                    <input
                      type="number"
                      value={draftReviews}
                      onChange={(e) => setDraftReviews(e.target.value)}
                      placeholder="64"
                      className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">
                    Next Step / Callback Reminder
                  </label>
                  <input
                    type="text"
                    value={draftNextStep}
                    onChange={(e) => setDraftNextStep(e.target.value)}
                    placeholder="Thu 2:00 PM walkthrough"
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">
                  Business Opening Hours (one line per schedule block)
                </label>
                <textarea
                  rows={3}
                  value={draftHoursText}
                  onChange={(e) => setDraftHoursText(e.target.value)}
                  placeholder={
                    "Mon–Fri: 8:00 AM – 6:00 PM\nSat: 9:00 AM – 2:00 PM\nSun: Closed"
                  }
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-lg p-2.5 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>

              <div className="pt-2 border-t border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-slate-400 block mb-1">Instagram</label>
                  <input
                    type="text"
                    value={draftIg}
                    onChange={(e) => setDraftIg(e.target.value)}
                    placeholder="@handle or instagram.com/..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Facebook</label>
                  <input
                    type="text"
                    value={draftFb}
                    onChange={(e) => setDraftFb(e.target.value)}
                    placeholder="facebook.com/..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">TikTok</label>
                  <input
                    type="text"
                    value={draftTt}
                    onChange={(e) => setDraftTt(e.target.value)}
                    placeholder="@handle or tiktok.com/@..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={draftWa}
                    onChange={(e) => setDraftWa(e.target.value)}
                    placeholder="+1702..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">LinkedIn</label>
                  <input
                    type="text"
                    value={draftLi}
                    onChange={(e) => setDraftLi(e.target.value)}
                    placeholder="linkedin.com/in/..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">
                    X / Twitter
                  </label>
                  <input
                    type="text"
                    value={draftX}
                    onChange={(e) => setDraftX(e.target.value)}
                    placeholder="@handle or x.com/..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-slate-400 block mb-1">YouTube</label>
                  <input
                    type="text"
                    value={draftYt}
                    onChange={(e) => setDraftYt(e.target.value)}
                    placeholder="youtube.com/@..."
                    className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>
            </form>
          )}

          {activeTab === "unicorn" && (
            <div className="space-y-5">
              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    1-Click Direct Channel Launchpad (Auto-Logs Touch)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Click any active channel to open immediately
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {socialChannelsList.map((ch) => {
                    const active = Boolean(ch.value && ch.href !== "#");
                    return (
                      <button
                        key={ch.key}
                        type="button"
                        disabled={!active}
                        onClick={() =>
                          handleLaunchExternal(
                            ch.kind,
                            `Opened ${ch.label} → ${ch.value}`,
                            ch.href
                          )
                        }
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all ${
                          active
                            ? `${ch.accent} hover:brightness-110 cursor-pointer`
                            : "border-white/6 bg-[#0B0D10]/60 text-slate-500 opacity-55 cursor-not-allowed"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] uppercase tracking-wider opacity-85">
                            {ch.label}
                          </div>
                          <div className="text-xs font-bold text-white truncate mt-0.5">
                            {ch.value || "Not set — click Edit"}
                          </div>
                        </div>
                        {active && (
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                      <Clock className="w-3.5 h-3.5" />
                      Business Opening Hours
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono text-[10px] font-bold">
                      Active Hours
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-200">
                    {(lead.openingHours && lead.openingHours.length > 0
                      ? lead.openingHours
                      : ["Mon–Fri: 8:00 AM – 6:00 PM"]
                    ).map((line, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-lg bg-[#0B0D10] border border-white/6 px-2.5 py-1.5 font-mono text-[11px]"
                      >
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    <MapPin className="w-3.5 h-3.5" />
                    Location, Rating &amp; Next Step
                  </span>

                  <div className="space-y-2">
                    <div className="rounded-lg bg-[#0B0D10] border border-white/6 p-2.5">
                      <div className="text-[10px] font-mono uppercase text-slate-400">
                        Street / Market Address
                      </div>
                      {lead.address ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleLaunchExternal(
                              "website_visit",
                              `Opened Google Maps → ${lead.address}`,
                              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                `${lead.company} ${lead.address}`
                              )}`
                            )
                          }
                          className="text-left text-xs font-semibold text-[#2DD4BF] hover:underline mt-0.5 cursor-pointer flex items-center gap-1"
                        >
                          <span>{lead.address}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </button>
                      ) : (
                        <p className="text-slate-500 mt-0.5">No address set</p>
                      )}
                    </div>

                    <div className="rounded-lg bg-[#0B0D10] border border-white/6 p-2.5 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-mono uppercase text-slate-400">
                          Next Action
                        </div>
                        <div className="text-xs font-bold text-white mt-0.5">
                          {lead.nextStep || "Initial multi-channel touch"}
                        </div>
                      </div>
                      <CalendarClock className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="bg-[#11151A] border border-white/8 rounded-xl p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Dials
                  </div>
                  <div className="text-base font-extrabold text-white mt-0.5 tabular-nums">
                    {lead.dials}
                  </div>
                </div>
                <div className="bg-[#11151A] border border-white/8 rounded-xl p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Recordings
                  </div>
                  <div className="text-base font-extrabold text-[#2DD4BF] mt-0.5 tabular-nums">
                    {totalRecordingsCount}
                  </div>
                </div>
                <div className="bg-[#11151A] border border-white/8 rounded-xl p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Touches
                  </div>
                  <div className="text-base font-extrabold text-white mt-0.5 tabular-nums">
                    {unifiedFeedCount}
                  </div>
                </div>
                <div className="bg-[#11151A] border border-white/8 rounded-xl p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Last Outcome
                  </div>
                  <div className="text-[11px] font-bold text-white mt-1 truncate">
                    {lead.lastCallOutcome}
                  </div>
                </div>
              </div>

              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Master List &amp; Auto-Segmented Blitz Lists
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#2DD4BF]">
                    {lead.listName}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(lead.channelLists && lead.channelLists.length > 0
                    ? lead.channelLists
                    : [lead.listName]
                  ).map((cl) => (
                    <button
                      key={cl}
                      type="button"
                      onClick={() => {
                        setSelectedListFilter(cl);
                        setActiveLeadDrawerId(null);
                        router.push("/blitz");
                      }}
                      title="Jump straight to AI Blitz filtered to this segmented channel list"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B0D10] hover:bg-[#2DD4BF]/15 border border-white/10 hover:border-[#2DD4BF]/40 text-[11px] font-medium text-slate-200 hover:text-[#2DD4BF] cursor-pointer"
                    >
                      <Zap className="w-2.5 h-2.5 text-[#2DD4BF]" />
                      <span>{cl}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
                  <StickyNote className="w-3.5 h-3.5" />
                  Quick Note &amp; Gemini 3.8 Context
                </span>

                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Type discovery notes, gatekeeper name, or personal hook..."
                    className="flex-1 rounded-xl border border-white/10 bg-[#0B0D10] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                  <button
                    type="submit"
                    disabled={!noteDraft.trim()}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 px-3.5 py-2 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </form>

                {lead.notes && (
                  <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-3 text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                    {lead.notes}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "calls" && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                    <Bot className="w-3.5 h-3.5" />
                    Vapi / AI Zoe Voice Calls ({zoeCalls.length})
                  </span>
                </div>

                {zoeCalls.length === 0 ? (
                  <div className="rounded-2xl border border-white/8 bg-[#11151A] p-4 text-xs text-slate-400">
                    No Vapi / AI Zoe speed-to-lead calls matched to{" "}
                    {lead.phone || lead.name} yet.
                  </div>
                ) : (
                  zoeCalls.map((zc) => {
                    const isOpen = expandedZoeId === zc.id;
                    return (
                      <div
                        key={zc.id}
                        className="rounded-2xl border border-[#2DD4BF]/30 bg-[#11151A] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] font-mono text-[10px] font-bold">
                                VAPI · AI ZOE ({zc.responseTimeSec}s ring)
                              </span>
                              <span className="text-xs font-bold text-white">
                                {zc.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {zc.source} · {formatDuration(zc.durationSec)} ·{" "}
                              {zc.receivedAt}
                            </p>
                          </div>
                          {zc.appointmentSlot && (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                              {zc.appointmentSlot}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          {zc.summary}
                        </p>

                        {zc.recordingUrl && (
                          <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-2.5 space-y-1">
                            <div className="font-mono text-[10px] uppercase text-[#2DD4BF] flex items-center gap-1">
                              <Headphones className="w-3 h-3" />
                              Vapi Dual-Channel Audio Recording
                            </div>
                            <audio
                              controls
                              src={zc.recordingUrl}
                              className="w-full h-8"
                            />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedZoeId(isOpen ? null : zc.id)
                          }
                          className="text-[11px] font-semibold text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          {isOpen
                            ? "Hide Voice Transcript"
                            : `View Full Transcript (${zc.transcript.length} turns)`}
                        </button>

                        {isOpen && (
                          <div className="space-y-1.5 pt-1">
                            {zc.transcript.map((turn, i) => (
                              <div
                                key={i}
                                className="rounded-xl bg-[#0B0D10] border border-white/8 p-2.5 text-xs"
                              >
                                <span className="font-mono text-[10px] font-bold uppercase text-[#2DD4BF] block">
                                  {turn.speaker}
                                </span>
                                <span className="text-slate-200">
                                  {turn.text}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="space-y-2.5 pt-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                  <Headphones className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  Power Dialer &amp; Personal Phone Calls ({callHistory.length})
                </span>

                {callHistory.length === 0 ? (
                  <div className="rounded-2xl border border-white/8 bg-[#11151A] p-6 text-center space-y-2">
                    <p className="text-xs text-slate-400">
                      No outbound calls logged for this lead yet.
                    </p>
                    <div className="flex justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCallViaMyPhone}
                        className="px-3 py-1.5 rounded-lg bg-white text-[#0B0D10] text-xs font-bold cursor-pointer"
                      >
                        Call via My Phone ($0)
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCallViaTwilio()}
                        className="px-3 py-1.5 rounded-lg bg-[#2DD4BF] text-[#0B0D10] text-xs font-bold cursor-pointer"
                      >
                        Call via Twilio
                      </button>
                    </div>
                  </div>
                ) : (
                  callHistory.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-white/8 bg-[#11151A] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-white/8 font-mono text-[10px] font-bold uppercase text-[#2DD4BF]">
                            {c.callMode === "personal_phone"
                              ? "MY PHONE"
                              : "TWILIO DIALER"}
                          </span>
                          <span className="text-xs font-bold text-white">
                            {c.outcome}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            · {formatDuration(c.durationSec)}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500">
                          {new Date(c.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-400">
                        From:{" "}
                        <span className="font-mono text-slate-200">
                          {c.fromNumber}
                        </span>{" "}
                        · Rep: {c.rep}
                      </div>

                      {c.notes && (
                        <p className="text-xs text-slate-200 bg-[#0B0D10] border border-white/6 rounded-xl p-2.5">
                          {c.notes}
                        </p>
                      )}

                      {(c.recordingUrl || c.hasRecording) && (
                        <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-2.5 space-y-1.5">
                          <div className="font-mono text-[10px] uppercase text-[#2DD4BF] flex items-center gap-1">
                            <Headphones className="w-3 h-3" />
                            Answer-Only Call Recording
                          </div>
                          {c.recordingUrl ? (
                            <audio
                              controls
                              src={c.recordingUrl}
                              className="w-full h-8"
                            />
                          ) : (
                            <p className="text-[11px] text-slate-400">
                              Recording synced in Twilio Call Log
                            </p>
                          )}
                        </div>
                      )}

                      {c.transcriptText && (
                        <div className="rounded-xl bg-[#0B0D10] border border-white/8 p-2.5 text-xs text-slate-300 leading-relaxed">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#2DD4BF] block mb-1">
                            Call Transcript Snippet
                          </span>
                          {c.transcriptText}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "timeline" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddNote}
                className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
                    Log Note or Manual Channel Touch
                  </span>
                  <select
                    value={noteChannel}
                    onChange={(e) => setNoteChannel(e.target.value)}
                    className="bg-[#0B0D10] border border-white/12 rounded-lg px-2.5 py-1 text-[11px] text-white outline-none focus:border-[#2DD4BF]"
                  >
                    {NOTE_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        Channel: {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Write call notes, DM replies, pricing objections, or follow-up context..."
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!noteDraft.trim()}
                    className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save Touchpoint Note</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                  <Activity className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  Complete Omnichannel Touchpoint History
                </span>

                {touchpoints.length === 0 && noteHistory.length === 0 ? (
                  <div className="rounded-2xl border border-white/8 bg-[#11151A] py-8 text-center text-xs text-slate-500">
                    Every call, SMS, WhatsApp, IG/FB/TikTok DM, email click,
                    file upload, and note appears here automatically.
                  </div>
                ) : (
                  <>
                    {touchpoints.map((tp) => (
                      <div
                        key={tp.id}
                        className="rounded-xl border border-white/8 bg-[#11151A] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-[#2DD4BF] font-bold uppercase">
                            {tp.kind.replace("_", " ")} · {tp.author}
                          </span>
                          <span className="text-slate-500">{tp.createdAt}</span>
                        </div>
                        <p className="text-xs font-bold text-white">
                          {tp.title}
                        </p>
                        {tp.detail && (
                          <p className="text-xs text-slate-300 whitespace-pre-line break-all">
                            {tp.detail}
                          </p>
                        )}
                      </div>
                    ))}

                    {noteHistory.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/8 bg-[#11151A] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="inline-flex items-center gap-1 text-[#2DD4BF] font-bold uppercase">
                            <MessageSquare className="w-3 h-3" />
                            {item.channel} · {item.author}
                          </span>
                          <span className="text-slate-500">
                            {item.createdAt}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                          {item.text}
                        </p>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === "files" && (
            <div className="space-y-4">
              <div className="bg-[#11151A] border border-dashed border-[#2DD4BF]/40 rounded-2xl p-5 text-center space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFilePick}
                  className="hidden"
                />
                <div className="w-10 h-10 rounded-xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/30 flex items-center justify-center mx-auto">
                  {isUploading ? (
                    <Loader2 className="w-5 h-5 text-[#2DD4BF] animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5 text-[#2DD4BF]" />
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-white">
                    {isUploading
                      ? "Encrypting & uploading to Supabase Lead Vault..."
                      : "Attach proposals, roof/solar audits, PDFs, contracts, or screenshots"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Up to 25 MB per file ·{" "}
                    {isCloudSynced
                      ? "Synced to private Supabase Storage (lead-files)"
                      : "Local workspace preview (sign in for 25 MB Cloud Vault)"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 disabled:opacity-50 text-[#0B0D10] font-bold text-xs px-4 py-2 rounded-lg cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? "Uploading..." : "Choose File(s)"}</span>
                </button>
              </div>

              {attachments.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No files attached to {lead.company || lead.name} yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="bg-[#11151A] border border-white/8 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#0B0D10] border border-white/10 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4 text-[#2DD4BF]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {att.name}
                          </p>
                          <p className="text-[10px] font-mono text-slate-400">
                            {att.typeLabel} · {att.sizeLabel} · {att.uploadedAt}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {att.dataUrl && (
                          <a
                            href={att.dataUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={att.name}
                            className="p-1.5 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[#2DD4BF] transition-colors"
                            title="Open or download file"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            removeProspectAttachment(lead.id, att.id)
                          }
                          className="p-1.5 rounded-lg bg-[#0B0D10] hover:bg-rose-500/15 border border-white/10 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                          title="Delete file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-3 bg-[#11151A] border-t border-white/8 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>
              {isCloudSynced
                ? "Living Cell Cloud Sync Active (RLS Isolated)"
                : "Local Workspace Preview"}
            </span>
          </span>
          <span className="font-mono text-[10px] text-slate-500">
            ID: {lead.id.slice(0, 12)}
          </span>
        </div>

        {bookSlotOpen && (
          <div className="fixed inset-0 z-75 grid place-items-center bg-black/75 p-4">
            <form onSubmit={handleBookLeadSlot} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#11151A] p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Book {lead.name}</p>
                  <p className="mt-1 text-[11px] text-slate-400">Creates a confirmation and Voicel video room.</p>
                </div>
                <button type="button" onClick={() => setBookSlotOpen(false)} className="h-8 w-8 rounded-lg text-slate-400 hover:bg-white/5"><X className="mx-auto h-4 w-4" /></button>
              </div>
              <input
                required
                type="datetime-local"
                value={bookingStart}
                onChange={(event) => setBookingStart(event.target.value)}
                className="mt-4 h-11 w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-white"
              />
              <button type="submit" disabled={bookingSaving} className="mt-3 h-11 w-full rounded-xl bg-[#2DD4BF] text-sm font-extrabold text-[#0B0D10]">
                {bookingSaving ? "Booking..." : "Create Booking"}
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}