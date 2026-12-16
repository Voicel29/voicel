import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return { url, anonKey, serviceKey };
}

async function resolveAuthenticatedUser(req: NextRequest): Promise<{
  db: SupabaseClient | null;
  userId: string | null;
  email: string | null;
  error?: string;
}> {
  const { url, anonKey, serviceKey } = getSupabaseEnv();
  if (!url || (!anonKey && !serviceKey)) {
    return {
      db: null,
      userId: null,
      email: null,
      error: "Supabase environment variables are not configured.",
    };
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      db: null,
      userId: null,
      email: null,
      error: "Sign in to top up your cloud Usage Wallet.",
    };
  }

  const verifyClient = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: authError,
  } = await verifyClient.auth.getUser(token);

  if (authError || !user) {
    return {
      db: null,
      userId: null,
      email: null,
      error: authError?.message || "Invalid or expired session.",
    };
  }

  const db = serviceKey
    ? verifyClient
    : createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

  return {
    db,
    userId: user.id,
    email: user.email || null,
  };
}

async function ensureStripeCustomer(params: {
  stripeSecret: string;
  existingCustomerId: string | null;
  email: string | null;
  userId: string;
  workspaceId: string;
  cellName: string;
}): Promise<string | null> {
  if (params.existingCustomerId) {
    return params.existingCustomerId;
  }

  const form = new URLSearchParams();
  if (params.email) form.set("email", params.email);
  form.set("name", params.cellName);
  form.set("metadata[user_id]", params.userId);
  form.set("metadata[workspace_id]", params.workspaceId);

  const res = await fetch("https://api.stripe.com/v1/customers", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.stripeSecret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (res.ok && data.id) {
    return String(data.id);
  }
  return null;
}

// ----------------------------------------------------------------------------
// GET /api/stripe/wallet-topup — Preset amounts & configuration check
// ----------------------------------------------------------------------------
export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: Boolean(process.env.STRIPE_SECRET_KEY),
    presetsUsd: [25, 50, 100, 250],
    rates: {
      zoeVoicePerMinUsd: 0.24,
      rentedLocalCellMonthlyUsd: 4.5,
    },
  });
}

// ----------------------------------------------------------------------------
// POST /api/stripe/wallet-topup
// Body: { amountUsd: 25 | 50 | 100 | 250, workspaceId?: string, enableAutoRecharge?: boolean, returnPath?: string }
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const stripeSecret = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!stripeSecret) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          "STRIPE_SECRET_KEY is not configured yet. Add STRIPE_SECRET_KEY to .env.local and Vercel to enable live Stripe Wallet Top-Ups.",
      },
      { status: 503 }
    );
  }

  const { db, userId, email, error } = await resolveAuthenticatedUser(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const rawAmount = Number(body.amountUsd ?? body.amount ?? 50);
  const amountUsd = Math.min(2500, Math.max(10, Math.round(rawAmount)));
  const amountCents = amountUsd * 100;
  const enableAutoRecharge = body.enableAutoRecharge !== false;
  const returnPath = String(body.returnPath || "/zoe").startsWith("/")
    ? String(body.returnPath || "/zoe")
    : "/zoe";

  // Resolve target Living Cell (requested UUID or user's primary House Cell)
  let targetWorkspaceId = String(body.workspaceId || "").trim();
  let cellName = "Voicel Living Cell";

  if (isUuid(targetWorkspaceId)) {
    const { data: cell } = await db
      .from("living_cells")
      .select("id, name")
      .eq("id", targetWorkspaceId)
      .eq("owner_id", userId)
      .maybeSingle();

    if (!cell) {
      return NextResponse.json(
        { ok: false, error: "Living Cell workspace not found." },
        { status: 404 }
      );
    }
    cellName = String(cell.name || cellName);
  } else {
    const { data: houseCell } = await db
      .from("living_cells")
      .select("id, name")
      .eq("owner_id", userId)
      .order("is_house", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!houseCell?.id) {
      return NextResponse.json(
        { ok: false, error: "No Living Cell workspace found for your account." },
        { status: 404 }
      );
    }
    targetWorkspaceId = String(houseCell.id);
    cellName = String(houseCell.name || cellName);
  }

  // Ensure wallet row exists and fetch any saved stripe_customer_id
  const { data: wallet } = await db
    .from("cell_wallets")
    .select("stripe_customer_id")
    .eq("workspace_id", targetWorkspaceId)
    .eq("owner_id", userId)
    .maybeSingle();

  const stripeCustomerId = await ensureStripeCustomer({
    stripeSecret,
    existingCustomerId: wallet?.stripe_customer_id
      ? String(wallet.stripe_customer_id)
      : null,
    email,
    userId,
    workspaceId: targetWorkspaceId,
    cellName,
  });

  if (stripeCustomerId) {
    await db.from("cell_wallets").upsert(
      {
        workspace_id: targetWorkspaceId,
        owner_id: userId,
        stripe_customer_id: stripeCustomerId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "workspace_id" }
    );
  }

  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const baseAppUrl =
    (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "") ||
    (host ? `${proto}://${host}` : "https://voicel.xyz");

  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set(
    "success_url",
    `${baseAppUrl}${returnPath}?wallet_topup=success&amount=${amountUsd}&session_id={CHECKOUT_SESSION_ID}`
  );
  params.set("cancel_url", `${baseAppUrl}${returnPath}?wallet_topup=cancelled`);

  if (stripeCustomerId) {
    params.set("customer", stripeCustomerId);
  } else if (email) {
    params.set("customer_email", email);
  }

  // Save card for future automatic off-session recharges below $25 threshold!
  params.set("payment_intent_data[setup_future_usage]", "off_session");
  params.set("payment_intent_data[metadata][checkout_kind]", "wallet_topup");
  params.set(
    "payment_intent_data[metadata][workspace_id]",
    targetWorkspaceId
  );
  params.set("payment_intent_data[metadata][user_id]", userId);
  params.set(
    "payment_intent_data[metadata][topup_amount_usd]",
    String(amountUsd)
  );

  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set(
    "line_items[0][price_data][unit_amount]",
    String(amountCents)
  );
  params.set(
    "line_items[0][price_data][product_data][name]",
    `Voicel Usage Wallet Credit (+$${amountUsd}.00)`
  );
  params.set(
    "line_items[0][price_data][product_data][description]",
    `Funds AI Zoe <15s Speed-to-Lead Voice Minutes ($0.24/min) & Rented Local Cell Lines ($4.50/mo) for ${cellName}`
  );

  params.set("metadata[checkout_kind]", "wallet_topup");
  params.set("metadata[workspace_id]", targetWorkspaceId);
  params.set("metadata[user_id]", userId);
  params.set("metadata[topup_amount_usd]", String(amountUsd));
  params.set(
    "metadata[enable_auto_recharge]",
    enableAutoRecharge ? "true" : "false"
  );

  const stripeRes = await fetch(
    "https://api.stripe.com/v1/checkout/sessions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      cache: "no-store",
    }
  );

  const stripeData = await stripeRes.json().catch(() => ({}));
  if (!stripeRes.ok || !stripeData.url) {
    return NextResponse.json(
      {
        ok: false,
        error:
          stripeData?.error?.message ||
          `Stripe Wallet Top-Up failed (HTTP ${stripeRes.status})`,
      },
      { status: stripeRes.status }
    );
  }

  return NextResponse.json({
    ok: true,
    sessionId: String(stripeData.id),
    url: String(stripeData.url),
    workspaceId: targetWorkspaceId,
    amountUsd,
  });
}