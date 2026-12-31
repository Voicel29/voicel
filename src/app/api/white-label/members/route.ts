import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

async function resolveUser(req: NextRequest) {
  const token = (req.headers.get("authorization") || "")
    .replace(/^Bearer\s+/i, "")
    .trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return null;
  const authClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
  } = await authClient.auth.getUser(token);
  return user?.id && user.email ? user : null;
}

async function findUserByEmail(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  email: string
) {
  let page = 1;
  while (page <= 20) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    const found = data?.users.find(
      (item) => item.email?.trim().toLowerCase() === email.toLowerCase()
    );
    if (found) return found;
    if (!data?.users || data.users.length < 100) break;
    page += 1;
  }
  return null;
}

export async function GET(req: NextRequest) {
  const user = await resolveUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: true, members: [], viewerRole: "owner" });
  }

  const workspaceId = req.nextUrl.searchParams.get("workspaceId")?.trim();
  let query = admin
    .from("cell_members")
    .select("*")
    .eq("agency_owner_id", user.id)
    .order("created_at", { ascending: false });
  if (workspaceId) query = query.eq("workspace_id", workspaceId);
  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, members: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await resolveUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase admin unavailable" }, { status: 500 });
  }

  const body = await req.json().catch(() => ({}));
  const workspaceId = String(body.workspaceId || "").trim();
  const memberName = String(body.memberName || "").trim();
  const email = String(body.memberEmail || body.email || "").trim().toLowerCase();
  const role =
    body.role === "agency_team" ? "agency_team" : "client_viewer";
  const tempPassword =
    typeof body.tempPassword === "string" && body.tempPassword.trim()
      ? body.tempPassword.trim()
      : "";
  const allowOutbound =
    role === "agency_team" || body.permissions?.allowOutbound === true;
  const allowWalletTopup = body.permissions?.allowWalletTopup === true;

  if (!workspaceId || !email) {
    return NextResponse.json(
      { ok: false, error: "workspaceId and member email are required." },
      { status: 400 }
    );
  }

  const { data: ownedCell } = await admin
    .from("living_cells")
    .select("id")
    .eq("id", workspaceId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!ownedCell) {
    return NextResponse.json(
      { ok: false, error: "You do not own this workspace." },
      { status: 403 }
    );
  }

  let memberUserId: string | null = null;
  const credentialsPassword = tempPassword || "";

  if (tempPassword) {
    const existing = await findUserByEmail(admin, email);
    if (existing) {
      memberUserId = existing.id;
    } else {
      const { data: createdUser, error: createErr } =
        await admin.auth.admin.createUser({
          email,
          password: tempPassword,
          email_confirm: true,
          user_metadata: {
            full_name: memberName,
            invited_role: role,
          },
        });
      if (createErr || !createdUser?.user) {
        return NextResponse.json(
          { ok: false, error: createErr?.message || "Failed to create user." },
          { status: 400 }
        );
      }
      memberUserId = createdUser.user.id;
    }
  }

  const inviteToken =
    tempPassword ? null : crypto.randomUUID().replace(/-/g, "");
  const permissions = {
    allowOutbound,
    allowWalletTopup,
  };

  const { data: member, error: memberErr } = await admin
    .from("cell_members")
    .upsert(
      {
        agency_owner_id: user.id,
        workspace_id: workspaceId,
        member_user_id: memberUserId,
        member_email: email,
        member_name: memberName || null,
        role,
        invite_token: inviteToken,
        status: tempPassword ? "active" : "invited",
        permissions,
      },
      { onConflict: "workspace_id,member_email" }
    )
    .select("*")
    .single();

  if (memberErr) {
    return NextResponse.json(
      { ok: false, error: memberErr.message },
      { status: 400 }
    );
  }

  let inviteUrl: string | null = null;
  if (!tempPassword && inviteToken) {
    const { data: whiteLabel } = await admin
      .from("agency_white_labels")
      .select("slug")
      .eq("owner_id", user.id)
      .maybeSingle();
    const slug = String(whiteLabel?.slug || "").trim();
    inviteUrl = slug
      ? `https://${slug}.voicel.xyz/signup?invite=${inviteToken}`
      : `https://voicel.xyz/signup?invite=${inviteToken}`;
  }

  return NextResponse.json({
    ok: true,
    member,
    inviteUrl,
    credentialsPassword: tempPassword ? credentialsPassword : null,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await resolveUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase admin unavailable" }, { status: 500 });
  }
  const body = await req.json().catch(() => ({}));
  if (typeof body.inviteToken === "string" && body.inviteToken.trim()) {
    const inviteToken = body.inviteToken.trim();
    const { data: invited } = await admin
      .from("cell_members")
      .select("id, member_email")
      .eq("invite_token", inviteToken)
      .eq("status", "invited")
      .maybeSingle();
    if (!invited) {
      return NextResponse.json(
        { ok: false, error: "Invite is invalid or already used." },
        { status: 404 }
      );
    }
    if (
      String(invited.member_email).trim().toLowerCase() !==
      String(user.email).trim().toLowerCase()
    ) {
      return NextResponse.json(
        { ok: false, error: "This invite belongs to a different email." },
        { status: 403 }
      );
    }
    const { data, error } = await admin
      .from("cell_members")
      .update({
        member_user_id: user.id,
        status: "active",
        invite_token: null,
      })
      .eq("id", invited.id)
      .select("*")
      .maybeSingle();
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, member: data });
  }
  const memberId = String(body.memberId || "").trim();
  if (!memberId) {
    return NextResponse.json({ ok: false, error: "memberId is required." }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.role === "agency_team" || body.role === "client_viewer") {
    patch.role = body.role;
  }
  if (body.status === "active" || body.status === "invited" || body.status === "revoked") {
    patch.status = body.status;
  }
  if (body.permissions && typeof body.permissions === "object") {
    patch.permissions = body.permissions;
  }

  const { data, error } = await admin
    .from("cell_members")
    .update(patch)
    .eq("id", memberId)
    .eq("agency_owner_id", user.id)
    .select("*")
    .maybeSingle();
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ ok: false, error: "Member not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, member: data });
}

export async function DELETE(req: NextRequest) {
  const user = await resolveUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Supabase admin unavailable" }, { status: 500 });
  }
  const memberId =
    req.nextUrl.searchParams.get("memberId")?.trim() ||
    req.nextUrl.searchParams.get("id")?.trim() ||
    "";
  if (!memberId) {
    return NextResponse.json({ ok: false, error: "memberId is required." }, { status: 400 });
  }
  const { error } = await admin
    .from("cell_members")
    .delete()
    .eq("id", memberId)
    .eq("agency_owner_id", user.id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true, deletedId: memberId });
}
