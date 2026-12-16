import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function signTwilioAccessToken(params: {
  accountSid: string;
  apiKeySid: string;
  apiKeySecret: string;
  twimlAppSid: string;
  identity: string;
  ttlSeconds?: number;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const ttl = params.ttlSeconds ?? 3600;

  const header = {
    cty: "twilio-fpa;v=1",
    typ: "JWT",
    alg: "HS256",
  };

  const payload = {
    jti: `${params.apiKeySid}-${now}-${Math.random().toString(36).slice(2, 8)}`,
    iss: params.apiKeySid,
    sub: params.accountSid,
    iat: now,
    nbf: now,
    exp: now + ttl,
    grants: {
      identity: params.identity,
      voice: {
        incoming: { allow: true },
        outgoing: {
          application_sid: params.twimlAppSid,
        },
      },
    },
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto
    .createHmac("sha256", params.apiKeySecret)
    .update(signingInput)
    .digest();

  return `${signingInput}.${base64UrlEncode(signature)}`;
}

async function resolveIdentity(req: NextRequest): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  const authHeader = req.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (url && (serviceKey || anonKey) && bearer) {
    try {
      const sb = createClient(url, serviceKey || anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const {
        data: { user },
      } = await sb.auth.getUser(bearer);
      if (user?.id) {
        return `voicel_${user.id.replace(/[^a-zA-Z0-9_]/g, "")}`;
      }
    } catch {
      // Fallback to guest identity below
    }
  }

  const queryIdentity = req.nextUrl.searchParams.get("identity") || "";
  const cleaned = queryIdentity.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 48);
  return cleaned || "voicel_rep_arnold";
}

export async function GET(req: NextRequest) {
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const apiKeySid = (process.env.TWILIO_API_KEY_SID || "").trim();
  const apiKeySecret = (process.env.TWILIO_API_KEY_SECRET || "").trim();
  const twimlAppSid = (process.env.TWILIO_TWIML_APP_SID || "").trim();
  const defaultFrom = (process.env.TWILIO_FROM_NUMBER || "").trim();

  if (!accountSid || !apiKeySid || !apiKeySecret || !twimlAppSid) {
    return NextResponse.json({
      ok: true,
      configured: false,
      missing: [
        !accountSid ? "TWILIO_ACCOUNT_SID" : null,
        !apiKeySid ? "TWILIO_API_KEY_SID" : null,
        !apiKeySecret ? "TWILIO_API_KEY_SECRET" : null,
        !twimlAppSid ? "TWILIO_TWIML_APP_SID" : null,
      ].filter(Boolean),
      hint: "Add TWILIO_API_KEY_SID, TWILIO_API_KEY_SECRET, and TWILIO_TWIML_APP_SID to enable live Browser WebRTC headset audio.",
    });
  }

  const identity = await resolveIdentity(req);
  const ttlSeconds = 3600;

  const token = signTwilioAccessToken({
    accountSid,
    apiKeySid,
    apiKeySecret,
    twimlAppSid,
    identity,
    ttlSeconds,
  });

  return NextResponse.json({
    ok: true,
    configured: true,
    token,
    identity,
    defaultFrom,
    expiresIn: ttlSeconds,
  });
}