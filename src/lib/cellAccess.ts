import { getSupabaseAdmin } from "@/lib/supabase";

export type CellAccessRole =
  | "owner"
  | "agency_team"
  | "client_viewer";

export interface CellAccessResult {
  authorized: boolean;
  effectiveOwnerId: string;
  role: CellAccessRole;
  workspaceId: string | null;
  permissions: {
    allowOutbound: boolean;
    allowWalletTopup: boolean;
  };
}

export async function resolveCellAccess(
  userId: string,
  userEmail: string | null,
  workspaceId: string
): Promise<CellAccessResult> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      authorized: false,
      effectiveOwnerId: userId,
      role: "owner",
      workspaceId,
      permissions: {
        allowOutbound: false,
        allowWalletTopup: false,
      },
    };
  }

  const normalizedEmail =
    userEmail?.trim().toLowerCase() || "";

  const { data: ownedCell } = await admin
    .from("living_cells")
    .select("id, owner_id")
    .eq("id", workspaceId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (ownedCell) {
    return {
      authorized: true,
      effectiveOwnerId: String(ownedCell.owner_id),
      role: "owner",
      workspaceId,
      permissions: {
        allowOutbound: true,
        allowWalletTopup: true,
      },
    };
  }

  let membershipQuery = admin
    .from("cell_members")
    .select("agency_owner_id, workspace_id, role, permissions, status")
    .eq("workspace_id", workspaceId)
    .eq("status", "active");

  if (normalizedEmail) {
    membershipQuery = membershipQuery.or(
      `member_user_id.eq.${userId},member_email.ilike.${normalizedEmail}`
    );
  } else {
    membershipQuery = membershipQuery.eq("member_user_id", userId);
  }

  const { data: memberships } = await membershipQuery.limit(10);
  const membership = memberships?.[0];
  if (!membership) {
    return {
      authorized: false,
      effectiveOwnerId: userId,
      role: "owner",
      workspaceId,
      permissions: {
        allowOutbound: false,
        allowWalletTopup: false,
      },
    };
  }

  const role =
    membership.role === "agency_team"
      ? "agency_team"
      : "client_viewer";
  const permissions =
    membership.permissions &&
    typeof membership.permissions === "object"
      ? (membership.permissions as Record<string, unknown>)
      : {};

  return {
    authorized: true,
    effectiveOwnerId: String(membership.agency_owner_id),
    role,
    workspaceId,
    permissions: {
      allowOutbound: permissions.allowOutbound === true,
      allowWalletTopup: permissions.allowWalletTopup === true,
    },
  };
}
