"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Phone,
  Zap,
  Globe,
  MapPin,
  Mail,
  MessageSquare,
  AtSign,
  Send,
  Paperclip,
  FileText,
  Trash2,
  Plus,
  CheckCircle2,
  Smartphone,
  PhoneForwarded,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import type { ProspectStatus, BlitzChannel } from "@/lib/types";

const STATUS_OPTIONS: ProspectStatus[] = [
  "New",
  "Contacted",
  "Connected",
  "Call back",
  "Bad number",
  "Do not call",
];

export default function LeadDetailDrawer() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    prospects,
    activeLeadDrawerId,
    setActiveLeadDrawerId,
    updateProspect,
    addProspectNote,
    addProspectAttachment,
    removeProspectAttachment,
    setActiveDialerIndex,
    openDialModal,
  } = useVoicel();

  const lead = prospects.find((p) => p.id === activeLeadDrawerId) || null;

  const [activeTab, setActiveTab] = useState<"overview" | "notes" | "files">(
    "overview"
  );
  const [noteInput, setNoteInput] = useState("");
  const [noteChannel, setNoteChannel] = useState("Note");

  if (!lead) return null;

  const leadIndex = prospects.findIndex((p) => p.id === lead.id);

  const handleRouteToBlitz = (channel: BlitzChannel) => {
    if (leadIndex >= 0) setActiveDialerIndex(leadIndex);
    setActiveLeadDrawerId(null);
    router.push(`/blitz?channel=${channel}&leadId=${lead.id}`);
  };

  const handleRouteToDialer = () => {
    if (leadIndex >= 0) setActiveDialerIndex(leadIndex);
    setActiveLeadDrawerId(null);
    router.push("/dialer");
  };

  const handleAddNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    addProspectNote(lead.id, noteInput, noteChannel);
    setNoteInput("");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const kb = Math.max(1, Math.round(file.size / 1024));
      const sizeLabel =
        kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
      const ext = file.name.split(".").pop()?.toUpperCase() || "FILE";

      if (file.size <= 350 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          addProspectAttachment(lead.id, {
            name: file.name,
            sizeLabel,
            typeLabel: ext,
            dataUrl:
              typeof reader.result === "string" ? reader.result : undefined,
          });
        };
        reader.readAsDataURL(file);
      } else {
        addProspectAttachment(lead.id, {
          name: file.name,
          sizeLabel,
          typeLabel: ext,
        });
      }
    });

    e.target.value = "";
  };

  const socials = lead.socials || {};

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs">
      <div
        className="flex-1"
        onClick={() => setActiveLeadDrawerId(null)}
        aria-hidden="true"
      />

      <aside className="w-full max-w-xl bg-[#0E1217] border-l border-white/10 h-full flex flex-col shadow-2xl overflow-hidden">
        {/* TOP HEADER */}
        <div className="px-6 py-5 border-b border-white/8 bg-[#11151A] flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white truncate">
                {lead.name}
              </h2>
              {lead.lineType === "mobile" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <Smartphone className="w-3 h-3" />
                  Mobile · SMS Ready
                </span>
              )}
              {(lead.lineType === "landline" || lead.lineType === "voip") && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  <PhoneForwarded className="w-3 h-3" />
                  {lead.lineType.toUpperCase()} · Call / Social DM
                </span>
              )}
              {lead.lineType === "invalid" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  <AlertTriangle className="w-3 h-3" />
                  Invalid Number
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 truncate">
              {lead.company} · List:{" "}
              <span className="text-slate-200 font-medium">{lead.listName}</span>
              {lead.carrier ? ` · ${lead.carrier}` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveLeadDrawerId(null)}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1-CLICK ACTION WATERFALL STRIP */}
        <div className="px-6 py-3 bg-[#0B0D10] border-b border-white/7 flex flex-wrap items-center gap-2">
          {lead.phone && (
            <button
              type="button"
              onClick={handleRouteToDialer}
              className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-bold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Power Dial</span>
            </button>
          )}

          {lead.phone && (
            <button
              type="button"
              onClick={() => openDialModal(lead.phone)}
              className="inline-flex items-center gap-1.5 bg-[#1A2027] hover:bg-[#232B35] border border-white/8 text-white font-medium text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              Quick Call
            </button>
          )}

          {(lead.smsEligible || lead.phone) && (
            <button
              type="button"
              onClick={() => handleRouteToBlitz("sms")}
              className="inline-flex items-center gap-1.5 bg-[#1A2027] hover:bg-[#232B35] border border-white/8 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>SMS Blitz</span>
            </button>
          )}

          {socials.instagram && (
            <button
              type="button"
              onClick={() => handleRouteToBlitz("instagram")}
              className="inline-flex items-center gap-1 bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-pink-300 text-xs px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              <AtSign className="w-3.5 h-3.5" />
              <span>IG Blitz</span>
            </button>
          )}

          {socials.whatsapp && (
            <button
              type="button"
              onClick={() => handleRouteToBlitz("whatsapp")}
              className="inline-flex items-center gap-1 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          )}

          {lead.email && (
            <button
              type="button"
              onClick={() => handleRouteToBlitz("email")}
              className="inline-flex items-center gap-1 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email Blitz</span>
            </button>
          )}
        </div>

        {/* DRAWER SUB-TABS */}
        <div className="px-6 pt-3 border-b border-white/7 bg-[#11151A] flex items-center gap-5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`pb-3 border-b-2 font-semibold transition-colors cursor-pointer ${
              activeTab === "overview"
                ? "border-[#2DD4BF] text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Info & Social Channels
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`pb-3 border-b-2 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "notes"
                ? "border-[#2DD4BF] text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <span>Notes & Touch Log</span>
            <span className="px-1.5 py-0.5 rounded bg-white/7 text-[10px] text-slate-300">
              {(lead.noteHistory || []).length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("files")}
            className={`pb-3 border-b-2 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "files"
                ? "border-[#2DD4BF] text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <span>Files & Audits</span>
            <span className="px-1.5 py-0.5 rounded bg-white/7 text-[10px] text-slate-300">
              {(lead.attachments || []).length}
            </span>
          </button>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === "overview" && (
            <>
              {/* Pipeline Status & List Row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    value={lead.status}
                    onChange={(e) =>
                      updateProspect(lead.id, {
                        status: e.target.value as ProspectStatus,
                      })
                    }
                    className="w-full bg-[#11151A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Segment / List Name
                  </label>
                  <input
                    type="text"
                    value={lead.listName}
                    onChange={(e) =>
                      updateProspect(lead.id, { listName: e.target.value })
                    }
                    className="w-full bg-[#11151A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              {/* Core Contact Details */}
              <div className="bg-[#11151A] border border-white/8 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Core Contact Info
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      Contact Name
                    </label>
                    <input
                      type="text"
                      value={lead.name}
                      onChange={(e) =>
                        updateProspect(lead.id, { name: e.target.value })
                      }
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      Company / Business
                    </label>
                    <input
                      type="text"
                      value={lead.company}
                      onChange={(e) =>
                        updateProspect(lead.id, { company: e.target.value })
                      }
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={lead.phone}
                      onChange={(e) =>
                        updateProspect(lead.id, { phone: e.target.value })
                      }
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      Direct Email
                    </label>
                    <input
                      type="email"
                      value={lead.email}
                      onChange={(e) =>
                        updateProspect(lead.id, { email: e.target.value })
                      }
                      placeholder="owner@company.com"
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
                      <Globe className="w-3 h-3" /> Website
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={lead.website}
                        onChange={(e) =>
                          updateProspect(lead.id, { website: e.target.value })
                        }
                        placeholder="company.com"
                        className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                      />
                      {lead.website && (
                        <a
                          href={
                            lead.website.startsWith("http")
                              ? lead.website
                              : `https://${lead.website}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-[#0B0D10] border border-white/8 text-slate-400 hover:text-[#2DD4BF]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
                      <MapPin className="w-3 h-3" /> City / Address
                    </label>
                    <input
                      type="text"
                      value={lead.address}
                      onChange={(e) =>
                        updateProspect(lead.id, { address: e.target.value })
                      }
                      placeholder="Las Vegas, NV"
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>
              </div>

              {/* Social Channels Block (Powers 6-Channel AI Blitz) */}
              <div className="bg-[#11151A] border border-white/8 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#2DD4BF]">
                    6-Channel Social Handles
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    Auto-synced with AI Blitz Studio
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      AtSign Handle
                    </label>
                    <input
                      type="text"
                      value={socials.instagram || ""}
                      onChange={(e) =>
                        updateProspect(lead.id, {
                          socials: { ...socials, instagram: e.target.value },
                        })
                      }
                      placeholder="@brandhandle"
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      Facebook / Messenger URL
                    </label>
                    <input
                      type="text"
                      value={socials.facebook || ""}
                      onChange={(e) =>
                        updateProspect(lead.id, {
                          socials: { ...socials, facebook: e.target.value },
                        })
                      }
                      placeholder="fb.com/businesspage"
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      TikTok Handle
                    </label>
                    <input
                      type="text"
                      value={socials.tiktok || ""}
                      onChange={(e) =>
                        updateProspect(lead.id, {
                          socials: { ...socials, tiktok: e.target.value },
                        })
                      }
                      placeholder="@tiktokcreator"
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      WhatsApp Number
                    </label>
                    <input
                      type="text"
                      value={socials.whatsapp || ""}
                      onChange={(e) =>
                        updateProspect(lead.id, {
                          socials: { ...socials, whatsapp: e.target.value },
                        })
                      }
                      placeholder="+17025550199"
                      className="w-full bg-[#0B0D10] border border-white/8 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Summary Note Box */}
              <div className="bg-[#11151A] border border-white/8 rounded-xl p-4 space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Pinned Context / Rep Summary
                </label>
                <textarea
                  rows={3}
                  value={lead.notes}
                  onChange={(e) =>
                    updateProspect(lead.id, { notes: e.target.value })
                  }
                  placeholder="Key context for AI Message Cooker & Dialer calls..."
                  className="w-full bg-[#0B0D10] border border-white/8 rounded-lg p-3 text-xs text-slate-200 outline-none focus:border-[#2DD4BF] resize-none"
                />
              </div>
            </>
          )}

          {activeTab === "notes" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddNoteSubmit}
                className="bg-[#11151A] border border-white/8 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    Log Note or Channel Reply
                  </span>
                  <select
                    value={noteChannel}
                    onChange={(e) => setNoteChannel(e.target.value)}
                    className="bg-[#0B0D10] border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 outline-none"
                  >
                    <option value="Note">Internal Note</option>
                    <option value="Voice">Voice Call</option>
                    <option value="SMS">SMS Reply</option>
                    <option value="IG DM">AtSign DM</option>
                    <option value="FB DM">Facebook DM</option>
                    <option value="TikTok">TikTok DM</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Email">Email</option>
                  </select>
                </div>

                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Type call notes, objection details, or DM response..."
                  className="w-full bg-[#0B0D10] border border-white/8 rounded-lg p-3 text-xs text-white outline-none focus:border-[#2DD4BF] resize-none"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-bold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Save Note</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {(lead.noteHistory || []).length === 0 ? (
                  <div className="bg-[#11151A] border border-white/6 rounded-xl p-6 text-center text-xs text-slate-400">
                    No timestamped notes or Blitz touches logged on this card
                    yet.
                  </div>
                ) : (
                  (lead.noteHistory || []).map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#11151A] border border-white/8 rounded-xl p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] font-semibold">
                          {item.channel || "Note"}
                        </span>
                        <span className="text-slate-400">
                          {item.author} · {item.createdAt}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "files" && (
            <div className="space-y-4">
              <div className="bg-[#11151A] border border-dashed border-white/15 rounded-xl p-5 text-center space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Paperclip className="w-6 h-6 text-[#2DD4BF] mx-auto" />
                <p className="text-xs font-semibold text-white">
                  Attach Proposals, Ad Audits, Roof Reports, or Screenshots
                </p>
                <p className="text-[11px] text-slate-400">
                  Files stay attached directly to {lead.name}&apos;s Lead Card
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Upload File</span>
                </button>
              </div>

              <div className="space-y-2">
                {(lead.attachments || []).length === 0 ? (
                  <div className="bg-[#11151A] border border-white/6 rounded-xl p-6 text-center text-xs text-slate-400">
                    No files attached to this Lead Card yet.
                  </div>
                ) : (
                  (lead.attachments || []).map((att) => (
                    <div
                      key={att.id}
                      className="bg-[#11151A] border border-white/8 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {att.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {att.typeLabel} · {att.sizeLabel} · {att.uploadedAt}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {att.dataUrl && (
                          <a
                            href={att.dataUrl}
                            download={att.name}
                            className="text-xs font-medium text-[#2DD4BF] hover:underline"
                          >
                            Open
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            removeProspectAttachment(lead.id, att.id)
                          }
                          className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-6 py-3.5 border-t border-white/8 bg-[#11151A] flex items-center justify-between text-xs">
          <span className="text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
            Auto-saved to workspace
          </span>
          <button
            type="button"
            onClick={() => setActiveLeadDrawerId(null)}
            className="bg-white hover:bg-slate-100 text-[#0B0D10] font-semibold px-4 py-1.5 rounded-lg cursor-pointer"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}