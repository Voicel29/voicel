import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type PhoneLineType =
  | "mobile"
  | "landline"
  | "voip"
  | "toll_free"
  | "invalid"
  | "unknown";

interface LookupItemInput {
  id?: string;
  phone: string;
}

export interface PhoneLookupResult {
  id?: string;
  phone: string;
  phoneE164: string | null;
  phoneLineType: PhoneLineType;
  lineType: PhoneLineType;
  smsEligible: boolean;
  phoneCarrier: string;
  carrier: string;
  phoneValidatedAt: string;
  cached?: boolean;
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith("bearer ")) return null;
  const token = trimmed.slice(7).trim();
  return token || null;
}

function isUuid(value: string | undefined): value is string {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value
      )
  );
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

function mapLineType(
  rawType: unknown,
  isValid: boolean
): {
  lineType: PhoneLineType;
  smsEligible: boolean;
} {
  if (!isValid) {
    return { lineType: "invalid", smsEligible: false };
  }

  const normalized = String(rawType || "").toLowerCase().trim();
  if (
    normalized.includes("mobile") ||
    normalized.includes("cell") ||
    normalized.includes("wireless")
  ) {
    return { lineType: "mobile", smsEligible: true };
  }
  if (normalized.includes("landline") || normalized.includes("fixed")) {
    return { lineType: "landline", smsEligible: false };
  }
  if (normalized.includes("voip") || normalized.includes("non-fixed")) {
    return { lineType: "voip", smsEligible: false };
  }
  if (normalized.includes("toll")) {
    return { lineType: "toll_free", smsEligible: false };
  }

  return { lineType: "unknown", smsEligible: false };
}

async function getAuthenticatedUserId(req: NextRequest): Promise<{
  userId: string | null;
  error?: string;
  status?: number;
}> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      userId: null,
      error: "Supabase server keys are not configured yet.",
      status: 500,
    };
  }

  const token = extractBearerToken(req.headers.get("authorization"));
  if (!token) {
    return {
      userId: null,
      error: "Authentication required.",
      status: 401,
    };
  }

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user?.id) {
    return {
      userId: null,
      error: "Invalid or expired session token.",
      status: 401,
    };
  }

  return { userId: data.user.id };
}

async function queryPhoneValidatorV5(
  e164: string,
  apiKey: string,
  endpointUrl: string
): Promise<{
  phoneE164: string;
  phoneLineType: PhoneLineType;
  smsEligible: boolean;
  phoneCarrier: string;
  phoneValidatedAt: string;
  rawPayload: Record<string, unknown> | null;
  billed: boolean;
}> {
  const nowIso = new Date().toISOString();
  const digits10 = e164.replace(/^\+1/, "");

  try {
    let response = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        phone_number: e164,
        phone: digits10,
      }),
      cache: "no-store",
    });

    if (response.status === 404 || response.status === 405) {
      const getUrl = `${endpointUrl}${
        endpointUrl.includes("?") ? "&" : "?"
      }apikey=${encodeURIComponent(apiKey)}&phone=${encodeURIComponent(
        digits10
      )}&type=detail`;
      response = await fetch(getUrl, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
    }

    const payload = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    if (!response.ok) {
      return {
        phoneE164: e164,
        phoneLineType: "unknown",
        smsEligible: false,
        phoneCarrier: `API HTTP ${response.status}`,
        phoneValidatedAt: nowIso,
        rawPayload: payload,
        billed: false,
      };
    }

    const inner =
      (typeof payload.data === "object" && payload.data !== null
        ? (payload.data as Record<string, unknown>)
        : null) ||
      (typeof payload.PhoneDetail === "object" && payload.PhoneDetail !== null
        ? (payload.PhoneDetail as Record<string, unknown>)
        : null) ||
      (typeof payload.PhoneBasic === "object" && payload.PhoneBasic !== null
        ? (payload.PhoneBasic as Record<string, unknown>)
        : null) ||
      payload;

    const rawLineType =
      inner.line_type ??
      inner.LineType ??
      inner.linetype ??
      inner.phone_type ??
      payload.line_type;

    const isValid =
      inner.valid !== false &&
      payload.valid !== false &&
      String(rawLineType || "").toLowerCase() !== "invalid" &&
      String(inner.FakeNumber || "").toUpperCase() !== "YES";

    const mapped = mapLineType(rawLineType, isValid);

    const carrierField = inner.carrier ?? inner.PhoneCompany ?? payload.carrier;
    const carrierObj =
      typeof carrierField === "object" && carrierField !== null
        ? (carrierField as Record<string, unknown>)
        : null;

    const carrierName =
      (typeof carrierField === "string" && carrierField.trim()) ||
      (carrierObj &&
        typeof carrierObj.name === "string" &&
        carrierObj.name.trim()) ||
      (typeof inner.voip_service === "string" && inner.voip_service.trim()) ||
      (typeof inner.ErrorDescription === "string" &&
        inner.ErrorDescription.trim()) ||
      (mapped.lineType === "invalid" ? "Invalid Number" : "Verified Carrier");

    return {
      phoneE164:
        (typeof inner.phone_number === "string" && inner.phone_number) || e164,
      phoneLineType: mapped.lineType,
      smsEligible: mapped.smsEligible,
      phoneCarrier: carrierName,
      phoneValidatedAt: nowIso,
      rawPayload: payload,
      billed: true,
    };
  } catch {
    return {
      phoneE164: e164,
      phoneLineType: "unknown",
      smsEligible: false,
      phoneCarrier: "Lookup Network Error",
      phoneValidatedAt: nowIso,
      rawPayload: null,
      billed: false,
    };
  }
}

