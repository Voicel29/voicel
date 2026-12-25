import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type BrandTone = "Casual Peer" | "Direct Executive" | "High-Energy Closer";

type TicketCategory =
  | "Setup & Onboarding"
  | "Dialer & Numbers"
  | "AI Zoe / Blitz"
  | "Scraping & Leads"
  | "Billing & Founding 25"
  | "Custom Build (Sivectra)";

type TicketPriority = "Normal" | "High" | "Urgent";

interface ClientCellSummaryInput {
  id: string;
  name: string;
  niche: string;
  type: "house" | "client";
}

interface ChloeRequestContext {
  activeCellId?: string;
  activeCellName?: string;
  activeCellType?: "house" | "client";
  activeNiche?: string;
  clientCells?: ClientCellSummaryInput[];
  availableLists?: string[];
  prospectsCount?: number;
  unverifiedCount?: number;
  duplicateCount?: number;
  activeScrapeCity?: string;
  clientNowIso?: string;
}

export interface ChloeNucleusStep {
  businessName: string;
  niche: string;
  icpSummary: string;
  coreOffer: string;
  painPointSolved: string;
  proofPoint: string;
  bookingLink: string;
  ctaQuestion: string;
  brandTone: BrandTone;
}

export interface ChloePlanResponse {
  ok: boolean;
  source: "gemini" | "smart_parser";
  reply: string;
  missionTitle: string;
  autoExecute: boolean;
  targetCell: {
    mode: "active" | "existing" | "create_new";
    cellId?: string;
    cellName: string;
    newCellNiche?: string;
    newCellRetainerUsd?: number;
  };
  steps: {
    updateNucleus: ChloeNucleusStep | null;
    scrapePlan: {
      city: string;
      queries: string[];
      maxLeadsPerQuery: number;
      pushViaExtension: boolean;
    } | null;
    runDedupe: boolean;
    verifySms: {
      enabled: boolean;
      maxCount: number;
      listName?: string;
    } | null;
    openTicket: {
      subject: string;
      category: TicketCategory;
      priority: TicketPriority;
      description: string;
    } | null;
    navigateTo: string | null;
  };
  schedule: {
    deployMode: "now" | "scheduled";
    scheduledForIso: string;
    repeatDaily: boolean;
    humanWhen: string;
  };
}

const KNOWN_CITIES = [
  "Las Vegas, NV",
  "Henderson, NV",
  "Houston, TX",
  "Dallas, TX",
  "Plano, TX",
  "Fort Worth, TX",
  "San Antonio, TX",
  "Austin, TX",
  "Miami, FL",
  "Fort Lauderdale, FL",
  "Boca Raton, FL",
  "Tampa, FL",
  "Orlando, FL",
  "Jacksonville, FL",
  "Los Angeles, CA",
  "San Diego, CA",
  "Irvine, CA",
  "Orange County, CA",
  "San Francisco, CA",
  "Phoenix, AZ",
  "Scottsdale, AZ",
  "Mesa, AZ",
  "Nashville, TN",
  "Columbus, OH",
  "Cincinnati, OH",
  "Cleveland, OH",
  "Atlanta, GA",
  "Charlotte, NC",
  "Raleigh, NC",
  "Denver, CO",
  "Salt Lake City, UT",
  "Chicago, IL",
  "Philadelphia, PA",
  "Seattle, WA",
  "Minneapolis, MN",
  "Kansas City, MO",
  "St. Louis, MO",
  "Indianapolis, IN",
  "Boston, MA",
  "New York, NY",
];

function clampVerifyCap(raw: unknown, fallback = 50): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(250, Math.max(1, Math.round(n)));
}

function clampScrapeLimit(raw: unknown, fallback = 200): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(300, Math.max(25, Math.round(n)));
}

function sanitizeTone(raw: unknown): BrandTone {
  const s = String(raw || "");
  if (
    s === "Casual Peer" ||
    s === "Direct Executive" ||
    s === "High-Energy Closer"
  ) {
    return s;
  }
  return "Casual Peer";
}

