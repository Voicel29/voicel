import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const FOUNDER_EMAIL = "getvoicel@gmail.com";
const PARENT_CASHTAG = "$sivectra";

type FoundingTierKey = "operator" | "agency";

const TIER_AMOUNTS: Record<FoundingTierKey, { usd: number; label: string }> = {
  operator: { usd: 1500, label: "Founding Operator ($1,500)" },
  agency: { usd: 4000, label: "Founding Agency Multi-Cell ($4,000)" },
};

function normalizeCashtag(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, "").replace(/^\$+/, "");
  if (!cleaned) return "";
  return `$${cleaned}`;
}

function getSupabaseAdmin() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function resolveOptionalUser(req: NextRequest): Promise<{
  userId: string;
  email: string;
} | null> {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!url || !key || !token) return null;

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await client.auth.getUser(token);
  if (!data?.user) return null;

  return {
    userId: data.user.id,
    email: (data.user.email || "").trim().toLowerCase(),
  };
}

// ----------------------------------------------------------------------------
// POST /api/founding/cashapp
// Logs a buyer's $1,500 or $4,000 Cash App ($sivectra) submission directly
// into Supabase & Founder HQ Money Trail for 1-click Lifetime activation.
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const rawTier = String(body.tier || "operator")
    .trim()
    .toLowerCase();
  const tier: FoundingTierKey = rawTier === "agency" ? "agency" : "operator";
  const tierMeta = TIER_AMOUNTS[tier];

  const senderCashtag = normalizeCashtag(String(body.senderCashtag || ""));
  if (!senderCashtag || senderCashtag.length < 2) {
    return NextResponse.json(
      {
        ok: false,
        error: "Enter the Cash App $cashtag you sent payment from.",
      },
      { status: 400 }
    );
  }

  const authed = await resolveOptionalUser(req);
  const buyerEmail = (
    String(body.email || "").trim() ||
    authed?.email ||
    ""
  ).toLowerCase();

  if (!buyerEmail || !buyerEmail.includes("@")) {
    return NextResponse.json(
      {
        ok: false,
        error: "Enter your work email so we can link your Lifetime workspace.",
      },
      { status: 400 }
    );
  }

  const fullName = String(body.fullName || "").trim() || "Founding Partner";
  const companyName =
    String(body.companyName || "").trim() || "Founding Living Cell";
  const referenceCode =
    String(body.referenceCode || "").trim() ||
    `SVC-${tierMeta.usd}-${Date.now().toString(36).slice(-4).toUpperCase()}`;

  const adminDb = getSupabaseAdmin();
  let linkedAccount = false;

  if (adminDb) {
    // 1. Match buyer's user_id if they already created/signed into their account
    let targetUserId = authed?.userId || "";

    if (!targetUserId) {
      const { data: existingBilling } = await adminDb
        .from("user_billing")
        .select("user_id")
        .ilike("email", buyerEmail)
        .maybeSingle();

      if (existingBilling?.user_id) {
        targetUserId = String(existingBilling.user_id);
      }
    }

    const claimNote = `⏳ Cash App ${PARENT_CASHTAG}: $${tierMeta.usd.toLocaleString()} from ${senderCashtag} (Ref ${referenceCode})`;

    if (targetUserId) {
      linkedAccount = true;
      await adminDb
        .from("user_billing")
        .upsert(
          {
            user_id: targetUserId,
            email: buyerEmail,
            full_name: fullName,
            company_name: companyName,
            signup_detail: claimNote,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
    }

    // 2. Fallback to Founder UUID only if buyer hasn't confirmed email yet so alert ALWAYS hits Founder HQ
    let ledgerOwnerId = targetUserId;
    if (!ledgerOwnerId) {
      const { data: founderRow } = await adminDb
        .from("user_billing")
        .select("user_id")
        .ilike("email", FOUNDER_EMAIL)
        .maybeSingle();

      if (founderRow?.user_id) {
        ledgerOwnerId = String(founderRow.user_id);
      }
    }

    if (ledgerOwnerId) {
      // direction = 'info' ensures Zone 2 Money Trail shows the alert immediately
      // without inflating verified revenue totals until Arnold clicks Founding Lifetime!
      await adminDb.from("wallet_transactions").insert({
        owner_id: ledgerOwnerId,
        direction: "info",
        tx_type: "lifetime_license",
        amount_usd: tierMeta.usd,
        wholesale_cost_usd: 0,
        stripe_fee_usd: 0,
        units_count: 1,
        label: `CASH APP ${PARENT_CASHTAG} ($${tierMeta.usd.toLocaleString()}) · From ${senderCashtag} · ${buyerEmail} · Ref ${referenceCode}`,
        stripe_reference_id: `cashapp_${referenceCode}_${Date.now()}`,
        metadata: {
          payment_method: "cashapp",
          paid_to: PARENT_CASHTAG,
          sender_cashtag: senderCashtag,
          reference_code: referenceCode,
          founding_tier: tier,
          amount_usd: tierMeta.usd,
          buyer_email: buyerEmail,
          buyer_name: fullName,
          company_name: companyName,
        },
      });
    }
  }

  return NextResponse.json({
    ok: true,
    tier,
    amountUsd: tierMeta.usd,
    paidTo: PARENT_CASHTAG,
    senderCashtag,
    referenceCode,
    buyerEmail,
    linkedAccount,
  });
}