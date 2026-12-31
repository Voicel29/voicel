import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export interface ExtensionWorkspaceOption {
  id: string;
  name: string;
  kind: "house" | "client";
  industry: string;
  accentHex: string;
}

const DEFAULT_WORKSPACES: ExtensionWorkspaceOption[] = [
  {
    id: "house",
    name: "Voicel House View",
    kind: "house",
    industry: "House Operations",
    accentHex: "#2DD4BF",
  },
];

const CELL_PALETTE = [
  "#2DD4BF",
  "#38BDF8",
  "#A78BFA",
  "#F59E0B",
  "#34D399",
  "#FB7185",
];

const EXTENSION_CAPABILITIES = [
  "google_maps_bulk",
  "website_contact_enricher",
  "instagram_keyword_bulk",
  "tiktok_keyword_bulk",
  "facebook_keyword_bulk",
  "google_xray_turbo",
];

function buildCorsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, x-voicel-token, x-voicel-workspace",
    "Access-Control-Max-Age": "86400",
  };
}

function extractBearerToken(req: NextRequest): string {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return (req.headers.get("x-voicel-token") || "").trim();
}

function normalizeWorkspaceRows(
  rows: Record<string, unknown>[],
  userId: string
): ExtensionWorkspaceOption[] {
  const mapped: ExtensionWorkspaceOption[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    // Guard ownership if service role client returned multiple owners
    const rowOwner = String(row.owner_id ?? row.user_id ?? "").trim();
    if (rowOwner && rowOwner !== userId) continue;

    const rawId = String(row.id ?? row.workspace_id ?? "").trim();
    if (!rawId || seen.has(rawId)) continue;
    seen.add(rawId);

    const isHouse =
      rawId === "house" ||
      Boolean(row.is_house) ||
      String(row.kind ?? row.type ?? "").toLowerCase() === "house";

    const nucleus =
      row.nucleus && typeof row.nucleus === "object"
        ? (row.nucleus as Record<string, unknown>)
        : {};

    const rawName = String(
      row.name ?? row.title ?? nucleus.businessName ?? "Living Cell"
    ).trim();

    const industry = String(
      row.industry ?? nucleus.niche ?? "General Outbound"
    ).trim();

    const accentHex = isHouse
      ? "#2DD4BF"
      : String(
          nucleus.accentHex || CELL_PALETTE[(i + 1) % CELL_PALETTE.length]
        );

    mapped.push({
      id: rawId,
      name: rawName || (isHouse ? "Voicel House View" : "Client Cell"),
      kind: isHouse ? "house" : "client",
      industry,
      accentHex,
    });
  }

  // Always sort House Cell to the top of the dropdown
  mapped.sort((a, b) => {
    if (a.kind === "house" && b.kind !== "house") return -1;
    if (a.kind !== "house" && b.kind === "house") return 1;
    return 0;
  });

  return mapped.length > 0 ? mapped : DEFAULT_WORKSPACES;
}

function normalizeMemberWorkspaceRows(
  rows: Record<string, unknown>[]
): ExtensionWorkspaceOption[] {
  return rows.map((row, index) => {
    const nucleus =
      row.nucleus && typeof row.nucleus === "object"
        ? (row.nucleus as Record<string, unknown>)
        : {};
    return {
      id: String(row.id || ""),
      name: String(row.name || nucleus.businessName || "Client Cell"),
      kind: (Boolean(row.is_house) ? "house" : "client") as
        | "house"
        | "client",
      industry: String(row.industry || nucleus.niche || "General Outbound"),
      accentHex:
        String(nucleus.accentHex || "") ||
        CELL_PALETTE[(index + 1) % CELL_PALETTE.length],
    };
  }).filter((row) => Boolean(row.id));
}

async function loadUserWorkspaces(
  client: SupabaseClient
): Promise<Record<string, unknown>[]> {
  const candidateTables = ["living_cells", "cell_workspaces", "workspaces"];

  for (const table of candidateTables) {
    const res = await client
      .from(table)
      .select("*")
      .order("created_at", { ascending: true });

    if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
      return res.data as Record<string, unknown>[];
    }
  }

  return [];
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(req),
  });
}

