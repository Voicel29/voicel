import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  escapeTelegramHtml,
  notifyFounderTelegram,
  notifyUserTelegram,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

const FOUNDER_EMAILS = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  return FOUNDER_EMAILS.has(email.trim().toLowerCase());
}

function getAppBaseUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://voicel.xyz"
  ).trim();
  return raw.replace(/\/+$/, "");
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function authenticateRequest(req: NextRequest) {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      user: null,
      admin: null,
      hasServiceRole: false,
      error: "Missing Bearer token",
    };
  }
  if (!url || (!anonKey && !serviceKey)) {
    return {
      user: null,
      admin: null,
      hasServiceRole: false,
      error: "Supabase env vars missing",
    };
  }

  const verifyClient = createClient(url, serviceKey || anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error,
  } = await verifyClient.auth.getUser(token);

  if (error || !user) {
    return {
      user: null,
      admin: null,
      hasServiceRole: false,
      error: error?.message || "Invalid session",
    };
  }

  const serviceAdmin = getSupabaseAdmin();
  const admin =
    serviceAdmin ||
    createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

  return {
    user,
    admin,
    hasServiceRole: Boolean(serviceAdmin),
    error: null,
  };
}

function formatFriendlyStamp(iso?: string | null): string {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);

  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const timeStr = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  if (sameDay) return `Today · ${timeStr}`;

  const dateStr = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${dateStr} · ${timeStr}`;
}

function extractDomainFavicon(rawUrl?: string | null): string {
  if (!rawUrl) return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const u = new URL(withProto);
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (
      !host ||
      host.includes("cal.com") ||
      host.includes("calendly.com") ||
      host.includes("voicel.xyz") ||
      host.includes("localhost")
    ) {
      return "";
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      host
    )}&sz=128`;
  } catch {
    return "";
  }
}

function cleanDisplayCompany(
  candidates: Array<string | null | undefined>,
  fallbackName: string
): string {
  for (const c of candidates) {
    const v = String(c || "").trim();
    if (
      v &&
      v.toLowerCase() !== "voicel house view" &&
      v.toLowerCase() !== "voicel support" &&
      v.toLowerCase() !== "voicel cell" &&
      v.toLowerCase() !== "living cell" &&
      v.toLowerCase() !== "house"
    ) {
      return v;
    }
  }
  return fallbackName ? `${fallbackName}'s Business` : "Member Workspace";
}

export interface InboxMemberDirectoryEntry {
  userId: string;
  email: string;
  fullName: string;
  companyName: string;
  avatarUrl: string;
  tier: string;
  workspaceId: string;
  joinedAt: string;
  lastSignInAt: string;
}

type MemberDirectoryMap = Map<string, InboxMemberDirectoryEntry>;