export async function GET() {
  const configured = Boolean(process.env.PHONEVALIDATOR_API_KEY);
  return NextResponse.json({
    ok: true,
    configured,
    endpoint:
      process.env.PHONEVALIDATOR_API_URL ||
      "https://api.phonevalidator.com/v5/lookups",
  });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUserId(req);
    if (!auth.userId) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status || 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const workspaceId =
      typeof body?.workspaceId === "string" ? body.workspaceId : undefined;

    const rawItems: unknown[] = Array.isArray(body?.items)
      ? body.items
      : Array.isArray(body?.phones)
        ? body.phones.map((phone: unknown, index: number) => ({
            id: `item-${index}`,
            phone: String(phone ?? ""),
          }))
        : [];

    const maxBatch = Math.min(Math.max(Number(body?.limit) || 50, 1), 100);
    const items: LookupItemInput[] = rawItems
      .slice(0, maxBatch)
      .map((entry) => {
        if (typeof entry === "string") {
          return { phone: entry };
        }
        const record = (entry || {}) as Record<string, unknown>;
        return {
          id: typeof record.id === "string" ? record.id : undefined,
          phone: String(record.phone ?? record.number ?? ""),
        };
      });

    if (items.length === 0) {
      return NextResponse.json(
        { error: "No phone numbers provided for lookup." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin()!;
    const nowIso = new Date().toISOString();

    const normalizedItems = items.map((item) => ({
      id: item.id,
      phone: item.phone,
      e164: toE164(item.phone),
    }));

    const uniqueE164s = Array.from(
      new Set(
        normalizedItems
          .map((item) => item.e164)
          .filter((val): val is string => Boolean(val))
      )
    );

    const cacheByE164 = new Map<
      string,
      {
        phone_line_type: PhoneLineType;
        sms_eligible: boolean;
        phone_carrier: string;
        validated_at: string;
      }
    >();

    // 1. Check phone_lookup_cache first (and parse raw_payload if an older row stored "unknown")
    if (uniqueE164s.length > 0) {
      const { data: cachedRows } = await admin
        .from("phone_lookup_cache")
        .select(
          "phone_e164, phone_line_type, sms_eligible, phone_carrier, raw_payload, validated_at"
        )
        .eq("user_id", auth.userId)
        .in("phone_e164", uniqueE164s);

      for (const row of cachedRows || []) {
        if (!row.phone_e164) continue;

        let lineType = row.phone_line_type as PhoneLineType;
        let smsEligible = Boolean(row.sms_eligible);
        let carrier = row.phone_carrier || "Cached Carrier";

        // Heal cached rows that stored "unknown" if raw_payload actually has the line type
        if (
          (!lineType || lineType === "unknown") &&
          row.raw_payload &&
          typeof row.raw_payload === "object"
        ) {
          const rp = row.raw_payload as Record<string, unknown>;
          const inner =
            (typeof rp.data === "object" && rp.data !== null
              ? (rp.data as Record<string, unknown>)
              : null) ||
            (typeof rp.PhoneDetail === "object" && rp.PhoneDetail !== null
              ? (rp.PhoneDetail as Record<string, unknown>)
              : null) ||
            (typeof rp.PhoneBasic === "object" && rp.PhoneBasic !== null
              ? (rp.PhoneBasic as Record<string, unknown>)
              : null) ||
            rp;
          const rawLine =
            inner.line_type ??
            inner.LineType ??
            inner.linetype ??
            inner.phone_type;
          if (rawLine) {
            const healed = mapLineType(rawLine, true);
            if (healed.lineType !== "unknown") {
              lineType = healed.lineType;
              smsEligible = healed.smsEligible;
              const cf = inner.carrier ?? inner.PhoneCompany;
              if (typeof cf === "string" && cf.trim()) carrier = cf.trim();
              else if (
                typeof cf === "object" &&
                cf !== null &&
                typeof (cf as Record<string, unknown>).name === "string"
              ) {
                carrier = String((cf as Record<string, unknown>).name).trim();
              }
            }
          }
        }

        if (lineType && lineType !== "unknown") {
          cacheByE164.set(row.phone_e164, {
            phone_line_type: lineType,
            sms_eligible: smsEligible,
            phone_carrier: carrier,
            validated_at: row.validated_at || nowIso,
          });
        }
      }

      const stillMissing = uniqueE164s.filter((num) => !cacheByE164.has(num));
      if (stillMissing.length > 0) {
        const { data: prospectRows } = await admin
          .from("cell_prospects")
          .select(
            "phone_e164, line_type, sms_eligible, carrier, phone_validated_at"
          )
          .eq("owner_id", auth.userId)
          .in("phone_e164", stillMissing)
          .not("line_type", "in", '("unverified","unknown")');

        for (const row of prospectRows || []) {
          if (row.phone_e164 && !cacheByE164.has(row.phone_e164)) {
            cacheByE164.set(row.phone_e164, {
              phone_line_type: (row.line_type as PhoneLineType) || "mobile",
              sms_eligible: Boolean(row.sms_eligible),
              phone_carrier: row.carrier || "Cached Carrier",
              validated_at: row.phone_validated_at || nowIso,
            });
          }
        }
      }
    }

    // 2. Query PhoneValidator only for uncached numbers
    const uncachedE164s = uniqueE164s.filter((num) => !cacheByE164.has(num));
    const apiKey = process.env.PHONEVALIDATOR_API_KEY;
    const endpointUrl =
      process.env.PHONEVALIDATOR_API_URL ||
      "https://api.phonevalidator.com/v5/lookups";

    const liveResults = new Map<
      string,
      {
        phoneE164: string;
        phoneLineType: PhoneLineType;
        smsEligible: boolean;
        phoneCarrier: string;
        phoneValidatedAt: string;
      }
    >();
    let billedLookups = 0;

    if (uncachedE164s.length > 0) {
      if (!apiKey) {
        return NextResponse.json(
          { error: "Missing PHONEVALIDATOR_API_KEY in environment." },
          { status: 500 }
        );
      }

      const chunkSize = 10;
      for (let i = 0; i < uncachedE164s.length; i += chunkSize) {
        const chunk = uncachedE164s.slice(i, i + chunkSize);
        await Promise.all(
          chunk.map(async (e164) => {
            const looked = await queryPhoneValidatorV5(
              e164,
              apiKey,
              endpointUrl
            );
            liveResults.set(e164, {
              phoneE164: looked.phoneE164,
              phoneLineType: looked.phoneLineType,
              smsEligible: looked.smsEligible,
              phoneCarrier: looked.phoneCarrier,
              phoneValidatedAt: looked.phoneValidatedAt,
            });

            if (looked.billed && looked.phoneLineType !== "unknown") {
              billedLookups += 1;
              await admin.from("phone_lookup_cache").upsert(
                {
                  user_id: auth.userId,
                  phone_e164: e164,
                  phone_line_type: looked.phoneLineType,
                  sms_eligible: looked.smsEligible,
                  phone_carrier: looked.phoneCarrier,
                  raw_payload: looked.rawPayload,
                  validated_at: looked.phoneValidatedAt,
                },
                { onConflict: "user_id,phone_e164" }
              );
            }
          })
        );
      }
    }

    // 3. Assemble response payload
    const results: PhoneLookupResult[] = normalizedItems.map((item) => {
      if (!item.e164) {
        return {
          id: item.id,
          phone: item.phone,
          phoneE164: null,
          phoneLineType: "invalid",
          lineType: "invalid",
          smsEligible: false,
          phoneCarrier: "Invalid / Unparseable",
          carrier: "Invalid / Unparseable",
          phoneValidatedAt: nowIso,
          cached: false,
        };
      }

      const cached = cacheByE164.get(item.e164);
      if (cached) {
        return {
          id: item.id,
          phone: item.phone,
          phoneE164: item.e164,
          phoneLineType: cached.phone_line_type,
          lineType: cached.phone_line_type,
          smsEligible: cached.sms_eligible,
          phoneCarrier: cached.phone_carrier,
          carrier: cached.phone_carrier,
          phoneValidatedAt: cached.validated_at,
          cached: true,
        };
      }

      const fresh = liveResults.get(item.e164);
      if (fresh) {
        return {
          id: item.id,
          phone: item.phone,
          phoneE164: fresh.phoneE164,
          phoneLineType: fresh.phoneLineType,
          lineType: fresh.phoneLineType,
          smsEligible: fresh.smsEligible,
          phoneCarrier: fresh.phoneCarrier,
          carrier: fresh.phoneCarrier,
          phoneValidatedAt: fresh.phoneValidatedAt,
          cached: false,
        };
      }

      return {
        id: item.id,
        phone: item.phone,
        phoneE164: item.e164,
        phoneLineType: "unknown",
        lineType: "unknown",
        smsEligible: false,
        phoneCarrier: "Unknown Carrier",
        carrier: "Unknown Carrier",
        phoneValidatedAt: nowIso,
        cached: false,
      };
    });

    // 4. Persist verified results onto public.cell_prospects so refresh keeps the badge
    await Promise.all(
      results
        .filter((r) => r.phoneLineType !== "unknown")
        .map(async (r) => {
          const prospectUpdate = {
            phone_e164: r.phoneE164,
            line_type: r.phoneLineType,
            sms_eligible: r.smsEligible,
            carrier: r.phoneCarrier,
            phone_validated_at: r.phoneValidatedAt,
          };

          if (isUuid(r.id)) {
            await admin
              .from("cell_prospects")
              .update(prospectUpdate)
              .eq("id", r.id)
              .eq("owner_id", auth.userId!);
          } else if (r.id && isUuid(workspaceId)) {
            await admin
              .from("cell_prospects")
              .update(prospectUpdate)
              .eq("workspace_id", workspaceId)
              .eq("client_ref_id", r.id)
              .eq("owner_id", auth.userId!);
          }

          if (r.phoneE164) {
            const digits10 = r.phoneE164.replace(/^\+1/, "");
            await admin
              .from("cell_prospects")
              .update(prospectUpdate)
              .eq("owner_id", auth.userId!)
              .or(
                `phone_e164.eq.${r.phoneE164},phone.ilike.%${digits10.slice(0, 3)}%${digits10.slice(3, 6)}%${digits10.slice(6)}%`
              );
          }
        })
    );

    const cacheHits = normalizedItems.filter(
      (i) => i.e164 && cacheByE164.has(i.e164)
    ).length;

    return NextResponse.json({
      results,
      summary: {
        totalProcessed: results.length,
        cacheHits,
        liveLookups: billedLookups,
        estimatedCostUsd: Number((billedLookups * 0.004).toFixed(4)),
      },
    });
  } catch (err) {
    console.error("Phone lookup route error:", err);
    return NextResponse.json(
      { error: "Failed to run batch phone lookup." },
      { status: 500 }
    );
  }
}