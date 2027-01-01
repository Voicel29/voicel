"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Loader2, MessageCircle, Plus, Send, Video, X } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";
import { useVoicel } from "@/context/VoicelContext";

type Tab = "bookings" | "manual" | "settings";

interface Profile {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  host_name: string;
  duration_min: number;
  timezone: string;
  availability_json: Record<string, { enabled: boolean; start: string; end: string }>;
  buffer_min: number;
  auto_create_video_room: boolean;
  booking_link?: string | null;
}

interface Appointment {
  id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  guest_notes: string;
  title: string;
  starts_at: string;
  ends_at: string;
  status: string;
  source: string;
  video_join_url: string | null;
  host_video_join_url: string | null;
}

const DAYS = [
  ["mon", "Monday"],
  ["tue", "Tuesday"],
  ["wed", "Wednesday"],
  ["thu", "Thursday"],
  ["fri", "Friday"],
  ["sat", "Saturday"],
  ["sun", "Sunday"],
] as const;

export default function CalendarHubPage() {
  const { activeCell, activeNucleus } = useVoicel();
  const [tab, setTab] = useState<Tab>("bookings");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [past, setPast] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manual, setManual] = useState({
    guestName: "",
    guestCompany: "",
    guestEmail: "",
    guestPhone: "",
    startsAt: "",
    durationMin: 15,
    title: "Voicel Consultation",
    guestNotes: "",
    addToLeadVault: false,
  });

  const authHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    return token
      ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
      : { "Content-Type": "application/json" };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/calendar?workspace_id=${encodeURIComponent(activeCell.id)}`, { headers, cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (data.profile) setProfile(data.profile);
      setUpcoming(Array.isArray(data.upcoming) ? data.upcoming : []);
      setPast(Array.isArray(data.past) ? data.past : []);
      setError(data.error || "");
    } finally {
      setLoading(false);
    }
  }, [activeCell.id, authHeaders]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const bookingUrl = useMemo(
    () => (typeof window !== "undefined" && profile ? `${window.location.origin}/book/${profile.slug}` : ""),
    [profile]
  );

  const saveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const headers = await authHeaders();
      await fetch("/api/calendar", {
        method: "PATCH",
        headers,
        body: JSON.stringify({ workspaceId: activeCell.id, ...profile }),
      });
    } finally {
      setSaving(false);
    }
  };

  const createManual = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers,
        body: JSON.stringify({ workspaceId: activeCell.id, ...manual, addToLeadVault: manual.addToLeadVault, booked_by: "host" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to book.");
        return;
      }
      setManualOpen(false);
      await load();
      setTab("bookings");
    } finally {
      setSaving(false);
    }
  };

  const updateAppointment = async (id: string, patch: Record<string, unknown>) => {
    const headers = await authHeaders();
    await fetch("/api/calendar", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ workspaceId: activeCell.id, action: "update_appointment", appointmentId: id, ...patch }),
    });
    await load();
  };

  const copyLink = async () => {
    if (!bookingUrl) return;
    await navigator.clipboard?.writeText(bookingUrl).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const formatWhen = (iso: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: profile?.timezone || "America/Chicago",
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));

  if (loading && !profile) {
    return (
      <main className="grid min-h-[70vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#2DD4BF]" />
      </main>
    );
  }

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">Calendar & Appointments</p>
          <h1 className="mt-1 text-2xl font-extrabold">{profile?.title || "Voicel Calendar"}</h1>
        </div>
        <button type="button" onClick={() => setManualOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2DD4BF] px-4 text-xs font-extrabold text-[#0B0D10]">
          <Plus className="h-4 w-4" /> Book Someone Manually
        </button>
      </div>

      <div className="flex gap-1 rounded-xl border border-white/10 bg-[#11151A] p-1">
        {([
          ["bookings", "Upcoming & Past"],
          ["manual", "+ Book Someone Manually"],
          ["settings", "Availability & Link"],
        ] as const).map(([key, label]) => (
          <button key={key} type="button" onClick={() => { setTab(key); if (key === "manual") setManualOpen(true); }} className={`h-9 rounded-lg px-3 text-xs font-semibold ${tab === key ? "bg-[#2DD4BF]/15 text-[#2DD4BF]" : "text-slate-400 hover:text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {error && <p className="rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-xs text-red-300">{error}</p>}

      {(tab === "bookings" || tab === "manual") && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-[#11151A] p-4">
            <h2 className="text-sm font-bold">Upcoming</h2>
            <div className="mt-3 space-y-2">
              {upcoming.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No upcoming appointments.</p>}
              {upcoming.map((appointment) => (
                <div key={appointment.id} className="rounded-xl border border-white/8 bg-[#0B0D10] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{appointment.guest_name}</p>
                      <p className="mt-1 text-xs text-[#2DD4BF]">{formatWhen(appointment.starts_at)}</p>
                      {appointment.guest_notes && <p className="mt-1 line-clamp-2 text-xs text-slate-400">{appointment.guest_notes}</p>}
                    </div>
                    <span className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-slate-400">{appointment.source}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {appointment.host_video_join_url && (
                      <a href={appointment.host_video_join_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#0E71EB]/40 px-2.5 text-[11px] font-semibold text-sky-300"><Video className="h-3.5 w-3.5" /> Join Host Room</a>
                    )}
                    {appointment.guest_phone && (
                      <>
                        <a href={`sms:${appointment.guest_phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(`Reminder: ${appointment.title} at ${formatWhen(appointment.starts_at)}. ${appointment.video_join_url || ""}`)}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[11px] font-semibold"><Send className="h-3.5 w-3.5" /> Text Reminder</a>
                        <a href={`https://wa.me/${appointment.guest_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Reminder: ${appointment.title} at ${formatWhen(appointment.starts_at)}. ${appointment.video_join_url || ""}`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[11px] font-semibold"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>
                      </>
                    )}
                    <button type="button" onClick={() => void updateAppointment(appointment.id, { status: "cancelled" })} className="h-8 rounded-lg border border-red-400/20 px-2.5 text-[11px] font-semibold text-red-300">Cancel</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-2xl border border-white/10 bg-[#11151A] p-4">
            <h2 className="text-sm font-bold">Past</h2>
            <div className="mt-3 space-y-2">
              {past.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No past appointments.</p>}
              {past.map((appointment) => (
                <div key={appointment.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#0B0D10] px-3 py-3">
                  <div>
                    <p className="text-sm font-bold">{appointment.guest_name}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatWhen(appointment.starts_at)}</p>
                  </div>
                  <button type="button" onClick={() => void updateAppointment(appointment.id, { status: "completed" })} className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-[11px] font-semibold"><Check className="h-3.5 w-3.5" /> Complete</button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "settings" && profile && (
        <section className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <div className="rounded-2xl border border-white/10 bg-[#11151A] p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-slate-400"><span>Booking title</span><input value={profile.title} onChange={(event) => setProfile({ ...profile, title: event.target.value })} className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-white" /></label>
              <label className="space-y-1 text-xs text-slate-400"><span>Public slug</span><input value={profile.slug} onChange={(event) => setProfile({ ...profile, slug: event.target.value })} className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-white" /></label>
              <label className="space-y-1 text-xs text-slate-400"><span>Duration</span><select value={profile.duration_min} onChange={(event) => setProfile({ ...profile, duration_min: Number(event.target.value) })} className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-white"><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>60 minutes</option></select></label>
              <label className="space-y-1 text-xs text-slate-400"><span>Buffer minutes</span><input type="number" value={profile.buffer_min} onChange={(event) => setProfile({ ...profile, buffer_min: Number(event.target.value) })} className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-white" /></label>
            </div>
            <div className="space-y-2">
              {DAYS.map(([key, label]) => {
                const day = profile.availability_json?.[key] || { enabled: false, start: "09:00", end: "18:00" };
                return (
                  <div key={key} className="grid grid-cols-[90px_1fr_1fr] items-center gap-2">
                    <button type="button" onClick={() => setProfile({ ...profile, availability_json: { ...profile.availability_json, [key]: { ...day, enabled: !day.enabled } } })} className={`h-8 rounded-lg border text-xs font-semibold ${day.enabled ? "border-[#2DD4BF]/40 text-[#2DD4BF]" : "border-white/10 text-slate-500"}`}>{label}</button>
                    <input type="time" value={day.start} onChange={(event) => setProfile({ ...profile, availability_json: { ...profile.availability_json, [key]: { ...day, start: event.target.value } } })} className="h-8 rounded-lg border border-white/10 bg-[#0B0D10] px-2 text-xs" />
                    <input type="time" value={day.end} onChange={(event) => setProfile({ ...profile, availability_json: { ...profile.availability_json, [key]: { ...day, end: event.target.value } } })} className="h-8 rounded-lg border border-white/10 bg-[#0B0D10] px-2 text-xs" />
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={() => void saveProfile()} disabled={saving} className="h-10 rounded-xl bg-[#2DD4BF] px-4 text-xs font-extrabold text-[#0B0D10]">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Availability"}
            </button>
          </div>
          <aside className="rounded-2xl border border-white/10 bg-[#11151A] p-4">
            <p className="text-xs font-bold">Public booking link</p>
            <div className="mt-3 flex gap-2">
              <input readOnly value={bookingUrl} className="h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0B0D10] px-2 text-[10px] text-slate-300" />
              <button type="button" onClick={() => void copyLink()} className="h-9 w-9 rounded-lg border border-white/10 flex items-center justify-center"><Copy className="h-4 w-4" /></button>
            </div>
            {copied && <p className="mt-2 text-[10px] text-[#2DD4BF]">Copied</p>}
            <button type="button" onClick={() => setProfile({ ...profile, booking_link: bookingUrl })} className="mt-4 h-9 w-full rounded-lg border border-white/10 text-xs font-semibold">Sync Offer Nucleus Booking Link</button>
            {activeNucleus.bookingLink && <p className="mt-2 truncate text-[10px] text-slate-500">Current: {activeNucleus.bookingLink}</p>}
          </aside>
        </section>
      )}

      {manualOpen && (
        <div className="fixed inset-0 z-70 grid place-items-center bg-black/75 p-4">
          <form onSubmit={createManual} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#11151A] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Book Someone Manually</h2>
              <button type="button" onClick={() => setManualOpen(false)} className="h-8 w-8 rounded-lg text-slate-400 hover:bg-white/5"><X className="mx-auto h-4 w-4" /></button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input required value={manual.guestName} onChange={(event) => setManual({ ...manual, guestName: event.target.value })} placeholder="Guest name" className="h-10 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm" />
              <input value={manual.guestCompany} onChange={(event) => setManual({ ...manual, guestCompany: event.target.value })} placeholder="Company (optional)" className="h-10 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm" />
              <input value={manual.guestEmail} onChange={(event) => setManual({ ...manual, guestEmail: event.target.value })} placeholder="Email" className="h-10 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm" />
              <input value={manual.guestPhone} onChange={(event) => setManual({ ...manual, guestPhone: event.target.value })} placeholder="Phone" className="h-10 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm" />
              <select value={manual.durationMin} onChange={(event) => setManual({ ...manual, durationMin: Number(event.target.value) })} className="h-10 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm"><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>60 minutes</option></select>
              <input required type="datetime-local" value={manual.startsAt} onChange={(event) => setManual({ ...manual, startsAt: event.target.value })} className="h-10 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm sm:col-span-2" />
              <input value={manual.title} onChange={(event) => setManual({ ...manual, title: event.target.value })} placeholder="Meeting title" className="h-10 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm sm:col-span-2" />
              <textarea value={manual.guestNotes} onChange={(event) => setManual({ ...manual, guestNotes: event.target.value })} placeholder="Notes" rows={3} className="rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2 text-sm sm:col-span-2" />
              <label className="flex items-center gap-2 text-xs text-slate-300 sm:col-span-2">
                <input type="checkbox" checked={manual.addToLeadVault} onChange={(event) => setManual({ ...manual, addToLeadVault: event.target.checked })} className="accent-[#2DD4BF]" />
                Also add to Lead Vault CRM
              </label>
            </div>
            {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
            <button type="submit" disabled={saving} className="mt-4 h-11 w-full rounded-xl bg-[#2DD4BF] text-sm font-extrabold text-[#0B0D10]">
              {saving ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : "Create Booking"}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
