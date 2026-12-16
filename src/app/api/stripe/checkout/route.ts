import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

type PlanTier = "growth" | "scale" | "agency";
type BillingInterval = "monthly" | "annual";

interface PlanDefinition {
  tier: PlanTier;
  name: string;
  description: string;
  monthlyCents: number;
  annualTotalCents: number; // 12 months with -15% annual discount applied
  envMonthlyPriceKey: string;
  envAnnualPriceKey: string;
}

const VOICEL_PLANS: Record<PlanTier, PlanDefinition> = {
  growth: {
    tier: "growth",
    name: "Voicel Growth Cell",
    description:
      "1 Living Cell Workspace · 6-Channel AI Blitz Studio · Power Dialer · Sub-15s AI Zoe Included",
    monthlyCents: 69700, // $697/mo
    annualTotalCents: 710900, // ~$592.42/mo billed annually (-15%)
    envMonthlyPriceKey: "STRIPE_PRICE_GROWTH_MONTHLY",
    envAnnualPriceKey: "STRIPE_PRICE_GROWTH_ANNUAL",
  },
  scale: {
    tier: "scale",
    name: "Voicel Scale Cell",
    description:
      "High-Velocity Multi-Rep Cell · Priority Local Caller ID Pool · Batch 25 Gemini AI Cooker · AI Zoe Included",
    monthlyCents: 99700, // $997/mo
    annualTotalCents: 1016900, // ~$847.42/mo billed annually (-15%)
    envMonthlyPriceKey: "STRIPE_PRICE_SCALE_MONTHLY",
    envAnnualPriceKey: "STRIPE_PRICE_SCALE_ANNUAL",
  },
  agency: {
    tier: "agency",
    name: "Voicel Agency Multi-Cell OS",
    description:
      "Unlimited Isolated Client Cells · 1-Click Cell Swap & Blueprint Cloning · Per-Client Offer Nucleus & AI Zoe",
    monthlyCents: 199700, // $1,997/mo
    annualTotalCents: 2036900, // ~$1,697.42/mo billed annually (-15%)
    envMonthlyPriceKey: "STRIPE_PRICE_AGENCY_MONTHLY",
    envAnnualPriceKey: "STRIPE_PRICE_AGENCY_ANNUAL",
  },
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

async function resolveOptionalUser(req: NextRequest): Promise<{
  userId: string | null;
  email: string | null;
  stripeCustomerId: string | null;
  defaultWorkspaceId: string | null;
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!url || (!anonKey && !serviceKey) || !token) {
    return {
      userId: null,
      email: null,
      stripeCustomerId: null,
      defaultWorkspaceId: null,
    };
  }

  const db = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(serviceKey
      ? {}
      : { global: { headers: { Authorization: `Bearer ${token}` } } }),
  });

  const {
    data: { user },
  } = await db.auth.getUser(token);

  if (!user) {
    return {
      userId: null,
      email: null,
      stripeCustomerId: null,
      defaultWorkspaceId: null,
    };
  }

  const { data: houseCell } = await db
    .from("living_cells")
    .select("id")
    .eq("owner_id", user.id)
    .order("is_house", { ascending: false })
    .limit(1)
    .maybeSingle();

  let stripeCustomerId: string | null = null;
  if (houseCell?.id) {
    const { data: wallet } = await db
      .from("cell_wallets")
      .select("stripe_customer_id")
      .eq("workspace_id", houseCell.id)
      .maybeSingle();
    if (wallet?.stripe_customer_id) {
      stripeCustomerId = String(wallet.stripe_customer_id);
    }
  }

  return {
    userId: user.id,
    email: user.email || null,
    stripeCustomerId,
    defaultWorkspaceId: houseCell?.id ? String(houseCell.id) : null,
  };
}

// ----------------------------------------------------------------------------
// GET /api/stripe/checkout — Plan catalog & Stripe configuration status
// ----------------------------------------------------------------------------
export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: Boolean(process.env.STRIPE_SECRET_KEY),
    plans: Object.values(VOICEL_PLANS).map((p) => ({
      tier: p.tier,
      name: p.name,
      monthlyUsd: p.monthlyCents / 100,
      annualTotalUsd: p.annualTotalCents / 100,
      annualEffectiveMonthlyUsd: Math.round(p.annualTotalCents / 12 / 100),
    })),
  });
}