export async function GET(req: NextRequest) {
  const headers = buildCorsHeaders(req);
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const supabaseAnonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const token = extractBearerToken(req);

  // Local Bridge fallback when running locally without a signed-in cloud JWT
  if (!supabaseUrl || !supabaseAnonKey || !token) {
    return NextResponse.json(
      {
        ok: true,
        connected: true,
        authenticated: false,
        mode: "local_bridge",
        user: null,
        workspaces: DEFAULT_WORKSPACES,
        capabilities: EXTENSION_CAPABILITIES,
      },
      { status: 200, headers }
    );
  }

  try {
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    const {
      data: { user },
      error: userError,
    } = await authClient.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        {
          ok: true,
          connected: true,
          authenticated: false,
          mode: "local_bridge",
          user: null,
          workspaces: DEFAULT_WORKSPACES,
          capabilities: EXTENSION_CAPABILITIES,
        },
        { status: 200, headers }
      );
    }

    // Query with user-scoped RLS client first; fall back to service role if needed
    let rows = await loadUserWorkspaces(authClient);
    const adminClient = serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : authClient;

    let viewerRole: "owner" | "agency_team" | "client_viewer" = "owner";
    let memberPermissions = {
      allowOutbound: false,
      allowWalletTopup: false,
    };

    if (rows.length === 0) {
      const normalizedEmail = (user.email || "").trim().toLowerCase();
      const { data: memberships } = await adminClient
        .from("cell_members")
        .select("agency_owner_id, workspace_id, role, permissions, status")
        .eq("status", "active")
        .or(
          `member_user_id.eq.${user.id},member_email.ilike.${normalizedEmail}`
        );

      if (memberships && memberships.length > 0) {
        const workspaceIds = Array.from(
          new Set(
            memberships
              .map((row) => String(row.workspace_id || "").trim())
              .filter(Boolean)
          )
        );
        if (workspaceIds.length > 0) {
          const { data: scopedRows } = await adminClient
            .from("living_cells")
            .select("*")
            .in("id", workspaceIds)
            .order("created_at", { ascending: true });
          rows = (scopedRows || []) as Record<string, unknown>[];
        }
        viewerRole = memberships.some((row) => row.role === "agency_team")
          ? "agency_team"
          : "client_viewer";
        memberPermissions = memberships.reduce<{
          allowOutbound: boolean;
          allowWalletTopup: boolean;
        }>(
          (acc, row) => {
            const permissions =
              row.permissions && typeof row.permissions === "object"
                ? (row.permissions as Record<string, unknown>)
                : {};
            return {
              allowOutbound:
                acc.allowOutbound || permissions.allowOutbound === true,
              allowWalletTopup:
                acc.allowWalletTopup || permissions.allowWalletTopup === true,
            };
          },
          { allowOutbound: false, allowWalletTopup: false }
        );
      }
    }

    if (rows.length === 0 && serviceRoleKey) {
      rows = await loadUserWorkspaces(adminClient);
    }

    const workspaces =
      viewerRole === "owner"
        ? normalizeWorkspaceRows(rows, user.id)
        : normalizeMemberWorkspaceRows(rows);
    const meta = (user.user_metadata || {}) as Record<string, unknown>;
    const displayName = String(
      meta.full_name ||
        meta.name ||
        (user.email ? user.email.split("@")[0] : "Voicel Operator")
    );

    return NextResponse.json(
      {
        ok: true,
        connected: true,
        authenticated: true,
        mode: "cloud",
        user: {
          id: user.id,
          email: user.email || "",
          name: displayName,
        },
        workspaces,
        viewerRole,
        memberPermissions,
        capabilities: EXTENSION_CAPABILITIES,
      },
      { status: 200, headers }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Extension session check failed";
    return NextResponse.json(
      {
        ok: true,
        connected: true,
        authenticated: false,
        mode: "local_bridge",
        warning: message,
        user: null,
        workspaces: DEFAULT_WORKSPACES,
        capabilities: EXTENSION_CAPABILITIES,
      },
      { status: 200, headers }
    );
  }
}