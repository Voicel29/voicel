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
  offerName?: string;
  icp?: string;
  painPoint?: string;
  valueProp?: string;
  proofPoint?: string;
  tone?: string;
  bookingUrl?: string;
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

const CHANNEL_SPECS: Record<
  BlitzChannel,
  { hint: string; maxChars: number; rules: string }
> = {
  sms: {
    hint: "SMS 1-of-1 · <160 chars · 0 links on Opener",
    maxChars: 165,
    rules:
      "Write like a real human texting from an iPhone. 1-2 short sentences max (under 160 characters). NO URLs/links on opener stage, NO corporate buzzwords, NO hashtags, NO emojis.",
  },
  whatsapp: {
    hint: "WhatsApp Direct · Warm & conversational",
    maxChars: 240,
    rules:
      "Conversational WhatsApp note. 1-3 short lines, peer-to-peer warmth, clear low-friction question at the end. No spammy marketing jargon.",
  },
  instagram: {
    hint: "IG DM · Casual creator/founder voice",
    maxChars: 210,
    rules:
      "Casual Instagram DM that feels typed after viewing their profile. Keep under 200 characters, conversational lowercase-friendly cadence, zero links on opener, zero hashtags.",
  },
  facebook: {
    hint: "FB Messenger · Local operator peer tone",
    maxChars: 220,
    rules:
      "Friendly Facebook Messenger note to a business owner/page. Under 210 characters, direct and human, end with an easy yes/no question.",
  },
  tiktok: {
    hint: "TikTok DM · Punchy 1-2 line creator hook",
    maxChars: 180,
    rules:
      "Ultra-punchy TikTok DM. 1-2 quick lines referencing their brand/content energy, under 175 characters, zero corporate pitch tone.",
  },
  email: {
    hint: "Direct Email · 4-word subject + crisp 3-line body",
    maxChars: 620,
    rules:
      "Crisp plain-text cold/follow-up email. Include a 3-5 word lowercase-style subject line and a 3-4 short paragraph body (under 90 words total) with one clear call-to-action.",
  },
};

function firstNameOf(raw?: string): string {
  const clean = String(raw || "").trim();
  if (!clean || clean === "(no name)") return "there";
  return clean.split(/\s+/)[0];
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
    return digits ? `sms:${digits}?body=${encodeURIComponent(body)}` : "#";
  }
  if (channel === "whatsapp") {
    const waDigits =
      String(socials.whatsapp || "").replace(/\D/g, "") || digits;
    return waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(body)}`
      : "#";
  }
  if (channel === "instagram") {
    const handle = String(socials.instagram || "")
      .replace(/^@/, "")
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/\/.*$/, "")
      .trim();
    return handle ? `https://ig.me/m/${handle}` : "https://www.instagram.com";
  }
  if (channel === "facebook") {
    const fb = String(socials.facebook || "").trim();
    if (fb.startsWith("http")) return fb;
    const slug = fb.replace(/^@/, "").trim();
    return slug ? `https://m.me/${slug}` : "https://www.facebook.com";
  }
  if (channel === "tiktok") {
    const tt = String(socials.tiktok || "")
      .replace(/^@/, "")
      .trim();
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
  const { prospect, nucleus, channel, stage, angle } = params;
  const first = firstNameOf(prospect.name);
  const company = String(prospect.company || "your team").trim();
  const rep = String(
    nucleus.repName || nucleus.businessName || "Arnold"
  ).trim();
  const pain = String(
    nucleus.painPoint || "slow inbound lead follow-up"
  ).trim();
  const value = String(
    nucleus.valueProp || "sub-15s speed-to-lead + 6-channel outreach"
  ).trim();
  const proof = String(
    nucleus.proofPoint || "3.4x more booked estimates without extra headcount"
  ).trim();
  const booking = String(
    nucleus.bookingUrl || "https://cal.com/voicel/15min"
  ).trim();

  let subject =
    stage === "opener"
      ? `quick question re ${company}`
      : stage === "followup"
        ? `following up for ${company}`
        : `15 mins this week, ${first}?`;

  let body = "";

  if (stage === "opener") {
    if (angle === "curiosity") {
      body = `Hey ${first} — ${rep} here. Saw ${company} and had a quick question: are you guys taking on more volume right now or pretty much at capacity?`;
    } else if (angle === "pain_value") {
      body = `Hey ${first}, ${rep} here. Most operators like ${company} lose warm inquiries to ${pain}. Open to seeing how we plug ${value}?`;
    } else if (angle === "social_proof") {
      body = `Hey ${first} — we just helped a peer shop hit ${proof}. Worth a 60-sec rundown to see if the same setup fits ${company}?`;
    } else {
      body = `Hey ${first}, ${rep} here. Would you be against a quick 10-min walkthrough this week on how we install ${value} for ${company}?`;
    }
  } else if (stage === "followup") {
    body = `Bumping this for you ${first} — didn't want ${company} missing out if ${pain} is still on your radar this month. Want me to send a 60-sec breakdown?`;
  } else {
    body = `Hey ${first}, last ping from me — if ${proof} would move the needle for ${company}, grab an easy 15-min slot here whenever convenient: ${booking}`;
  }

  if (channel === "email") {
    body = `Hi ${first},\n\n${body}\n\nBest,\n${rep}`;
    if (angle === "social_proof") {
      subject = `${company} / ${proof.slice(0, 28)}`;
    }
  }

  return {
    subject: channel === "email" ? subject : undefined,
    body,
    platformHint: `${CHANNEL_SPECS[channel].hint} · Local Fallback`,
    launchUrl: buildLaunchUrl(prospect, channel, body, subject),
    source: "fallback" as const,
  };
}

