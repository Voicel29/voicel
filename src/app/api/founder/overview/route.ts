import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const FOUNDER_EMAIL = "getvoicel@gmail.com";
const STRIPE_SYNC_COOLDOWN_MS = 90_000;

let lastStripeSyncEpochMs = 0;

type TimeWindow = "day" | "week" | "month" | "year" | "lifetime";
type PlanTier = "agency" | "scale" | "growth" | "lifetime" | "free";

interface StripeListResponse<T> {
  data?: T[];
  error?: { message?: string };
}

interface StripeSubscriptionItem {
  price?: {
    unit_amount?: number | null;
    recurring?: {
      interval?: "day" | "week" | "month" | "year";
      interval_count?: number;
    } | null;
  } | null;
  quantity?: number | null;
}

interface StripeExpandedCustomer {
  id?: string;
  email?: string | null;
  name?: string | null;
}

interface StripeSubscriptionObj {
  id: string;
  status: string;
  customer: string | StripeExpandedCustomer | null;
  metadata?: Record<string, string>;
  items?: {
    data?: StripeSubscriptionItem[];
  };
}

interface StripeBalanceTxObj {
  fee?: number;
}

interface StripeChargeObj {
  id: string;
  amount: number;
  paid: boolean;
  status: string;
  created: number;
  customer: string | StripeExpandedCustomer | null;
  invoice?: string | null;
  receipt_email?: string | null;
  description?: string | null;
  failure_message?: string | null;
  billing_details?: {
    email?: string | null;
    name?: string | null;
  } | null;
  balance_transaction?: string | StripeBalanceTxObj | null;
  metadata?: Record<string, string>;
}

interface BillingLookupRow {
  user_id: string;
  email: string | null;
  tier: string | null;
  stripe_customer_id: string | null;
  lifetime_license_paid_usd: number | null;
}

function getSupabaseEnv() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return { url, anonKey, serviceKey };
}

function normalizeWindow(raw: string | null): TimeWindow {
  const val = (raw || "month").trim().toLowerCase();
  if (
    val === "day" ||
    val === "week" ||
    val === "month" ||
    val === "year" ||
    val === "lifetime"
  ) {
    return val;
  }
  return "month";
}

function inferTierFromMonthlyUsd(monthlyUsd: number): {
  tier: PlanTier;
  mrrUsd: number;
} {
  if ([677, 797, 1997, 8124, 20369].includes(Math.round(monthlyUsd)) || monthlyUsd >= 1500) {
    return { tier: "agency", mrrUsd: Math.round(monthlyUsd) };
  }
  if ([422, 497, 997, 5064, 10169].includes(Math.round(monthlyUsd)) || monthlyUsd >= 850) {
    return { tier: "scale", mrrUsd: Math.round(monthlyUsd) };
  }
  if ([252, 297, 697, 3024, 7109].includes(Math.round(monthlyUsd)) || monthlyUsd >= 400) {
    return { tier: "growth", mrrUsd: Math.round(monthlyUsd) };
  }
  return { tier: "free", mrrUsd: 0 };
}

function computeSubscriptionMonthlyUsd(sub: StripeSubscriptionObj): number {
  const items = sub.items?.data || [];
  let totalMonthly = 0;

  for (const item of items) {
    const unitCents = item.price?.unit_amount ?? 0;
    const qty = item.quantity ?? 1;
    const amountUsd = (unitCents / 100) * qty;
    const interval = item.price?.recurring?.interval || "month";
    const intervalCount = Math.max(
      1,
      item.price?.recurring?.interval_count || 1
    );

    if (interval === "year") {
      totalMonthly += amountUsd / (12 * intervalCount);
    } else if (interval === "week") {
      totalMonthly += (amountUsd * 52) / (12 * intervalCount);
    } else if (interval === "day") {
      totalMonthly += (amountUsd * 30) / intervalCount;
    } else {
      totalMonthly += amountUsd / intervalCount;
    }
  }

  return Number(totalMonthly.toFixed(2));
}