// ----------------------------------------------------------------------------
// POST /api/stripe/checkout
// Body: { planTier: "growth" | "scale" | "agency", billing?: "monthly" | "annual", workspaceId?, email? }
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const rawTier = String(body.planTier || body.plan || "growth").toLowerCase();
  const planTier: PlanTier =
    rawTier === "scale" || rawTier === "agency" ? rawTier : "growth";

  const rawBilling = String(
    body.billing || body.interval || "monthly"
  ).toLowerCase();
  const billing: BillingInterval =
    rawBilling === "annual" || rawBilling === "yearly" ? "annual" : "monthly";

  const plan = VOICEL_PLANS[planTier];
  const userCtx = await resolveOptionalUser(req);

  const workspaceId = isUuid(String(body.workspaceId || ""))
    ? String(body.workspaceId)
    : userCtx.defaultWorkspaceId || "";
  const customerEmail =
    String(body.email || "").trim() || userCtx.email || "";

  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const baseAppUrl =
    (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "") ||
    (host ? `${proto}://${host}` : "https://voicel.xyz");

  const stripeSecret = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!stripeSecret) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          "STRIPE_SECRET_KEY is not set yet. Add STRIPE_SECRET_KEY to .env.local and Vercel Environment Variables to launch live Stripe Checkout.",
      },
      { status: 503 }
    );
  }

  const configuredPriceId =
    billing === "annual"
      ? (process.env[plan.envAnnualPriceKey] || "").trim()
      : (process.env[plan.envMonthlyPriceKey] || "").trim();

  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set(
    "success_url",
    `${baseAppUrl}/dashboard?checkout=success&plan=${plan.tier}&session_id={CHECKOUT_SESSION_ID}`
  );
  params.set("cancel_url", `${baseAppUrl}/pricing?checkout=cancelled`);
  params.set("allow_promotion_codes", "true");
  params.set("billing_address_collection", "auto");

  if (userCtx.stripeCustomerId) {
    params.set("customer", userCtx.stripeCustomerId);
  } else if (customerEmail) {
    params.set("customer_email", customerEmail);
  }

  if (configuredPriceId) {
    params.set("line_items[0][price]", configuredPriceId);
    params.set("line_items[0][quantity]", "1");
  } else {
    const unitAmount =
      billing === "annual" ? plan.annualTotalCents : plan.monthlyCents;
    const recurringInterval = billing === "annual" ? "year" : "month";

    params.set("line_items[0][quantity]", "1");
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][unit_amount]", String(unitAmount));
    params.set(
      "line_items[0][price_data][recurring][interval]",
      recurringInterval
    );
    params.set(
      "line_items[0][price_data][product_data][name]",
      `${plan.name} (${billing === "annual" ? "Annual -15%" : "Monthly"})`
    );
    params.set(
      "line_items[0][price_data][product_data][description]",
      plan.description
    );
  }

  // Attach metadata for /api/webhooks/stripe reconciliation
  params.set("metadata[checkout_kind]", "subscription");
  params.set("metadata[plan_tier]", plan.tier);
  params.set("metadata[billing_interval]", billing);
  if (userCtx.userId) params.set("metadata[user_id]", userCtx.userId);
  if (workspaceId) params.set("metadata[workspace_id]", workspaceId);

  params.set("subscription_data[metadata][plan_tier]", plan.tier);
  params.set("subscription_data[metadata][billing_interval]", billing);
  if (userCtx.userId) {
    params.set("subscription_data[metadata][user_id]", userCtx.userId);
  }
  if (workspaceId) {
    params.set("subscription_data[metadata][workspace_id]", workspaceId);
  }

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
          `Stripe Checkout failed (HTTP ${stripeRes.status})`,
      },
      { status: stripeRes.status }
    );
  }

  return NextResponse.json({
    ok: true,
    sessionId: String(stripeData.id),
    url: String(stripeData.url),
    planTier: plan.tier,
    billing,
  });
}