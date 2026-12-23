import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const FOUNDER_EMAIL = "getvoicel@gmail.com";

type PlanTier = "agency" | "scale" | "growth" | "lifetime" | "free";
type SignupChannelKey =
  | "cold_call"
  | "six_channel_blitz"
  | "build_in_public"
  | "chrome_organic"
  | "referral"
  | "founder_sms";

const TIER_MRR_MAP: Record<PlanTier, number> = {
  agency: 1997,
  scale: 997,
  growth: 697,
  lifetime: 0,
  free: 0,
};

const VALID_TIERS = new Set<PlanTier>([
  "agency",
  "scale",
  "growth",
  "lifetime",
  "free",
]);

const VALID_SIGNUP_CHANNELS = new Set<SignupChannelKey>([
  "cold_call",
  "six_channel_blitz",
  "build_in_public",
  "chrome_organic",
  "referral",
  "founder_sms",
]);

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    (value || "").trim()
  );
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

async function verifyFounderAdmin(req: NextRequest): Promise<{
  status: 200 | 401 | 403 | 503;
  error?: string;
  adminDb: SupabaseClient | null;
}> {
  const { url, anonKey, serviceKey } = getSupabaseEnv();

  if (!url || (!anonKey && !serviceKey)) {
    return {
      status: 503,
      error: "Supabase environment variables are missing.",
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
      adminDb: null,
    };
  }

  const callerEmail = (user.email || "").trim().toLowerCase();
  if (callerEmail !== FOUNDER_EMAIL) {
    return {
      status: 403,
      error: `403 Forbidden: God-Mode actions are restricted exclusively to ${FOUNDER_EMAIL}.`,
      adminDb: null,
    };
  }

  if (!serviceKey) {
    return {
      status: 503,
      error:
        "Add SUPABASE_SERVICE_ROLE_KEY to .env.local and Vercel to run cross-member God-Mode actions.",
      adminDb: null,
    };
  }

  const adminDb = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    status: 200,
    adminDb,
  };
}

// Ensures a member has a House Living Cell + Usage Wallet even if they just signed up
async function ensureMemberPrimaryWallet(
  adminDb: SupabaseClient,
  memberId: string
): Promise<{ workspaceId: string; walletBalanceUsd: number }> {
  const { data: existingWallets } = await adminDb
    .from("cell_wallets")
    .select("workspace_id, balance_usd")
    .eq("owner_id", memberId)
    .order("created_at", { ascending: true })
    .limit(1);

  if (existingWallets && existingWallets.length > 0) {
    return {
      workspaceId: String(existingWallets[0].workspace_id),
      walletBalanceUsd: Number(existingWallets[0].balance_usd || 0),
    };
  }

  // Check if they already have a Living Cell without a wallet row
  const { data: existingCells } = await adminDb
    .from("living_cells")
    .select("id")
    .eq("owner_id", memberId)
    .order("is_house", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1);

  let workspaceId =
    existingCells && existingCells.length > 0
      ? String(existingCells[0].id)
      : "";

  if (!workspaceId) {
    const { data: createdCell, error: cellErr } = await adminDb
      .from("living_cells")
      .insert({
        owner_id: memberId,
        slug: `house-cell-${Date.now().toString(36)}`,
        name: "Voicel House View",
        industry: "B2B Outbound & Speed-to-Lead",
        is_house: true,
        status: "active",
        plan_tier: "growth",
      })
      .select("id")
      .single();

    if (cellErr || !createdCell) {
      throw new Error(
        cellErr?.message || "Unable to provision member House Cell."
      );
    }
    workspaceId = String(createdCell.id);
  }

  const { data: createdWallet, error: walletErr } = await adminDb
    .from("cell_wallets")
    .upsert(
      {
        workspace_id: workspaceId,
        owner_id: memberId,
        balance_usd: 0,
      },
      { onConflict: "workspace_id" }
    )
    .select("workspace_id, balance_usd")
    .single();

  if (walletErr || !createdWallet) {
    throw new Error(
      walletErr?.message || "Unable to provision member Usage Wallet."
    );
  }

  return {
    workspaceId: String(createdWallet.workspace_id),
    walletBalanceUsd: Number(createdWallet.balance_usd || 0),
  };
}

