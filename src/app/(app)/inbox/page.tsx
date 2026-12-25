"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  HelpCircle,
  Inbox,
  MessageSquare,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  useVoicel,
  type AppNotification,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from "@/context/VoicelContext";

type InboxTab = "messages" | "tickets" | "notifications";
type TicketFilter = "All" | SupportTicketStatus;
type NotificationFilter = "all" | "leads" | "ai" | "support";

const TICKET_CATEGORIES: SupportTicketCategory[] = [
  "Setup & Onboarding",
  "Dialer & Numbers",
  "AI Zoe / Blitz",
  "Scraping & Leads",
  "Billing & Founding 25",
  "Custom Build (Sivectra)",
];

const TICKET_PRIORITIES: SupportTicketPriority[] = [
  "Normal",
  "High",
  "Urgent",
];

const QUICK_CHAT_STARTERS = [
  "Can you review my Offer Nucleus copy for higher reply rates?",
  "Need help matching local Caller ID area codes to my target cities.",
  "Want to connect AI Zoe <15s webhook to our website / Meta Lead Ads.",
  "Interested in a custom Sivectra website / AI commercial build.",
];

function statusBadgeStyle(status: SupportTicketStatus): string {
  if (status === "Open") {
    return "bg-amber-400/15 text-amber-300 border-amber-400/40";
  }
  if (status === "In Progress") {
    return "bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/40";
  }
  return "bg-emerald-400/15 text-emerald-300 border-emerald-400/35";
}

function priorityBadgeStyle(priority: SupportTicketPriority): string {
  if (priority === "Urgent") {
    return "bg-rose-500/18 text-rose-300 border-rose-500/40";
  }
  if (priority === "High") {
    return "bg-amber-400/15 text-amber-300 border-amber-400/35";
  }
  return "bg-white/8 text-slate-300 border-white/12";
}

function matchesNotificationFilter(
  n: AppNotification,
  f: NotificationFilter
): boolean {
  if (f === "all") return true;
  if (f === "leads") {
    return n.kind === "import" || n.kind === "dedupe" || n.kind === "verify";
  }
  if (f === "ai") {
    return n.kind === "zoe" || n.kind === "chloe";
  }
  return (
    n.kind === "ticket" ||
    n.kind === "message" ||
    n.kind === "broadcast" ||
    n.kind === "system"
  );
}

