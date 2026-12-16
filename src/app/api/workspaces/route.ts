import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const DEFAULT_NUCLEUS = {
  offerName: "Living Cell Revenue OS",
  icp: "Growth-focused B2B & local service operators",
  painPoint: "slow inbound speed-to-lead and fragmented outbound follow-up",
  valueProp:
    "sub-15s AI Zoe speed-to-lead + 6-channel AI Blitz outreach from one Cell",
  proofPoint: "3.4x more booked walkthroughs without extra reps",
  tone: "Direct, sharp, peer-to-peer",
  bookingUrl: "https://cal.com/voicel/15min",
  repName: "Arnold",
};

const DEFAULT_ZOE_CONFIG = {
  enabled: true,
  voicePersona: "Zoe · Warm Executive Closer",
  ringTargetSeconds: 12,
  smsFallbackEnabled: true,
  qualifyingQuestions: [
    "What monthly volume or ad spend are you currently running?",
    "How quickly are new form leads getting called back right now?",
    "Would Thursday or Friday work better for a 15-minute walkthrough?",
  ],
};

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return { url, anonKey, serviceKey };
}

async function resolveAuthenticatedClient(req: NextRequest): Promise<{
  db: SupabaseClient | null;
  userId: string | null;
  userEmail: string | null;
  error?: string;
}> {
  const { url, anonKey, serviceKey } = getSupabaseEnv();
  if (!url || (!anonKey && !serviceKey)) {
    return {
      db: null,
      userId: null,
      userEmail: null,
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
      userEmail: null,
      error: "Missing Bearer token.",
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
      userEmail: null,
      error: authError?.message || "Invalid or expired session.",
    };
  }

  // Use service role if configured (strictly filtered by owner_id below),
  // otherwise use an RLS-scoped client carrying the user's JWT.
  const db = serviceKey
    ? verifyClient
    : createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });

  return {
    db,
    userId: user.id,
    userEmail: user.email ?? null,
  };
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "living-cell"
  );
}

// ----------------------------------------------------------------------------
// GET /api/workspaces
// Lists all Living Cells + Usage Wallets for the signed-in user.
// Auto-provisions their default House Cell + $50 Wallet on first login.
// ----------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const { db, userId, userEmail, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, unauthenticated: true, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const { data: existingCells, error: listErr } = await db
    .from("living_cells")
    .select("*")
    .eq("owner_id", userId)
    .order("is_house", { ascending: false })
    .order("created_at", { ascending: true });

  if (listErr) {
    return NextResponse.json(
      { ok: false, error: listErr.message },
      { status: 500 }
    );
  }

  let cells = existingCells || [];

  // Auto-provision default House Cell on first login
  if (cells.length === 0) {
    const emailPrefix = userEmail ? userEmail.split("@")[0] : "Arnold";
    const repLabel =
      emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

    const { data: houseCell, error: createErr } = await db
      .from("living_cells")
      .insert({
        owner_id: userId,
        slug: "voicel-house-cell",
        name: "Voicel House View",
        industry: "B2B Outbound & Speed-to-Lead",
        is_house: true,
        status: "active",
        plan_tier: "agency",
        nucleus: {
          ...DEFAULT_NUCLEUS,
          repName: repLabel,
        },
        zoe_config: DEFAULT_ZOE_CONFIG,
      })
      .select("*")
      .single();

    if (createErr || !houseCell) {
      return NextResponse.json(
        {
          ok: false,
          error: createErr?.message || "Failed to provision House Cell.",
        },
        { status: 500 }
      );
    }

    await db.from("cell_wallets").upsert(
      {
        workspace_id: houseCell.id,
        owner_id: userId,
        balance_usd: 50.0,
        auto_recharge_enabled: false,
        recharge_threshold_usd: 25.0,
        recharge_amount_usd: 50.0,
      },
      { onConflict: "workspace_id" }
    );

    cells = [houseCell];
  }

  const cellIds = cells.map((c) => c.id);
  const { data: wallets } = await db
    .from("cell_wallets")
    .select("*")
    .eq("owner_id", userId)
    .in("workspace_id", cellIds);

  const walletMap = new Map(
    (wallets || []).map((w) => [w.workspace_id, w])
  );

  // Ensure every cell has a wallet record
  for (const cell of cells) {
    if (!walletMap.has(cell.id)) {
      const { data: createdWallet } = await db
        .from("cell_wallets")
        .upsert(
          {
            workspace_id: cell.id,
            owner_id: userId,
            balance_usd: 50.0,
          },
          { onConflict: "workspace_id" }
        )
        .select("*")
        .single();
      if (createdWallet) {
        walletMap.set(cell.id, createdWallet);
      }
    }
  }

  const hydrated = cells.map((cell) => ({
    ...cell,
    wallet: walletMap.get(cell.id) || {
      workspace_id: cell.id,
      balance_usd: 50.0,
      auto_recharge_enabled: false,
      recharge_threshold_usd: 25.0,
      recharge_amount_usd: 50.0,
      per_minute_rate_usd: 0.24,
      rented_line_monthly_usd: 4.5,
      minutes_used_month: 0,
    },
  }));

  return NextResponse.json({
    ok: true,
    workspaces: hydrated,
  });
}