// ----------------------------------------------------------------------------
// POST /api/founder/member-action
// Supports:
//   1. { action: "grant_credit", memberId, amountUsd, note? }
//   2. { action: "override_tier", memberId, tier, lifetimePaidUsd? }
//   3. { action: "toggle_pause", memberId, paused? }
//   4. { action: "update_attribution", memberId, signupSource, signupDetail?, companyName?, repSeatsCount? }
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const auth = await verifyFounderAdmin(req);
  if (auth.status !== 200 || !auth.adminDb) {
    return NextResponse.json(
      { ok: false, error: auth.error || "Forbidden" },
      { status: auth.status }
    );
  }

  const adminDb = auth.adminDb;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action || "").trim();
  const memberId = String(body.memberId || "").trim();

  if (!isUuid(memberId)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Valid Supabase member UUID is required (demo preview rows cannot be mutated in Supabase).",
      },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();

  try {
    // ========================================================================
    // ACTION 1: 1-CLICK GRANT BONUS WALLET CREDIT
    // ========================================================================
    if (action === "grant_credit") {
      const amountUsd = Number(body.amountUsd || 0);
      if (!Number.isFinite(amountUsd) || amountUsd <= 0 || amountUsd > 10_000) {
        return NextResponse.json(
          {
            ok: false,
            error: "Credit amount must be between $0.01 and $10,000.",
          },
          { status: 400 }
        );
      }

      const { workspaceId, walletBalanceUsd } =
        await ensureMemberPrimaryWallet(adminDb, memberId);

      const nextBalanceUsd = Number((walletBalanceUsd + amountUsd).toFixed(2));

      const { error: updateWalletErr } = await adminDb
        .from("cell_wallets")
        .update({
          balance_usd: nextBalanceUsd,
          updated_at: nowIso,
        })
        .eq("workspace_id", workspaceId)
        .eq("owner_id", memberId);

      if (updateWalletErr) {
        return NextResponse.json(
          { ok: false, error: updateWalletErr.message },
          { status: 500 }
        );
      }

      await adminDb
        .from("user_billing")
        .upsert(
          {
            user_id: memberId,
            auto_recharge_failed: false,
            updated_at: nowIso,
          },
          { onConflict: "user_id" }
        );

      const customNote = String(body.note || "").trim();
      const txLabel =
        customNote ||
        `Founder Bonus Wallet Credit Granted (+$${amountUsd.toFixed(2)})`;

      const { data: txRow } = await adminDb
        .from("wallet_transactions")
        .insert({
          owner_id: memberId,
          workspace_id: workspaceId,
          direction: "credit",
          tx_type: "founder_comp",
          amount_usd: amountUsd,
          wholesale_cost_usd: 0,
          stripe_fee_usd: 0,
          units_count: 1,
          label: txLabel,
        })
        .select("id")
        .maybeSingle();

      // Sum total wallet balance across all cells owned by this member
      const { data: allWallets } = await adminDb
        .from("cell_wallets")
        .select("balance_usd")
        .eq("owner_id", memberId);

      const totalMemberWalletUsd = Number(
        (allWallets || [])
          .reduce((s, w) => s + Number(w.balance_usd || 0), 0)
          .toFixed(2)
      );

      return NextResponse.json({
        ok: true,
        action,
        memberId,
        grantedUsd: amountUsd,
        walletBalanceUsd: totalMemberWalletUsd,
        transactionId: txRow?.id || null,
        label: txLabel,
      });
    }

    // ========================================================================
    // ACTION 2: INSTANT PLAN TIER OVERRIDE
    // ========================================================================
    if (action === "override_tier") {
      const requestedTier = String(body.tier || "")
        .trim()
        .toLowerCase() as PlanTier;

      if (!VALID_TIERS.has(requestedTier)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Invalid tier. Expected free, growth, scale, agency, or lifetime.",
          },
          { status: 400 }
        );
      }

      const nextMrrUsd = TIER_MRR_MAP[requestedTier];

      const { data: existingBilling } = await adminDb
        .from("user_billing")
        .select("lifetime_license_paid_usd")
        .eq("user_id", memberId)
        .maybeSingle();

      const currentLifetimeUsd = Number(
        existingBilling?.lifetime_license_paid_usd || 0
      );
      const explicitLifetimeUsd =
        typeof body.lifetimePaidUsd === "number" && body.lifetimePaidUsd >= 0
          ? body.lifetimePaidUsd
          : null;

      const nextLifetimeUsd =
        explicitLifetimeUsd !== null
          ? explicitLifetimeUsd
          : requestedTier === "lifetime" && currentLifetimeUsd === 0
            ? 2997
            : currentLifetimeUsd;

      const { error: billingErr } = await adminDb
        .from("user_billing")
        .upsert(
          {
            user_id: memberId,
            tier: requestedTier,
            mrr_usd: nextMrrUsd,
            lifetime_license_paid_usd: nextLifetimeUsd,
            billing_status: "active",
            usage_paused: false,
            updated_at: nowIso,
          },
          { onConflict: "user_id" }
        );

      if (billingErr) {
        return NextResponse.json(
          { ok: false, error: billingErr.message },
          { status: 500 }
        );
      }

      // Sync plan_tier onto all of the member's Living Cells
      const cellPlanTier =
        requestedTier === "lifetime" ? "agency" : requestedTier;
      await adminDb
        .from("living_cells")
        .update({ plan_tier: cellPlanTier })
        .eq("owner_id", memberId);

      await adminDb
        .from("cell_wallets")
        .update({ usage_paused: false, updated_at: nowIso })
        .eq("owner_id", memberId);

      return NextResponse.json({
        ok: true,
        action,
        memberId,
        tier: requestedTier,
        mrrUsd: nextMrrUsd,
        lifetimeLicensePaidUsd: nextLifetimeUsd,
      });
    }

    // ========================================================================
    // ACTION 3: EMERGENCY USAGE PAUSE / RESUME CIRCUIT BREAKER
    // ========================================================================
    if (action === "toggle_pause") {
      const { data: currentRow } = await adminDb
        .from("user_billing")
        .select("usage_paused")
        .eq("user_id", memberId)
        .maybeSingle();

      const nextPaused =
        typeof body.paused === "boolean"
          ? body.paused
          : !Boolean(currentRow?.usage_paused);

      const nextBillingStatus = nextPaused ? "paused" : "active";

      const { error: pauseErr } = await adminDb
        .from("user_billing")
        .upsert(
          {
            user_id: memberId,
            usage_paused: nextPaused,
            billing_status: nextBillingStatus,
            updated_at: nowIso,
          },
          { onConflict: "user_id" }
        );

      if (pauseErr) {
        return NextResponse.json(
          { ok: false, error: pauseErr.message },
          { status: 500 }
        );
      }

      await adminDb
        .from("cell_wallets")
        .update({ usage_paused: nextPaused, updated_at: nowIso })
        .eq("owner_id", memberId);

      await adminDb
        .from("living_cells")
        .update({ status: nextPaused ? "paused" : "active" })
        .eq("owner_id", memberId);

      return NextResponse.json({
        ok: true,
        action,
        memberId,
        usagePaused: nextPaused,
        billingStatus: nextBillingStatus,
      });
    }

    // ========================================================================
    // ACTION 4: UPDATE MEMBER ATTRIBUTION / PROFILE METADATA
    // ========================================================================
    if (action === "update_attribution") {
      const patch: Record<string, unknown> = {
        user_id: memberId,
        updated_at: nowIso,
      };

      const rawSource = String(body.signupSource || "")
        .trim()
        .toLowerCase() as SignupChannelKey;
      if (rawSource && VALID_SIGNUP_CHANNELS.has(rawSource)) {
        patch.signup_source = rawSource;
      }
      if (typeof body.signupDetail === "string") {
        patch.signup_detail = body.signupDetail.trim();
      }
      if (typeof body.companyName === "string" && body.companyName.trim()) {
        patch.company_name = body.companyName.trim();
      }
      if (
        typeof body.repSeatsCount === "number" &&
        Number.isFinite(body.repSeatsCount)
      ) {
        patch.rep_seats_count = Math.max(1, Math.round(body.repSeatsCount));
      }

      const { error: attrErr } = await adminDb
        .from("user_billing")
        .upsert(patch, { onConflict: "user_id" });

      if (attrErr) {
        return NextResponse.json(
          { ok: false, error: attrErr.message },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        action,
        memberId,
      });
    }

    return NextResponse.json(
      {
        ok: false,
        error: `Unsupported Founder action "${action}".`,
      },
      { status: 400 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Founder member action failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}