async function buildMemberDirectory(
  admin: SupabaseClient
): Promise<MemberDirectoryMap> {
  const byEmail: MemberDirectoryMap = new Map();

  const usersPromise = admin.auth.admin
    .listUsers({ page: 1, perPage: 500 })
    .catch(() => ({ data: { users: [] } }));

  const cellsPromise = admin
    .from("living_cells")
    .select(
      "id, owner_id, name, industry, is_house, plan_tier, nucleus, created_at"
    )
    .order("is_house", { ascending: false });

  const billingsPromise = (async () => {
    try {
      const res = await admin
        .from("user_billing")
        .select("user_id, plan_tier, company_name")
        .limit(1000);
      return (res.data || []) as Array<Record<string, unknown>>;
    } catch {
      return [] as Array<Record<string, unknown>>;
    }
  })();

  const [usersResult, cellsResult, billingsList] = await Promise.all([
    usersPromise,
    cellsPromise,
    billingsPromise,
  ]);

  const cellsList = (cellsResult.data || []) as Array<Record<string, unknown>>;

  const cellsByOwner = new Map<string, Array<Record<string, unknown>>>();
  for (const cellRow of cellsList) {
    const oid = String(cellRow.owner_id || "");
    if (!oid) continue;
    const arr = cellsByOwner.get(oid) || [];
    arr.push(cellRow);
    cellsByOwner.set(oid, arr);
  }

  const billingByOwner = new Map<string, Record<string, unknown>>();
  for (const billRow of billingsList) {
    const uid = String(billRow.user_id || "");
    if (uid) billingByOwner.set(uid, billRow);
  }

  const authUsers = usersResult?.data?.users || [];
  for (const u of authUsers) {
    const email = (u.email || "").trim().toLowerCase();
    if (!email || isFounderEmail(email)) continue;

    const meta = (u.user_metadata || {}) as Record<string, unknown>;
    const ownerCells = cellsByOwner.get(u.id) || [];
    const primaryCell = ownerCells[0] || {};
    const nucleus = (
      primaryCell.nucleus && typeof primaryCell.nucleus === "object"
        ? primaryCell.nucleus
        : {}
    ) as Record<string, unknown>;
    const billing = billingByOwner.get(u.id) || {};

    const emailPrefix = email.split("@")[0] || "Member";
    const prettyPrefix = emailPrefix
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (ch: string) => ch.toUpperCase());

    const fullName =
      String(
        meta.full_name ||
          meta.name ||
          meta.account_holder ||
          nucleus.repName ||
          prettyPrefix
      ).trim() || prettyPrefix;

    const companyName = cleanDisplayCompany(
      [
        String(meta.company_name || ""),
        String(meta.business_name || ""),
        String(billing.company_name || ""),
        String(nucleus.businessName || ""),
        String(primaryCell.name || ""),
      ],
      fullName
    );

    const avatarUrl =
      String(
        meta.business_logo_url ||
          meta.avatar_url ||
          meta.picture ||
          nucleus.logoUrl ||
          ""
      ).trim() ||
      extractDomainFavicon(
        String(
          meta.website ||
            nucleus.websiteUrl ||
            nucleus.website ||
            nucleus.bookingUrl ||
            ""
        )
      );

    const tier = String(
      billing.plan_tier || primaryCell.plan_tier || meta.plan_tier || "free"
    ).toLowerCase();

    byEmail.set(email, {
      userId: u.id,
      email,
      fullName,
      companyName,
      avatarUrl,
      tier,
      workspaceId: String(primaryCell.id || "house"),
      joinedAt: u.created_at
        ? new Date(u.created_at).toISOString().slice(0, 10)
        : "",
      lastSignInAt: u.last_sign_in_at || u.created_at || "",
    });
  }

  return byEmail;
}

function mapDbTicketToUi(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    ticketNumber: String(row.ticket_number || "VCL-1001"),
    workspaceId: String(row.workspace_id || "house"),
    workspaceName: String(row.workspace_name || "Living Cell"),
    clientName: String(row.client_name || "Voicel Member"),
    clientEmail: String(row.client_email || ""),
    subject: String(row.subject || "Support Request"),
    category: String(row.category || "Setup & Onboarding"),
    priority: String(row.priority || "Normal"),
    status: String(row.status || "Open"),
    description: String(row.description || ""),
    createdAt: formatFriendlyStamp(String(row.created_at || "")),
    updatedAt: formatFriendlyStamp(
      String(row.updated_at || row.created_at || "")
    ),
    closedAt: row.closed_at
      ? formatFriendlyStamp(String(row.closed_at))
      : undefined,
    replies: Array.isArray(row.replies) ? row.replies : [],
  };
}

function resolveThreadClientEmail(row: Record<string, unknown>): string {
  const senderRole = String(row.sender_role || "client");
  const senderEmail = String(row.sender_email || "").trim().toLowerCase();
  const recipientEmail = String(row.recipient_email || "").trim().toLowerCase();

  if (senderRole === "client" && senderEmail && !isFounderEmail(senderEmail)) {
    return senderEmail;
  }
  if (
    recipientEmail &&
    recipientEmail !== "all-members" &&
    !isFounderEmail(recipientEmail)
  ) {
    return recipientEmail;
  }
  return senderEmail || recipientEmail;
}

