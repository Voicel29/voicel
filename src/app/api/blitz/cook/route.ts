import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type BlitzChannel =
  | "sms"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "email";
type BlitzStage = "opener" | "followup" | "closer";
type BlitzAngle = "curiosity" | "pain_value" | "social_proof" | "direct_ask";

interface CookNucleusInput {
  businessName?: string;
  niche?: string;
  icpSummary?: string;
  icp?: string;
  coreOffer?: string;
  offerName?: string;
  valueProp?: string;
  painPointSolved?: string;
  painPoint?: string;
  proofPoint?: string;
  bookingLink?: string;
  bookingUrl?: string;
  ctaQuestion?: string;
  brandTone?: string;
  tone?: string;
  repName?: string;
}

interface CookProspectInput {
  id?: string;
  name?: string;
  company?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  notes?: string;
  lastCallOutcome?: string;
  socials?: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    whatsapp?: string;
  };
}

interface ResolvedIdentity {
  shortCompany: string;
  firstName: string;
  hasHumanName: boolean;
  city: string;
}

const CHANNEL_SPECS: Record<
  BlitzChannel,
  { hint: string; maxChars: number; rules: string }
> = {
  sms: {
    hint: "SMS 1-of-1 · <160 chars · 0 links on Opener",
    maxChars: 160,
    rules:
      "Write like a real founder texting from an iPhone. 1-2 short punchy sentences (strictly under 160 characters). ZERO URLs/links on opener, zero corporate buzzwords, zero hashtags, zero emojis.",
  },
  whatsapp: {
    hint: "WhatsApp Direct · Warm & peer-to-peer",
    maxChars: 230,
    rules:
      "Conversational WhatsApp note. 1-2 short lines, local peer warmth, one concrete pain/value hook, and a super easy yes/no question at the end. Zero spammy jargon.",
  },
  instagram: {
    hint: "IG DM · Casual founder voice",
    maxChars: 205,
    rules:
      "Casual Instagram DM typed after checking their page. Under 200 characters, natural founder-to-founder cadence, mention their brand ONCE max, zero links on opener, zero hashtags.",
  },
  facebook: {
    hint: "FB Messenger · Direct operator tone",
    maxChars: 215,
    rules:
      "Friendly Facebook Messenger note to a business owner. Under 210 characters, direct and human, mention their brand ONCE max, end with an easy low-friction question.",
  },
  tiktok: {
    hint: "TikTok DM · Punchy 1-2 line hook",
    maxChars: 175,
    rules:
      "Ultra-punchy TikTok DM. 1-2 quick lines under 170 characters, zero corporate pitch tone, zero links on opener.",
  },
  email: {
    hint: "Direct Email · Lowercase subject + crisp body",
    maxChars: 580,
    rules:
      "Crisp plain-text cold/follow-up email. Lowercase-style 3-6 word subject line (NEVER put your own brand name in parentheses in the subject) and 3 short paragraphs under 85 words total with one clear low-friction CTA.",
  },
};

const BUSINESS_INDICATOR_WORDS = new Set([
  "agency",
  "advertising",
  "advisors",
  "associates",
  "auto",
  "builders",
  "branding",
  "capital",
  "center",
  "clinic",
  "cleaning",
  "co",
  "company",
  "consulting",
  "construction",
  "contractors",
  "contractor",
  "corp",
  "creative",
  "dental",
  "dentist",
  "dentistry",
  "design",
  "digital",
  "electric",
  "enterprises",
  "esthetic",
  "esthetics",
  "firm",
  "group",
  "heating",
  "health",
  "holdings",
  "home",
  "homes",
  "hvac",
  "inc",
  "insurance",
  "investments",
  "kitchen",
  "lab",
  "labs",
  "laser",
  "law",
  "lead",
  "leads",
  "llc",
  "local",
  "management",
  "marketing",
  "media",
  "medical",
  "medspa",
  "mortgage",
  "network",
  "outdoor",
  "partners",
  "pest",
  "plumbing",
  "pool",
  "pools",
  "productions",
  "properties",
  "realty",
  "remodeling",
  "repair",
  "restoration",
  "roof",
  "roofing",
  "salon",
  "seo",
  "service",
  "services",
  "social",
  "solar",
  "solutions",
  "spa",
  "staffing",
  "strategies",
  "studio",
  "studios",
  "systems",
  "team",
  "tech",
  "technologies",
  "the",
  "vision",
  "water",
  "web",
  "wellness",
]);

