import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

function getServiceSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) return false;

  const parts = signatureHeader.split(",").map((p) => p.trim());
  let timestamp = "";
  const v1Signatures: string[] = [];

  for (const part of parts) {
    const [k, v] = part.split("=");
    if (k === "t" && v) timestamp = v;
    if (k === "v1" && v) v1Signatures.push(v);
  }

  if (!timestamp || v1Signatures.length === 0) return false;

  const tsNum = Number(timestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > 300) {
    return false; // Reject events older than 5 minutes
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac("sha256", webhookSecret)
    .update(signedPayload, "utf8")
    .digest("hex");

  for (const candidate of v1Signatures) {
    try {
      if (
        candidate.length === expectedSig.length &&
        crypto.timingSafeEqual(
          Buffer.from(candidate, "hex"),
          Buffer.from(expectedSig, "hex")
        )
      ) {
        return true;
      }
    } catch {
      // Continue checking other v1 signatures
    }
  }

  return false;
}

async function fetchStripePaymentIntentMethod(
  paymentIntentId: string,
  stripeSecret: string
): Promise<string | null> {
  if (!paymentIntentId || !stripeSecret) return null;
  try {
    const res = await fetch(
      `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(
        paymentIntentId
      )}`,
      {
        headers: { Authorization: `Bearer ${stripeSecret}` },
        cache: "no-store",
      }
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.payment_method) {
      return typeof data.payment_method === "string"
        ? data.payment_method
        : String(data.payment_method.id || "");
    }
  } catch {
    // Ignore
  }
  return null;
}

async function runLowBalanceAutoRechargeSweep(
  db: SupabaseClient,
  stripeSecret: string,
  targetWorkspaceId?: string
): Promise<{ checked: number; recharged: number }> {
  if (!stripeSecret) return { checked: 0, recharged: 0 };

  let query = db
    .from("cell_wallets")
    .select("*")
    .eq("auto_recharge_enabled", true)
    .not("stripe_customer_id", "is", null)
    .not("stripe_default_payment_method", "is", null)
    .limit(25);

  if (targetWorkspaceId && isUuid(targetWorkspaceId)) {
    query = query.eq("workspace_id", targetWorkspaceId);
  }

  const { data: wallets } = await query;
  const rows = wallets || [];
  let recharged = 0;

  for (const w of rows) {
    const balance = Number(w.balance_usd ?? 0);
    const threshold = Number(w.recharge_threshold_usd ?? 25);
    const rechargeUsd = Math.max(10, Number(w.recharge_amount_usd ?? 50));

    if (balance >= threshold) continue;

    const params = new URLSearchParams();
    params.set("amount", String(Math.round(rechargeUsd * 100)));
    params.set("currency", "usd");
    params.set("customer", String(w.stripe_customer_id));
    params.set("payment_method", String(w.stripe_default_payment_method));
    params.set("off_session", "true");
    params.set("confirm", "true");
    params.set(
      "description",
      `Voicel Usage Wallet Auto-Recharge (+$${rechargeUsd.toFixed(2)})`
    );
    params.set("metadata[checkout_kind]", "wallet_auto_recharge");
    params.set("metadata[workspace_id]", String(w.workspace_id));
    params.set("metadata[user_id]", String(w.owner_id));

    try {
      const piRes = await fetch("https://api.stripe.com/v1/payment_intents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeSecret}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });
      const piData = await piRes.json().catch(() => ({}));

      if (piRes.ok && piData.status === "succeeded") {
        const nextBalance = Number((balance + rechargeUsd).toFixed(4));
        await db
          .from("cell_wallets")
          .update({
            balance_usd: nextBalance,
            updated_at: new Date().toISOString(),
          })
          .eq("workspace_id", w.workspace_id);
        recharged++;
      }
    } catch {
      // Skip failed card and continue sweep
    }
  }

  return { checked: rows.length, recharged };
}

// ----------------------------------------------------------------------------
// GET /api/webhooks/stripe
// Health check OR Vercel Cron auto-recharge sweep (?action=auto_recharge)
// ----------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const action = req.nextUrl.searchParams.get("action") || "";

  if (action === "auto_recharge") {
    const cronSecret = (process.env.CRON_SECRET || "").trim();
    const authHeader = req.headers.get("authorization") || "";
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized cron sweep." },
        { status: 401 }
      );
    }

    const db = getServiceSupabase();
    const stripeSecret = (process.env.STRIPE_SECRET_KEY || "").trim();
    if (!db || !stripeSecret) {
      return NextResponse.json(
        { ok: false, error: "Supabase or Stripe secret key missing." },
        { status: 500 }
      );
    }

    const workspaceId = req.nextUrl.searchParams.get("workspaceId") || "";
    const summary = await runLowBalanceAutoRechargeSweep(
      db,
      stripeSecret,
      workspaceId
    );
    return NextResponse.json({ ok: true, ...summary });
  }

  return NextResponse.json({
    ok: true,
    webhook: "/api/webhooks/stripe",
    configured: Boolean(
      process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET
    ),
  });
}