function detectCityFromPrompt(prompt: string, fallbackCity: string): string {
  const lower = prompt.toLowerCase();
  for (const city of KNOWN_CITIES) {
    const cityOnly = city.split(",")[0].trim().toLowerCase();
    if (cityOnly.length >= 4 && lower.includes(cityOnly)) {
      return city;
    }
  }

  // Check "in <City, ST>" or "for <City, ST>" pattern
  const stateMatch = prompt.match(
    /\b(?:in|for|around|near)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?,\s*[A-Z]{2})\b/
  );
  if (stateMatch?.[1]) {
    return stateMatch[1].trim();
  }

  return fallbackCity || "Las Vegas, NV";
}

function buildNicheBlueprint(
  prompt: string,
  targetCellName: string,
  isClientCell: boolean
): {
  label: string;
  nucleus: ChloeNucleusStep;
  queries: string[];
} {
  const lower = prompt.toLowerCase();
  const cleanBiz =
    isClientCell &&
    targetCellName &&
    !targetCellName.toLowerCase().includes("house view")
      ? targetCellName
      : "Voicel by Sivectra";

  if (
    lower.includes("med spa") ||
    lower.includes("medspa") ||
    lower.includes("aesthetic") ||
    lower.includes("botox") ||
    lower.includes("dental") ||
    lower.includes("dentist")
  ) {
    if (isClientCell && !lower.includes("founding")) {
      return {
        label: "Med Spa & Aesthetics Patient Booking",
        queries: [
          "medical spa",
          "laser skin clinic",
          "cosmetic dentist",
          "plastic surgery clinic",
        ],
        nucleus: {
          businessName: cleanBiz,
          niche: "Medical Spa & High-Ticket Aesthetics",
          icpSummary:
            "Local aesthetics & wellness patients requesting consultations",
          coreOffer:
            "lock in a priority consultation + new-patient treatment voucher right away",
          painPointSolved:
            "waiting days for clinic callbacks or missing after-hours consultation requests",
          proofPoint:
            "4.9-star rated local clinic with 150+ verified patient transformations",
          bookingLink: "https://cal.com/voicel/consult",
          ctaQuestion:
            "Does tomorrow morning or afternoon work better to lock in your consultation slot?",
          brandTone: "Casual Peer",
        },
      };
    }

    return {
      label: "$1.5k Founding Operator — Med Spas & Dental",
      queries: [
        "medical spa",
        "cosmetic dentist",
        "dental implants",
        "laser skin clinic",
      ],
      nucleus: {
        businessName: "Voicel",
        niche: "24/7 Patient Speed-to-Lead & Consult Booking",
        icpSummary:
          "Established medical spas, aesthetics clinics, and cosmetic dentists (20–250 Google reviews)",
        coreOffer:
          "have AI Zoe call every website and ad patient inquiry in under 15 seconds 24/7 to qualify and book consultations",
        painPointSolved:
          "losing half your high-ticket after-hours and weekend patient leads to slow callbacks",
        proofPoint:
          "391% higher inquiry-to-consult lift + $1,500 one-time Founding bundle (new speed-to-lead site + 3 AI video ads + $0/mo OS)",
        bookingLink: "https://voicel.xyz/founding",
        ctaQuestion:
          "Open to hearing a 12-second live AI Zoe test call on your cell?",
        brandTone: "Casual Peer",
      },
    };
  }

  if (
    lower.includes("roof") ||
    lower.includes("solar") ||
    lower.includes("hvac") ||
    lower.includes("remodel") ||
    lower.includes("contractor") ||
    lower.includes("plumb") ||
    lower.includes("pool") ||
    lower.includes("restoration")
  ) {
    if (isClientCell && !lower.includes("founding")) {
      return {
        label: "Home Services Estimate & Inspection Booking",
        queries: [
          "property management company",
          "insurance agency",
          "real estate agency",
          "hoa management",
        ],
        nucleus: {
          businessName: cleanBiz,
          niche: "Residential Roofing, Solar & Exterior Restoration",
          icpSummary:
            "Homeowners & property managers needing inspections, storm repair, or upgrades",
          coreOffer:
            "schedule a free 15-point inspection and same-week estimate slot",
          painPointSolved:
            "contractors taking days to return calls while leaks or energy bills pile up",
          proofPoint:
            "Licensed, insured local specialists with 4.9-star Google reviews",
          bookingLink: "https://cal.com/voicel/inspection",
          ctaQuestion:
            "Does tomorrow morning or afternoon work better for a quick 15-minute inspection window?",
          brandTone: "Casual Peer",
        },
      };
    }

    return {
      label: "$1.5k Founding Operator — Roofing & Home Services",
      queries: [
        "roofing contractor",
        "kitchen remodeler",
        "hvac contractor",
        "solar energy contractor",
        "water damage restoration",
      ],
      nucleus: {
        businessName: "Voicel",
        niche: "24/7 Homeowner Speed-to-Lead & Estimate Booking",
        icpSummary:
          "Established roofing, solar, remodeling, HVAC, and restoration operators (20–250 Google reviews)",
        coreOffer:
          "have AI Zoe call every homeowner web form and missed call in under 15 seconds 24/7 to qualify and book estimates",
        painPointSolved:
          "missing paid homeowner inquiries after 5 PM or while crews are out on jobs",
        proofPoint:
          "3.4x more booked estimates + $1,500 one-time Founding bundle before Dec 31 (speed-to-lead site + 3 AI video ads + $0/mo OS)",
        bookingLink: "https://voicel.xyz/founding",
        ctaQuestion:
          "Want me to fire a 12-second live AI Zoe test call to your cell right now?",
        brandTone: "Casual Peer",
      },
    };
  }

  // Default / Agency ($4,000 Founding Agency)
  return {
    label: "$4k Founding Agency — Marketing & Lead-Gen Agencies",
    queries: [
      "marketing agency",
      "advertising agency",
      "web design agency",
      "seo agency",
    ],
    nucleus: {
      businessName: "Voicel by Sivectra",
      niche: "Agency Client Retention & <15s AI Speed-to-Lead",
      icpSummary:
        "Marketing, paid ads, web design, and lead-gen agencies running client campaigns",
      coreOffer:
        "install 1-click isolated client cells where AI Zoe calls your clients' inbound ad leads in under 15 seconds to book their calendar",
      painPointSolved:
        "clients waiting hours to call paid leads and blaming your agency's ads",
      proofPoint:
        "3.4x more booked client appointments + Founding Agency lifetime spots open before Dec 31 (zero $1,997/mo software bill)",
      bookingLink: "https://voicel.xyz/founding",
      ctaQuestion:
        "Want me to trigger a 12-second live AI Zoe test call to your cell right now?",
      brandTone: "Casual Peer",
    },
  };
}