const ACTION_VERBS = new Set([
  "add",
  "automate",
  "book",
  "build",
  "call",
  "capture",
  "catch",
  "close",
  "connect",
  "convert",
  "create",
  "cut",
  "deliver",
  "deploy",
  "dial",
  "double",
  "drive",
  "eliminate",
  "equip",
  "fill",
  "fix",
  "generate",
  "get",
  "give",
  "grow",
  "handle",
  "have",
  "help",
  "increase",
  "install",
  "launch",
  "lock",
  "make",
  "plug",
  "power",
  "protect",
  "put",
  "qualify",
  "recover",
  "replace",
  "run",
  "save",
  "scale",
  "send",
  "set",
  "spin",
  "stop",
  "triple",
  "turn",
]);

const DEFAULT_BOILERPLATE_CTA =
  "do mornings or afternoons work better for a quick 15-minute walkthrough?";

function titleCaseWord(word: string): string {
  if (!word) return "";
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function cleanRepNames(rawRep?: string): { first: string; full: string } {
  const cleaned = String(rawRep || "Arnold")
    .trim()
    .replace(/\s+/g, " ");
  if (!cleaned) return { first: "Arnold", full: "Arnold" };
  const parts = cleaned.split(" ").map((p) =>
    /^[a-z]+$/i.test(p) ? titleCaseWord(p) : p
  );
  return {
    first: parts[0] || "Arnold",
    full: parts.join(" "),
  };
}

function cleanSenderBrand(rawBrand?: string): string {
  const raw = String(rawBrand || "Voicel").trim();
  if (!raw) return "Voicel";
  const stripped = raw
    .replace(/\bhouse\s+view\b/gi, "")
    .replace(/\bdefault\s+cell\b/gi, "")
    .replace(/\bliving\s+cell\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s\-·|]+$/g, "")
    .trim();
  return stripped || "Voicel";
}

function extractCityFromAddress(address?: string): string {
  const raw = String(address || "").trim();
  if (!raw) return "";
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    // Typical Maps format: "123 Main St, Las Vegas, NV 89101, USA" or "Las Vegas, NV"
    for (let i = 0; i < parts.length; i++) {
      if (/^[A-Z]{2}(\s+\d{5}(-\d{4})?)?$/i.test(parts[i]) && i > 0) {
        const candidate = parts[i - 1].replace(/^\d+\s+/, "").trim();
        if (candidate && candidate.length <= 28 && !/\d/.test(candidate)) {
          return candidate;
        }
      }
    }
    const firstNoDigits = parts.find(
      (p) => !/\d/.test(p) && p.length >= 3 && p.length <= 26 && !/^usa?$/i.test(p)
    );
    if (firstNoDigits) return firstNoDigits;
  }
  return "";
}

function cleanConversationalCompany(rawTitle: string, city: string): string {
  let s = String(rawTitle || "").trim();
  if (!s || s === "(no name)" || s === "Imported Lead") return "your team";

  // 1. Split off SEO taglines after " - ", " | ", " — ", " : "
  const splitTag = s.split(/\s+(?:-|–|—|\||:)\s+/)[0]?.trim();
  if (splitTag && splitTag.length >= 3) {
    s = splitTag;
  }

  // 2. Strip legal entity suffixes
  s = s
    .replace(/,?\s+\b(LLC|L\.L\.C\.|Inc\.?|Corp\.?|Corporation|Co\.?|Ltd\.?|PLLC)\b.*$/i, "")
    .trim();

  // 3. Strip " in <City/State>" location stuffing (e.g., "ThriveFuel Digital Marketing In Las Vegas")
  const withoutInLoc = s.replace(/\s+\bin\s+[A-Z][A-Za-z\s,]{2,25}$/i, "").trim();
  if (withoutInLoc.split(/\s+/).length >= 1 && withoutInLoc.length >= 3) {
    s = withoutInLoc;
  }

  // 4. Strip trailing detected city name if preceded by at least 2 words
  if (city) {
    const escapedCity = city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const cityTailRe = new RegExp(
      `\\s+(?:north\\s+|south\\s+|east\\s+|west\\s+)?${escapedCity}$`,
      "i"
    );
    const strippedCity = s.replace(cityTailRe, "").trim();
    if (strippedCity.split(/\s+/).length >= 2) {
      s = strippedCity;
    }
  }

  // 5. Trim long 4+ word SEO category tails ("Kre8 Media Outdoor Advertising" -> "Kre8 Media",
  // "ThriveFuel Digital Marketing" -> "ThriveFuel", "The AD Leaf Marketing Firm Studio" -> "The AD Leaf")
  const trailingCategoryRe =
    /\s+\b(Digital\s+Marketing|Outdoor\s+Advertising|Marketing\s+Firm(?:\s+Studio)?|Marketing\s+Agency|Advertising\s+Agency|Creative\s+Agency|Social\s+Media|SEO\s+Agency|SEO|Web\s+Design|Lead\s+Generation|Strategies|Solutions|Studio)\b$/i;

  if (s.split(/\s+/).length >= 3) {
    const trimmed = s.replace(trailingCategoryRe, "").trim();
    const trimmedLower = trimmed.toLowerCase();
    if (
      trimmed.length >= 3 &&
      !BUSINESS_INDICATOR_WORDS.has(trimmedLower) &&
      trimmedLower !== "the"
    ) {
      s = trimmed;
    }
  }

  return s.replace(/\s{2,}/g, " ").trim() || "your team";
}