async function verifyFounderRequest(req: NextRequest): Promise<{
  status: 200 | 401 | 403 | 500;
  error?: string;
  rpcClient: SupabaseClient | null;
  adminDb: SupabaseClient | null;
}> {
  const { url, anonKey, serviceKey } = getSupabaseEnv();
  if (!url || (!anonKey && !serviceKey)) {
    return {
      status: 500,
      error: "Supabase environment variables are not configured.",
      rpcClient: null,
      adminDb: null,
    };
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      status: 401,
      error: "Missing Bearer session token.",
      rpcClient: null,
      adminDb: null,
    };
  }

  const verifyClient = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: authErr,
  } = await verifyClient.auth.getUser(token);

  if (authErr || !user) {
    return {
      status: 401,
      error: authErr?.message || "Invalid or expired session.",
      rpcClient: null,
      adminDb: null,
    };
  }

  const callerEmail = (user.email || "").trim().toLowerCase();
  if (callerEmail !== FOUNDER_EMAIL) {
    return {
      status: 403,
      error: `403 Forbidden: Founder HQ is strictly locked to ${FOUNDER_EMAIL}.`,
      rpcClient: null,
      adminDb: null,
    };
  }

  const adminDb = serviceKey
    ? createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

  const rpcClient =
    adminDb ||
    createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

  return {
    status: 200,
    rpcClient,
    adminDb,
  };
}