function mapDbMessageToUi(
  row: Record<string, unknown>,
  viewerIsFounder: boolean,
  directoryByEmail?: MemberDirectoryMap
) {
  const threadEmail = resolveThreadClientEmail(row);
  const memberProfile = threadEmail ? directoryByEmail?.get(threadEmail) : null;
  const senderRole =
    String(row.sender_role || "client") === "founder" ? "founder" : "client";

  return {
    id: String(row.id),
    ownerId: row.owner_id ? String(row.owner_id) : undefined,
    threadEmail,
    workspaceId: String(
      row.workspace_id || memberProfile?.workspaceId || "house"
    ),
    workspaceName:
      senderRole === "founder"
        ? "Voicel Founder Desk"
        : memberProfile?.companyName ||
          String(row.workspace_name || "Member Workspace"),
    senderName:
      senderRole === "founder"
        ? "Arnold · Founder (Voicel)"
        : memberProfile?.fullName || String(row.sender_name || "Voicel Member"),
    senderEmail: String(row.sender_email || ""),
    senderRole,
    recipientEmail: String(row.recipient_email || "getvoicel@gmail.com"),
    memberCompany:
      memberProfile?.companyName || String(row.workspace_name || ""),
    memberAvatarUrl: memberProfile?.avatarUrl || "",
    body: String(row.body || ""),
    isBroadcast: Boolean(row.is_broadcast),
    title: row.broadcast_title
      ? String(row.broadcast_title)
      : "Founder Broadcast",
    badge: row.broadcast_badge
      ? String(row.broadcast_badge)
      : "Founder Announcement",
    broadcastTitle: row.broadcast_title
      ? String(row.broadcast_title)
      : undefined,
    broadcastBadge: row.broadcast_badge
      ? String(row.broadcast_badge)
      : undefined,
    createdAt: formatFriendlyStamp(String(row.created_at || "")),
    createdAtIso: String(row.created_at || new Date().toISOString()),
    read: viewerIsFounder
      ? Boolean(row.read_by_founder)
      : Boolean(row.read_by_client),
  };
}

