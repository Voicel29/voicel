"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Phone,
  Mail,
  Globe,
  MapPin,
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
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { ProspectStatus } from "@/lib/types";

const STATUS_OPTIONS: ProspectStatus[] = [
  "New",
  "Contacted",
  "Connected",
  "Call back",
  "Do not call",
  "Bad number",
];

const NOTE_CHANNELS = [
  "Note",
  "VOICE",
  "SMS",
  "WHATSAPP",
  "INSTAGRAM",
  "FACEBOOK",
  "TIKTOK",
  "EMAIL",
];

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
    uploadProspectFile,
    removeProspectAttachment,
    openDialModal,
    isCloudSynced,
  } = useVoicel();

  const lead = useMemo(() => {
    if (!activeLeadDrawerId) return null;
    return (
      prospects.find((p) => p.id === activeLeadDrawerId) ||
      allProspects.find((p) => p.id === activeLeadDrawerId) ||
      null
    );
  }, [activeLeadDrawerId, prospects, allProspects]);

  const [activeTab, setActiveTab] = useState<"overview" | "notes" | "files">(
    "overview"
  );
  const [noteDraft, setNoteDraft] = useState("");
  const [noteChannel, setNoteChannel] = useState("Note");
  const [isUploading, setIsUploading] = useState(false);

  // Track inline handle edits keyed by lead.id so we never trigger setState-in-useEffect
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [draftEmail, setDraftEmail] = useState("");
  const [draftWebsite, setDraftWebsite] = useState("");
  const [draftAddress, setDraftAddress] = useState("");
  const [draftIg, setDraftIg] = useState("");
  const [draftFb, setDraftFb] = useState("");
  const [draftTt, setDraftTt] = useState("");
  const [draftWa, setDraftWa] = useState("");

  if (!lead) return null;

  const isEditingThisLead = editingLeadId === lead.id;

  const startEditingHandles = () => {
    setEditingLeadId(lead.id);
    setDraftEmail(lead.email || "");
    setDraftWebsite(lead.website || "");
    setDraftAddress(lead.address || "");
    setDraftIg(lead.socials?.instagram || "");
    setDraftFb(lead.socials?.facebook || "");
    setDraftTt(lead.socials?.tiktok || "");
    setDraftWa(lead.socials?.whatsapp || "");
  };

  const saveContactAndSocials = (e: React.FormEvent) => {
    e.preventDefault();
    updateProspect(lead.id, {
      email: draftEmail.trim(),
      website: draftWebsite.trim(),
      address: draftAddress.trim(),
      socials: {
        instagram: draftIg.trim() || undefined,
        facebook: draftFb.trim() || undefined,
        tiktok: draftTt.trim() || undefined,
        whatsapp: draftWa.trim() || undefined,
      },
    });
    setEditingLeadId(null);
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
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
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

  const attachments = lead.attachments || [];
  const noteHistory = lead.noteHistory || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs">
      {/* Click backdrop to close */}
      <button
        type="button"
        aria-label="Close Lead Card"
        onClick={() => setActiveLeadDrawerId(null)}
        className="flex-1 cursor-default focus:outline-none"
      />

      {/* Slide-Over Panel */}
      <aside className="relative w-full max-w-xl bg-[#0B0D10] border-l border-white/10 h-full flex flex-col shadow-2xl overflow-hidden">
        {/* Top Lead Header */}
        <div className="px-6 py-5 bg-[#11151A] border-b border-white/8 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-white truncate">
                  {lead.name}
                </h2>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase ${lineBadgeClass}`}
                >
                  {lead.lineType}
                  {lead.carrier ? ` · ${lead.carrier}` : ""}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 truncate">
                <Building2 className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
                <span className="truncate">{lead.company}</span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-slate-300">
                  {lead.phone || "No phone"}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveLeadDrawerId(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Action Bar: Status + 1-Click Call + 1-Click Blitz Waterfall */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <select
              value={lead.status}
              onChange={(e) =>
                updateProspect(lead.id, {
                  status: e.target.value as ProspectStatus,
                })
              }
              className="bg-[#0B0D10] border border-white/12 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white outline-none focus:border-[#2DD4BF]"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  Status: {st}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              {lead.phone && (
                <button
                  type="button"
                  onClick={() => {
                    const targetPhone = lead.phone;
                    setActiveLeadDrawerId(null);
                    openDialModal(targetPhone);
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#1A2027] hover:bg-[#232B35] border border-white/10 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  <span>Dial Now</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setActiveLeadDrawerId(null);
                  router.push("/blitz");
                }}
                className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] text-xs font-bold px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {lead.lineType === "landline"
                    ? "Waterfall → DM Blitz"
                    : "Open in AI Blitz"}
                </span>
              </button>
            </div>
          </div>

          {/* Sub-Navigation Tabs */}
          <div className="flex items-center gap-1 pt-1">
            {(
              [
                { id: "overview", label: "Contact & Socials" },
                {
                  id: "notes",
                  label: `Touch Notes (${noteHistory.length})`,
                },
                {
                  id: "files",
                  label: `Cloud File Vault (${attachments.length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? "bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/35"
                    : "text-slate-400 hover:text-white hover:bg-white/4"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* =========================================================
              TAB 1: CONTACT & 6-CHANNEL SOCIAL HANDLES
              ========================================================= */}
          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
                    Contact &amp; 6-Channel Handles
                  </span>
                  {!isEditingThisLead && (
                    <button
                      type="button"
                      onClick={startEditingHandles}
                      className="text-xs font-semibold text-[#2DD4BF] hover:underline cursor-pointer"
                    >
                      Edit Handles
                    </button>
                  )}
                </div>

                {isEditingThisLead ? (
                  <form onSubmit={saveContactAndSocials} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="text-slate-400 block mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          value={draftEmail}
                          onChange={(e) => setDraftEmail(e.target.value)}
                          placeholder="owner@company.com"
                          className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">
                          Website
                        </label>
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
                          Instagram Handle
                        </label>
                        <input
                          type="text"
                          value={draftIg}
                          onChange={(e) => setDraftIg(e.target.value)}
                          placeholder="@handle"
                          className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">
                          Facebook Page / Messenger
                        </label>
                        <input
                          type="text"
                          value={draftFb}
                          onChange={(e) => setDraftFb(e.target.value)}
                          placeholder="page.slug"
                          className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">
                          TikTok Handle
                        </label>
                        <input
                          type="text"
                          value={draftTt}
                          onChange={(e) => setDraftTt(e.target.value)}
                          placeholder="@tiktokhandle"
                          className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">
                          WhatsApp Number
                        </label>
                        <input
                          type="text"
                          value={draftWa}
                          onChange={(e) => setDraftWa(e.target.value)}
                          placeholder="+17025550199"
                          className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                        />
                      </div>
                    </div>

                    <div className="text-xs">
                      <label className="text-slate-400 block mb-1">
                        Location / Market Address
                      </label>
                      <input
                        type="text"
                        value={draftAddress}
                        onChange={(e) => setDraftAddress(e.target.value)}
                        placeholder="Las Vegas, NV"
                        className="w-full bg-[#0B0D10] border border-white/12 rounded-lg px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingLeadId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-bold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Handles</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-white/6">
                      <span className="text-slate-400 inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#2DD4BF]" /> Email
                      </span>
                      <span className="text-white font-mono">
                        {lead.email || "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-white/6">
                      <span className="text-slate-400 inline-flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-[#2DD4BF]" /> Website
                      </span>
                      <span className="text-white font-mono truncate max-w-64">
                        {lead.website || "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-white/6">
                      <span className="text-slate-400 inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#2DD4BF]" /> Market
                      </span>
                      <span className="text-white truncate max-w-64">
                        {lead.address || "—"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      {[
                        {
                          label: "Instagram",
                          val: lead.socials?.instagram,
                        },
                        {
                          label: "Facebook",
                          val: lead.socials?.facebook,
                        },
                        {
                          label: "TikTok",
                          val: lead.socials?.tiktok,
                        },
                        {
                          label: "WhatsApp",
                          val: lead.socials?.whatsapp,
                        },
                      ].map((s) => (
                        <div
                          key={s.label}
                          className="bg-[#0B0D10] border border-white/8 rounded-xl px-3 py-2"
                        >
                          <div className="text-[10px] font-mono uppercase text-slate-500">
                            {s.label}
                          </div>
                          <div className="text-xs font-semibold text-white truncate">
                            {s.val || "Not set"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Telemetry Summary */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="bg-[#11151A] border border-white/8 rounded-xl p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Total Dials
                  </div>
                  <div className="text-base font-bold text-white mt-0.5">
                    {lead.dials}
                  </div>
                </div>
                <div className="bg-[#11151A] border border-white/8 rounded-xl p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    List Segment
                  </div>
                  <div className="text-xs font-bold text-[#2DD4BF] mt-1 truncate">
                    {lead.listName}
                  </div>
                </div>
                <div className="bg-[#11151A] border border-white/8 rounded-xl p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Last Outcome
                  </div>
                  <div className="text-xs font-bold text-white mt-1 truncate">
                    {lead.lastCallOutcome}
                  </div>
                </div>
              </div>

              {lead.notes && (
                <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1.5">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
                    Latest Pinned Context (Fed to Gemini 3.8 Cooker)
                  </div>
                  <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                    {lead.notes}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              TAB 2: TIMESTAMPED MULTI-CHANNEL TOUCH NOTES
              ========================================================= */}
          {activeTab === "notes" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddNote}
                className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
                    Log Timestamped Note
                  </span>
                  <select
                    value={noteChannel}
                    onChange={(e) => setNoteChannel(e.target.value)}
                    className="bg-[#0B0D10] border border-white/12 rounded-lg px-2.5 py-1 text-[11px] text-white outline-none focus:border-[#2DD4BF]"
                  >
                    {NOTE_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        Tag: {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Add call discovery notes, roof/ad-spend details, or personal bio hooks (Gemini 3.8 automatically uses this in /blitz!)..."
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF]"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!noteDraft.trim()}
                    className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-bold text-xs px-4 py-2 rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save Note</span>
                  </button>
                </div>
              </form>

              {noteHistory.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  No timestamped notes logged on this Lead Card yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {noteHistory.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#11151A] border border-white/8 rounded-xl p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="inline-flex items-center gap-1 text-[#2DD4BF] font-bold uppercase">
                          <StickyNote className="w-3 h-3" />
                          {item.channel} · {item.author}
                        </span>
                        <span className="text-slate-500">{item.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              TAB 3: SUPABASE CLOUD FILE VAULT (25 MB PER FILE)
              ========================================================= */}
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
                      : "Attach proposals, roof/solar audits, PDFs, or screenshots"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Up to 25 MB per file ·{" "}
                    {isCloudSynced
                      ? "Synced to private Supabase Storage (lead-files)"
                      : "Local sandbox preview (sign in for 25 MB Cloud Vault)"}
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
                  No files attached to {lead.name} yet.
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
                            {att.sizeLabel} · {att.uploadedAt}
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

        {/* Footer Membrane Sync Indicator */}
        <div className="px-6 py-3 bg-[#11151A] border-t border-white/8 flex items-center justify-between text-[11px] text-slate-400">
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
      </aside>
    </div>
  );
}