// ----------------------------------------------------------------------------
// Optional Live Stripe Reconciliation (Subscriptions + Recent Charges)
// Runs cleanly when STRIPE_SECRET_KEY + SUPABASE_SERVICE_ROLE_KEY exist
// ----------------------------------------------------------------------------
async function reconcileStripeToSupabase(
  adminDb: SupabaseClient,
  stripeSecret: string
): Promise<{ syncedSubscriptions: number; syncedCharges: number }> {
  let syncedSubscriptions = 0;
  let syncedCharges = 0;

  const { data: billingRows } = await adminDb
    .from("user_billing")
    .select(
      "user_id, email, tier, stripe_customer_id, lifetime_license_paid_usd"
    );

  const rows = (billingRows || []) as BillingLookupRow[];
  if (rows.length === 0) {
    return { syncedSubscriptions, syncedCharges };
  }

  const byEmail = new Map<string, BillingLookupRow>();
  const byCustomerId = new Map<string, BillingLookupRow>();
  const byUserId = new Map<string, BillingLookupRow>();

  for (const row of rows) {
    byUserId.set(row.user_id, row);
    if (row.email) {
      byEmail.set(row.email.trim().toLowerCase(), row);
    }
    if (row.stripe_customer_id) {
      byCustomerId.set(row.stripe_customer_id.trim(), row);
    }
  }

  // Also map stripe_customer_id stored on cell_wallets
  const { data: walletCustRows } = await adminDb
    .from("cell_wallets")
    .select("owner_id, stripe_customer_id")
    .not("stripe_customer_id", "is", null);

  for (const wc of walletCustRows || []) {
    const custId = String(wc.stripe_customer_id || "").trim();
    const ownerRow = byUserId.get(String(wc.owner_id || ""));
    if (custId && ownerRow && !byCustomerId.has(custId)) {
      byCustomerId.set(custId, ownerRow);
    }
  }

  // 1. Reconcile Stripe Subscriptions -> user_billing
  const subRes = await fetch(
    "https://api.stripe.com/v1/subscriptions?status=all&limit=100&expand[]=data.customer",
    {
      headers: { Authorization: `Bearer ${stripeSecret}` },
      cache: "no-store",
    }
  ).catch(() => null);

  if (subRes && subRes.ok) {
    const subPayload = (await subRes
      .json()
      .catch(() => ({}))) as StripeListResponse<StripeSubscriptionObj>;

    for (const sub of subPayload.data || []) {
      const custObj =
        typeof sub.customer === "object" && sub.customer ? sub.customer : null;
      const custId =
        typeof sub.customer === "string"
          ? sub.customer
          : custObj?.id || "";
      const custEmail = (custObj?.email || "").trim().toLowerCase();
      const metaUserId = (sub.metadata?.user_id || "").trim();

      const matched =
        (metaUserId ? byUserId.get(metaUserId) : undefined) ||
        (custId ? byCustomerId.get(custId) : undefined) ||
        (custEmail ? byEmail.get(custEmail) : undefined);

      if (!matched) continue;

      if (custId && !byCustomerId.has(custId)) {
        byCustomerId.set(custId, matched);
      }

      const isActiveLike =
        sub.status === "active" || sub.status === "trialing";
      const isPastDueLike =
        sub.status === "past_due" || sub.status === "unpaid";

      if (!isActiveLike && !isPastDueLike) continue;

      const monthlyUsd = computeSubscriptionMonthlyUsd(sub);
      const metaTier = (sub.metadata?.plan_tier || "").trim().toLowerCase();
      const inferred =
        metaTier === "agency"
          ? { tier: "agency" as PlanTier, mrrUsd: monthlyUsd || 797 }
          : metaTier === "scale"
            ? { tier: "scale" as PlanTier, mrrUsd: monthlyUsd || 497 }
            : metaTier === "growth"
              ? { tier: "growth" as PlanTier, mrrUsd: monthlyUsd || 297 }
              : inferTierFromMonthlyUsd(monthlyUsd);

      if (inferred.tier === "free") continue;

      await adminDb
        .from("user_billing")
        .update({
          tier: inferred.tier,
          mrr_usd: inferred.mrrUsd,
          billing_status: isPastDueLike ? "past_due" : "active",
          stripe_customer_id: custId || matched.stripe_customer_id,
          stripe_subscription_id: sub.id,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", matched.user_id);

      syncedSubscriptions += 1;
    }
  }

  // 2. Reconcile Recent Stripe Charges -> wallet_transactions Money Trail
  const chargesRes = await fetch(
    "https://api.stripe.com/v1/charges?limit=50&expand[]=data.balance_transaction&expand[]=data.customer",
    {
      headers: { Authorization: `Bearer ${stripeSecret}` },
      cache: "no-store",
    }
  ).catch(() => null);

  if (chargesRes && chargesRes.ok) {
    const chargePayload = (await chargesRes
      .json()
      .catch(() => ({}))) as StripeListResponse<StripeChargeObj>;

    const rawCharges = chargePayload.data || [];
    const chargeIds = rawCharges.map((c) => c.id).filter(Boolean);

    const existingRefs = new Set<string>();
    if (chargeIds.length > 0) {
      const { data: existingRows } = await adminDb
        .from("wallet_transactions")
        .select("stripe_reference_id")
        .in("stripe_reference_id", chargeIds);

      for (const r of existingRows || []) {
        if (r.stripe_reference_id) {
          existingRefs.add(String(r.stripe_reference_id));
        }
      }
    }

    const rowsToInsert: Array<Record<string, unknown>> = [];

    for (const ch of rawCharges) {
      if (!ch.id || existingRefs.has(ch.id)) continue;

      const custObj =
        typeof ch.customer === "object" && ch.customer ? ch.customer : null;
      const custId =
        typeof ch.customer === "string"
          ? ch.customer
          : custObj?.id || "";
      const emailCandidate = (
        ch.billing_details?.email ||
        ch.receipt_email ||
        custObj?.email ||
        ""
      )
        .trim()
        .toLowerCase();
      const metaUserId = (ch.metadata?.user_id || "").trim();

      const matched =
        (metaUserId ? byUserId.get(metaUserId) : undefined) ||
        (custId ? byCustomerId.get(custId) : undefined) ||
        (emailCandidate ? byEmail.get(emailCandidate) : undefined);

      if (!matched) continue;

      const grossUsd = Number(((ch.amount || 0) / 100).toFixed(2));
      if (grossUsd <= 0) continue;

      const balTx =
        typeof ch.balance_transaction === "object" && ch.balance_transaction
          ? ch.balance_transaction
          : null;
      const feeUsd =
        ch.status === "failed" || !ch.paid
          ? 0
          : balTx && typeof balTx.fee === "number"
            ? Number((balTx.fee / 100).toFixed(2))
            : Number((grossUsd * 0.029 + 0.3).toFixed(2));

      const checkoutKind = (ch.metadata?.checkout_kind || "").toLowerCase();
      const isAutoRecharge =
        ch.metadata?.auto_recharge === "true" ||
        (ch.description || "").toLowerCase().includes("auto-recharge");

      let direction: "credit" | "info" = "credit";
      let txType = "subscription";
      let label = ch.description || `Stripe Payment ($${grossUsd.toFixed(2)})`;

      if (ch.status === "failed" || !ch.paid) {
        direction = "info";
        txType = "failed_charge";
        label = `Charge Declined ($${grossUsd.toFixed(0)} · ${
          ch.failure_message || "Payment Failed"
        })`;
      } else if (isAutoRecharge) {
        txType = "auto_recharge";
        label = `Usage Wallet Off-Session Auto-Recharge (+$${grossUsd.toFixed(
          0
        )})`;
      } else if (checkoutKind === "wallet_topup" || (!ch.invoice && grossUsd < 500)) {
        txType = "wallet_load";
        label = `Usage Wallet Top-Up (+$${grossUsd.toFixed(0)})`;
      } else if (!ch.invoice && grossUsd >= 1400) {
        txType = "lifetime_license";
        label = `Founding Lifetime OS License ($${grossUsd.toFixed(0)})`;

        if ((matched.tier || "free") === "free") {
          await adminDb
            .from("user_billing")
            .update({
              tier: "lifetime",
              lifetime_license_paid_usd: grossUsd,
              billing_status: "active",
              updated_at: new Date().toISOString(),
            })
            .eq("user_id", matched.user_id);
        }
      } else {
        txType = "subscription";
        label =
          ch.description ||
          `Voicel Subscription Renewal ($${grossUsd.toFixed(0)})`;
      }

      rowsToInsert.push({
        owner_id: matched.user_id,
        direction,
        tx_type: txType,
        amount_usd: grossUsd,
        wholesale_cost_usd: 0,
        stripe_fee_usd: feeUsd,
        units_count: 1,
        label,
        stripe_reference_id: ch.id,
        created_at: new Date(ch.created * 1000).toISOString(),
      });
    }

    if (rowsToInsert.length > 0) {
      const { error: insertErr } = await adminDb
        .from("wallet_transactions")
        .insert(rowsToInsert);
      if (!insertErr) {
        syncedCharges = rowsToInsert.length;
      }
    }
  }

  return { syncedSubscriptions, syncedCharges };
}

// ----------------------------------------------------------------------------
// GET /api/founder/overview?window=month&syncStripe=1
// Strictly locked to verified JWT user.email === "getvoicel@gmail.com"
// ----------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const auth = await verifyFounderRequest(req);
  if (auth.status !== 200 || !auth.rpcClient) {
    return NextResponse.json(
      { ok: false, error: auth.error || "Forbidden" },
      { status: auth.status }
    );
  }

  const windowParam = normalizeWindow(
    req.nextUrl.searchParams.get("window")
  );
  const forceStripeSync =
    req.nextUrl.searchParams.get("syncStripe") === "1" ||
    req.nextUrl.searchParams.get("syncStripe") === "true";

  const stripeSecret = (process.env.STRIPE_SECRET_KEY || "").trim();
  let stripeSyncSummary: {
    attempted: boolean;
    syncedSubscriptions: number;
    syncedCharges: number;
  } = {
    attempted: false,
    syncedSubscriptions: 0,
    syncedCharges: 0,
  };

  const nowMs = Date.now();
  if (
    stripeSecret &&
    auth.adminDb &&
    (forceStripeSync || nowMs - lastStripeSyncEpochMs > STRIPE_SYNC_COOLDOWN_MS)
  ) {
    lastStripeSyncEpochMs = nowMs;
    const synced = await reconcileStripeToSupabase(
      auth.adminDb,
      stripeSecret
    ).catch(() => ({ syncedSubscriptions: 0, syncedCharges: 0 }));

    stripeSyncSummary = {
      attempted: true,
      ...synced,
    };
  }

  const { data: rpcPayload, error: rpcError } = await auth.rpcClient.rpc(
    "get_founder_analytics",
    { p_window: windowParam }
  );

  if (rpcError || !rpcPayload) {
    return NextResponse.json(
      {
        ok: false,
        error:
          rpcError?.message ||
          "Failed to load Founder HQ analytics. Confirm Block 2 SQL was run in Supabase.",
      },
      { status: 500 }
    );
  }

  const payloadObj = rpcPayload as Record<string, unknown>;

  return NextResponse.json({
    ok: true,
    requestedWindow: windowParam,
    generatedAt:
      typeof payloadObj.generatedAt === "string"
        ? payloadObj.generatedAt
        : new Date().toISOString(),
    members: Array.isArray(payloadObj.members) ? payloadObj.members : [],
    ledger: Array.isArray(payloadObj.ledger) ? payloadObj.ledger : [],
    channelSignupTotals:
      payloadObj.channelSignupTotals &&
      typeof payloadObj.channelSignupTotals === "object"
        ? payloadObj.channelSignupTotals
        : {},
    stripeConfigured: Boolean(stripeSecret),
    serviceRoleConfigured: Boolean(auth.adminDb),
    stripeSync: stripeSyncSummary,
  });
}