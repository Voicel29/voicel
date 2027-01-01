"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock3,
  Loader2,
  LockKeyhole,
  MessageCircle,
  Send,
  Video,
} from "lucide-react";

interface PublicProfile {
  slug: string;
  title: string;
  subtitle: string;
  host_name: string;
  duration_min: number;
  timezone: string;
  is_founder_demo: boolean;
}

interface BookingResult {
  appointment: {
    starts_at: string;
    ends_at: string;
  };
  videoJoinUrl: string;
  telegramReminderDeepLink: string;
}

export default function CalendarBookingPublic({
  slug,
  demo = false,
}: {
  slug: string;
  demo?: boolean;
}) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [month, setMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [timezone, setTimezone] = useState("America/Chicago");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestNotes, setGuestNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<BookingResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoadingProfile(true);
      const res = await fetch(`/api/calendar/public?slug=${encodeURIComponent(slug)}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!cancelled) {
        if (data.profile) {
          setProfile(data.profile);
          setTimezone(data.profile.timezone || "America/Chicago");
        }
        setLoadingProfile(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!selectedDate) return;
    let cancelled = false;
    const loadSlots = async () => {
      setSlots([]);
      setSelectedSlot("");
      const res = await fetch(
        `/api/calendar/public?slug=${encodeURIComponent(slug)}&date=${encodeURIComponent(selectedDate)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (!cancelled) setSlots(Array.isArray(data.slots) ? data.slots : []);
    };
    void loadSlots();
    return () => {
      cancelled = true;
    };
  }, [selectedDate, slug]);

  const days = useMemo(() => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const first = new Date(year, monthIndex, 1);
    const start = new Date(year, monthIndex, 1 - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);

  const formatDateKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const formatSlot = (iso: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));

  const book = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSlot) {
      setError("Choose an available time.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/calendar/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          guestName,
          guestEmail,
          guestPhone,
          guestNotes,
          startsAt: selectedSlot,
          durationMin: profile?.duration_min,
          title: profile?.title,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to book this time.");
        return;
      }
      setConfirmed(data as BookingResult);
    } finally {
      setSubmitting(false);
    }
  };

  const downloadIcs = () => {
    if (!confirmed) return;
    const start = new Date(confirmed.appointment.starts_at);
    const end = new Date(confirmed.appointment.ends_at);
    const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Voicel//Calendar//EN",
      "BEGIN:VEVENT",
      `UID:${confirmed.appointment.starts_at}@voicel.xyz`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${profile?.title || "Voicel Consultation"}`,
      `DESCRIPTION:${confirmed.videoJoinUrl}`,
      `LOCATION:${confirmed.videoJoinUrl}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "voicel-consultation.ics";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loadingProfile) {
    return (
      <div className="min-h-[520px] grid place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#2DD4BF]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#11151A] p-8 text-center">
        <h1 className="text-xl font-bold">Booking page unavailable</h1>
        <p className="mt-2 text-sm text-slate-400">This calendar profile could not be found.</p>
      </div>
    );
  }

  if (confirmed) {
    const when = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "long",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(confirmed.appointment.starts_at));
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#2DD4BF]/35 bg-[#11151A] p-6 sm:p-8 shadow-2xl">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#2DD4BF] text-[#0B0D10]">
          <Check className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-center text-2xl font-extrabold">You&apos;re booked.</h1>
        <p className="mt-2 text-center text-sm text-slate-300">{profile.title}</p>
        <p className="mt-1 text-center font-mono text-xs text-[#2DD4BF]">{when}</p>
        {confirmed.videoJoinUrl && (
          <a href={confirmed.videoJoinUrl} target="_blank" rel="noopener noreferrer" className="mt-5 flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0E71EB] text-sm font-semibold text-white hover:bg-[#0B5FCC]">
            <Video className="h-4 w-4" /> Open Video Room
          </a>
        )}
        <a href={confirmed.telegramReminderDeepLink} target="_blank" rel="noopener noreferrer" className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 text-sm font-semibold hover:bg-white/10">
          <Send className="h-4 w-4 text-[#2DD4BF]" /> Get 24h / 1h / 30m Reminders on Telegram
        </a>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" onClick={downloadIcs} className="h-11 rounded-xl border border-white/10 text-xs font-semibold hover:bg-white/5">
            Download .ICS
          </button>
          <a href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(profile.title)}&dates=${new Date(confirmed.appointment.starts_at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}/${new Date(confirmed.appointment.ends_at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}&details=${encodeURIComponent(confirmed.videoJoinUrl)}`} target="_blank" rel="noopener noreferrer" className="grid h-11 place-items-center rounded-xl border border-white/10 text-xs font-semibold hover:bg-white/5">
            Add to Google Calendar
          </a>
        </div>
        {guestPhone && (
          <a href={`sms:?&body=${encodeURIComponent(`I'm confirmed for ${profile.title} on ${when}. Video: ${confirmed.videoJoinUrl}`)}`} className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white">
            <MessageCircle className="h-4 w-4" /> SMS confirmation handoff
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-[#11151A] shadow-2xl lg:grid-cols-[300px_1fr]">
      <aside className="border-b border-white/10 p-6 lg:border-b-0 lg:border-r lg:p-8">
        <div className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-[#2DD4BF]/15 text-sm font-bold text-[#2DD4BF]">A</div>
          <div>
            <p className="text-xs font-bold text-[#2DD4BF]">{profile.host_name}</p>
            <p className="text-[10px] text-slate-400">Voicel</p>
          </div>
        </div>
        <h1 className="mt-6 text-2xl font-extrabold leading-tight">{profile.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">{profile.subtitle}</p>
        <div className="mt-5 space-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-[#2DD4BF]" /> {profile.duration_min} minutes</div>
          <div className="flex items-center gap-2"><Video className="h-4 w-4 text-[#2DD4BF]" /> Instant browser video</div>
          {demo && <div className="flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-[#2DD4BF]" /> Live Voicel demo</div>}
        </div>
      </aside>

      <div className="p-5 sm:p-7">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
          <div>
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="h-8 w-8 rounded-lg border border-white/10 text-slate-300 hover:bg-white/5">‹</button>
              <p className="font-mono text-sm font-bold">{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
              <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="h-8 w-8 rounded-lg border border-white/10 text-slate-300 hover:bg-white/5">›</button>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1 text-center">
              {["SUN","MON","TUE","WED","THU","FRI","SAT"].map((day) => (
                <div key={day} className="py-1 font-mono text-[9px] text-slate-500">{day}</div>
              ))}
              {days.map((date) => {
                const key = formatDateKey(date);
                const isSelected = key === selectedDate;
                const isCurrentMonth = date.getMonth() === month.getMonth();
                const isPast = date < new Date(new Date().toDateString());
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isPast}
                    onClick={() => setSelectedDate(key)}
                    className={`aspect-square rounded-lg text-xs font-semibold disabled:opacity-25 ${isSelected ? "bg-[#2DD4BF] text-[#0B0D10]" : isCurrentMonth ? "text-white hover:bg-white/8" : "text-slate-600"}`}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Timezone</label>
            <select value={timezone} onChange={(event) => setTimezone(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-2 text-xs text-white outline-none">
              <option value="America/Chicago">Central Time</option>
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Denver">Mountain Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
              <option value="UTC">UTC</option>
            </select>
            {selectedDate && (
              <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                {slots.length === 0 ? (
                  <p className="text-xs text-slate-500">No available times.</p>
                ) : slots.map((slot) => (
                  <button key={slot} type="button" onClick={() => setSelectedSlot(slot)} className={`h-10 w-full rounded-lg border text-xs font-semibold ${selectedSlot === slot ? "border-[#2DD4BF] bg-[#2DD4BF] text-[#0B0D10]" : "border-[#2DD4BF]/40 text-[#2DD4BF] hover:bg-[#2DD4BF]/10"}`}>
                    {formatSlot(slot)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {selectedSlot && (
          <form onSubmit={book} className="mt-6 border-t border-white/10 pt-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <input required value={guestName} onChange={(event) => setGuestName(event.target.value)} placeholder="Full name" className="h-11 rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm outline-none focus:border-[#2DD4BF]" />
              <input type="email" value={guestEmail} onChange={(event) => setGuestEmail(event.target.value)} placeholder="Email" className="h-11 rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm outline-none focus:border-[#2DD4BF]" />
              <input type="tel" value={guestPhone} onChange={(event) => setGuestPhone(event.target.value)} placeholder="Mobile phone" className="h-11 rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm outline-none focus:border-[#2DD4BF]" />
              <input value={guestNotes} onChange={(event) => setGuestNotes(event.target.value)} placeholder="What would you like to cover?" className="h-11 rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm outline-none focus:border-[#2DD4BF]" />
            </div>
            {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
            <button type="submit" disabled={submitting} className="mt-4 h-12 w-full rounded-xl bg-[#2DD4BF] text-sm font-extrabold text-[#0B0D10] hover:bg-[#22c1ad] disabled:opacity-60">
              {submitting ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : "Confirm Booking"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