function resolveProspectIdentity(prospect: CookProspectInput): ResolvedIdentity {
  const city = extractCityFromAddress(prospect.address);
  const rawCompany = String(prospect.company || prospect.name || "").trim();
  const rawName = String(prospect.name || "").trim();
  const shortCompany = cleanConversationalCompany(rawCompany, city);

  // 1. Check for embedded founder names like "Social By Taniya", "Brows by Elena", "Realty with Marcus"
  const byMatch = `${rawName} ${rawCompany}`.match(
    /\b(?:by|with)\s+([A-Z][a-z]{2,11})\b/i
  );
  if (byMatch?.[1]) {
    const candidate = titleCaseWord(byMatch[1]);
    if (!BUSINESS_INDICATOR_WORDS.has(candidate.toLowerCase())) {
      return {
        shortCompany,
        firstName: candidate,
        hasHumanName: true,
        city,
      };
    }
  }

  // 2. Determine if `prospect.name` is actually a separate human person vs. a business name
  if (
    !rawName ||
    rawName === "(no name)" ||
    rawName.toLowerCase() === rawCompany.toLowerCase() ||
    rawName.toLowerCase() === shortCompany.toLowerCase()
  ) {
    return { shortCompany, firstName: "", hasHumanName: false, city };
  }

  // Reject if name has digits, slashes, ampersands, or 4+ words, or contains business keywords
  if (/[\d/&@|]/.test(rawName)) {
    return { shortCompany, firstName: "", hasHumanName: false, city };
  }

  const tokens = rawName
    .replace(/[^A-Za-z\s'-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0 || tokens.length > 3) {
    return { shortCompany, firstName: "", hasHumanName: false, city };
  }

  const hasBizKeyword = tokens.some((t) =>
    BUSINESS_INDICATOR_WORDS.has(t.toLowerCase())
  );
  if (hasBizKeyword) {
    return { shortCompany, firstName: "", hasHumanName: false, city };
  }

  const first = tokens[0];
  if (!/^[A-Za-z]{2,14}$/.test(first)) {
    return { shortCompany, firstName: "", hasHumanName: false, city };
  }

  return {
    shortCompany,
    firstName: titleCaseWord(first),
    hasHumanName: true,
    city,
  };
}

function normalizePhraseCasing(raw: string): string {
  const trimmed = String(raw || "")
    .trim()
    .replace(/[.!?]+$/g, "");
  if (!trimmed) return "";

  // Preserve uppercase acronyms (AI, SMS, DM, IG, FB, OS, CRM, B2B) & proper names like Zoe/Voicel
  const firstSpace = trimmed.indexOf(" ");
  const firstWord = firstSpace > 0 ? trimmed.slice(0, firstSpace) : trimmed;
  const rest = firstSpace > 0 ? trimmed.slice(firstSpace) : "";

  const keepFirstUpper =
    /^(AI|SMS|DM|IG|FB|CRM|OS|B2B|ROI|SEO|PPC|HVAC|Q[1-4]|Zoe|Voicel|Sivectra)\b/.test(
      firstWord
    ) || /^[A-Z0-9]{2,}$/.test(firstWord);

  const normalizedFirst = keepFirstUpper
    ? firstWord
    : firstWord.charAt(0).toLowerCase() + firstWord.slice(1);

  return `${normalizedFirst}${rest}`
    .replace(/\bai\b/g, "AI")
    .replace(/\bzoe\b/gi, "Zoe")
    .replace(/\bsms\b/gi, "SMS")
    .replace(/\bdm\b/gi, "DM")
    .replace(/\bdms\b/gi, "DMs");
}

function formatWeOfferClause(rawOffer: string): string {
  const clean = normalizePhraseCasing(rawOffer);
  if (!clean) {
    return "we install sub-15s AI Zoe speed-to-lead + 6-channel AI outreach";
  }
  if (/^we\s+/i.test(clean)) {
    return `we ${clean.replace(/^we\s+/i, "")}`;
  }
  const firstToken = clean.split(/\s+/)[0]?.toLowerCase() || "";
  if (ACTION_VERBS.has(firstToken)) {
    return `we ${clean}`;
  }
  return `we install ${clean}`;
}

function extractCleanHandle(raw: string | undefined, domainPattern: RegExp): string {
  const val = String(raw || "").trim();
  if (!val) return "";
  return val
    .replace(/^@+/, "")
    .replace(domainPattern, "")
    .replace(/^@+/, "")
    .split(/[/?#]/)[0]
    .trim();
}

function buildLaunchUrl(
  prospect: CookProspectInput,
  channel: BlitzChannel,
  body: string,
  subject?: string
): string {
  const digits = String(prospect.phone || "").replace(/\D/g, "");
  const socials = prospect.socials || {};

  if (channel === "sms") {
    return digits ? `sms:${digits}?&body=${encodeURIComponent(body)}` : "#";
  }
  if (channel === "whatsapp") {
    const waDigits =
      String(socials.whatsapp || "").replace(/\D/g, "") || digits;
    return waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(body)}`
      : "#";
  }
  if (channel === "instagram") {
    const handle = extractCleanHandle(
      socials.instagram,
      /^https?:\/\/(www\.)?instagram\.com\//i
    );
    return handle ? `https://ig.me/m/${handle}` : "https://www.instagram.com";
  }
  if (channel === "facebook") {
    const rawFb = String(socials.facebook || "").trim();
    const slug = extractCleanHandle(
      rawFb,
      /^https?:\/\/(www\.)?(facebook\.com|fb\.com|m\.me)\//i
    );
    if (slug && !/^profile\.php$/i.test(slug)) {
      return `https://m.me/${slug}`;
    }
    return rawFb.startsWith("http") ? rawFb : "https://www.facebook.com";
  }
  if (channel === "tiktok") {
    const tt = extractCleanHandle(
      socials.tiktok,
      /^https?:\/\/(www\.)?tiktok\.com\//i
    );
    return tt ? `https://www.tiktok.com/@${tt}` : "https://www.tiktok.com";
  }
  if (channel === "email") {
    const email = String(prospect.email || "").trim();
    return email
      ? `mailto:${email}?subject=${encodeURIComponent(
          subject || "quick question"
        )}&body=${encodeURIComponent(body)}`
      : "#";
  }
  return "#";
}

function deterministicFallbackCook(params: {
  prospect: CookProspectInput;
  nucleus: CookNucleusInput;
  channel: BlitzChannel;
  stage: BlitzStage;
  angle: BlitzAngle;
  variationSeed?: number;
}) {
  const { prospect, nucleus, channel, stage, angle, variationSeed = 0 } = params;
  const id = resolveProspectIdentity(prospect);
  const rep = cleanRepNames(nucleus.repName);
  const brand = cleanSenderBrand(nucleus.businessName);

  const rawOffer =
    nucleus.coreOffer ||
    nucleus.valueProp ||
    nucleus.offerName ||
    "have AI Zoe call every new inbound lead in under 15 seconds";
  const weOffer = formatWeOfferClause(rawOffer);

  const pain =
    normalizePhraseCasing(
      nucleus.painPointSolved ||
        nucleus.painPoint ||
        "losing warm leads to slow callbacks"
    ) || "losing warm leads to slow callbacks";

  const proof = String(
    nucleus.proofPoint || "3.4x more booked appointments"
  )
    .trim()
    .replace(/[.]+$/g, "");

  const booking = String(
    nucleus.bookingLink || nucleus.bookingUrl || "https://voicel.xyz/founding"
  ).trim();

  const rawCta = String(nucleus.ctaQuestion || "").trim();
  const hasCustomCta =
    Boolean(rawCta) &&
    rawCta.toLowerCase() !== DEFAULT_BOILERPLATE_CTA;

  const shortCta = hasCustomCta
    ? rawCta
    : "Want me to trigger a 12-sec live AI test call to your cell?";
  const emailCta = hasCustomCta
    ? rawCta
    : "Open to a quick 10-minute live demo this week?";

  const localTag = id.city ? ` here in ${id.city}` : "";
  const greetWord = ["Hey", "Hi"][variationSeed % 2];
  const personOrTeam = id.hasHumanName
    ? `${greetWord} ${id.firstName}`
    : `${greetWord} ${id.shortCompany} team`;

  let subject: string | undefined;
  let body = "";

  if (channel === "email") {
    subject =
      stage === "opener"
        ? angle === "social_proof"
          ? `idea for ${id.shortCompany}`
          : `quick question for ${id.shortCompany}`
        : stage === "followup"
          ? `re: ${id.shortCompany}`
          : `closing the loop for ${id.shortCompany}`;

    if (stage === "opener") {
      const leadLine = id.hasHumanName
        ? `${rep.first} here with ${brand}${localTag} — came across ${id.shortCompany} and had a quick question.`
        : `${rep.first} here with ${brand}${localTag} — came across your work and had a quick question.`;

      const coreLine =
        angle === "social_proof"
          ? `We recently hit ${proof} by fixing ${pain} — specifically, ${weOffer}.`
          : `Most teams we talk to are tired of ${pain}. To fix that, ${weOffer} (${proof}).`;

      body = `${personOrTeam},\n\n${leadLine}\n\n${coreLine}\n\n${emailCta}\n\n— ${rep.full}`;
    } else if (stage === "followup") {
      body = `${personOrTeam},\n\nQuick bump in case stopping ${pain} is on your radar heading into next month.\n\nHappy to show you how ${weOffer} in a quick 10-minute walkthrough.\n\n${emailCta}\n\n— ${rep.first}`;
    } else {
      body = `${personOrTeam},\n\nLast note from me so I don't crowd your inbox — if ${proof} would move the needle for ${id.shortCompany}, you can check out the details or grab a quick slot anytime here:\n${booking}\n\n— ${rep.first}`;
    }
  } else if (channel === "sms") {
    if (stage === "opener") {
      const intro = id.hasHumanName
        ? `${greetWord} ${id.firstName}, ${rep.first} here${localTag}. Saw ${id.shortCompany}`
        : `${greetWord} ${id.shortCompany} team — ${rep.first} here${localTag}`;

      if (angle === "pain_value") {
        body = `${intro} — still dealing with ${pain}? ${
          weOffer.charAt(0).toUpperCase() + weOffer.slice(1)
        }. ${shortCta}`;
      } else if (angle === "social_proof") {
        body = `${intro} — we're seeing ${proof} when ${weOffer}. ${shortCta}`;
      } else {
        body = `${intro}. Quick q: how are you guys stopping ${pain} right now? ${shortCta}`;
      }
    } else if (stage === "followup") {
      body = `${personOrTeam} — ${rep.first} circling back real quick. Still open to a 2-min peek at how ${weOffer}?`;
    } else {
      body = `${personOrTeam}, last ping from me — if fixing ${pain} is a priority, grab a quick slot or peek here: ${booking}`;
    }
  } else if (channel === "whatsapp") {
    if (stage === "opener") {
      const intro = id.hasHumanName
        ? `${greetWord} ${id.firstName} — ${rep.first} with ${brand}${localTag}. Saw ${id.shortCompany}`
        : `${greetWord} ${id.shortCompany} team — ${rep.first} with ${brand}${localTag}`;
      body = `${intro} and had a quick question: how are you handling ${pain} right now? ${
        weOffer.charAt(0).toUpperCase() + weOffer.slice(1)
      } (${proof}). ${shortCta}`;
    } else if (stage === "followup") {
      body = `${personOrTeam} — bumping this real quick in case ${pain} is still on your radar. ${shortCta}`;
    } else {
      body = `${personOrTeam} — closing the loop from ${brand}! Grab a quick 10-min slot here whenever timing lines up: ${booking}`;
    }
  } else {
    // Instagram, Facebook, TikTok DMs — mentioned company ONCE max, zero broken grammar
    const platformLabel =
      channel === "instagram" ? "IG" : channel === "tiktok" ? "TikTok" : "FB";

    if (stage === "opener") {
      const dmIntro = id.hasHumanName
        ? `${greetWord} ${id.firstName}! Saw ${id.shortCompany} on ${platformLabel}${localTag}`
        : `${greetWord}! Came across ${id.shortCompany} on ${platformLabel}${localTag}`;

      if (angle === "social_proof") {
        body = `${dmIntro} — we're seeing ${proof} when ${weOffer}. ${shortCta}`;
      } else if (angle === "direct_ask") {
        body = `${dmIntro} — ${weOffer} so you stop ${pain}. ${shortCta}`;
      } else {
        body = `${dmIntro} — quick q: how are you guys preventing ${pain} right now? ${shortCta}`;
      }
    } else if (stage === "followup") {
      body = `${personOrTeam} — circling back real quick! Still happy to show how ${weOffer} (${proof}) if you're open to a peek.`;
    } else {
      body = `${personOrTeam} — didn't want to crowd your ${platformLabel} DMs. If stopping ${pain} is on your list, check this out anytime: ${booking}`;
    }
  }

  return {
    subject: channel === "email" ? subject : undefined,
    body,
    platformHint: `${CHANNEL_SPECS[channel].hint} · Smart Cooker`,
    launchUrl: buildLaunchUrl(prospect, channel, body, subject),
    source: "fallback" as const,
  };
}

async function callGeminiJson(prompt: string, apiKey: string): Promise<unknown> {
  const candidateModels = Array.from(
    new Set(
      [
        process.env.GEMINI_MODEL?.trim(),
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-3.8-flash",
        "gemini-3.5-flash-lite",
      ].filter((m): m is string => Boolean(m))
    )
  );

  let lastError: Error | null = null;

  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.8,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(
          `Gemini (${model}) HTTP ${res.status}: ${errText.slice(0, 180)}`
        );
      }

      const payload = await res.json();
      const rawText =
        payload?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      return JSON.parse(rawText);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError || new Error("All Gemini models failed");
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const rawChannel = String(body.channel || "sms").toLowerCase();
  const channel: BlitzChannel = [
    "sms",
    "whatsapp",
    "instagram",
    "facebook",
    "tiktok",
    "email",
  ].includes(rawChannel)
    ? (rawChannel as BlitzChannel)
    : "sms";

  const rawStage = String(body.stage || "opener").toLowerCase();
  const stage: BlitzStage = ["opener", "followup", "closer"].includes(rawStage)
    ? (rawStage as BlitzStage)
    : "opener";

  const rawAngle = String(body.angle || "curiosity").toLowerCase();
  const angle: BlitzAngle = [
    "curiosity",
    "pain_value",
    "social_proof",
    "direct_ask",
  ].includes(rawAngle)
    ? (rawAngle as BlitzAngle)
    : "curiosity";

  const variationSeed = Number(body.variationSeed || 0);
  const nucleus: CookNucleusInput =
    body.nucleus && typeof body.nucleus === "object" ? body.nucleus : {};

  const rep = cleanRepNames(nucleus.repName);
  const senderBrand = cleanSenderBrand(nucleus.businessName);
  const coreOffer =
    nucleus.coreOffer ||
    nucleus.valueProp ||
    nucleus.offerName ||
    "have AI Zoe call inbound leads in under 15 seconds + 6-channel AI outreach";
  const painPoint =
    nucleus.painPointSolved ||
    nucleus.painPoint ||
    "losing warm leads to slow follow-up";
  const proofPoint =
    nucleus.proofPoint || "3.4x more booked appointments without extra reps";
  const icp =
    nucleus.icpSummary || nucleus.icp || "Growth-focused operators";
  const niche = nucleus.niche || "Speed-to-Lead & Outbound Growth";
  const bookingUrl =
    nucleus.bookingLink || nucleus.bookingUrl || "https://voicel.xyz/founding";
  const ctaQuestion =
    nucleus.ctaQuestion &&
    nucleus.ctaQuestion.trim().toLowerCase() !== DEFAULT_BOILERPLATE_CTA
      ? nucleus.ctaQuestion.trim()
      : "Want me to trigger a 12-second live AI test call to your cell?";
  const tone = nucleus.brandTone || nucleus.tone || "Casual Peer";

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const spec = CHANNEL_SPECS[channel];

  // ==========================================================================
  // BRANCH A: BATCH PRE-COOKER (Up to 25 leads in 1 Gemini Flash call)
  // ==========================================================================
  if (Array.isArray(body.prospects)) {
    const batchLeads: CookProspectInput[] = body.prospects.slice(0, 25);
    if (batchLeads.length === 0) {
      return NextResponse.json({ ok: true, items: [] });
    }

    if (!apiKey) {
      const items = batchLeads.map((p) => ({
        prospectId: p.id || "",
        ...deterministicFallbackCook({
          prospect: p,
          nucleus,
          channel,
          stage,
          angle,
          variationSeed,
        }),
      }));
      return NextResponse.json({
        ok: true,
        mode: "fallback",
        platformHint: `${spec.hint} · Smart Cooker`,
        items,
      });
    }

    const preparedLeads = batchLeads.map((p) => {
      const id = resolveProspectIdentity(p);
      return {
        id: p.id,
        shortCompany: id.shortCompany,
        humanFirstName: id.hasHumanName ? id.firstName : null,
        city: id.city || null,
        notes: (p.notes || "").slice(0, 200),
        lastOutcome: p.lastCallOutcome || "",
      };
    });

    const batchPrompt = `You are an elite B2B & local-business founder writing 1-of-1 ${channel.toUpperCase()} outreach that gets real replies and booked demos.

SENDER & OFFER NUCLEUS:
- Sender Name: ${rep.first} (Full: ${rep.full}) at ${senderBrand}
- Vertical / Niche: ${niche}
- Target ICP: ${icp}
- Core Pain Point Solved: ${painPoint}
- Core Offer / Value Hook: ${coreOffer}
- Proof Point: ${proofPoint}
- Preferred Low-Friction CTA Question: ${ctaQuestion}
- Voice & Tone: ${tone}
- Booking Link (ONLY include if stage === "closer"): ${bookingUrl}

STRICT ANTI-ROBOT COPYWRITING RULES:
1. Channel: ${channel.toUpperCase()} -> ${spec.rules}
2. Max length: ${spec.maxChars} characters.
3. Stage: ${stage} | Angle: ${angle}.
4. GREETING RULE: If "humanFirstName" is present (e.g. "Taniya"), greet them by first name ("Hey Taniya"). If "humanFirstName" is null, NEVER greet them by the first word of their company (NEVER write "Hey Social!" or "Hey Kre8!"). Instead greet naturally like "Hey [shortCompany] team —" or "Hey! Saw [shortCompany]...".
5. NO REPETITION: Mention "shortCompany" AT MOST ONCE in SMS/DM (twice max in email). Never repeat long Google Maps SEO titles.
6. GRAMMAR: Write 100% natural, idiomatic English. Never splice raw noun phrases after "we". Keep "AI Zoe" capitalized properly.
7. NO INTERNAL LEAKS: Never write "House View" or put the sender brand in parentheses in email subjects.

LEADS TO COOK (${preparedLeads.length}):
${JSON.stringify(preparedLeads)}

Return strict JSON matching this schema:
{
  "items": [
    {
      "id": "lead id string",
      "subject": "3-6 word lowercase natural subject if channel is email, else empty string",
      "body": "the cooked 1-of-1 message"
    }
  ]
}`;

    try {
      const parsed = (await callGeminiJson(batchPrompt, apiKey)) as {
        items?: Array<{ id?: string; subject?: string; body?: string }>;
      };
      const byId = new Map(
        (parsed?.items || []).map((item) => [String(item.id || ""), item])
      );

      const items = batchLeads.map((p) => {
        const ai = byId.get(String(p.id || ""));
        const id = resolveProspectIdentity(p);
        if (ai?.body?.trim()) {
          const cleanBody = ai.body.trim();
          const cleanSubject =
            channel === "email"
              ? (
                  ai.subject || `quick question for ${id.shortCompany}`
                ).trim()
              : undefined;
          return {
            prospectId: p.id || "",
            subject: cleanSubject,
            body: cleanBody,
            platformHint: `${spec.hint} · Gemini 3.8 Flash`,
            launchUrl: buildLaunchUrl(p, channel, cleanBody, cleanSubject),
            source: "gemini" as const,
          };
        }
        return {
          prospectId: p.id || "",
          ...deterministicFallbackCook({
            prospect: p,
            nucleus,
            channel,
            stage,
            angle,
            variationSeed,
          }),
        };
      });

      return NextResponse.json({
        ok: true,
        mode: "gemini",
        platformHint: `${spec.hint} · Gemini 3.8 Flash`,
        items,
      });
    } catch (err) {
      const items = batchLeads.map((p) => ({
        prospectId: p.id || "",
        ...deterministicFallbackCook({
          prospect: p,
          nucleus,
          channel,
          stage,
          angle,
          variationSeed,
        }),
      }));
      return NextResponse.json({
        ok: true,
        mode: "fallback",
        platformHint: `${spec.hint} · Smart Cooker`,
        warning: err instanceof Error ? err.message : "Gemini fallback used",
        items,
      });
    }
  }

  // ==========================================================================
  // BRANCH B: SINGLE LEAD LIVE 1-OF-1 COOKER
  // ==========================================================================
  const prospect: CookProspectInput =
    body.prospect && typeof body.prospect === "object" ? body.prospect : {};

  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      ...deterministicFallbackCook({
        prospect,
        nucleus,
        channel,
        stage,
        angle,
        variationSeed,
      }),
    });
  }

  const id = resolveProspectIdentity(prospect);

  const singlePrompt = `You are an elite B2B & local-business founder writing a 1-of-1 ${channel.toUpperCase()} message that sounds unmistakably human and books demos.

SENDER & OFFER NUCLEUS:
- Sender: ${rep.first} (${rep.full}) at ${senderBrand}
- Vertical / Niche: ${niche}
- Target ICP: ${icp}
- Pain Point Solved: ${painPoint}
- Core Offer / Value Hook: ${coreOffer}
- Proof Point: ${proofPoint}
- Preferred Low-Friction CTA Question: ${ctaQuestion}
- Voice & Tone: ${tone}
- Booking URL (ONLY include when stage === "closer"): ${bookingUrl}

CLEANED PROSPECT IDENTITY:
- Clean Conversational Company Name: ${id.shortCompany}
- Detected Human First Name: ${id.hasHumanName ? id.firstName : "NONE (company-only scrape — do NOT address them by first word of company!)"}
- City / Market: ${id.city || "Local market"}
- Website: ${prospect.website || "N/A"}
- Pinned Notes / Bio Context: ${(prospect.notes || "None").slice(0, 320)}
- Last Touch Outcome: ${prospect.lastCallOutcome || "First touch"}

STRICT COPYWRITING RULES:
1. Channel: ${channel.toUpperCase()} -> ${spec.rules}
2. Hard Character Ceiling: ${spec.maxChars} chars.
3. Sequence Stage: ${stage} | Persuasion Angle: ${angle} | Variation Seed: ${variationSeed} (use a fresh cadence when > 0).
4. GREETING: ${
    id.hasHumanName
      ? `Greet "${id.firstName}" naturally ("Hey ${id.firstName}").`
      : `There is NO human name on file — greet as "Hey ${id.shortCompany} team —" or "Hey! Came across ${id.shortCompany}..." and NEVER write "Hey ${id.shortCompany.split(" ")[0]}!".`
  }
5. Mention "${id.shortCompany}" AT MOST ONCE in SMS/DMs (twice max in email).
6. Write seamless, natural English — never paste awkward noun phrases after "we", never write "House View", and never include placeholders like [Name].

Return strict JSON:
{
  "subject": "3-6 word lowercase natural subject line if channel is email, otherwise empty string",
  "body": "the ready-to-send 1-of-1 message"
}`;

  try {
    const parsed = (await callGeminiJson(singlePrompt, apiKey)) as {
      subject?: string;
      body?: string;
    };

    const cookedBody = String(parsed?.body || "").trim();
    if (!cookedBody) {
      throw new Error("Empty Gemini message body");
    }

    const cookedSubject =
      channel === "email"
        ? String(
            parsed?.subject || `quick question for ${id.shortCompany}`
          ).trim()
        : undefined;

    return NextResponse.json({
      ok: true,
      subject: cookedSubject,
      body: cookedBody,
      platformHint: `${spec.hint} · Gemini 3.8 Flash`,
      launchUrl: buildLaunchUrl(prospect, channel, cookedBody, cookedSubject),
      source: "gemini",
    });
  } catch (err) {
    return NextResponse.json({
      ok: true,
      warning: err instanceof Error ? err.message : "Gemini fallback used",
      ...deterministicFallbackCook({
        prospect,
        nucleus,
        channel,
        stage,
        angle,
        variationSeed,
      }),
    });
  }
}