function parseScheduleFromPrompt(
  prompt: string,
  clientNowIso?: string
): {
  deployMode: "now" | "scheduled";
  scheduledForIso: string;
  repeatDaily: boolean;
  humanWhen: string;
} {
  const baseNow = clientNowIso ? new Date(clientNowIso) : new Date();
  const safeNow = Number.isNaN(baseNow.getTime()) ? new Date() : baseNow;
  const lower = prompt.toLowerCase();

  const repeatDaily =
    /\b(every\s+day|daily|each\s+morning|every\s+morning)\b/i.test(lower);

  // 1. "in X minutes / hours"
  const relMatch = lower.match(
    /\bin\s+(\d{1,3})\s*(min|mins|minute|minutes|hr|hrs|hour|hours)\b/
  );
  if (relMatch) {
    const qty = parseInt(relMatch[1], 10);
    const isHours = relMatch[2].startsWith("h");
    const target = new Date(
      safeNow.getTime() + qty * (isHours ? 3600_000 : 60_000)
    );
    return {
      deployMode: "scheduled",
      scheduledForIso: target.toISOString(),
      repeatDaily,
      humanWhen: `In ${qty} ${isHours ? "hour(s)" : "minute(s)"} (${target.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })})`,
    };
  }

  // 2. Explicit clock time like "at 7am", "at 7:30 am", "tomorrow at 6:30am"
  const timeMatch = lower.match(
    /\b(?:(tomorrow|tonight|today)\s*(?:at\s*)?|at\s+|deploy\s+at\s+|for\s+)(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/
  );
  const hasTomorrowOnly = /\btomorrow\b/.test(lower);

  if (timeMatch || hasTomorrowOnly || repeatDaily) {
    const target = new Date(safeNow.getTime());
    let hours = 7;
    let mins = 0;

    if (timeMatch) {
      let h = parseInt(timeMatch[2], 10);
      mins = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
      const mer = timeMatch[4];
      if (mer === "pm" && h < 12) h += 12;
      if (mer === "am" && h === 12) h = 0;
      hours = h;
    }

    target.setHours(hours, mins, 0, 0);

    if (hasTomorrowOnly || target.getTime() <= safeNow.getTime() + 30_000) {
      target.setDate(target.getDate() + 1);
    }

    return {
      deployMode: "scheduled",
      scheduledForIso: target.toISOString(),
      repeatDaily,
      humanWhen: `${repeatDaily ? "Daily · " : ""}${target.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })}`,
    };
  }

  return {
    deployMode: "now",
    scheduledForIso: safeNow.toISOString(),
    repeatDaily: false,
    humanWhen: "Immediately (Live Execution)",
  };
}

function resolveTargetCellFromPrompt(
  prompt: string,
  ctx: ChloeRequestContext
): ChloePlanResponse["targetCell"] {
  const cells = Array.isArray(ctx.clientCells) ? ctx.clientCells : [];
  const lower = prompt.toLowerCase();

  // 1. Check if user explicitly mentions an existing Client Cell by name
  for (const c of cells) {
    const cleanName = c.name.trim().toLowerCase();
    if (cleanName.length >= 3 && lower.includes(cleanName)) {
      if (c.id === ctx.activeCellId) {
        return { mode: "active", cellId: c.id, cellName: c.name };
      }
      return { mode: "existing", cellId: c.id, cellName: c.name };
    }
  }

  // 2. Check if user explicitly asks for House / Solo account
  if (/\b(house\s+view|house\s+cell|my\s+voicel\s+account|solo)\b/.test(lower)) {
    const house = cells.find((c) => c.type === "house");
    if (house && house.id !== ctx.activeCellId) {
      return { mode: "existing", cellId: house.id, cellName: house.name };
    }
  }

  // 3. Check if user asks to create/push into a new named client cell
  const newClientMatch = prompt.match(
    /\b(?:new\s+client(?:\s+cell)?|client\s+called|client\s+named|push\s+into\s+client)\s+["']?([A-Z][A-Za-z0-9\s&'-]{2,34})["']?/i
  );
  if (newClientMatch?.[1]) {
    const proposed = newClientMatch[1]
      .replace(/\s+\b(please|and|then|in|for|tomorrow|at)\b.*$/i, "")
      .trim();
    if (proposed.length >= 3) {
      const existing = cells.find(
        (c) => c.name.toLowerCase() === proposed.toLowerCase()
      );
      if (existing) {
        return {
          mode: existing.id === ctx.activeCellId ? "active" : "existing",
          cellId: existing.id,
          cellName: existing.name,
        };
      }
      return {
        mode: "create_new",
        cellName: proposed,
        newCellNiche: "Client Growth Cell",
        newCellRetainerUsd: 2500,
      };
    }
  }

  return {
    mode: "active",
    cellId: ctx.activeCellId || "house",
    cellName: ctx.activeCellName || "Voicel House View",
  };
}

function buildDeterministicChloePlan(
  prompt: string,
  ctx: ChloeRequestContext
): ChloePlanResponse {
  const lower = prompt.toLowerCase();
  const targetCell = resolveTargetCellFromPrompt(prompt, ctx);
  const city = detectCityFromPrompt(prompt, ctx.activeScrapeCity || "Las Vegas, NV");
  const schedule = parseScheduleFromPrompt(prompt, ctx.clientNowIso);

  const isClientTarget =
    targetCell.mode === "create_new" ||
    (targetCell.mode === "existing" &&
      ctx.clientCells?.find((c) => c.id === targetCell.cellId)?.type ===
        "client") ||
    (targetCell.mode === "active" && ctx.activeCellType === "client");

  const blueprint = buildNicheBlueprint(
    prompt,
    targetCell.cellName,
    Boolean(isClientTarget)
  );

  // Detect requested steps
  const wantsTicket =
    /\b(open\s+a?\s*ticket|create\s+a?\s*ticket|support\s+ticket|submit\s+a?\s*ticket)\b/.test(
      lower
    );

  const wantsNucleus =
    /\b(nucleus|offer|pitch|playbook|dna|script|set\s+up\s+client)\b/.test(
      lower
    );

  const wantsScrapeListOrAutoScrape =
    /\b(scrape|scraper|scraping|extract|google\s+maps|lead\s+list|push\s+into|pull\s+leads)\b/.test(
      lower
    );

  const wantsAutoPushExtension =
    /\b(scrape\s+and\s+push|scrape\s+the\s+list|push\s+into|auto[\s-]?scrape|pull\s+\d+\s+leads|scrape\s+\d+)\b/.test(
      lower
    );

  const wantsDedupe =
    /\b(dedup|duplicate|duplicates|clean\s+list|scrub)\b/.test(lower) ||
    wantsAutoPushExtension;

  const wantsVerify =
    /\b(verify|validate|sms\s+capabil|mobile|carrier|phonevalidator|check\s+numbers)\b/.test(
      lower
    );

  // Extract explicit verify count (e.g. "verify 50 numbers", "verify 100")
  const verifyNumMatch = lower.match(
    /\b(?:verify|validate|check)\s+(\d{1,4})\b/
  );
  const verifyCount = clampVerifyCap(
    verifyNumMatch ? parseInt(verifyNumMatch[1], 10) : 50,
    50
  );

  // Extract explicit scrape count (e.g. "scrape 200 leads")
  const scrapeNumMatch = lower.match(
    /\b(?:scrape|pull|extract)\s+(\d{2,3})\b/
  );
  const maxLeadsPerQuery = clampScrapeLimit(
    scrapeNumMatch ? parseInt(scrapeNumMatch[1], 10) : 200,
    200
  );

  // Match named list if user mentioned one of availableLists
  let matchedListName: string | undefined;
  for (const list of ctx.availableLists || []) {
    if (list && list !== "All" && lower.includes(list.toLowerCase())) {
      matchedListName = list;
      break;
    }
  }

  const hasAnyAction =
    wantsNucleus ||
    wantsScrapeListOrAutoScrape ||
    wantsDedupe ||
    wantsVerify ||
    wantsTicket ||
    targetCell.mode !== "active";

  const summaryBullets: string[] = [];
  if (targetCell.mode === "create_new") {
    summaryBullets.push(`Create isolated Client Cell "${targetCell.cellName}"`);
  } else if (targetCell.mode === "existing") {
    summaryBullets.push(`Target Cell "${targetCell.cellName}"`);
  }
  if (wantsNucleus) {
    summaryBullets.push(`Sync Offer Nucleus (${blueprint.label})`);
  }
  if (wantsScrapeListOrAutoScrape) {
    summaryBullets.push(
      wantsAutoPushExtension
        ? `Build ${city} scrape pack & dispatch Chrome Extractor push (${maxLeadsPerQuery}/query)`
        : `Load ${blueprint.queries.length} ${city} scrape queries into Master Planner`
    );
  }
  if (wantsDedupe) {
    summaryBullets.push("Smart-merge & remove duplicates before phone lookup");
  }
  if (wantsVerify) {
    summaryBullets.push(
      `Verify up to ${verifyCount} numbers for SMS/Mobile ($${(
        verifyCount * 0.004
      ).toFixed(2)} max live cost${
        matchedListName ? ` · List: ${matchedListName}` : ""
      })`
    );
  }
  if (wantsTicket) {
    summaryBullets.push("Open tracked Support Ticket in Inbox");
  }

  const reply = hasAnyAction
    ? schedule.deployMode === "scheduled"
      ? `Locked in and scheduled for **${schedule.humanWhen}** inside **${targetCell.cellName}**: ${summaryBullets.join(" → ")}.`
      : `Deploying right now inside **${targetCell.cellName}**: ${summaryBullets.join(" → ")}.`
    : `I'm ready inside **${ctx.activeCellName || "Voicel"}** (${ctx.prospectsCount ?? 0} leads · ${ctx.duplicateCount ?? 0} duplicates · ${ctx.unverifiedCount ?? 0} unverified numbers). Tell me to build your Offer Nucleus, generate & auto-scrape a city into House or any Client Cell, scrub duplicates, verify 50 SMS numbers, or schedule the whole chain at any time!`;

  return {
    ok: true,
    source: "smart_parser",
    reply,
    missionTitle: `${blueprint.label.split("—")[0].trim()} · ${city}`,
    autoExecute: hasAnyAction,
    targetCell,
    steps: {
      updateNucleus: wantsNucleus ? blueprint.nucleus : null,
      scrapePlan: wantsScrapeListOrAutoScrape
        ? {
            city,
            queries: blueprint.queries,
            maxLeadsPerQuery,
            pushViaExtension: wantsAutoPushExtension,
          }
        : null,
      runDedupe: wantsDedupe,
      verifySms: wantsVerify
        ? {
            enabled: true,
            maxCount: verifyCount,
            listName: matchedListName,
          }
        : null,
      openTicket: wantsTicket
        ? {
            subject: prompt.slice(0, 78),
            category: "Setup & Onboarding",
            priority: lower.includes("urgent") ? "Urgent" : "High",
            description: `Created via AI Chloe operator request:\n${prompt}`,
          }
        : null,
      navigateTo: null,
    },
    schedule,
  };
}

async function callGeminiChloe(prompt: string, apiKey: string): Promise<unknown> {
  const models = Array.from(
    new Set(
      [
        process.env.GEMINI_MODEL?.trim(),
        "gemini-3.8-flash",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-3.5-flash-lite",
      ].filter((m): m is string => Boolean(m))
    )
  );

  let lastErr: Error | null = null;

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`Gemini ${model} ${res.status}: ${txt.slice(0, 160)}`);
      }

      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      return JSON.parse(raw);
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastErr || new Error("Gemini call failed");
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const userMessage = String(body.message || "").trim();
  const ctx: ChloeRequestContext =
    body.context && typeof body.context === "object" ? body.context : {};

  if (!userMessage) {
    return NextResponse.json(
      { ok: false, error: "Message is required" },
      { status: 400 }
    );
  }

  const fallbackPlan = buildDeterministicChloePlan(userMessage, ctx);
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return NextResponse.json(fallbackPlan);
  }

  const systemPrompt = `You are AI Chloe, the autonomous in-app Revenue Operations Copilot inside Voicel (Living Biological Cell OS by Sivectra).
Unlike passive chatbots, you convert the user's natural-language command into a structured multi-step execution plan across Solo/House accounts and Agency Client Cells.

CURRENT WORKSPACE STATE:
- Current Local Time ISO: ${ctx.clientNowIso || new Date().toISOString()}
- Active Cell: "${ctx.activeCellName || "Voicel House View"}" (id: "${ctx.activeCellId || "house"}", type: "${ctx.activeCellType || "house"}", niche: "${ctx.activeNiche || "Outbound"}")
- Existing Cells in Account: ${JSON.stringify(ctx.clientCells || [])}
- Available Lead Lists in Active Cell: ${JSON.stringify((ctx.availableLists || []).slice(0, 30))}
- Leads in Active Cell: ${ctx.prospectsCount ?? 0} | Duplicates Detected: ${ctx.duplicateCount ?? 0} | Unverified Phone Numbers: ${ctx.unverifiedCount ?? 0}
- Current Scrape Planner City: "${ctx.activeScrapeCity || "Las Vegas, NV"}"

USER COMMAND:
"${userMessage}"

RULES FOR BUILDING THE EXECUTION PLAN:
1. TARGET CELL:
   - If the user names an existing cell from "Existing Cells in Account", set targetCell.mode = "existing" with its exact cellId and cellName (or "active" if it matches Active Cell).
   - If the user asks to push into or set up a NEW client cell not in Existing Cells, set targetCell.mode = "create_new" with cellName, newCellNiche, and newCellRetainerUsd (default 2500).
   - Otherwise set targetCell.mode = "active" with cellId = "${ctx.activeCellId || "house"}" and cellName = "${ctx.activeCellName || "Voicel House View"}".
2. OFFER NUCLEUS (steps.updateNucleus):
   - Populate ONLY if the user asks to create/update/fill an offer, nucleus, pitch, playbook, or onboard a new client. Otherwise set null.
   - Start coreOffer with a clean lowercase action verb (e.g. "install 1-click isolated client cells..." or "have AI Zoe call every website inquiry in under 15 seconds..."). Never write "House View" in businessName.
   - brandTone MUST be one of: "Casual Peer", "Direct Executive", "High-Energy Closer".
3. SCRAPE LIST & AUTO-SCRAPE (steps.scrapePlan):
   - Populate ONLY if the user asks for a scrape list, keywords, scraping, or pushing scraped leads. Otherwise null.
   - Include 4 to 8 high-yield Google Maps business category keywords (without city appended—city goes in scrapePlan.city, e.g. "Miami, FL").
   - Set pushViaExtension = true if the user asks you to actually scrape/pull/push the leads into the account/client; false if they only asked for keyword suggestions.
   - maxLeadsPerQuery between 50 and 300 (default 200).
4. DUPLICATE SCRUB (steps.runDedupe):
   - true if user mentions duplicates, dedupe, cleaning the list, OR whenever pushViaExtension is true.
5. SMS CARRIER VERIFICATION (steps.verifySms):
   - Populate with enabled = true ONLY if user asks to verify numbers / check SMS / mobile capabilities. Hard cap maxCount between 1 and 250 (default 50). Match listName from Available Lead Lists if specified. Otherwise null.
6. SUPPORT TICKET (steps.openTicket):
   - Populate ONLY if user asks to open/submit a support ticket. Otherwise null.
7. SCHEDULING (schedule):
   - If user specifies a future time ("tomorrow at 7am", "at 9pm", "in 2 hours", "daily at 6:30am"), set deployMode = "scheduled", compute the exact future ISO-8601 timestamp relative to Current Local Time ISO, set repeatDaily boolean, and humanWhen summary.
   - Otherwise set deployMode = "now", scheduledForIso = Current Local Time ISO, repeatDaily = false, humanWhen = "Immediately (Live Execution)".
8. Set autoExecute = true whenever at least one step (updateNucleus, scrapePlan, runDedupe, verifySms, openTicket, or cell switch/create) is requested; false if the user is just asking a conversational question.
9. Keep "reply" concise, warm, sharp, and specific (2-3 sentences max) confirming exactly what you are executing or scheduling.

Return strict JSON matching this exact structure:
{
  "reply": "string",
  "missionTitle": "short 3-6 word mission title",
  "autoExecute": true,
  "targetCell": {
    "mode": "active | existing | create_new",
    "cellId": "string or empty",
    "cellName": "string",
    "newCellNiche": "string",
    "newCellRetainerUsd": 2500
  },
  "steps": {
    "updateNucleus": {
      "businessName": "string",
      "niche": "string",
      "icpSummary": "string",
      "coreOffer": "string",
      "painPointSolved": "string",
      "proofPoint": "string",
      "bookingLink": "string",
      "ctaQuestion": "string",
      "brandTone": "Casual Peer"
    },
    "scrapePlan": {
      "city": "City, ST",
      "queries": ["keyword 1", "keyword 2"],
      "maxLeadsPerQuery": 200,
      "pushViaExtension": true
    },
    "runDedupe": true,
    "verifySms": {
      "enabled": true,
      "maxCount": 50,
      "listName": ""
    },
    "openTicket": null,
    "navigateTo": null
  },
  "schedule": {
    "deployMode": "now | scheduled",
    "scheduledForIso": "ISO-8601 timestamp",
    "repeatDaily": false,
    "humanWhen": "string"
  }
}`;

  try {
    const raw = (await callGeminiChloe(systemPrompt, apiKey)) as Partial<
      ChloePlanResponse
    >;

    const targetMode =
      raw.targetCell?.mode === "existing" ||
      raw.targetCell?.mode === "create_new"
        ? raw.targetCell.mode
        : fallbackPlan.targetCell.mode;

    const mergedNucleus: ChloeNucleusStep | null = raw.steps?.updateNucleus
      ? {
          businessName: String(
            raw.steps.updateNucleus.businessName || "Voicel"
          ).replace(/\bhouse\s+view\b/gi, "").trim() || "Voicel",
          niche: String(
            raw.steps.updateNucleus.niche || "Speed-to-Lead & Outbound"
          ),
          icpSummary: String(
            raw.steps.updateNucleus.icpSummary || "Growth-focused operators"
          ),
          coreOffer: String(
            raw.steps.updateNucleus.coreOffer ||
              "have AI Zoe call every new inquiry in under 15 seconds"
          ),
          painPointSolved: String(
            raw.steps.updateNucleus.painPointSolved ||
              "losing warm leads to slow callbacks"
          ),
          proofPoint: String(
            raw.steps.updateNucleus.proofPoint ||
              "3.4x more booked appointments"
          ),
          bookingLink: String(
            raw.steps.updateNucleus.bookingLink || "https://voicel.xyz/founding"
          ),
          ctaQuestion: String(
            raw.steps.updateNucleus.ctaQuestion ||
              "Want me to trigger a 12-second live AI Zoe test call to your cell?"
          ),
          brandTone: sanitizeTone(raw.steps.updateNucleus.brandTone),
        }
      : null;

    const mergedScrape =
      raw.steps?.scrapePlan &&
      Array.isArray(raw.steps.scrapePlan.queries) &&
      raw.steps.scrapePlan.queries.length > 0
        ? {
            city: String(
              raw.steps.scrapePlan.city || fallbackPlan.steps.scrapePlan?.city || "Las Vegas, NV"
            ),
            queries: raw.steps.scrapePlan.queries
              .map((q) => String(q || "").trim())
              .filter(Boolean)
              .slice(0, 10),
            maxLeadsPerQuery: clampScrapeLimit(
              raw.steps.scrapePlan.maxLeadsPerQuery,
              200
            ),
            pushViaExtension: Boolean(raw.steps.scrapePlan.pushViaExtension),
          }
        : null;

    const mergedVerify = raw.steps?.verifySms?.enabled
      ? {
          enabled: true,
          maxCount: clampVerifyCap(raw.steps.verifySms.maxCount, 50),
          listName: raw.steps.verifySms.listName
            ? String(raw.steps.verifySms.listName).trim()
            : undefined,
        }
      : null;

    const validTicketCats: TicketCategory[] = [
      "Setup & Onboarding",
      "Dialer & Numbers",
      "AI Zoe / Blitz",
      "Scraping & Leads",
      "Billing & Founding 25",
      "Custom Build (Sivectra)",
    ];
    const validTicketPris: TicketPriority[] = ["Normal", "High", "Urgent"];

    const mergedTicket = raw.steps?.openTicket?.subject
      ? {
          subject: String(raw.steps.openTicket.subject).trim(),
          category: validTicketCats.includes(
            raw.steps.openTicket.category as TicketCategory
          )
            ? (raw.steps.openTicket.category as TicketCategory)
            : "Setup & Onboarding",
          priority: validTicketPris.includes(
            raw.steps.openTicket.priority as TicketPriority
          )
            ? (raw.steps.openTicket.priority as TicketPriority)
            : "Normal",
          description: String(
            raw.steps.openTicket.description || userMessage
          ).trim(),
        }
      : null;

    const rawDeployMode =
      raw.schedule?.deployMode === "scheduled" ? "scheduled" : "now";
    const parsedIso = raw.schedule?.scheduledForIso
      ? new Date(raw.schedule.scheduledForIso)
      : null;
    const safeIso =
      parsedIso && !Number.isNaN(parsedIso.getTime())
        ? parsedIso.toISOString()
        : fallbackPlan.schedule.scheduledForIso;

    const responsePlan: ChloePlanResponse = {
      ok: true,
      source: "gemini",
      reply: String(raw.reply || fallbackPlan.reply),
      missionTitle: String(raw.missionTitle || fallbackPlan.missionTitle),
      autoExecute:
        typeof raw.autoExecute === "boolean"
          ? raw.autoExecute
          : fallbackPlan.autoExecute,
      targetCell: {
        mode: targetMode,
        cellId:
          raw.targetCell?.cellId ||
          fallbackPlan.targetCell.cellId ||
          ctx.activeCellId ||
          "house",
        cellName:
          String(raw.targetCell?.cellName || "").trim() ||
          fallbackPlan.targetCell.cellName,
        newCellNiche:
          raw.targetCell?.newCellNiche ||
          mergedNucleus?.niche ||
          "Client Growth Cell",
        newCellRetainerUsd: Number(
          raw.targetCell?.newCellRetainerUsd || 2500
        ),
      },
      steps: {
        updateNucleus: mergedNucleus,
        scrapePlan: mergedScrape,
        runDedupe: Boolean(raw.steps?.runDedupe),
        verifySms: mergedVerify,
        openTicket: mergedTicket,
        navigateTo: raw.steps?.navigateTo
          ? String(raw.steps.navigateTo)
          : null,
      },
      schedule: {
        deployMode: rawDeployMode,
        scheduledForIso: safeIso,
        repeatDaily: Boolean(raw.schedule?.repeatDaily),
        humanWhen: String(
          raw.schedule?.humanWhen || fallbackPlan.schedule.humanWhen
        ),
      },
    };

    return NextResponse.json(responsePlan);
  } catch {
    return NextResponse.json(fallbackPlan);
  }
}