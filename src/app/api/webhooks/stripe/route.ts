import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  escapeTelegramHtml,
  notifyFounderTelegram,
  notifyUserTelegram,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

function getAppBaseUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://voicel.xyz"
  ).trim();
  return raw.replace(/\/+$/, "");
}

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
    return false;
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

async function resolveWorkspaceAndOwnerLabel(
  db: SupabaseClient,
  workspaceId: string,
  userId: string,
  fallbackEmail: string,
  fallbackName: string
): Promise<{
  ownerId: string;
  email: string;
  customerName: string;
  cellName: string;
}> {
  let ownerId = isUuid(userId) ? userId : "";
  let cellName = "Voicel Living Cell";
  let email = fallbackEmail.trim().toLowerCase();
  let customerName = fallbackName.trim();

  if (isUuid(workspaceId)) {
    const { data: cell } = await db
      .from("living_cells")
      .select("name, owner_id")
      .eq("id", workspaceId)
      .maybeSingle();
    if (cell?.name) cellName = String(cell.name);
    if (!ownerId && cell?.owner_id) ownerId = String(cell.owner_id);
  }

  if (isUuid(ownerId)) {
    try {
      const { data: authData } = await db.auth.admin.getUserById(ownerId);
      if (authData?.user) {
        if (!email && authData.user.email) {
          email = authData.user.email.trim().toLowerCase();
        }
        const meta = (authData.user.user_metadata || {}) as Record<
          string,
          unknown
        >;
        if (!customerName) {
          customerName = String(
            meta.full_name || meta.company_name || meta.name || ""
          ).trim();
        }
        if (
          cellName === "Voicel Living Cell" ||
          cellName === "Voicel House View"
        ) {
          const metaCompany = String(meta.company_name || "").trim();
          if (metaCompany) cellName = metaCompany;
        }
      }
    } catch {
      // Non-fatal
    }
  }

  return {
    ownerId,
    email,
    customerName: customerName || email || "Voicel Member",
    cellName,
  };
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
  const appBase = getAppBaseUrl();

  for (const w of rows) {
    const balance = Number(w.balance_usd ?? 0);
    const threshold = Number(w.recharge_threshold_usd ?? 25);
    const rechargeUsd = Math.max(10, Number(w.recharge_amount_usd ?? 50));

    if (balance >= threshold) continue;

    const wsId = String(w.workspace_id || "");
    const ownerId = String(w.owner_id || "");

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
    params.set("metadata[workspace_id]", wsId);
    params.set("metadata[user_id]", ownerId);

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

      const info = await resolveWorkspaceAndOwnerLabel(
        db,
        wsId,
        ownerId,
        "",
        ""
      );

      if (piRes.ok && piData.status === "succeeded") {
        const nextBalance = Number((balance + rechargeUsd).toFixed(4));
        await db
          .from("cell_wallets")
          .update({
            balance_usd: nextBalance,
            updated_at: new Date().toISOString(),
          })
          .eq("workspace_id", wsId);
        recharged++;

        await notifyUserTelegram({
          userId: info.ownerId || null,
          email: info.email || null,
          category: "billing",
          alsoCopyFounder: true,
          html: [
            `⚡ <b>Usage Wallet Auto-Recharged (+$${rechargeUsd.toFixed(2)})</b>`,
            `🏢 <b>Cell:</b> ${escapeTelegramHtml(info.cellName)}`,
            `👤 <b>Member:</b> ${escapeTelegramHtml(info.customerName)}${
              info.email ? ` (<code>${escapeTelegramHtml(info.email)}</code>)` : ""
            }`,
            `💳 <b>New Wallet Balance:</b> <b>$${nextBalance.toFixed(2)}</b>`,
          ].join("\n"),
          buttonText: "Open Settings & Wallet ↗",
          buttonUrl: `${appBase}/settings`,
        });
      } else {
        await notifyFounderTelegram({
          category: "billing",
          html: [
            `⚠️ <b>Auto-Recharge Card Declined ($${rechargeUsd.toFixed(2)})</b>`,
            `🏢 <b>Cell:</b> ${escapeTelegramHtml(info.cellName)}`,
            `👤 <b>Member:</b> ${escapeTelegramHtml(info.customerName)}${
              info.email ? ` (<code>${escapeTelegramHtml(info.email)}</code>)` : ""
            }`,
            `💳 <b>Remaining Wallet:</b> $${balance.toFixed(2)}`,
          ].join("\n"),
          buttonText: "Open Founder HQ ↗",
          buttonUrl: `${appBase}/founder`,
        });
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
// Processes verified Stripe webhook events + Fires Instant Telegram Cash Alerts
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

  const appBase = getAppBaseUrl();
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
  const customerDetails =
    (obj.customer_details && typeof obj.customer_details === "object"
      ? (obj.customer_details as Record<string, unknown>)
      : null) || {};

  const checkoutEmail = String(
    customerDetails.email || obj.customer_email || metadata.email || ""
  )
    .trim()
    .toLowerCase();
  const checkoutName = String(
    customerDetails.name || metadata.full_name || ""
  ).trim();

  // ==========================================================================
  // 1. CHECKOUT SESSION COMPLETED (Subscription, Founding 25, OR Wallet Top-Up)
  // ==========================================================================
  if (eventType === "checkout.session.completed") {
    const checkoutKind = String(metadata.checkout_kind || "").toLowerCase();
    const userId = String(metadata.user_id || "");
    const workspaceId = String(metadata.workspace_id || "");
    const stripeCustomerId = obj.customer ? String(obj.customer) : null;
    const amountTotalCents = Number(obj.amount_total ?? 0);
    const amountPaidUsd = Number((amountTotalCents / 100).toFixed(2));

    const info = await resolveWorkspaceAndOwnerLabel(
      db,
      workspaceId,
      userId,
      checkoutEmail,
      checkoutName
    );

    // 1A. Usage Wallet Credit Top-Up (+$25 / +$50 / +$100 / +$250)
    if (checkoutKind === "wallet_topup" && isUuid(workspaceId)) {
      const topupUsd =
        Number(metadata.topup_amount_usd || 0) || amountPaidUsd;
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
        (existingWallet?.owner_id && String(existingWallet.owner_id)) ||
        info.ownerId;

      let nextBal = topupUsd;

      if (resolvedOwner && isUuid(resolvedOwner)) {
        const currentBal = Number(existingWallet?.balance_usd ?? 0);
        nextBal = Number((currentBal + topupUsd).toFixed(4));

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

      // Ping Founder HQ Immediately on Cash Collected!
      await notifyFounderTelegram({
        category: "billing",
        html: [
          `💰 <b>USAGE WALLET TOP-UP! (+$${topupUsd.toFixed(2)})</b>`,
          `🏢 <b>Business:</b> ${escapeTelegramHtml(info.cellName)}`,
          `👤 <b>Member:</b> ${escapeTelegramHtml(info.customerName)}${
            info.email ? ` (<code>${escapeTelegramHtml(info.email)}</code>)` : ""
          }`,
          `💳 <b>New Wallet Balance:</b> <b>$${nextBal.toFixed(2)}</b>${
            enableAuto ? ` · ⚡ Auto-Recharge ON` : ""
          }`,
        ].join("\n"),
        buttonText: "Open Founder Money Trail ↗",
        buttonUrl: `${appBase}/founder`,
      });

      // Also send receipt to Member if they connected Telegram (and aren't Founder)
      if (resolvedOwner && info.email !== "getvoicel@gmail.com") {
        await notifyUserTelegram({
          userId: resolvedOwner,
          email: info.email || null,
          category: "billing",
          html: [
            `💳 <b>Usage Wallet Credited (+$${topupUsd.toFixed(2)})</b>`,
            `🏢 <b>Cell:</b> ${escapeTelegramHtml(info.cellName)}`,
            `✅ <b>Updated Balance:</b> <b>$${nextBal.toFixed(2)}</b>`,
          ].join("\n"),
          buttonText: "Open Voicel Wallet ↗",
          buttonUrl: `${appBase}/settings`,
        });
      }

      return NextResponse.json({
        ok: true,
        fulfilled: "wallet_topup",
        workspaceId,
        creditedUsd: topupUsd,
      });
    }

    // 1B. SaaS Plan Subscription ($297 Growth / $497 Scale / $797 Agency) OR Founding 25 License
    const isLifetimePaymentLink =
      checkoutKind === "founding_lifetime" ||
      metadata.plan_tier === "lifetime" ||
      (obj.mode === "payment" && amountPaidUsd >= 1400);

    const rawPlan = isLifetimePaymentLink
      ? "lifetime"
      : String(metadata.plan_tier || "growth").toLowerCase();

    const planTier = ["growth", "scale", "agency", "lifetime"].includes(rawPlan)
      ? rawPlan
      : [797, 8124, 1997, 20369].includes(Math.round(amountPaidUsd))
        ? "agency"
        : [497, 5064, 997, 10169].includes(Math.round(amountPaidUsd))
          ? "scale"
          : [297, 3024, 697, 7109].includes(Math.round(amountPaidUsd))
            ? "growth"
            : amountPaidUsd >= 1600
              ? "agency"
              : amountPaidUsd >= 840
                ? "scale"
                : "growth";

    let matchedOwnerId = info.ownerId;

    // Match Payment Link buyers by email if metadata.user_id wasn't attached
    if (!isUuid(matchedOwnerId) && info.email) {
      const { data: billingMatch } = await db
        .from("user_billing")
        .select("user_id")
        .ilike("email", info.email)
        .maybeSingle();
      if (billingMatch?.user_id) {
        matchedOwnerId = String(billingMatch.user_id);
      }
    }

    if (isUuid(matchedOwnerId)) {
      const cellTierValue = planTier === "lifetime" ? "agency" : planTier;
      await db
        .from("living_cells")
        .update({ plan_tier: cellTierValue, status: "active" })
        .eq("owner_id", matchedOwnerId);

      const tierMrrMap: Record<string, number> = {
        agency: 797,
        scale: 497,
        growth: 297,
        lifetime: 0,
      };

      await db
        .from("user_billing")
        .upsert(
          {
            user_id: matchedOwnerId,
            ...(info.email ? { email: info.email } : {}),
            tier: planTier,
            mrr_usd: tierMrrMap[planTier] ?? 297,
            ...(isLifetimePaymentLink
              ? { lifetime_license_paid_usd: amountPaidUsd }
              : {}),
            billing_status: "active",
            ...(stripeCustomerId
              ? { stripe_customer_id: stripeCustomerId }
              : {}),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        )
        .then(
          (r) => r,
          () => null
        );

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
        .update({
          plan_tier: planTier === "lifetime" ? "agency" : planTier,
          status: "active",
        })
        .eq("id", workspaceId);
    }

    const planDisplayMap: Record<string, string> = {
      growth: "Growth ($297/mo)",
      scale: "Scale ($497/mo)",
      agency: "Agency Multi-Cell ($797/mo)",
      lifetime: "Founding 25 Lifetime License",
    };
    const planLabel = planDisplayMap[planTier] || planTier.toUpperCase();

    // Fire Instant Cash Alert to Founder Phone!
    await notifyFounderTelegram({
      category: "billing",
      html: [
        isLifetimePaymentLink
          ? `👑 <b>NEW FOUNDING 25 LIFETIME SALE! (+$${amountPaidUsd.toLocaleString("en-US")})</b>`
          : `💰 <b>NEW STRIPE SUBSCRIPTION! (+$${amountPaidUsd.toLocaleString("en-US")})</b>`,
        `🚀 <b>Plan:</b> <b>${escapeTelegramHtml(planLabel)}</b>`,
        `🏢 <b>Workspace:</b> ${escapeTelegramHtml(info.cellName)}`,
        `👤 <b>Customer:</b> ${escapeTelegramHtml(info.customerName)}${
          info.email ? ` (<code>${escapeTelegramHtml(info.email)}</code>)` : ""
        }`,
      ].join("\n"),
      buttonText: "Open Founder HQ Telemetry ↗",
      buttonUrl: `${appBase}/founder`,
    });

    if (isUuid(matchedOwnerId) && info.email !== "getvoicel@gmail.com") {
      await notifyUserTelegram({
        userId: matchedOwnerId,
        email: info.email || null,
        category: "billing",
        html: [
          `🎉 <b>Voicel Plan Activated · ${escapeTelegramHtml(planLabel)}</b>`,
          `🏢 <b>Workspace:</b> ${escapeTelegramHtml(info.cellName)}`,
          `Amount Paid: <b>$${amountPaidUsd.toFixed(2)}</b>`,
        ].join("\n"),
        buttonText: "Launch Voicel Command ↗",
        buttonUrl: `${appBase}/dashboard`,
      });
    }

    return NextResponse.json({
      ok: true,
      fulfilled: isLifetimePaymentLink ? "founding_lifetime" : "subscription",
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

    const info = await resolveWorkspaceAndOwnerLabel(
      db,
      workspaceId,
      userId,
      checkoutEmail,
      checkoutName
    );

    await notifyFounderTelegram({
      category: "billing",
      html: [
        eventType === "customer.subscription.deleted"
          ? `⚠️ <b>Subscription Canceled</b>`
          : `🔄 <b>Subscription Updated (${escapeTelegramHtml(subStatus)})</b>`,
        `🏢 <b>Workspace:</b> ${escapeTelegramHtml(info.cellName)}`,
        `👤 <b>Member:</b> ${escapeTelegramHtml(info.customerName)}${
          info.email ? ` (<code>${escapeTelegramHtml(info.email)}</code>)` : ""
        }`,
        `📌 <b>Active Tier:</b> ${escapeTelegramHtml(nextTier.toUpperCase())}`,
      ].join("\n"),
      buttonText: "Open Founder HQ ↗",
      buttonUrl: `${appBase}/founder`,
    });

    return NextResponse.json({
      ok: true,
      subscriptionSynced: nextTier,
    });
  }

  return NextResponse.json({ ok: true, received: eventType });
}