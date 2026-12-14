import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

type PhoneLineType = "mobile" | "landline" | "voip" | "toll_free" | "invalid";

interface LookupItemInput {
  id?: string;
  phone: string;
}

export interface PhoneLookupResult {
  id?: string;
  phone: string;
  phoneE164: string | null;
  phoneLineType: PhoneLineType;
  smsEligible: boolean;
  phoneCarrier: string;
  phoneValidatedAt: string;
  cached: boolean;
}

interface CachedPhoneRow {
  phone_e164: string;
  phone_line_type: string | null;
  sms_eligible: boolean | null;
  phone_carrier: string | null;
  validated_at: string | null;
}

interface CachedPhoneMap {
  [e164: string]: CachedPhoneRow | undefined;
}

interface LiveLookupEntry {
  phoneE164: string;
  phoneLineType: PhoneLineType;
  smsEligible: boolean;
  phoneCarrier: string;
  phoneValidatedAt: string;
  rawPayload: unknown;
  billed: boolean;
}

interface LiveLookupMap {
  [e164: string]: LiveLookupEntry | undefined;
}

interface SeenPhoneMap {
  [e164: string]: boolean | undefined;
}

interface JsonObject {
  [key: string]: unknown;
}

const DEFAULT_VALIDATOR_URL = "https://api.phonevalidator.com/v5/lookups";
const COST_PER_LIVE_LOOKUP_USD = 0.004;

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith("bearer ")) return null;
  return trimmed.slice(7).trim() || null;
}

async function resolveUserId(
  req: NextRequest,
  admin: SupabaseClient | null
) {
  if (!admin) return null;
  const token = extractBearerToken(req.headers.get("authorization"));
  if (!token) return null;

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user?.id) return null;
  return data.user.id;
}

function toE164(raw: string): string | null {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (String(raw || "").trim().startsWith("+") && digits.length >= 8) {
    return `+${digits}`;
  }
  return null;
}

function normalizeLineType(rawType: unknown, isValid = true): PhoneLineType {
  if (!isValid) return "invalid";
  const t = String(rawType || "").toLowerCase().trim();
  if (t.includes("mobile") || t.includes("cell") || t.includes("wireless")) {
    return "mobile";
  }
  if (t.includes("voip")) return "voip";
  if (t.includes("toll")) return "toll_free";
  if (t.includes("invalid")) return "invalid";
  if (t.includes("landline") || t.includes("fixed") || t.includes("wireline")) {
    return "landline";
  }
  return "landline";
}

async function readSupabaseCache(
  admin: SupabaseClient | null,
  userId: string | null,
  e164Numbers: string[]
) {
  const cacheMap: CachedPhoneMap = {};
  if (!admin || e164Numbers.length === 0) return cacheMap;

  let query = admin
    .from("phone_lookup_cache")
    .select(
      "phone_e164, phone_line_type, sms_eligible, phone_carrier, validated_at"
    )
    .in("phone_e164", e164Numbers);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;
  if (error || !data) return cacheMap;

  for (const row of data as CachedPhoneRow[]) {
    if (row.phone_e164 && !cacheMap[row.phone_e164]) {
      cacheMap[row.phone_e164] = row;
    }
  }
  return cacheMap;
}

async function saveSupabaseCache(
  admin: SupabaseClient | null,
  userId: string | null,
  entry: {
    phoneE164: string;
    phoneLineType: PhoneLineType;
    smsEligible: boolean;
    phoneCarrier: string;
    validatedAt: string;
    rawPayload: unknown;
  }
) {
  if (!admin || !userId) return;

  const { error } = await admin.from("phone_lookup_cache").upsert(
    {
      user_id: userId,
      phone_e164: entry.phoneE164,
      phone_line_type: entry.phoneLineType,
      sms_eligible: entry.smsEligible,
      phone_carrier: entry.phoneCarrier,
      raw_payload: entry.rawPayload ?? null,
      validated_at: entry.validatedAt,
    },
    { onConflict: "user_id,phone_e164" }
  );

  if (error) {
    console.error("phone_lookup_cache upsert warning:", error.message);
  }
}

async function queryPhoneValidatorV5(
  e164: string,
  apiKey: string,
  endpointUrl: string
): Promise<LiveLookupEntry> {
  const nowIso = new Date().toISOString();

  const response = await fetch(endpointUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ phone_number: e164 }),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({}))) as JsonObject;

  if (!response.ok) {
    throw new Error(
      `PhoneValidator HTTP ${response.status}: ${String(
        payload.error || payload.message || "Lookup rejected"
      )}`
    );
  }

  const isValid = payload.valid !== false;
  const lineInfo =
    typeof payload.line_type_info === "object" &&
    payload.line_type_info !== null
      ? (payload.line_type_info as JsonObject)
      : null;

  const rawType = payload.line_type ?? payload.lineType ?? lineInfo?.type;
  const phoneLineType = normalizeLineType(rawType, isValid);
  const smsEligible = phoneLineType === "mobile";

  const carrierObj =
    typeof payload.carrier === "object" && payload.carrier !== null
      ? (payload.carrier as JsonObject)
      : null;

  const phoneCarrier =
    (typeof payload.carrier === "string" && payload.carrier.trim()) ||
    (carrierObj &&
      typeof carrierObj.name === "string" &&
      carrierObj.name.trim()) ||
    (typeof payload.carrier_name === "string" && payload.carrier_name.trim()) ||
    (typeof payload.voip_service === "string" && payload.voip_service.trim()) ||
    (typeof payload.invalid_reason === "string" &&
      payload.invalid_reason.trim()) ||
    (phoneLineType === "invalid" ? "Invalid Number" : "Verified Carrier");

  return {
    phoneE164:
      (typeof payload.phone_number === "string" && payload.phone_number) ||
      e164,
    phoneLineType,
    smsEligible,
    phoneCarrier,
    phoneValidatedAt: nowIso,
    rawPayload: payload,
    billed: true,
  };
}