// ----------------------------------------------------------------------------
// POST /api/workspaces
// Creates or clones a new Agency Client Cell (+ isolated $50 Usage Wallet)
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const industry = String(body.industry || "Local Service Client").trim();
  const cloneFromWorkspaceId = body.cloneFromWorkspaceId
    ? String(body.cloneFromWorkspaceId)
    : null;

  if (!name) {
    return NextResponse.json(
      { ok: false, error: "Client Cell name is required." },
      { status: 400 }
    );
  }

  let nucleus = {
    ...DEFAULT_NUCLEUS,
    offerName: `${name} Growth Engine`,
    icp: `${industry} homeowners & decision-makers`,
    ...(body.nucleus || {}),
  };
  let zoeConfig = {
    ...DEFAULT_ZOE_CONFIG,
    ...(body.zoe_config || {}),
  };

  if (cloneFromWorkspaceId) {
    const { data: sourceCell } = await db
      .from("living_cells")
      .select("nucleus, zoe_config, industry")
      .eq("id", cloneFromWorkspaceId)
      .eq("owner_id", userId)
      .maybeSingle();

    if (sourceCell) {
      nucleus = {
        ...(sourceCell.nucleus as Record<string, unknown>),
        ...(body.nucleus || {}),
      };
      zoeConfig = {
        ...(sourceCell.zoe_config as Record<string, unknown>),
        ...(body.zoe_config || {}),
      };
    }
  }

  const { data: createdCell, error: insertErr } = await db
    .from("living_cells")
    .insert({
      owner_id: userId,
      slug: `${slugify(name)}-${Date.now().toString(36)}`,
      name,
      industry,
      is_house: false,
      status: body.status || "active",
      plan_tier: body.plan_tier || "agency",
      nucleus,
      zoe_config: zoeConfig,
    })
    .select("*")
    .single();

  if (insertErr || !createdCell) {
    return NextResponse.json(
      {
        ok: false,
        error: insertErr?.message || "Failed to create Client Cell.",
      },
      { status: 500 }
    );
  }

  const initialBalance =
    typeof body.initialBalanceUsd === "number" ? body.initialBalanceUsd : 25.0;

  const { data: wallet } = await db
    .from("cell_wallets")
    .upsert(
      {
        workspace_id: createdCell.id,
        owner_id: userId,
        balance_usd: initialBalance,
      },
      { onConflict: "workspace_id" }
    )
    .select("*")
    .single();

  return NextResponse.json({
    ok: true,
    workspace: {
      ...createdCell,
      wallet: wallet || {
        workspace_id: createdCell.id,
        balance_usd: initialBalance,
      },
    },
  });
}