// ----------------------------------------------------------------------------
// POST /api/webhooks/stripe
// Processes verified Stripe webhook events:
//   - checkout.session.completed (Subscriptions + Wallet Top-Ups)
//   - customer.subscription.updated / deleted
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sigHeader = req.headers.get("stripe-signature");
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
  const stripeSecret = (process.env.STRIPE_SECRET_KEY || "").trim();

  if (webhookSecret) {
    const valid = verifyStripeWebhookSignature(
      rawBody,
      sigHeader,
      webhookSecret
    );
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: "Invalid Stripe webhook signature." },
        { status: 400 }
      );
    }
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON webhook body." },
      { status: 400 }
    );
  }

  const db = getServiceSupabase();
  if (!db) {
    return NextResponse.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY not configured." },
      { status: 500 }
    );
  }

  const eventType = String(event.type || "");
  const dataWrapper =
    (event.data && typeof event.data === "object"
      ? (event.data as Record<string, unknown>)
      : null) || {};
  const obj =
    (dataWrapper.object && typeof dataWrapper.object === "object"
      ? (dataWrapper.object as Record<string, unknown>)
      : null) || {};
  const metadata =
    (obj.metadata && typeof obj.metadata === "object"
      ? (obj.metadata as Record<string, string>)
      : null) || {};

  // ==========================================================================
  // 1. CHECKOUT SESSION COMPLETED (Subscription OR Usage Wallet Top-Up)
  // ==========================================================================
  if (eventType === "checkout.session.completed") {
    const checkoutKind = String(metadata.checkout_kind || "");
    const userId = String(metadata.user_id || "");
    const workspaceId = String(metadata.workspace_id || "");
    const stripeCustomerId = obj.customer ? String(obj.customer) : null;

    // 1A. Usage Wallet Credit Top-Up (+$25 / +$50 / +$100 / +$250)
    if (checkoutKind === "wallet_topup" && isUuid(workspaceId)) {
      const amountTotalCents = Number(obj.amount_total ?? 0);
      const topupUsd =
        Number(metadata.topup_amount_usd || 0) ||
        Number((amountTotalCents / 100).toFixed(2));
      const enableAuto = metadata.enable_auto_recharge === "true";

      const paymentIntentId = obj.payment_intent
        ? String(obj.payment_intent)
        : "";
      const savedPaymentMethod = paymentIntentId
        ? await fetchStripePaymentIntentMethod(paymentIntentId, stripeSecret)
        : null;

      const { data: existingWallet } = await db
        .from("cell_wallets")
        .select("balance_usd, owner_id")
        .eq("workspace_id", workspaceId)
        .maybeSingle();

      const resolvedOwner =
        (existingWallet?.owner_id && String(existingWallet.owner_id)) || userId;

      if (resolvedOwner && isUuid(resolvedOwner)) {
        const currentBal = Number(existingWallet?.balance_usd ?? 0);
        const nextBal = Number((currentBal + topupUsd).toFixed(4));

        await db.from("cell_wallets").upsert(
          {
            workspace_id: workspaceId,
            owner_id: resolvedOwner,
            balance_usd: nextBal,
            ...(stripeCustomerId
              ? { stripe_customer_id: stripeCustomerId }
              : {}),
            ...(savedPaymentMethod
              ? { stripe_default_payment_method: savedPaymentMethod }
              : {}),
            ...(enableAuto ? { auto_recharge_enabled: true } : {}),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "workspace_id" }
        );
      }

      return NextResponse.json({
        ok: true,
        fulfilled: "wallet_topup",
        workspaceId,
        creditedUsd: topupUsd,
      });
    }

    // 1B. SaaS Plan Subscription ($697 Growth / $997 Scale / $1,997 Agency)
    const rawPlan = String(metadata.plan_tier || "growth").toLowerCase();
    const planTier = ["growth", "scale", "agency"].includes(rawPlan)
      ? rawPlan
      : "growth";

    if (isUuid(userId)) {
      await db
        .from("living_cells")
        .update({ plan_tier: planTier, status: "active" })
        .eq("owner_id", userId);

      if (stripeCustomerId && isUuid(workspaceId)) {
        await db
          .from("cell_wallets")
          .update({
            stripe_customer_id: stripeCustomerId,
            updated_at: new Date().toISOString(),
          })
          .eq("workspace_id", workspaceId);
      }
    } else if (isUuid(workspaceId)) {
      await db
        .from("living_cells")
        .update({ plan_tier: planTier, status: "active" })
        .eq("id", workspaceId);
    }

    return NextResponse.json({
      ok: true,
      fulfilled: "subscription",
      planTier,
    });
  }

  // ==========================================================================
  // 2. SUBSCRIPTION PLAN CHANGE OR CANCELLATION
  // ==========================================================================
  if (
    eventType === "customer.subscription.updated" ||
    eventType === "customer.subscription.deleted"
  ) {
    const userId = String(metadata.user_id || "");
    const workspaceId = String(metadata.workspace_id || "");
    const subStatus = String(obj.status || "");

    const isActive =
      eventType !== "customer.subscription.deleted" &&
      ["active", "trialing", "past_due"].includes(subStatus);

    const rawPlan = String(metadata.plan_tier || "growth").toLowerCase();
    const nextTier = isActive
      ? ["growth", "scale", "agency"].includes(rawPlan)
        ? rawPlan
        : "growth"
      : "starter";

    if (isUuid(userId)) {
      await db
        .from("living_cells")
        .update({ plan_tier: nextTier })
        .eq("owner_id", userId);
    } else if (isUuid(workspaceId)) {
      await db
        .from("living_cells")
        .update({ plan_tier: nextTier })
        .eq("id", workspaceId);
    }

    return NextResponse.json({
      ok: true,
      subscriptionSynced: nextTier,
    });
  }

  return NextResponse.json({ ok: true, received: eventType });
}