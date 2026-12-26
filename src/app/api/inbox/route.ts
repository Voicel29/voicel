import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const FOUNDER_EMAILS = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function formatShortStamp(iso?: string | null): string {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  if (sameDay) return `Today · ${timeStr}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} · ${timeStr}`;
}

async function authenticateRequest(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return { admin: null, user: null, isFounder: false, error: "Missing Supabase server keys" };
  }
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return { admin, user: null, isFounder: false, error: "Missing Bearer token" };
  }
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    return { admin, user: null, isFounder: false, error: "Invalid session" };
  }
  const email = (data.user.email || "").trim().toLowerCase();
  const isFounder = FOUNDER_EMAILS.has(email);
  return { admin, user: data.user, email, isFounder, error: null };
}

export async function GET(req: NextRequest) {
  const auth = await authenticateRequest(req);
  if (!auth.admin || !auth.user) {
    return NextResponse.json(
      { ok: false, error: auth.error || "Unauthorized" },
      { status: 401 }
    );
  }

  const { admin, user, email, isFounder } = auth;

  // 1. Fetch Support Tickets (Founder sees ALL accounts' tickets; Client sees their own)
  let ticketsQuery = admin
    .from("support_tickets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (!isFounder) {
    ticketsQuery = ticketsQuery.eq("owner_id", user.id);
  }

  // 2. Fetch Direct Messages & Broadcasts
  let messagesQuery = admin
    .from("direct_messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(300);

  if (!isFounder) {
    messagesQuery = messagesQuery.or(
      `owner_id.eq.${user.id},recipient_email.ilike.${email},is_broadcast.eq.true`
    );
  }

  const [ticketsRes, messagesRes] = await Promise.all([
    ticketsQuery,
    messagesQuery,
  ]);

  const tickets = (ticketsRes.data || []).map((t) => ({
    id: String(t.id),
    ticketNumber: String(t.ticket_number),
    workspaceId: String(t.workspace_id || "house"),
    workspaceName: String(t.workspace_name || "Living Cell"),
    clientName: String(t.client_name || t.client_email || "Member"),
    clientEmail: String(t.client_email || ""),
    subject: String(t.subject || "Support Ticket"),
    category: t.category || "Setup & Onboarding",
    priority: t.priority || "Normal",
    status: t.status || "Open",
    description: String(t.description || ""),
    createdAt: formatShortStamp(t.created_at),
    updatedAt: formatShortStamp(t.updated_at),
    closedAt: t.closed_at ? formatShortStamp(t.closed_at) : undefined,
    replies: Array.isArray(t.replies) ? t.replies : [],
  }));

  const rawMsgs = messagesRes.data || [];
  const messages = rawMsgs
    .filter((m) => !m.is_broadcast)
    .map((m) => ({
      id: String(m.id),
      workspaceId: String(m.workspace_id || "house"),
      workspaceName: String(m.workspace_name || "Voicel Support"),
      senderName: String(m.sender_name || "Voicel"),
      senderEmail: String(m.sender_email || ""),
      senderRole: m.sender_role === "founder" ? "founder" : "client",
      recipientEmail: String(m.recipient_email || ""),
      body: String(m.body || ""),
      createdAt: formatShortStamp(m.created_at),
      read: isFounder ? Boolean(m.read_by_founder) : Boolean(m.read_by_client),
    }));

  const broadcasts = rawMsgs
    .filter((m) => m.is_broadcast)
    .map((m) => ({
      id: `bcast-${m.id}`,
      title: String(m.broadcast_title || "Founder Broadcast"),
      body: String(m.body || ""),
      badge: String(m.broadcast_badge || "Founder Announcement"),
      createdAt: formatShortStamp(m.created_at),
    }));

  return NextResponse.json({
    ok: true,
    isFounder,
    tickets,
    messages,
    broadcasts,
  });
}

export async function POST(req: NextRequest) {
  const auth = await authenticateRequest(req);
  if (!auth.admin || !auth.user) {
    return NextResponse.json(
      { ok: false, error: auth.error || "Unauthorized" },
      { status: 401 }
    );
  }

  const { admin, user, email, isFounder } = auth;
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "");

  // ACTION 1: Send Direct Message (Client -> Founder OR Founder -> Client)
  if (action === "send_message") {
    const cleanBody = String(body.body || "").trim();
    if (!cleanBody) {
      return NextResponse.json({ ok: false, error: "Empty message" }, { status: 400 });
    }

    const senderRole = isFounder ? "founder" : "client";
    const recipientEmail = String(
      body.recipientEmail ||
        (isFounder ? "all-members" : "getvoicel@gmail.com")
    )
      .trim()
      .toLowerCase();

    // Resolve target client owner_id when Founder messages a specific client email
    let threadOwnerId: string | null = isFounder ? null : user.id;
    if (isFounder && recipientEmail && recipientEmail !== "all-members") {
      const { data: prevThread } = await admin
        .from("direct_messages")
        .select("owner_id")
        .ilike("sender_email", recipientEmail)
        .not("owner_id", "is", null)
        .limit(1)
        .maybeSingle();
      if (prevThread?.owner_id) {
        threadOwnerId = prevThread.owner_id;
      } else {
        const { data: tktOwner } = await admin
          .from("support_tickets")
          .select("owner_id")
          .ilike("client_email", recipientEmail)
          .limit(1)
          .maybeSingle();
        if (tktOwner?.owner_id) threadOwnerId = tktOwner.owner_id;
      }
    }

    const { data: inserted, error } = await admin
      .from("direct_messages")
      .insert({
        owner_id: threadOwnerId,
        workspace_id: String(body.workspaceId || "house"),
        workspace_name: String(body.workspaceName || "Voicel Support"),
        sender_name:
          senderRole === "founder"
            ? "Arnold · Founder (Voicel / Sivectra)"
            : String(body.senderName || email || "Voicel Member"),
        sender_email: email,
        sender_role: senderRole,
        recipient_email: recipientEmail,
        body: cleanBody,
        is_broadcast: false,
        read_by_client: senderRole === "client",
        read_by_founder: senderRole === "founder",
      })
      .select("*")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Failed to save message" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: {
        id: String(inserted.id),
        workspaceId: String(inserted.workspace_id),
        workspaceName: String(inserted.workspace_name),
        senderName: String(inserted.sender_name),
        senderEmail: String(inserted.sender_email),
        senderRole: inserted.sender_role,
        recipientEmail: String(inserted.recipient_email),
        body: String(inserted.body),
        createdAt: formatShortStamp(inserted.created_at),
        read: true,
      },
    });
  }

  // ACTION 2: Mark Direct Messages Read
  if (action === "mark_messages_read") {
    if (isFounder) {
      await admin
        .from("direct_messages")
        .update({ read_by_founder: true })
        .eq("read_by_founder", false);
    } else {
      await admin
        .from("direct_messages")
        .update({ read_by_client: true })
        .or(`owner_id.eq.${user.id},recipient_email.ilike.${email}`);
    }
    return NextResponse.json({ ok: true });
  }

  // ACTION 3: Create Support Ticket
  if (action === "create_ticket") {
    const { count } = await admin
      .from("support_tickets")
      .select("*", { count: "exact", head: true });
    const ticketNumber = `VCL-${1001 + (count || 0)}`;

    const { data: inserted, error } = await admin
      .from("support_tickets")
      .insert({
        ticket_number: ticketNumber,
        owner_id: user.id,
        workspace_id: String(body.workspaceId || "house"),
        workspace_name: String(body.workspaceName || "Living Cell"),
        client_name: String(body.clientName || email || "Voicel Operator"),
        client_email: email,
        subject: String(body.subject || "Workspace Support Request").trim(),
        category: String(body.category || "Setup & Onboarding"),
        priority: String(body.priority || "Normal"),
        status: "Open",
        description: String(body.description || "").trim(),
        replies: [],
      })
      .select("*")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Failed to create ticket" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      ticket: {
        id: String(inserted.id),
        ticketNumber: String(inserted.ticket_number),
        workspaceId: String(inserted.workspace_id),
        workspaceName: String(inserted.workspace_name),
        clientName: String(inserted.client_name),
        clientEmail: String(inserted.client_email),
        subject: String(inserted.subject),
        category: inserted.category,
        priority: inserted.priority,
        status: inserted.status,
        description: String(inserted.description),
        createdAt: formatShortStamp(inserted.created_at),
        updatedAt: formatShortStamp(inserted.updated_at),
        replies: [],
      },
    });
  }

  // ACTION 4: Reply to Support Ticket (Client or Founder)
  if (action === "reply_ticket") {
    const ticketId = String(body.ticketId || "");
    const cleanReply = String(body.body || "").trim();
    if (!ticketId || !cleanReply) {
      return NextResponse.json({ ok: false, error: "Missing ticketId or body" }, { status: 400 });
    }

    const { data: existing, error: fetchErr } = await admin
      .from("support_tickets")
      .select("*")
      .eq("id", ticketId)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ ok: false, error: "Ticket not found" }, { status: 404 });
    }
    if (!isFounder && existing.owner_id !== user.id) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const role = isFounder ? "founder" : "client";
    const nowIso = new Date().toISOString();
    const replyObj = {
      id: `trep-${Date.now()}`,
      authorName:
        role === "founder"
          ? "Arnold · Founder"
          : String(body.authorName || existing.client_name || "Member"),
      authorEmail: email,
      authorRole: role,
      body: cleanReply,
      createdAt: formatShortStamp(nowIso),
    };

    const nextReplies = [
      ...(Array.isArray(existing.replies) ? existing.replies : []),
      replyObj,
    ];
    const nextStatus =
      role === "founder" && existing.status === "Open"
        ? "In Progress"
        : existing.status;

    const { error: updErr } = await admin
      .from("support_tickets")
      .update({
        replies: nextReplies,
        status: nextStatus,
        updated_at: nowIso,
      })
      .eq("id", ticketId);

    if (updErr) {
      return NextResponse.json({ ok: false, error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, reply: replyObj, status: nextStatus });
  }

  // ACTION 5: Update Ticket Status (Open / In Progress / Closed)
  if (action === "update_ticket_status") {
    const ticketId = String(body.ticketId || "");
    const status = String(body.status || "Open");
    const nowIso = new Date().toISOString();

    let q = admin
      .from("support_tickets")
      .update({
        status,
        updated_at: nowIso,
        closed_at: status === "Closed" ? nowIso : null,
      })
      .eq("id", ticketId);

    if (!isFounder) {
      q = q.eq("owner_id", user.id);
    }

    const { error } = await q;
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, status });
  }

  // ACTION 6: Founder Broadcast to All Accounts
  if (action === "founder_broadcast") {
    if (!isFounder) {
      return NextResponse.json({ ok: false, error: "Founder only" }, { status: 403 });
    }

    const { error } = await admin.from("direct_messages").insert({
      owner_id: null,
      workspace_id: "house",
      workspace_name: "Founder HQ",
      sender_name: "Arnold · Founder (Voicel / Sivectra)",
      sender_email: email,
      sender_role: "founder",
      recipient_email: "all-members",
      body: String(body.body || "").trim(),
      is_broadcast: true,
      broadcast_title: String(body.title || "Founder Broadcast").trim(),
      broadcast_badge: String(body.badge || "Founder Announcement").trim(),
      read_by_founder: true,
      read_by_client: false,
    });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
}