// ----------------------------------------------------------------------------
// PATCH /api/workspaces
// Updates a Living Cell's Offer Nucleus, Zoe Config, Status, Name, or Wallet
// ----------------------------------------------------------------------------
export async function PATCH(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const workspaceId = String(body.workspaceId || body.id || "").trim();

  if (!workspaceId) {
    return NextResponse.json(
      { ok: false, error: "workspaceId is required." },
      { status: 400 }
    );
  }

  const cellPatch: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    cellPatch.name = body.name.trim();
  }
  if (typeof body.industry === "string" && body.industry.trim()) {
    cellPatch.industry = body.industry.trim();
  }
  if (
    typeof body.status === "string" &&
    ["active", "onboarding", "paused"].includes(body.status)
  ) {
    cellPatch.status = body.status;
  }
  if (body.nucleus && typeof body.nucleus === "object") {
    cellPatch.nucleus = body.nucleus;
  }
  if (body.zoe_config && typeof body.zoe_config === "object") {
    cellPatch.zoe_config = body.zoe_config;
  }

  let updatedCell = null;
  if (Object.keys(cellPatch).length > 0) {
    const { data, error: updateErr } = await db
      .from("living_cells")
      .update(cellPatch)
      .eq("id", workspaceId)
      .eq("owner_id", userId)
      .select("*")
      .single();

    if (updateErr) {
      return NextResponse.json(
        { ok: false, error: updateErr.message },
        { status: 500 }
      );
    }
    updatedCell = data;
  }

  // Optional wallet update (auto-recharge toggle, manual credit adjustment)
  let updatedWallet = null;
  if (body.wallet && typeof body.wallet === "object") {
    const w = body.wallet as Record<string, unknown>;
    const walletPatch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof w.balance_usd === "number") {
      walletPatch.balance_usd = Math.max(0, w.balance_usd);
    }
    if (typeof w.auto_recharge_enabled === "boolean") {
      walletPatch.auto_recharge_enabled = w.auto_recharge_enabled;
    }
    if (typeof w.recharge_threshold_usd === "number") {
      walletPatch.recharge_threshold_usd = w.recharge_threshold_usd;
    }
    if (typeof w.recharge_amount_usd === "number") {
      walletPatch.recharge_amount_usd = w.recharge_amount_usd;
    }

    const { data: wData } = await db
      .from("cell_wallets")
      .update(walletPatch)
      .eq("workspace_id", workspaceId)
      .eq("owner_id", userId)
      .select("*")
      .single();

    updatedWallet = wData;
  }

  return NextResponse.json({
    ok: true,
    workspace: updatedCell,
    wallet: updatedWallet,
  });
}

// ----------------------------------------------------------------------------
// DELETE /api/workspaces?workspaceId=...
// Deletes a non-house Agency Client Cell (House Cell is protected)
// ----------------------------------------------------------------------------
export async function DELETE(req: NextRequest) {
  const { db, userId, error } = await resolveAuthenticatedClient(req);
  if (!db || !userId) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const workspaceId =
    req.nextUrl.searchParams.get("workspaceId") ||
    req.nextUrl.searchParams.get("id") ||
    "";

  if (!workspaceId) {
    return NextResponse.json(
      { ok: false, error: "workspaceId query param is required." },
      { status: 400 }
    );
  }

  const { data: target } = await db
    .from("living_cells")
    .select("id, is_house")
    .eq("id", workspaceId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json(
      { ok: false, error: "Workspace not found." },
      { status: 404 }
    );
  }

  if (target.is_house) {
    return NextResponse.json(
      { ok: false, error: "Your primary House Cell cannot be deleted." },
      { status: 400 }
    );
  }

  const { error: delErr } = await db
    .from("living_cells")
    .delete()
    .eq("id", workspaceId)
    .eq("owner_id", userId);

  if (delErr) {
    return NextResponse.json(
      { ok: false, error: delErr.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, deletedId: workspaceId });
}