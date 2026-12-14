import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface OutboundCallRequestBody {
  to?: string;
  from?: string;
  repPhone?: string;
  lineType?: string;
  twimlUrl?: string;
  statusCallbackUrl?: string;
}

interface TwilioCallApiResponse {
  sid?: string;
  status?: string;
  to?: string;
  from?: string;
  message?: string;
  code?: number;
}

const E164_STRICT_REGEX = /^\+[1-9]\d{7,14}$/;

function toE164(raw: string): string | null {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;

  const digits = trimmed.replace(/\D/g, "");
  let candidate: string | null = null;

  if (digits.length === 10) {
    candidate = `+1${digits}`;
  } else if (digits.length === 11 && digits.startsWith("1")) {
    candidate = `+${digits}`;
  } else if (trimmed.startsWith("+") && digits.length >= 8 && digits.length <= 15) {
    candidate = `+${digits}`;
  }

  if (!candidate || !E164_STRICT_REGEX.test(candidate)) {
    return null;
  }
  return candidate;
}

function getDefaultFromE164(): string | null {
  return toE164(
    process.env.TWILIO_DEFAULT_FROM ||
      process.env.TWILIO_VOICE_FROM_NUMBER ||
      ""
  );
}

export async function GET() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const defaultFrom = getDefaultFromE164();
  const repForwardTo = toE164(process.env.TWILIO_REP_FORWARD_TO || "");

  return NextResponse.json({
    ok: true,
    configured: Boolean(accountSid && authToken),
    defaultFrom,
    bridgeConfigured: Boolean(repForwardTo),
    recordMode: "record-from-answer-dual",
  });
}

export async function POST(req: NextRequest) {
  try {
    const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();

    if (!accountSid || !authToken) {
      return NextResponse.json(
        {
          error:
            "Missing TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN in .env.local (using browser preview dialer).",
        },
        { status: 503 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as OutboundCallRequestBody;

    if (body.lineType === "invalid") {
      return NextResponse.json(
        { error: "Blocked outbound call to an invalid phone line." },
        { status: 400 }
      );
    }

    const toE164Num = toE164(body.to || "");
    if (!toE164Num) {
      return NextResponse.json(
        { error: "A valid E.164 recipient `to` phone number is required." },
        { status: 400 }
      );
    }

    const fromE164Num = toE164(body.from || "") || getDefaultFromE164();
    if (!fromE164Num) {
      return NextResponse.json(
        {
          error:
            "Missing valid Twilio Caller ID (`from` or TWILIO_DEFAULT_FROM in .env.local).",
        },
        { status: 400 }
      );
    }

    const repForwardE164 = toE164(
      body.repPhone || process.env.TWILIO_REP_FORWARD_TO || ""
    );
    const resolvedTwimlUrl = (
      body.twimlUrl ||
      process.env.TWILIO_TWIML_URL ||
      ""
    ).trim();
    const resolvedCallbackUrl = (
      body.statusCallbackUrl ||
      process.env.TWILIO_STATUS_CALLBACK_URL ||
      ""
    ).trim();

    const params = new URLSearchParams();

    if (repForwardE164) {
      // Click-to-Call Bridge: rings your rep headset/phone first, then bridges
      // the prospect using your rotated local-presence Caller ID & answer-only audio
      params.set("To", repForwardE164);
      params.set("From", fromE164Num);
      params.set(
        "Twiml",
        `<Response><Dial callerId="${fromE164Num}" answerOnBridge="true" record="record-from-answer-dual">${toE164Num}</Dial></Response>`
      );
    } else if (resolvedTwimlUrl) {
      // Custom TwiML Webhook URL mode
      params.set("To", toE164Num);
      params.set("From", fromE164Num);
      params.set("Url", resolvedTwimlUrl);
      params.set("Record", "true");
      params.set("RecordingChannels", "dual");
    } else {
      // Zero-tunnel inline TwiML fallback
      params.set("To", toE164Num);
      params.set("From", fromE164Num);
      params.set(
        "Twiml",
        `<Response><Pause length="1"/><Say voice="Polly.Matthew">Connecting your Voicel call.</Say><Pause length="60"/></Response>`
      );
      params.set("Record", "true");
      params.set("RecordingChannels", "dual");
    }

    if (resolvedCallbackUrl) {
      params.set("StatusCallback", resolvedCallbackUrl);
      for (const evt of ["initiated", "ringing", "answered", "completed"]) {
        params.append("StatusCallbackEvent", evt);
      }
    }

    const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString(
      "base64"
    );
    const twilioEndpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
      accountSid
    )}/Calls.json`;

    const twilioRes = await fetch(twilioEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: params.toString(),
      cache: "no-store",
    });

    const twilioData = (await twilioRes
      .json()
      .catch(() => ({}))) as TwilioCallApiResponse;

    if (!twilioRes.ok) {
      return NextResponse.json(
        {
          error:
            twilioData.message ||
            `Twilio Voice API error (HTTP ${twilioRes.status})`,
          code: twilioData.code,
        },
        { status: twilioRes.status }
      );
    }

    return NextResponse.json({
      ok: true,
      sid: twilioData.sid,
      status: twilioData.status || "queued",
      to: toE164Num,
      from: fromE164Num,
      bridgedViaRep: Boolean(repForwardE164),
      recordMode: "record-from-answer-dual",
    });
  } catch (err) {
    console.error("Voicel /api/twilio/call error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to initiate outbound call via Twilio.",
      },
      { status: 500 }
    );
  }
}