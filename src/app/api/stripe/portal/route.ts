import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value || ""
  );
}

export async function POST(req: NextRequest) {
  const stripeSecret = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!stripeSecret) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Missing STRIPE_SECRET_KEY in environment variables. Add sk_test_... or sk_live_... in Vercel & .env.local.",
      },
      { status: 503 }
    );
  }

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
    return NextResponse.json(
      {
        ok: false,
        error: "You are in Demo Mode — Sign in at /login first to open your Stripe Billing Portal.",
      },
      { status: 401 }
    );
  }

  const db = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(serviceKey
      ? {}
      : { global: { headers: { Authorization: `Bearer ${token}` } } }),
  });

  const {
    data: { user },
    error: authError,
  } = await db.auth.getUser(token);

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: "Session expired — please sign in again." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const requestedWorkspaceId = String(body.workspaceId || "").trim();
  const returnPath = String(body.returnPath || "/settings").startsWith("/")
    ? String(body.returnPath || "/settings")
    : "/settings";

  // 1. Resolve target workspace Cell (requested UUID or user's primary House Cell)
  let targetWorkspaceId = isUuid(requestedWorkspaceId)
    ? requestedWorkspaceId
    : "";
  let cellName = "Voicel Living Cell";

  if (!targetWorkspaceId) {
    const { data: houseCell } = await db
      .from("living_cells")
      .select("id, name")
      .eq("owner_id", user.id)
      .order("is_house", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (houseCell?.id) {
      targetWorkspaceId = String(houseCell.id);
      cellName = String(houseCell.name || cellName);
    }
  }

  // 2. Look up existing stripe_customer_id across user's wallets
  const { data: walletRow } = await db
    .from("cell_wallets")
    .select("workspace_id, stripe_customer_id")
    .eq("owner_id", user.id)
    .not("stripe_customer_id", "is", null)
    .limit(1)
    .maybeSingle();

  let stripeCustomerId = walletRow?.stripe_customer_id
    ? String(walletRow.stripe_customer_id)
    : "";

  // 3. Auto-create Stripe Customer on the fly if none exists yet!
  if (!stripeCustomerId) {
    const custForm = new URLSearchParams();
    if (user.email) custForm.set("email", user.email);
    custForm.set("name", cellName);
    custForm.set("metadata[user_id]", user.id);
    if (targetWorkspaceId) {
      custForm.set("metadata[workspace_id]", targetWorkspaceId);
    }

    const custRes = await fetch("https://api.stripe.com/v1/customers", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: custForm.toString(),
      cache: "no-store",
    });

    const custData = await custRes.json().catch(() => ({}));
    if (!custRes.ok || !custData.id) {
      return NextResponse.json(
        {
          ok: false,
          error:
            custData?.error?.message ||
            "Stripe rejected customer creation — verify your STRIPE_SECRET_KEY.",
        },
        { status: custRes.status || 500 }
      );
    }

    stripeCustomerId = String(custData.id);

    if (targetWorkspaceId) {
      await db.from("cell_wallets").upsert(
        {
          workspace_id: targetWorkspaceId,
          owner_id: user.id,
          stripe_customer_id: stripeCustomerId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "workspace_id" }
      );
    }
  }

  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const baseAppUrl =
    (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "") ||
    (host ? `${proto}://${host}` : "https://voicel.xyz");

  const params = new URLSearchParams();
  params.set("customer", stripeCustomerId);
  params.set("return_url", `${baseAppUrl}${returnPath}`);

  const stripeRes = await fetch(
    "https://api.stripe.com/v1/billing_portal/sessions",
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
          `Stripe Billing Portal error (HTTP ${stripeRes.status}). Make sure Customer Portal is saved in Stripe Dashboard → Settings → Billing → Customer portal.`,
      },
      { status: stripeRes.status }
    );
  }

  return NextResponse.json({
    ok: true,
    url: String(stripeData.url),
  });
}