export async function GET() {
  const configured = Boolean(process.env.PHONEVALIDATOR_API_KEY);
  const cacheConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  return NextResponse.json({
    ok: true,
    configured,
    cacheConfigured,
    endpoint: process.env.PHONEVALIDATOR_API_URL || DEFAULT_VALIDATOR_URL,
  });
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.PHONEVALIDATOR_API_KEY?.trim();
    const endpointUrl =
      process.env.PHONEVALIDATOR_API_URL?.trim() || DEFAULT_VALIDATOR_URL;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Missing PHONEVALIDATOR_API_KEY in .env.local (using local preview fallback).",
        },
        { status: 503 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as JsonObject;
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "No phone items provided for verification." },
        { status: 400 }
      );
    }

    const items: LookupItemInput[] = rawItems.map((entry) => {
      const rec = (entry || {}) as JsonObject;
      return {
        id: typeof rec.id === "string" ? rec.id : undefined,
        phone: String(rec.phone ?? ""),
      };
    });

    const admin = getSupabaseAdmin();
    const userId = await resolveUserId(req, admin);

    const normalizedInputs = items.map((item) => ({
      id: item.id,
      phone: String(item.phone || ""),
      e164: toE164(item.phone || ""),
    }));

    const uniqueValidE164: string[] = [];
    const seenUnique: SeenPhoneMap = {};
    for (const item of normalizedInputs) {
      if (item.e164 && !seenUnique[item.e164]) {
        seenUnique[item.e164] = true;
        uniqueValidE164.push(item.e164);
      }
    }

    // Step 1: Check Supabase $0 phone_lookup_cache first
    const cachedByE164 = await readSupabaseCache(
      admin,
      userId,
      uniqueValidE164
    );

    // Step 2: Only hit PhoneValidator v5 for uncached E.164 numbers
    const uncachedE164 = uniqueValidE164.filter(
      (e164) => !cachedByE164[e164]
    );
    const liveByE164: LiveLookupMap = {};

    let liveLookups = 0;
    const chunkSize = 15;

    for (let i = 0; i < uncachedE164.length; i += chunkSize) {
      const wave = uncachedE164.slice(i, i + chunkSize);
      const waveResults = await Promise.all(
        wave.map(async (e164) => {
          const fresh = await queryPhoneValidatorV5(e164, apiKey, endpointUrl);
          await saveSupabaseCache(admin, userId, {
            phoneE164: e164,
            phoneLineType: fresh.phoneLineType,
            smsEligible: fresh.smsEligible,
            phoneCarrier: fresh.phoneCarrier,
            validatedAt: fresh.phoneValidatedAt,
            rawPayload: fresh.rawPayload,
          });
          return { e164, fresh };
        })
      );

      for (const pair of waveResults) {
        liveByE164[pair.e164] = pair.fresh;
        if (pair.fresh.billed) liveLookups += 1;
      }
    }

    // Step 3: Map resolved cache & live lookups back to every requested row
    const nowIso = new Date().toISOString();
    let cacheHits = 0;
    const seenBatchE164: SeenPhoneMap = {};

    const results: PhoneLookupResult[] = normalizedInputs.map((item) => {
      if (!item.e164) {
        return {
          id: item.id,
          phone: item.phone,
          phoneE164: null,
          phoneLineType: "invalid",
          smsEligible: false,
          phoneCarrier: "Invalid / Unparseable",
          phoneValidatedAt: nowIso,
          cached: false,
        };
      }

      const dbCached = cachedByE164[item.e164];
      if (dbCached) {
        cacheHits += 1;
        const lineType = normalizeLineType(
          dbCached.phone_line_type,
          dbCached.phone_line_type !== "invalid"
        );
        return {
          id: item.id,
          phone: item.phone,
          phoneE164: item.e164,
          phoneLineType: lineType,
          smsEligible:
            typeof dbCached.sms_eligible === "boolean"
              ? dbCached.sms_eligible
              : lineType === "mobile",
          phoneCarrier: dbCached.phone_carrier || "Verified Carrier",
          phoneValidatedAt: dbCached.validated_at || nowIso,
          cached: true,
        };
      }

      const fresh = liveByE164[item.e164];
      const isDuplicateInBatch = Boolean(seenBatchE164[item.e164]);
      seenBatchE164[item.e164] = true;
      if (isDuplicateInBatch) cacheHits += 1;

      return {
        id: item.id,
        phone: item.phone,
        phoneE164: fresh?.phoneE164 || item.e164,
        phoneLineType: fresh?.phoneLineType || "landline",
        smsEligible: fresh?.smsEligible ?? false,
        phoneCarrier: fresh?.phoneCarrier || "Verified Carrier",
        phoneValidatedAt: fresh?.phoneValidatedAt || nowIso,
        cached: isDuplicateInBatch,
      };
    });

    return NextResponse.json({
      results,
      summary: {
        totalProcessed: results.length,
        cacheHits,
        liveLookups,
        estimatedCostUsd: Number(
          (liveLookups * COST_PER_LIVE_LOOKUP_USD).toFixed(4)
        ),
      },
    });
  } catch (err) {
    console.error("Voicel /api/phone-lookup error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to run batch phone verification.",
      },
      { status: 500 }
    );
  }
}