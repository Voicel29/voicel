import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowRight, Check, Phone } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/supabase";
import { findPublishedLandingPage, type SitePageConfig } from "@/lib/clientSites";
import HostedSiteLeadForm from "@/components/HostedSiteLeadForm";

export const dynamic = "force-dynamic";

async function requestBaseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host")?.split(",")[0]?.trim() || h.get("host");
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host) return `${proto || (host.includes("localhost") ? "http" : "https")}://${host}`;
  return process.env.NEXT_PUBLIC_APP_URL || "https://voicel.xyz";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = await findPublishedLandingPage(slug);
  if (!site) return { title: "Website Not Found" };
  const baseUrl = await requestBaseUrl();
  const title = site.seo_title || `${site.business_name} | ${site.niche}`;
  const description = site.seo_description || `Fast, local ${site.niche} help from ${site.business_name}.`;
  const canonical = `${baseUrl}/p/${site.slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      siteName: site.business_name,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PublicLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const site = await findPublishedLandingPage(slug);
  if (!site) notFound();

  const admin = getSupabaseAdmin();
  if (admin) {
    await admin
      .from("cell_landing_pages")
      .update({ views_count: Number(site.views_count || 0) + 1 })
      .eq("id", site.id);
  }

  const config = (site.page_config || {}) as Partial<SitePageConfig>;
  const isLight = config.bgMode === "light";
  const accent = config.primaryHex || "#14B8A6";
  const phone = config.phone || "";
  const phoneHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "#";
  const businessName = site.business_name;
  const textClass = isLight ? "text-slate-950" : "text-white";
  const mutedClass = isLight ? "text-slate-600" : "text-slate-300";

  const trustStats = Array.isArray(config.trustStats) ? config.trustStats : [];
  const services = Array.isArray(config.services) ? config.services : [];
  const processSteps = Array.isArray(config.processSteps) ? config.processSteps : [];
  const testimonials = Array.isArray(config.testimonials) ? config.testimonials : [];
  const faqs = Array.isArray(config.faqs) ? config.faqs : [];
  const guarantees = Array.isArray(config.guarantees) ? config.guarantees : [];

  return (
    <main className={isLight ? "min-h-screen bg-[#F8FAFC] text-slate-950" : "min-h-screen bg-[#090B10] text-white"}>
      <nav className={`sticky top-0 z-40 border-b backdrop-blur-xl ${isLight ? "border-slate-200 bg-white/95" : "border-white/10 bg-[#090B10]/95"}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white" style={{ backgroundColor: accent }}>
              {businessName.charAt(0).toUpperCase()}
            </span>
            <span className={`max-w-44 truncate text-sm font-black sm:max-w-none ${textClass}`}>{businessName}</span>
          </a>
          <div className="hidden items-center gap-5 text-sm font-semibold md:flex">
            <a href="#services" className={mutedClass}>Services</a>
            <a href="#process" className={mutedClass}>How It Works</a>
            <a href="#reviews" className={mutedClass}>Reviews</a>
            <a href="#faq" className={mutedClass}>FAQ</a>
          </div>
          {phone && (
            <a href={phoneHref} className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-black text-white sm:px-4" style={{ backgroundColor: accent }}>
              <Phone className="h-4 w-4" />
              <span className="hidden sm:inline">Call Now</span>
            </a>
          )}
        </div>
      </nav>

      <section id="top" className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-225 -translate-x-1/2 rounded-full blur-[140px]" style={{ backgroundColor: `${accent}18` }} />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
          <div>
            <div className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-white/5"}`} style={{ color: accent }}>
              {config.badgeText || "★ Trusted local service"}
            </div>
            <h1 className={`mt-6 text-4xl font-black leading-[1.02] tracking-tight sm:text-6xl ${textClass}`}>{config.heroHeadline || `${businessName} helps you get it done`}</h1>
            <p className={`mt-6 max-w-xl text-lg leading-relaxed ${mutedClass}`}>{config.heroSubheadline || `Fast, reliable help from ${businessName}.`}</p>
            {guarantees.length > 0 && (
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">
                {guarantees.map((guarantee) => (
                  <span key={guarantee} className={`inline-flex items-center gap-2 text-sm font-bold ${textClass}`}>
                    <Check className="h-4 w-4" style={{ color: accent }} />
                    {guarantee}
                  </span>
                ))}
              </div>
            )}
          </div>
          <HostedSiteLeadForm slug={slug} ctaText={config.ctaText || "Get Instant Quote"} accent={accent} calendarSlug={site.calendar_slug || undefined} />
        </div>
      </section>

      {trustStats.length > 0 && (
        <section className={`border-y ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-white/[.03]"}`}>
          <div className="mx-auto grid max-w-6xl grid-cols-2 px-4 sm:px-6 md:grid-cols-4">
            {trustStats.map((stat, index) => (
              <div key={`${stat.label}-${index}`} className={`px-4 py-6 text-center ${index > 0 ? "border-l border-inherit" : ""}`}>
                <div className={`text-2xl font-black ${textClass}`} style={{ color: index === 0 ? accent : undefined }}>{stat.value}</div>
                <div className={`mt-1 text-xs font-bold uppercase tracking-wider ${mutedClass}`}>{stat.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {services.length > 0 && (
        <section id="services" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>Our Services</p>
          <h2 className={`mt-3 text-3xl font-black sm:text-4xl ${textClass}`}>Solutions built around your needs</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <article key={service.title} className={`flex min-h-56 flex-col rounded-2xl border p-6 ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-white/[.03]"}`}>
                <p className="text-xs font-black uppercase tracking-wider" style={{ color: accent }}>{service.price}</p>
                <h3 className={`mt-4 text-xl font-black ${textClass}`}>{service.title}</h3>
                <p className={`mt-3 flex-1 text-sm leading-relaxed ${mutedClass}`}>{service.description}</p>
                <a href="#estimate-form" className={`mt-5 inline-flex items-center gap-2 text-sm font-black ${textClass}`}>
                  Request this service <ArrowRight className="h-4 w-4" style={{ color: accent }} />
                </a>
              </article>
            ))}
          </div>
        </section>
      )}

      {processSteps.length > 0 && (
        <section id="process" className={isLight ? "border-y border-slate-200 bg-white" : "border-y border-white/10 bg-white/[.02]"}>
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className={`text-3xl font-black ${textClass}`}>How it works</h2>
            <div className="mt-9 grid gap-6 md:grid-cols-3">
              {processSteps.map((step, index) => (
                <div key={step.title} className="relative">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-black text-white" style={{ backgroundColor: accent }}>{index + 1}</span>
                  <h3 className={`mt-5 text-lg font-black ${textClass}`}>{step.title}</h3>
                  <p className={`mt-2 text-sm leading-relaxed ${mutedClass}`}>{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {testimonials.length > 0 && (
        <section id="reviews" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className={`text-3xl font-black ${textClass}`}>What customers say</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {testimonials.map((review) => (
              <blockquote key={`${review.name}-${review.text}`} className={`rounded-2xl border p-6 ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-white/[.03]"}`}>
                <div className="text-sm tracking-widest" style={{ color: accent }}>★★★★★</div>
                <p className={`mt-4 text-sm leading-relaxed ${mutedClass}`}>&ldquo;{review.text}&rdquo;</p>
                <footer className={`mt-5 text-sm font-black ${textClass}`}>{review.name}</footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {site.calendar_slug && (
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border p-6 sm:flex-row sm:items-center" style={{ borderColor: `${accent}55`, backgroundColor: `${accent}10` }}>
            <div>
              <p className="text-sm font-black" style={{ color: accent }}>Prefer to pick an exact time?</p>
              <h2 className={`mt-1 text-2xl font-black ${textClass}`}>Book a convenient appointment</h2>
            </div>
            <a href={`/book/${site.calendar_slug}`} className="inline-flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-black text-white" style={{ backgroundColor: accent }}>
              Open Booking <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section id="faq" className={isLight ? "border-t border-slate-200 bg-white" : "border-t border-white/10 bg-white/[.02]"}>
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
            <h2 className={`text-center text-3xl font-black ${textClass}`}>Frequently Asked Questions</h2>
            <div className="mt-8 space-y-3">
              {faqs.map((faq) => (
                <details key={faq.question} className={`rounded-xl border px-5 ${isLight ? "border-slate-200 bg-[#F8FAFC]" : "border-white/10 bg-white/[.03]"}`}>
                  <summary className={`cursor-pointer py-4 text-sm font-black ${textClass}`}>{faq.question}</summary>
                  <p className={`pb-5 text-sm leading-relaxed ${mutedClass}`}>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className={`border-t pb-24 md:pb-0 ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-[#090B10]"}`}>
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:px-6 sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-sm ${mutedClass}`}>{config.footerNote || `Proudly serving ${config.city || "our local community"}.`}</p>
          {config.showPoweredBy && <p className={`text-xs ${mutedClass}`}>Powered by Voicel</p>}
        </div>
      </footer>

      {phone && (
        <div className={`fixed bottom-0 left-0 right-0 z-50 grid grid-cols-2 gap-px border-t p-2 md:hidden ${isLight ? "border-slate-200 bg-white" : "border-white/10 bg-[#090B10]"}`}>
          <a href={phoneHref} className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-black ${isLight ? "border-slate-300 text-slate-950" : "border-white/15 text-white"}`}>
            <Phone className="h-4 w-4" /> Call Now
          </a>
          <a href="#estimate-form" className="flex h-12 items-center justify-center rounded-xl text-sm font-black text-white" style={{ backgroundColor: accent }}>
            Get Instant Quote
          </a>
        </div>
      )}
    </main>
  );
}