async function callGeminiJson(prompt: string, apiKey: string): Promise<unknown> {
  const modelsToTry = process.env.GEMINI_MODEL
    ? [process.env.GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.5-flash-lite"]
    : ["gemini-3.8-flash", "gemini-3.5-flash-lite"];

  let lastError: Error | null = null;

  for (const model of modelsToTry) {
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
            temperature: 0.85,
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

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const spec = CHANNEL_SPECS[channel];

  // ==========================================================================
  // BRANCH A: BATCH PRE-COOKER (Up to 25 leads in 1 Gemini 3.8 Flash call)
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
      return NextResponse.json({ ok: true, mode: "fallback", items });
    }

    const batchPrompt = `You are an elite B2B & local-service outbound copywriter cooking 1-of-1 ${channel.toUpperCase()} messages.

ACTIVE CELL OFFER NUCLEUS:
- Sender / Rep: ${nucleus.repName || "Arnold"} (${nucleus.businessName || nucleus.offerName || "Voicel"})
- Offer: ${nucleus.offerName || "Living Cell Revenue OS"}
- Target ICP: ${nucleus.icp || "Local & B2B operators"}
- Core Pain Point: ${nucleus.painPoint || "slow speed-to-lead and missed follow-ups"}
- Value Prop: ${nucleus.valueProp || "sub-15s AI speed-to-lead + 6-channel outreach"}
- Proof Point: ${nucleus.proofPoint || "3.4x more booked appointments"}
- Tone: ${nucleus.tone || "Direct, sharp, peer-to-peer"}
- Booking Link (ONLY include if stage is "closer"): ${nucleus.bookingUrl || "https://cal.com/voicel/15min"}

CHANNEL & SEQUENCE RULES:
- Channel: ${channel.toUpperCase()} (${spec.rules})
- Max length: ${spec.maxChars} characters
- Stage: ${stage} (opener = zero links + low-friction hook; followup = helpful bump + context; closer = direct calendar invite / loop close)
- Angle: ${angle}
- Every lead MUST get distinct phrasing tailored to their name, company, handle, and notes so no two messages look templated.

LEADS TO COOK (${batchLeads.length}):
${JSON.stringify(
  batchLeads.map((p) => ({
    id: p.id,
    name: p.name,
    company: p.company,
    notes: (p.notes || "").slice(0, 220),
    lastOutcome: p.lastCallOutcome || "",
    handle:
      p.socials?.[
        channel as "instagram" | "facebook" | "tiktok" | "whatsapp"
      ] || "",
  }))
)}

Return strict JSON matching this exact schema:
{
  "items": [
    {
      "id": "lead id string",
      "subject": "3-5 word subject if channel is email, else empty string",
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
        if (ai?.body?.trim()) {
          const cleanBody = ai.body.trim();
          const cleanSubject =
            channel === "email"
              ? (
                  ai.subject ||
                  `quick question re ${p.company || "your team"}`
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

      return NextResponse.json({ ok: true, mode: "gemini", items });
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
        warning: err instanceof Error ? err.message : "Gemini fallback used",
        items,
      });
    }
  }

  // ==========================================================================
  // BRANCH B: SINGLE LEAD LIVE 1-OF-1 COOKER (<1.5s via Gemini 3.8 Flash)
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

  const singlePrompt = `You are cooking a 1-of-1 ${channel.toUpperCase()} outbound message for a live sales rep.

ACTIVE CELL OFFER NUCLEUS:
- Sender / Rep: ${nucleus.repName || "Arnold"} (${nucleus.businessName || nucleus.offerName || "Voicel"})
- Offer: ${nucleus.offerName || "Living Cell Revenue OS"}
- Target ICP: ${nucleus.icp || "Growth-focused operators"}
- Pain Point: ${nucleus.painPoint || "slow speed-to-lead and missed follow-ups"}
- Value Prop: ${nucleus.valueProp || "sub-15s AI Zoe speed-to-lead + 6-channel outreach"}
- Proof Point: ${nucleus.proofPoint || "3.4x more booked walkthroughs"}
- Voice / Tone: ${nucleus.tone || "Direct, sharp, peer-to-peer"}
- Booking URL (ONLY include when stage === "closer"): ${nucleus.bookingUrl || "https://cal.com/voicel/15min"}

PROSPECT CONTEXT:
- Name: ${prospect.name || "there"}
- Company: ${prospect.company || "their business"}
- Website: ${prospect.website || "N/A"}
- Address / Market: ${prospect.address || "N/A"}
- Social Handle: ${JSON.stringify(prospect.socials || {})}
- Pinned Notes / Bio Context: ${(prospect.notes || "None").slice(0, 350)}
- Last Touch Outcome: ${prospect.lastCallOutcome || "First touch"}

PARAMETERS:
- Channel: ${channel.toUpperCase()} -> ${spec.rules}
- Hard Character Ceiling: ${spec.maxChars} chars
- Sequence Stage: ${stage}
- Persuasion Angle: ${angle}
- Freshness Variation Seed: ${variationSeed} (if > 0, pick a fresh opening cadence & phrasing angle!)

Return strict JSON:
{
  "subject": "3-5 word natural subject line if channel is email, otherwise empty string",
  "body": "the ready-to-send 1-of-1 message text with no placeholders like [Name]"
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
            parsed?.subject ||
              `quick question re ${prospect.company || "your team"}`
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