function InboxWorkspaceInner() {
  const searchParams = useSearchParams();
  const initialUrlTab = searchParams.get("tab") as InboxTab | null;

  const {
    activeCell,
    userEmail,
    isFounderUser,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    directMessages,
    unreadMessagesCount,
    sendDirectMessage,
    markAllDirectMessagesRead,
    supportTickets,
    openTicketsCount,
    createSupportTicket,
    replyToSupportTicket,
    updateSupportTicketStatus,
  } = useVoicel();

  const [activeTab, setActiveTab] = useState<InboxTab>(() =>
    initialUrlTab === "tickets" ||
    initialUrlTab === "notifications" ||
    initialUrlTab === "messages"
      ? initialUrlTab
      : "messages"
  );

  // Direct Chat composer
  const [chatDraft, setChatDraft] = useState("");

  // Support Ticket state
  const [ticketFilter, setTicketFilter] = useState<TicketFilter>("All");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState<SupportTicketCategory>(
    "Setup & Onboarding"
  );
  const [ticketPriority, setTicketPriority] =
    useState<SupportTicketPriority>("Normal");
  const [ticketDescription, setTicketDescription] = useState("");
  const [ticketReplyDraft, setTicketReplyDraft] = useState("");

  // Notifications filter
  const [notifFilter, setNotifFilter] = useState<NotificationFilter>("all");

  const filteredTickets = useMemo(() => {
    if (ticketFilter === "All") return supportTickets;
    return supportTickets.filter((t) => t.status === ticketFilter);
  }, [supportTickets, ticketFilter]);

  const activeTicket = useMemo(() => {
    if (filteredTickets.length === 0) return null;
    return (
      filteredTickets.find((t) => t.id === selectedTicketId) ||
      filteredTickets[0]
    );
  }, [filteredTickets, selectedTicketId]);

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((n) => matchesNotificationFilter(n, notifFilter)),
    [notifications, notifFilter]
  );

  const handleSwitchTab = (next: InboxTab) => {
    setActiveTab(next);
    if (next === "messages" && unreadMessagesCount > 0) {
      markAllDirectMessagesRead();
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    sendDirectMessage({
      body: chatDraft,
      workspaceId: activeCell.id,
      workspaceName: activeCell.name,
      senderRole: isFounderUser ? "founder" : "client",
    });
    setChatDraft("");
    markAllDirectMessagesRead();
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketDescription.trim()) return;
    const created = createSupportTicket({
      subject: ticketSubject,
      category: ticketCategory,
      priority: ticketPriority,
      description: ticketDescription,
    });
    setTicketSubject("");
    setTicketDescription("");
    setTicketPriority("Normal");
    setNewTicketOpen(false);
    setSelectedTicketId(created.id);
    setActiveTab("tickets");
  };

  const handlePostTicketReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !ticketReplyDraft.trim()) return;
    replyToSupportTicket(
      activeTicket.id,
      ticketReplyDraft,
      isFounderUser ? "founder" : "client"
    );
    setTicketReplyDraft("");
  };

  return (
    <div className="space-y-5">
      {/* TOP HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#11151A] border border-white/10 rounded-2xl p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] font-mono text-[10px] font-bold uppercase tracking-wider">
              <Inbox className="w-3 h-3" />
              Direct Founder Comms · Support Desk · Alerts
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/6 border border-white/10 font-mono text-[10px] text-slate-300">
              Active Cell: {activeCell.name}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Messages, Support Tickets &amp; Account Notifications
          </h1>
          <p className="text-xs text-slate-400">
            Message Arnold &amp; the Voicel engineering team directly inside the
            OS, open &amp; track priority tickets, or review system alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab("tickets");
              setNewTicketOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2.5 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Open Support Ticket</span>
          </button>

          {isFounderUser && (
            <Link
              href="/founder"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/12 hover:bg-amber-400/20 text-amber-300 font-extrabold text-xs px-3.5 py-2.5"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Founder Ticket &amp; Revenue HQ →</span>
            </Link>
          )}
        </div>
      </div>

      {/* 3-TAB NAVIGATION BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => handleSwitchTab("messages")}
          className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer flex items-center justify-between ${
            activeTab === "messages"
              ? "bg-[#2DD4BF]/12 border-[#2DD4BF]"
              : "bg-[#11151A] border-white/8 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0D10] border border-white/10 flex items-center justify-center text-[#2DD4BF]">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                Direct Messages
              </div>
              <div className="text-[11px] text-slate-400">
                1-on-1 chat with Founder Desk
              </div>
            </div>
          </div>
          {unreadMessagesCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF] text-[#0B0D10] font-mono text-[10px] font-extrabold">
              {unreadMessagesCount} new
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTab("tickets")}
          className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer flex items-center justify-between ${
            activeTab === "tickets"
              ? "bg-[#2DD4BF]/12 border-[#2DD4BF]"
              : "bg-[#11151A] border-white/8 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0D10] border border-white/10 flex items-center justify-center text-amber-300">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                Support Tickets
              </div>
              <div className="text-[11px] text-slate-400">
                Track setup, bugs &amp; custom builds
              </div>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
              openTicketsCount > 0
                ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                : "bg-white/6 text-slate-300"
            }`}
          >
            {openTicketsCount} open
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTab("notifications")}
          className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer flex items-center justify-between ${
            activeTab === "notifications"
              ? "bg-[#2DD4BF]/12 border-[#2DD4BF]"
              : "bg-[#11151A] border-white/8 hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0B0D10] border border-white/10 flex items-center justify-center text-emerald-300">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">
                Account Notifications
              </div>
              <div className="text-[11px] text-slate-400">
                Imports, dedupes, Zoe &amp; broadcasts
              </div>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
              unreadNotificationsCount > 0
                ? "bg-[#2DD4BF] text-[#0B0D10]"
                : "bg-white/6 text-slate-300"
            }`}
          >
            {unreadNotificationsCount} unread
          </span>
        </button>
      </div>

      {/* =========================================================
          TAB 1: DIRECT CLIENT <-> FOUNDER MESSAGING
          ========================================================= */}
      {activeTab === "messages" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 8 Cols: Live Chat Stream */}
          <div className="lg:col-span-8 bg-[#11151A] border border-white/10 rounded-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-2 bg-[#0E1217]">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <div>
                  <div className="text-xs font-bold text-white">
                    Arnold · Founder &amp; Principal Architect (Voicel /
                    Sivectra)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Direct In-App Line · Active Workspace:{" "}
                    <strong className="text-[#2DD4BF]">{activeCell.name}</strong>
                  </div>
                </div>
              </div>

              {unreadMessagesCount > 0 && (
                <button
                  type="button"
                  onClick={markAllDirectMessagesRead}
                  className="rounded-lg bg-white/8 hover:bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF] cursor-pointer"
                >
                  Mark all read ✓
                </button>
              )}
            </div>

            {/* Messages Thread */}
            <div className="p-5 space-y-3 max-h-105 overflow-y-auto bg-[#0B0D10]/55">
              {directMessages.map((msg) => {
                const fromFounder = msg.senderRole === "founder";
                const alignRight = isFounderUser ? fromFounder : !fromFounder;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      alignRight ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-xl rounded-2xl px-4 py-3 text-xs space-y-1 border ${
                        fromFounder
                          ? "bg-[#111A1D] border-[#2DD4BF]/35 text-slate-100"
                          : "bg-[#171C23] border-white/12 text-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 text-[10px] font-mono">
                        <span
                          className={
                            fromFounder
                              ? "text-[#2DD4BF] font-bold"
                              : "text-slate-300 font-bold"
                          }
                        >
                          {msg.senderName}
                        </span>
                        <span className="text-slate-500">{msg.createdAt}</span>
                      </div>
                      <p className="leading-relaxed whitespace-pre-line">
                        {msg.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Starter Chips */}
            <div className="px-5 py-2.5 bg-[#0E1217] border-t border-white/8 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="font-mono text-[10px] uppercase text-slate-400 shrink-0 mr-1">
                Quick Ask:
              </span>
              {QUICK_CHAT_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setChatDraft(starter)}
                  className="px-2.5 py-1 rounded-lg bg-[#11151A] hover:bg-white/8 border border-white/10 text-[11px] text-slate-300 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendChat}
              className="p-4 bg-[#11151A] border-t border-white/8 flex items-end gap-2.5"
            >
              <textarea
                rows={2}
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={
                  isFounderUser
                    ? "Send a direct founder message to workspace thread..."
                    : "Type a message directly to Arnold & Voicel Support..."
                }
                className="flex-1 bg-[#0B0D10] border border-white/12 rounded-xl p-3 text-xs text-white outline-none focus:border-[#2DD4BF] resize-none"
              />
              <button
                type="submit"
                disabled={!chatDraft.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-4 py-3 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>

          {/* Right 4 Cols: Direct Concierge & Escalation Card */}
          <div className="lg:col-span-4 space-y-4 text-xs">
            <div className="bg-[#11151A] border border-white/10 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-300" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Founding Member Concierge
                </span>
              </div>
              <h3 className="text-sm font-bold text-white">
                When to Message vs. Open a Ticket
              </h3>
              <ul className="space-y-2 text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Direct Message:</strong> Fast
                    strategy questions, Offer Nucleus copy reviews, or quick
                    onboarding check-ins.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Support Ticket:</strong>{" "}
                    Webhook integrations, Twilio number provisioning, custom
                    Sivectra website/AI ad deliverables, or anything needing
                    tracked status.
                  </span>
                </li>
              </ul>

              <div className="pt-2 border-t border-white/8 space-y-2">
                <div className="rounded-xl bg-[#0B0D10] border border-white/8 px-3 py-2.5 flex items-center justify-between">
                  <span className="text-slate-400 inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Founder Direct SMS:</span>
                  </span>
                  <a
                    href="sms:+17028612056"
                    className="font-mono font-bold text-[#2DD4BF] hover:underline"
                  >
                    (702) 861-2056
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("tickets");
                    setNewTicketOpen(true);
                  }}
                  className="w-full rounded-xl bg-white hover:bg-slate-100 text-[#0B0D10] font-extrabold py-2.5 cursor-pointer"
                >
                  + Open Tracked Support Ticket
                </button>
              </div>
            </div>

            <div className="bg-[#11151A] border border-white/10 rounded-2xl p-4 space-y-1.5">
              <div className="font-mono text-[10px] uppercase text-slate-400">
                Signed-In Member Identity
              </div>
              <div className="font-mono text-xs font-bold text-white truncate">
                {userEmail || "Active Workspace Session"}
              </div>
              <div className="text-[11px] text-slate-400">
                All messages &amp; tickets automatically attach your active
                Cell context (<strong className="text-white">{activeCell.name}</strong>
                ).
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          TAB 2: SUPPORT TICKETS (+ OPEN TICKET MODAL & 2-PANE DESK)
          ========================================================= */}
      {activeTab === "tickets" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#11151A] border border-white/10 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["All", "Open", "In Progress", "Closed"] as TicketFilter[]).map(
                (st) => {
                  const active = ticketFilter === st;
                  const count =
                    st === "All"
                      ? supportTickets.length
                      : supportTickets.filter((t) => t.status === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTicketFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]"
                          : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                      }`}
                    >
                      {st} ({count})
                    </button>
                  );
                }
              )}
            </div>

            <button
              type="button"
              onClick={() => setNewTicketOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-3.5 py-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New Ticket</span>
            </button>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="bg-[#11151A] border border-white/10 rounded-2xl p-12 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/35 flex items-center justify-center text-[#2DD4BF] mx-auto">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-white">
                No {ticketFilter === "All" ? "" : ticketFilter.toLowerCase()}{" "}
                tickets right now
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Need help setting up AI Zoe webhooks, verifying numbers, or
                launching your custom Founding 25 deliverables? Open a ticket
                and track every update here.
              </p>
              <button
                type="button"
                onClick={() => setNewTicketOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Open Your First Ticket</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 5 Cols: Ticket List */}
              <div className="lg:col-span-5 bg-[#11151A] border border-white/10 rounded-2xl p-3 space-y-2 max-h-135 overflow-y-auto">
                {filteredTickets.map((tkt) => {
                  const selected = activeTicket?.id === tkt.id;
                  return (
                    <div
                      key={tkt.id}
                      onClick={() => setSelectedTicketId(tkt.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setSelectedTicketId(tkt.id);
                      }}
                      className={`rounded-xl p-3.5 border transition-colors cursor-pointer space-y-1.5 ${
                        selected
                          ? "bg-[#2DD4BF]/12 border-[#2DD4BF]/50"
                          : "bg-[#0B0D10] border-white/8 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-extrabold text-[#2DD4BF]">
                          {tkt.ticketNumber}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${priorityBadgeStyle(
                              tkt.priority
                            )}`}
                          >
                            {tkt.priority}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${statusBadgeStyle(
                              tkt.status
                            )}`}
                          >
                            {tkt.status}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-bold text-white line-clamp-1">
                        {tkt.subject}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="truncate">
                          {tkt.category} · {tkt.workspaceName}
                        </span>
                        <span className="font-mono text-[10px] shrink-0 ml-2">
                          {tkt.replies.length} repl
                          {tkt.replies.length === 1 ? "y" : "ies"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right 7 Cols: Active Ticket Detail & Reply Thread */}
              {activeTicket && (
                <div className="lg:col-span-7 bg-[#11151A] border border-white/10 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-white/8">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#2DD4BF]">
                            {activeTicket.ticketNumber}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${statusBadgeStyle(
                              activeTicket.status
                            )}`}
                          >
                            {activeTicket.status}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${priorityBadgeStyle(
                              activeTicket.priority
                            )}`}
                          >
                            {activeTicket.priority} Priority
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/6 font-mono text-[10px] text-slate-300">
                            {activeTicket.category}
                          </span>
                        </div>
                        <h2 className="text-base font-bold text-white">
                          {activeTicket.subject}
                        </h2>
                        <p className="text-[11px] text-slate-400">
                          Opened {activeTicket.createdAt} by{" "}
                          <strong className="text-slate-200">
                            {activeTicket.clientName}
                          </strong>{" "}
                          ({activeTicket.clientEmail}) · Cell:{" "}
                          <span className="text-[#2DD4BF]">
                            {activeTicket.workspaceName}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {activeTicket.status !== "Closed" ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateSupportTicketStatus(
                                activeTicket.id,
                                "Closed"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/40 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Close Ticket</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              updateSupportTicketStatus(activeTicket.id, "Open")
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Reopen Ticket</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Original Ticket Description */}
                    <div className="rounded-xl bg-[#0B0D10] border border-white/10 p-4 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                        <span>ORIGINAL REQUEST · {activeTicket.clientName}</span>
                        <span>{activeTicket.createdAt}</span>
                      </div>
                      <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                        {activeTicket.description}
                      </p>
                    </div>

                    {/* Replies */}
                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {activeTicket.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={`rounded-xl p-3.5 border text-xs space-y-1 ${
                            rep.authorRole === "founder"
                              ? "bg-[#101B1E] border-[#2DD4BF]/35"
                              : "bg-[#0B0D10] border-white/8"
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span
                              className={
                                rep.authorRole === "founder"
                                  ? "text-[#2DD4BF] font-bold"
                                  : "text-white font-bold"
                              }
                            >
                              {rep.authorName}
                            </span>
                            <span className="text-slate-500">
                              {rep.createdAt}
                            </span>
                          </div>
                          <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                            {rep.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Reply Form */}
                  <form
                    onSubmit={handlePostTicketReply}
                    className="pt-3 border-t border-white/8 flex items-end gap-2"
                  >
                    <textarea
                      rows={2}
                      value={ticketReplyDraft}
                      onChange={(e) => setTicketReplyDraft(e.target.value)}
                      placeholder={
                        activeTicket.status === "Closed"
                          ? "Ticket is closed — post a reply or click Reopen Ticket above..."
                          : "Add a reply or update to this ticket..."
                      }
                      className="flex-1 bg-[#0B0D10] border border-white/12 rounded-xl p-3 text-xs text-white outline-none focus:border-[#2DD4BF] resize-none"
                    />
                    <button
                      type="submit"
                      disabled={!ticketReplyDraft.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-4 py-3 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Reply</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 3: ACCOUNT NOTIFICATIONS FEED
          ========================================================= */}
      {activeTab === "notifications" && (
        <div className="bg-[#11151A] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: "all", label: "All Activity" },
                  { id: "leads", label: "Imports, Dedupe & Verify" },
                  { id: "ai", label: "AI Zoe & AI Chloe" },
                  { id: "support", label: "Founder & Tickets" },
                ] as { id: NotificationFilter; label: string }[]
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setNotifFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    notifFilter === pill.id
                      ? "bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]"
                      : "bg-[#0B0D10] border-white/8 text-slate-400 hover:text-white"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="rounded-xl bg-[#0B0D10] hover:bg-white/8 border border-white/10 px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] cursor-pointer"
                >
                  Mark All Read ({unreadNotificationsCount})
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={clearNotifications}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B0D10] hover:bg-rose-500/15 border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No notifications in this category yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredNotifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markNotificationRead(n.id)}
                  className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer ${
                    n.read
                      ? "bg-[#0B0D10] border-white/8 opacity-85"
                      : "bg-[#0F1A1D] border-[#2DD4BF]/40"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#11151A] border border-white/10 flex items-center justify-center text-[#2DD4BF] shrink-0 mt-0.5">
                      {n.kind === "zoe" ? (
                        <Bot className="w-4 h-4" />
                      ) : n.kind === "chloe" ? (
                        <Sparkles className="w-4 h-4" />
                      ) : n.kind === "dedupe" || n.kind === "verify" ? (
                        <ShieldCheck className="w-4 h-4" />
                      ) : n.kind === "broadcast" ? (
                        <Crown className="w-4 h-4 text-amber-300" />
                      ) : n.kind === "ticket" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-300" />
                      ) : (
                        <Bell className="w-4 h-4" />
                      )}
                    </div>

                    <div className="space-y-0.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-[#2DD4BF]" />
                        )}
                        <span className="font-bold text-white">{n.title}</span>
                        {n.badge && (
                          <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] font-mono text-[10px] font-bold">
                            {n.badge}
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-slate-500">
                          {n.createdAt}
                        </span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{n.body}</p>
                    </div>
                  </div>

                  {n.href && (
                    <Link
                      href={n.href}
                      onClick={() => markNotificationRead(n.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#11151A] hover:bg-[#1A2027] border border-white/12 px-3 py-1.5 text-[11px] font-bold text-[#2DD4BF] shrink-0 self-start sm:self-center"
                    >
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          MODAL: + OPEN NEW SUPPORT TICKET
          ========================================================= */}
      {newTicketOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTicket}
            className="bg-[#11151A] border border-white/12 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Priority Support &amp; Engineering Desk
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Open Support Ticket · {activeCell.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNewTicketOpen(false)}
                className="p-1.5 rounded-lg bg-[#0B0D10] text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">
                Ticket Subject
              </label>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="e.g. Connect Meta Lead Ads webhook to AI Zoe for Miami Cell"
                className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Category</label>
                <select
                  value={ticketCategory}
                  onChange={(e) =>
                    setTicketCategory(e.target.value as SupportTicketCategory)
                  }
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2.5 text-white outline-none focus:border-[#2DD4BF]"
                >
                  {TICKET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Priority</label>
                <select
                  value={ticketPriority}
                  onChange={(e) =>
                    setTicketPriority(e.target.value as SupportTicketPriority)
                  }
                  className="w-full bg-[#0B0D10] border border-white/12 rounded-xl px-3 py-2.5 text-white outline-none focus:border-[#2DD4BF]"
                >
                  {TICKET_PRIORITIES.map((pri) => (
                    <option key={pri} value={pri}>
                      {pri}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">
                Details / What You Need Done
              </label>
              <textarea
                rows={4}
                required
                value={ticketDescription}
                onChange={(e) => setTicketDescription(e.target.value)}
                placeholder="Describe what you need help with, target area codes, funnel URL, or steps to reproduce..."
                className="w-full bg-[#0B0D10] border border-white/12 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewTicketOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#0B0D10] hover:bg-white/8 text-slate-300 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold cursor-pointer"
              >
                Submit Ticket
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function InboxPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs font-mono text-slate-400">
          Loading Messages, Support Tickets &amp; Notifications...
        </div>
      }
    >
      <InboxWorkspaceInner />
    </Suspense>
  );
}