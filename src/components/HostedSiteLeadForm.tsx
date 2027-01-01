"use client";

import { useState } from "react";
import { Check, Loader2, Phone } from "lucide-react";

export default function HostedSiteLeadForm({
  slug,
  ctaText,
  accent,
  calendarSlug,
}: {
  slug: string;
  ctaText: string;
  accent: string;
  calendarSlug?: string;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceNeeded, setServiceNeeded] = useState("");
  const [notes, setNotes] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      id="estimate-form"
      onSubmit={async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError("");
        try {
          const response = await fetch("/api/sites/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug, name, phone, email, serviceNeeded, notes, website: honeypot }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.ok) throw new Error(data.error || "Unable to submit.");
          setSubmitted(true);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Unable to submit.");
        } finally {
          setSubmitting(false);
        }
      }}
      className="rounded-2xl border border-white/12 bg-white p-5 shadow-2xl sm:p-6"
    >
      {submitted ? (
        <div className="flex min-h-72 flex-col items-center justify-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: `${accent}18`, color: accent }}>
            <Check className="h-7 w-7" />
          </span>
          <h3 className="mt-5 text-2xl font-black text-slate-950">Your request is in!</h3>
          <p className="mt-2 max-w-sm text-sm text-slate-600">We received your details and will follow up shortly.</p>
          {calendarSlug && (
            <a href={`/book/${calendarSlug}`} className="mt-5 inline-flex rounded-xl px-5 py-3 text-sm font-bold text-white" style={{ backgroundColor: accent }}>
              Pick an Exact Time
            </a>
          )}
        </div>
      ) : (
        <>
          <h3 className="text-xl font-black text-slate-950">Instant Estimate / Callback</h3>
          <p className="mt-1 text-sm text-slate-500">Tell us what you need. We will follow up quickly.</p>
          <div className="mt-5 grid gap-3">
            <label className="sr-only" htmlFor="site-name">Name</label>
            <input id="site-name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="h-12 rounded-xl border border-slate-200 px-4 text-slate-950 outline-none focus:border-slate-400" />
            <label className="sr-only" htmlFor="site-phone">Phone</label>
            <input id="site-phone" required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Phone number" className="h-12 rounded-xl border border-slate-200 px-4 text-slate-950 outline-none focus:border-slate-400" />
            <label className="sr-only" htmlFor="site-email">Email</label>
            <input id="site-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email (optional)" className="h-12 rounded-xl border border-slate-200 px-4 text-slate-950 outline-none focus:border-slate-400" />
            <label className="sr-only" htmlFor="site-service">Service needed</label>
            <input id="site-service" value={serviceNeeded} onChange={(event) => setServiceNeeded(event.target.value)} placeholder="What do you need?" className="h-12 rounded-xl border border-slate-200 px-4 text-slate-950 outline-none focus:border-slate-400" />
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="A few helpful details (optional)" rows={3} className="rounded-xl border border-slate-200 px-4 py-3 text-slate-950 outline-none focus:border-slate-400" />
            <input aria-hidden="true" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} className="absolute h-px w-px opacity-0" />
            {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}
            <button disabled={submitting} type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-black text-white disabled:opacity-60" style={{ backgroundColor: accent }}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}
              {submitting ? "Sending..." : ctaText}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