export async function GET(req: NextRequest) {
  const { user, admin, error } = await authenticateRequest(req);
  if (!user || !admin) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const email = (user.email || "").trim().toLowerCase();
  const founder = isFounderEmail(email);

  const directoryMap: MemberDirectoryMap = founder
    ? await buildMemberDirectory(admin)
    : new Map();

  let ticketsQuery = admin
    .from("support_tickets")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(200);

  if (!founder) {
    ticketsQuery = ticketsQuery.or(
      `owner_id.eq.${user.id},client_email.ilike.${email}`
    );
  }

  let messagesQuery = admin
    .from("direct_messages")
    .select("*")
    .eq("is_broadcast", false)
    .order("created_at", { ascending: true })
    .limit(500);

  if (!founder) {
    messagesQuery = messagesQuery.or(
      `owner_id.eq.${user.id},recipient_email.ilike.${email},sender_email.ilike.${email}`
    );
  }

  const broadcastsQuery = admin
    .from("direct_messages")
    .select("*")
    .eq("is_broadcast", true)
    .order("created_at", { ascending: false })
    .limit(30);

  const selfCellQuery = !founder
    ? admin
        .from("living_cells")
        .select("id, name, nucleus")
        .eq("owner_id", user.id)
        .order("is_house", { ascending: false })
        .limit(1)
        .maybeSingle()
    : Promise.resolve({ data: null });

  const [ticketsRes, messagesRes, broadcastsRes, selfCellRes] =
    await Promise.all([
      ticketsQuery,
      messagesQuery,
      broadcastsQuery,
      selfCellQuery,
    ]);

  const rawMessages = (messagesRes.data || []) as Array<
    Record<string, unknown>
  >;
  const rawTickets = (ticketsRes.data || []) as Array<Record<string, unknown>>;

  if (founder) {
    for (const row of rawMessages) {
      const tEmail = resolveThreadClientEmail(row);
      if (tEmail && !isFounderEmail(tEmail) && !directoryMap.has(tEmail)) {
        const fallbackName = String(row.sender_name || tEmail.split("@")[0]);
        directoryMap.set(tEmail, {
          userId: row.owner_id ? String(row.owner_id) : "",
          email: tEmail,
          fullName: fallbackName,
          companyName: cleanDisplayCompany(
            [String(row.workspace_name || "")],
            fallbackName
          ),
          avatarUrl: "",
          tier: "free",
          workspaceId: String(row.workspace_id || "house"),
          joinedAt: "",
          lastSignInAt: String(row.created_at || ""),
        });
      }
    }

    for (const tRow of rawTickets) {
      const tEmail = String(tRow.client_email || "").trim().toLowerCase();
      if (tEmail && !isFounderEmail(tEmail) && !directoryMap.has(tEmail)) {
        const fallbackName = String(tRow.client_name || tEmail.split("@")[0]);
        directoryMap.set(tEmail, {
          userId: tRow.owner_id ? String(tRow.owner_id) : "",
          email: tEmail,
          fullName: fallbackName,
          companyName: cleanDisplayCompany(
            [String(tRow.workspace_name || "")],
            fallbackName
          ),
          avatarUrl: "",
          tier: "free",
          workspaceId: String(tRow.workspace_id || "house"),
          joinedAt: "",
          lastSignInAt: String(tRow.created_at || ""),
        });
      }
    }
  }

  const mappedTickets = rawTickets.map(mapDbTicketToUi);

  const mappedMessages = rawMessages
    .filter((row) => {
      if (!founder) {
        const rec = String(row.recipient_email || "").toLowerCase();
        const snd = String(row.sender_email || "").toLowerCase();
        const oid = String(row.owner_id || "");
        return oid === user.id || rec === email || snd === email;
      }
      return true;
    })
    .map((row) => mapDbMessageToUi(row, founder, directoryMap));

  const mappedBroadcasts = (
    (broadcastsRes.data || []) as Array<Record<string, unknown>>
  ).map((row) => mapDbMessageToUi(row, founder, directoryMap));

  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const selfCell = (selfCellRes?.data || {}) as Record<string, unknown>;
  const selfNucleus = (
    selfCell.nucleus && typeof selfCell.nucleus === "object"
      ? selfCell.nucleus
      : {}
  ) as Record<string, unknown>;

  const emailPrefix = (email.split("@")[0] || "Voicel Member")
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch: string) => ch.toUpperCase());

  const resolvedSelfFullName = String(
    meta.full_name || meta.name || selfNucleus.repName || emailPrefix
  ).trim();

  const resolvedSelfCompany = String(
    meta.company_name ||
      meta.business_name ||
      selfNucleus.businessName ||
      (selfCell.name &&
      String(selfCell.name).toLowerCase() !== "voicel house view"
        ? selfCell.name
        : "") ||
      ""
  ).trim();

  const resolvedSelfAvatar =
    String(
      meta.business_logo_url || meta.avatar_url || selfNucleus.logoUrl || ""
    ).trim() ||
    extractDomainFavicon(
      String(
        meta.website ||
          selfNucleus.websiteUrl ||
          selfNucleus.website ||
          selfNucleus.bookingUrl ||
          ""
      )
    );

  const selfProfile = {
    userId: user.id,
    email,
    fullName: resolvedSelfFullName,
    companyName: resolvedSelfCompany,
    avatarUrl: resolvedSelfAvatar,
  };

  return NextResponse.json({
    ok: true,
    isFounder: founder,
    selfProfile,
    directory: founder ? Array.from(directoryMap.values()) : [],
    tickets: mappedTickets,
    messages: mappedMessages,
    broadcasts: mappedBroadcasts,
  });
}

export async function POST(req: NextRequest) {
  const { user, admin, error } = await authenticateRequest(req);
  if (!user || !admin) {
    return NextResponse.json(
      { ok: false, error: error || "Unauthorized" },
      { status: 401 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action || "");
  const email = (user.email || "").trim().toLowerCase();
  const founder = isFounderEmail(email);
  const appBase = getAppBaseUrl();

  if (action === "send_message") {
    const text = String(body.body || "").trim();
    if (!text) {
      return NextResponse.json(
        { ok: false, error: "Message body cannot be empty." },
        { status: 400 }
      );
    }

    let targetClientOwnerId: string | null = user.id;
    let recipientEmail = "getvoicel@gmail.com";
    let workspaceId = String(body.workspaceId || "house");
    let workspaceName = String(body.workspaceName || "Member Workspace");
    const meta = (user.user_metadata || {}) as Record<string, unknown>;

    if (founder) {
      const rawTargetEmail = String(body.recipientEmail || "")
        .trim()
        .toLowerCase();
      const rawTargetUserId = String(body.recipientUserId || "").trim();

      if (
        !rawTargetEmail ||
        rawTargetEmail === "all-members" ||
        isFounderEmail(rawTargetEmail)
      ) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Select a member conversation first before sending a 1-on-1 message.",
          },
          { status: 400 }
        );
      }

      recipientEmail = rawTargetEmail;
      targetClientOwnerId = null;

      if (rawTargetUserId && /^[0-9a-f-]{36}$/i.test(rawTargetUserId)) {
        targetClientOwnerId = rawTargetUserId;
      } else {
        const dir = await buildMemberDirectory(admin);
        const matched = dir.get(rawTargetEmail);
        if (matched?.userId) {
          targetClientOwnerId = matched.userId;
          workspaceId = matched.workspaceId || workspaceId;
          workspaceName = matched.companyName || workspaceName;
        } else {
          const { data: prevMsg } = await admin
            .from("direct_messages")
            .select("owner_id")
            .ilike("sender_email", rawTargetEmail)
            .not("owner_id", "is", null)
            .limit(1)
            .maybeSingle();
          if (prevMsg?.owner_id) {
            targetClientOwnerId = String(prevMsg.owner_id);
          } else {
            const { data: prevTkt } = await admin
              .from("support_tickets")
              .select("owner_id")
              .ilike("client_email", rawTargetEmail)
              .limit(1)
              .maybeSingle();
            if (prevTkt?.owner_id) {
              targetClientOwnerId = String(prevTkt.owner_id);
            }
          }
        }
      }
    } else if (meta.company_name) {
      workspaceName = String(meta.company_name);
    }

    const senderName = founder
      ? "Arnold · Founder (Voicel)"
      : String(
          meta.full_name ||
            body.senderName ||
            email.split("@")[0] ||
            "Voicel Member"
        );

    const { data: inserted, error: insErr } = await admin
      .from("direct_messages")
      .insert({
        owner_id: targetClientOwnerId,
        workspace_id: workspaceId,
        workspace_name: workspaceName,
        sender_name: senderName,
        sender_email: email,
        sender_role: founder ? "founder" : "client",
        recipient_email: recipientEmail,
        body: text,
        is_broadcast: false,
        read_by_client: !founder,
        read_by_founder: founder,
      })
      .select("*")
      .single();

    if (insErr || !inserted) {
      return NextResponse.json(
        { ok: false, error: insErr?.message || "Failed to send message." },
        { status: 500 }
      );
    }

    // Fire Instant 1-on-1 Telegram Notification (Founder <-> Member)
    if (founder) {
      await notifyUserTelegram({
        userId: targetClientOwnerId,
        email: recipientEmail,
        category: "dm_ticket",
        html: [
          `💬 <b>New 1-on-1 Message from Arnold (Founder)</b>`,
          `────────────────────`,
          escapeTelegramHtml(text.slice(0, 600)),
        ].join("\n"),
        buttonText: "Reply in Voicel Inbox ↗",
        buttonUrl: `${appBase}/inbox?tab=messages`,
      });
    } else {
      await notifyFounderTelegram({
        category: "dm_ticket",
        html: [
          `💬 <b>New Member Direct Message!</b>`,
          `🏢 <b>Business:</b> ${escapeTelegramHtml(workspaceName)}`,
          `👤 <b>From:</b> ${escapeTelegramHtml(senderName)} (<code>${escapeTelegramHtml(email)}</code>)`,
          `────────────────────`,
          escapeTelegramHtml(text.slice(0, 600)),
        ].join("\n"),
        buttonText: "Reply in Founder HQ ↗",
        buttonUrl: `${appBase}/founder`,
      });
    }

    return NextResponse.json({
      ok: true,
      message: mapDbMessageToUi(inserted as Record<string, unknown>, founder),
    });
  }

  if (action === "mark_messages_read") {
    const threadEmail = String(body.threadEmail || "")
      .trim()
      .toLowerCase();

    if (founder) {
      if (threadEmail) {
        await admin
          .from("direct_messages")
          .update({ read_by_founder: true })
          .eq("read_by_founder", false)
          .or(
            `sender_email.ilike.${threadEmail},recipient_email.ilike.${threadEmail}`
          );
      } else {
        await admin
          .from("direct_messages")
          .update({ read_by_founder: true })
          .eq("read_by_founder", false);
      }
    } else {
      await admin
        .from("direct_messages")
        .update({ read_by_client: true })
        .eq("read_by_client", false)
        .or(`owner_id.eq.${user.id},recipient_email.ilike.${email}`);
    }

    return NextResponse.json({ ok: true });
  }

  if (action === "update_member_profile") {
    const fullName = String(body.fullName || "").trim();
    const companyName = String(body.companyName || "").trim();
    const avatarUrl =
      typeof body.avatarUrl === "string" ? body.avatarUrl.trim() : undefined;

    const currentMeta = (user.user_metadata || {}) as Record<string, unknown>;
    const nextMeta: Record<string, unknown> = { ...currentMeta };
    if (fullName) nextMeta.full_name = fullName;
    if (companyName) nextMeta.company_name = companyName;
    if (avatarUrl !== undefined) nextMeta.business_logo_url = avatarUrl;

    const serviceAdmin = getSupabaseAdmin();
    if (serviceAdmin) {
      await serviceAdmin.auth.admin.updateUserById(user.id, {
        user_metadata: nextMeta,
      });
      if (companyName) {
        await serviceAdmin
          .from("user_billing")
          .update({ company_name: companyName })
          .eq("user_id", user.id);
      }
    }

    const { data: primaryCell } = await admin
      .from("living_cells")
      .select("id, name, nucleus")
      .eq("owner_id", user.id)
      .order("is_house", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (primaryCell?.id) {
      const prevNucleus = (
        primaryCell.nucleus && typeof primaryCell.nucleus === "object"
          ? primaryCell.nucleus
          : {}
      ) as Record<string, unknown>;

      const updatedNucleus: Record<string, unknown> = { ...prevNucleus };
      if (fullName) updatedNucleus.repName = fullName;
      if (companyName) updatedNucleus.businessName = companyName;
      if (avatarUrl !== undefined) updatedNucleus.logoUrl = avatarUrl;

      await admin
        .from("living_cells")
        .update({
          ...(companyName &&
          String(primaryCell.name || "").toLowerCase() === "voicel house view"
            ? { name: companyName }
            : {}),
          nucleus: updatedNucleus,
        })
        .eq("id", primaryCell.id);
    }

    return NextResponse.json({
      ok: true,
      selfProfile: {
        userId: user.id,
        email,
        fullName: String(nextMeta.full_name || fullName || ""),
        companyName: String(nextMeta.company_name || companyName || ""),
        avatarUrl: String(nextMeta.business_logo_url || avatarUrl || ""),
      },
    });
  }

  if (action === "create_ticket") {
    const { count } = await admin
      .from("support_tickets")
      .select("id", { count: "exact", head: true });
    const seq = 1001 + (count || 0);
    const ticketNumber = `VCL-${seq}`;
    const meta = (user.user_metadata || {}) as Record<string, unknown>;

    const resolvedWorkspaceName = String(
      meta.company_name || body.workspaceName || "Living Cell"
    );
    const resolvedClientName = String(
      meta.full_name || body.clientName || email || "Voicel Member"
    );
    const resolvedSubject = String(
      body.subject || "Workspace Support Request"
    ).trim();
    const resolvedCategory = String(body.category || "Setup & Onboarding");
    const resolvedPriority = String(body.priority || "Normal");
    const resolvedDesc = String(body.description || "").trim();

    const { data: created, error: tErr } = await admin
      .from("support_tickets")
      .insert({
        ticket_number: ticketNumber,
        owner_id: user.id,
        workspace_id: String(body.workspaceId || "house"),
        workspace_name: resolvedWorkspaceName,
        client_name: resolvedClientName,
        client_email: email,
        subject: resolvedSubject,
        category: resolvedCategory,
        priority: resolvedPriority,
        status: "Open",
        description: resolvedDesc,
        replies: [],
      })
      .select("*")
      .single();

    if (tErr || !created) {
      return NextResponse.json(
        { ok: false, error: tErr?.message || "Failed to create ticket." },
        { status: 500 }
      );
    }

    // Ping Founder Phone Immediately on New Support Ticket
    await notifyFounderTelegram({
      category: "dm_ticket",
      html: [
        `🎫 <b>New Support Ticket · ${escapeTelegramHtml(ticketNumber)}</b>`,
        `⚡ <b>Priority:</b> ${escapeTelegramHtml(resolvedPriority)} · <b>${escapeTelegramHtml(resolvedCategory)}</b>`,
        `🏢 <b>Member:</b> ${escapeTelegramHtml(resolvedClientName)} (${escapeTelegramHtml(resolvedWorkspaceName)})`,
        `📧 <code>${escapeTelegramHtml(email)}</code>`,
        `📌 <b>Subject:</b> ${escapeTelegramHtml(resolvedSubject)}`,
        `────────────────────`,
        escapeTelegramHtml(resolvedDesc.slice(0, 450)),
      ].join("\n"),
      buttonText: "Open Founder Ticket Desk ↗",
      buttonUrl: `${appBase}/founder`,
    });

    return NextResponse.json({
      ok: true,
      ticket: mapDbTicketToUi(created as Record<string, unknown>),
    });
  }

  if (action === "reply_ticket") {
    const ticketId = String(body.ticketId || "").trim();
    const replyBody = String(body.body || "").trim();
    if (!ticketId || !replyBody) {
      return NextResponse.json(
        { ok: false, error: "ticketId and body are required." },
        { status: 400 }
      );
    }

    const { data: existing } = await admin
      .from("support_tickets")
      .select("*")
      .eq("id", ticketId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Ticket not found." },
        { status: 404 }
      );
    }

    const isTicketOwner =
      existing.owner_id === user.id ||
      String(existing.client_email || "").trim().toLowerCase() === email;

    if (!founder && !isTicketOwner) {
      return NextResponse.json(
        { ok: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const meta = (user.user_metadata || {}) as Record<string, unknown>;
    const currentReplies = Array.isArray(existing.replies)
      ? existing.replies
      : [];
    const authorDisplayName = founder
      ? "Arnold · Founder (Voicel)"
      : String(
          body.authorName || meta.full_name || existing.client_name || email
        );

    const newReply = {
      id: `trep-${Date.now()}`,
      authorName: authorDisplayName,
      authorEmail: email,
      authorRole: founder ? "founder" : "client",
      body: replyBody,
      createdAt: formatFriendlyStamp(new Date().toISOString()),
    };

    const nextStatus =
      founder && existing.status === "Open" ? "In Progress" : existing.status;

    const { data: updated, error: uErr } = await admin
      .from("support_tickets")
      .update({
        replies: [...currentReplies, newReply],
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticketId)
      .select("*")
      .single();

    if (uErr || !updated) {
      return NextResponse.json(
        { ok: false, error: uErr?.message || "Failed to reply." },
        { status: 500 }
      );
    }

    const tNum = String(existing.ticket_number || "VCL-Ticket");
    const tSub = String(existing.subject || "Support Ticket");

    if (founder) {
      await notifyUserTelegram({
        userId: existing.owner_id ? String(existing.owner_id) : null,
        email: String(existing.client_email || ""),
        category: "dm_ticket",
        html: [
          `🎫 <b>Founder Reply on ${escapeTelegramHtml(tNum)}</b>`,
          `📌 <b>${escapeTelegramHtml(tSub)}</b>`,
          `────────────────────`,
          escapeTelegramHtml(replyBody.slice(0, 500)),
        ].join("\n"),
        buttonText: "View Ticket in Voicel ↗",
        buttonUrl: `${appBase}/inbox?tab=tickets`,
      });
    } else {
      await notifyFounderTelegram({
        category: "dm_ticket",
        html: [
          `🎫 <b>Member Reply on ${escapeTelegramHtml(tNum)}</b>`,
          `👤 <b>From:</b> ${escapeTelegramHtml(authorDisplayName)} (<code>${escapeTelegramHtml(email)}</code>)`,
          `📌 <b>${escapeTelegramHtml(tSub)}</b>`,
          `────────────────────`,
          escapeTelegramHtml(replyBody.slice(0, 500)),
        ].join("\n"),
        buttonText: "Open Founder Ticket Desk ↗",
        buttonUrl: `${appBase}/founder`,
      });
    }

    return NextResponse.json({
      ok: true,
      ticket: mapDbTicketToUi(updated as Record<string, unknown>),
    });
  }

  if (action === "update_ticket_status") {
    const ticketId = String(body.ticketId || "").trim();
    const status = String(body.status || "Open");

    const { data: existing } = await admin
      .from("support_tickets")
      .select("id, owner_id, client_email, client_name, ticket_number, subject")
      .eq("id", ticketId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Ticket not found." },
        { status: 404 }
      );
    }

    const isTicketOwner =
      existing.owner_id === user.id ||
      String(existing.client_email || "").trim().toLowerCase() === email;

    if (!founder && !isTicketOwner) {
      return NextResponse.json(
        { ok: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const { data: updated, error: sErr } = await admin
      .from("support_tickets")
      .update({
        status,
        closed_at: status === "Closed" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticketId)
      .select("*")
      .single();

    if (sErr || !updated) {
      return NextResponse.json(
        { ok: false, error: sErr?.message || "Failed to update ticket." },
        { status: 500 }
      );
    }

    const tNum = String(existing.ticket_number || "Ticket");
    const tSub = String(existing.subject || "Support Request");

    if (founder) {
      await notifyUserTelegram({
        userId: existing.owner_id ? String(existing.owner_id) : null,
        email: String(existing.client_email || ""),
        category: "dm_ticket",
        html: [
          `✅ <b>Ticket ${escapeTelegramHtml(tNum)} Marked ${escapeTelegramHtml(status)}</b>`,
          `📌 ${escapeTelegramHtml(tSub)}`,
        ].join("\n"),
        buttonText: "View Ticket ↗",
        buttonUrl: `${appBase}/inbox?tab=tickets`,
      });
    } else if (status === "Open") {
      await notifyFounderTelegram({
        category: "dm_ticket",
        html: [
          `🔄 <b>Ticket ${escapeTelegramHtml(tNum)} Reopened by Member</b>`,
          `👤 ${escapeTelegramHtml(existing.client_name || email)}`,
          `📌 ${escapeTelegramHtml(tSub)}`,
        ].join("\n"),
        buttonText: "Open Founder Ticket Desk ↗",
        buttonUrl: `${appBase}/founder`,
      });
    }

    return NextResponse.json({
      ok: true,
      ticket: mapDbTicketToUi(updated as Record<string, unknown>),
    });
  }

  if (action === "founder_broadcast") {
    if (!founder) {
      return NextResponse.json(
        { ok: false, error: "Founder access required." },
        { status: 403 }
      );
    }

    const title = String(body.title || "Founder Update").trim();
    const text = String(body.body || "").trim();
    const badge = String(body.badge || "Founder Update").trim();

    if (!text) {
      return NextResponse.json(
        { ok: false, error: "Broadcast message required." },
        { status: 400 }
      );
    }

    const { data: bcast, error: bErr } = await admin
      .from("direct_messages")
      .insert({
        owner_id: null,
        workspace_id: "house",
        workspace_name: "Voicel Official Announcement",
        sender_name: "Arnold · Founder (Voicel / Sivectra)",
        sender_email: email,
        sender_role: "founder",
        recipient_email: "all-members",
        body: text,
        is_broadcast: true,
        broadcast_title: title,
        broadcast_badge: badge,
        read_by_client: false,
        read_by_founder: true,
      })
      .select("*")
      .single();

    if (bErr) {
      return NextResponse.json(
        { ok: false, error: bErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      broadcast: bcast
        ? mapDbMessageToUi(bcast as Record<string, unknown>, true)
        : null,
    });
  }

  return NextResponse.json(
    { ok: false, error: `Unknown action: ${action}` },
    { status: 400 }
  );
}