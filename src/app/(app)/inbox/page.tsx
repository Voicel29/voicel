"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Building2,
  Camera,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  HelpCircle,
  Inbox,
  Loader2,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  useVoicel,
  type AppNotification,
  type SupportTicket,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";

type InboxTab = "messages" | "tickets" | "notifications";
type TicketFilter = "All" | SupportTicketStatus;
type NotificationFilter = "all" | "leads" | "ai" | "support";

interface CloudClientMessage {
  id: string;
  threadEmail?: string;
  workspaceId: string;
  workspaceName: string;
  senderName: string;
  senderEmail: string;
  senderRole: "client" | "founder";
  recipientEmail: string;
  body: string;
  createdAt: string;
  read: boolean;
}

const FOUNDER_AVATAR_CANDIDATES = [
  "/founder-arnold.jpg",
  "/founder-arnold.png",
  "/arnold.jpg",
];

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

function FounderAvatar({
  sizeClass = "w-10 h-10 text-xs",
}: {
  sizeClass?: string;
}) {
  const [candidateIdx, setCandidateIdx] = useState(0);
  const showPhoto = candidateIdx < FOUNDER_AVATAR_CANDIDATES.length;

  return (
    <div
      className={`${sizeClass} rounded-full bg-linear-to-br from-[#2DD4BF]/30 to-emerald-500/20 border border-[#2DD4BF]/50 overflow-hidden flex items-center justify-center font-mono font-extrabold text-[#2DD4BF] shrink-0 select-none`}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={FOUNDER_AVATAR_CANDIDATES[candidateIdx]}
          alt="Arnold — Founder, Voicel"
          onError={() => setCandidateIdx((i) => i + 1)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span>AL</span>
      )}
    </div>
  );
}

function ClientSelfAvatar({
  avatarUrl,
  company,
  fullName,
  sizeClass = "w-7 h-7 text-[10px]",
}: {
  avatarUrl?: string;
  company: string;
  fullName: string;
  sizeClass?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (avatarUrl && failedUrl !== avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={company || fullName || "Business Avatar"}
        onError={() => setFailedUrl(avatarUrl)}
        className={`${sizeClass} rounded-full object-cover border border-[#2DD4BF]/45 bg-[#0B0D10] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-linear-to-br from-[#2DD4BF]/25 to-sky-500/15 border border-[#2DD4BF]/40 flex items-center justify-center font-mono font-extrabold text-[#2DD4BF] shrink-0 select-none`}
    >
      {getInitials(company, fullName)}
    </div>
  );
}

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

async function compressAvatarFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format"));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function getInitials(company: string, fullName: string): string {
  const source = (company || fullName || "VM").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function parseInboxTabParam(raw: string | null): InboxTab | null {
  if (raw === "messages" || raw === "tickets" || raw === "notifications") {
    return raw;
  }
  return null;
}

function InboxWorkspaceInner() {
  const searchParams = useSearchParams();
  const urlTabParam = parseInboxTabParam(searchParams.get("tab"));

  const {
    activeCell,
    userEmail,
    isFounderUser,
    showToast,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    directMessages,
    unreadMessagesCount,
    markAllDirectMessagesRead,
    supportTickets: contextSupportTickets,
    createSupportTicket,
    replyToSupportTicket,
    updateSupportTicketStatus,
  } = useVoicel();

  // Track manual tab selection together with the URL param it was chosen under
  // (100% pure render derivation — zero setState inside useEffect!)
  const [tabSelection, setTabSelection] = useState<{
    tab: InboxTab;
    forUrlTab: InboxTab | null;
  }>(() => ({
    tab: urlTabParam || "messages",
    forUrlTab: urlTabParam,
  }));

  const activeTab: InboxTab =
    urlTabParam && tabSelection.forUrlTab !== urlTabParam
      ? urlTabParam
      : tabSelection.tab;

  const setActiveTab = useCallback(
    (next: InboxTab) => {
      setTabSelection({ tab: next, forUrlTab: urlTabParam });
    },
    [urlTabParam]
  );

  // Live Cloud 1-on-1 Chat, Cloud Support Tickets & Member Identity State
  const [cloudMessages, setCloudMessages] = useState<CloudClientMessage[]>([]);
  const [cloudTickets, setCloudTickets] = useState<SupportTicket[] | null>(
    null
  );
  const [cloudLoaded, setCloudLoaded] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [chatDraft, setChatDraft] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const activeTabRef = useRef<InboxTab>(activeTab);
  const isFounderRef = useRef<boolean>(isFounderUser);

  useEffect(() => {
    activeTabRef.current = activeTab;
    isFounderRef.current = isFounderUser;
  }, [activeTab, isFounderUser]);

  // Editable Member Business Profile (shows live in Founder iOS Messenger!)
  const [profileFullName, setProfileFullName] = useState<string>("");
  const [profileCompany, setProfileCompany] = useState<string>("");
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string>("");
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
  const [isSubmittingTicket, setIsSubmittingTicket] = useState<boolean>(false);
  const [isUpdatingTicket, setIsUpdatingTicket] = useState<boolean>(false);

  // Notifications filter
  const [notifFilter, setNotifFilter] = useState<NotificationFilter>("all");

  const getAccessToken = useCallback(async (): Promise<string> => {
    const sb = getBrowserSupabase();
    if (!sb) return "";
    const { data } = await sb.auth.getSession();
    return data?.session?.access_token || "";
  }, []);

  const fetchAndApplyCloudInbox = useCallback(
    async (opts?: { hydrateProfile?: boolean }) => {
      const token = await getAccessToken();
      if (!token) return;

      try {
        const res = await fetch("/api/inbox", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        if (!res.ok || !data.ok) return;

        if (Array.isArray(data.messages)) {
          const incoming = data.messages as CloudClientMessage[];
          const viewingClientChat =
            activeTabRef.current === "messages" && !isFounderRef.current;
          const hasUnreadFromFounder = incoming.some(
            (m) => m.senderRole === "founder" && !m.read
          );

          if (viewingClientChat && hasUnreadFromFounder) {
            setCloudMessages(incoming.map((m) => ({ ...m, read: true })));
            void fetch("/api/inbox", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ action: "mark_messages_read" }),
            }).catch(() => {});
          } else {
            setCloudMessages(incoming);
          }
          setCloudLoaded(true);
        }

        if (Array.isArray(data.tickets)) {
          setCloudTickets(data.tickets as SupportTicket[]);
        }

        if (
          opts?.hydrateProfile &&
          data.selfProfile &&
          typeof data.selfProfile === "object"
        ) {
          const sp = data.selfProfile as Record<string, unknown>;
          setProfileFullName(String(sp.fullName || ""));
          setProfileCompany(
            String(
              sp.companyName ||
                (activeCell.name !== "Voicel House View" ? activeCell.name : "")
            )
          );
          setProfileAvatarUrl(String(sp.avatarUrl || ""));
        }
      } catch {
        // Non-fatal background sync
      }
    },
    [getAccessToken, activeCell.name]
  );

  // Manual button sync handler (shows spinner on button click)
  const handleManualSyncClick = useCallback(async () => {
    setIsSyncing(true);
    try {
      await fetchAndApplyCloudInbox();
    } finally {
      setIsSyncing(false);
    }
  }, [fetchAndApplyCloudInbox]);

  // Initial async load + 6-second live cloud polling (zero synchronous setState inside effect!)
  useEffect(() => {
    let active = true;
    const initTimer = window.setTimeout(() => {
      if (active) {
        void fetchAndApplyCloudInbox({ hydrateProfile: true });
      }
    }, 0);

    const pollId = window.setInterval(() => {
      if (active) {
        void fetchAndApplyCloudInbox();
      }
    }, 6000);

    return () => {
      active = false;
      window.clearTimeout(initTimer);
      window.clearInterval(pollId);
    };
  }, [fetchAndApplyCloudInbox]);

  const displayedMessages = useMemo<CloudClientMessage[]>(() => {
    if (cloudLoaded) return cloudMessages;
    return directMessages.map((m) => ({
      id: m.id,
      workspaceId: m.workspaceId,
      workspaceName: m.workspaceName,
      senderName: m.senderName,
      senderEmail: m.senderEmail,
      senderRole: m.senderRole,
      recipientEmail: m.recipientEmail,
      body: m.body,
      createdAt: m.createdAt,
      read: m.read,
    }));
  }, [cloudLoaded, cloudMessages, directMessages]);

  const liveUnreadCount = useMemo(() => {
    if (cloudLoaded) {
      return cloudMessages.filter(
        (m) =>
          (isFounderUser
            ? m.senderRole === "client"
            : m.senderRole === "founder") && !m.read
      ).length;
    }
    return unreadMessagesCount;
  }, [cloudLoaded, cloudMessages, isFounderUser, unreadMessagesCount]);

  // Resolve active Support Tickets (Live Cloud Supabase when signed in, Context fallback in demo)
  const effectiveTickets = useMemo<SupportTicket[]>(() => {
    if (cloudTickets !== null) return cloudTickets;
    return contextSupportTickets;
  }, [cloudTickets, contextSupportTickets]);

  const effectiveOpenTicketsCount = useMemo(
    () =>
      effectiveTickets.filter(
        (t) => t.status === "Open" || t.status === "In Progress"
      ).length,
    [effectiveTickets]
  );

  const markCloudThreadRead = useCallback(async () => {
    markAllDirectMessagesRead();
    setCloudMessages((prev) => prev.map((m) => ({ ...m, read: true })));
    const token = await getAccessToken();
    if (!token) return;
    await fetch("/api/inbox", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "mark_messages_read" }),
    }).catch(() => {});
  }, [getAccessToken, markAllDirectMessagesRead]);

  // Auto-scroll chat stream to bottom when new messages arrive
  useEffect(() => {
    if (activeTab !== "messages") return;
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeTab, displayedMessages.length]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === "All") return effectiveTickets;
    return effectiveTickets.filter((t) => t.status === ticketFilter);
  }, [effectiveTickets, ticketFilter]);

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
    if (next === "messages" && liveUnreadCount > 0 && !isFounderUser) {
      void markCloudThreadRead();
    }
    if (next === "tickets") {
      void fetchAndApplyCloudInbox();
    }
  };

  const submitClientDirectMessage = async () => {
    const clean = chatDraft.trim();
    if (!clean || isSending) return;

    if (isFounderUser) {
      showToast(
        "Use Founder HQ → Tab 3 (1-on-1 Messenger) to pick a specific member to message."
      );
      return;
    }

    const tempId = `client-dm-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });

    const optimistic: CloudClientMessage = {
      id: tempId,
      workspaceId: activeCell.id,
      workspaceName: profileCompany.trim() || activeCell.name,
      senderName: profileFullName.trim() || userEmail || "Voicel Member",
      senderEmail: userEmail || "",
      senderRole: "client",
      recipientEmail: "getvoicel@gmail.com",
      body: clean,
      createdAt: `Today · ${nowTime}`,
      read: true,
    };

    setChatDraft("");
    setCloudMessages((prev) => [...prev, optimistic]);
    setCloudLoaded(true);

    const token = await getAccessToken();
    if (!token) {
      showToast("Sign in to deliver live messages to the Founder Desk.");
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "send_message",
          body: clean,
          workspaceId: activeCell.id,
          workspaceName: profileCompany.trim() || activeCell.name,
          senderName: profileFullName.trim() || userEmail || "Voicel Member",
        }),
      });

      const saved = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !saved.ok) {
        showToast(String(saved.error || "Could not send message"));
        setCloudMessages((prev) => prev.filter((m) => m.id !== tempId));
        setChatDraft(clean);
        return;
      }

      if (saved.message && typeof saved.message === "object") {
        setCloudMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? (saved.message as CloudClientMessage) : m
          )
        );
      }
    } catch {
      showToast("Network error sending message.");
      setCloudMessages((prev) => prev.filter((m) => m.id !== tempId));
      setChatDraft(clean);
    } finally {
      setIsSending(false);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    void submitClientDirectMessage();
  };

  const persistProfileToCloud = useCallback(
    async (next: {
      fullName: string;
      companyName: string;
      avatarUrl: string;
      toastLabel?: string;
    }) => {
      const token = await getAccessToken();
      if (!token) {
        showToast("Sign in first to save your Business Profile.");
        return;
      }

      setIsSavingProfile(true);
      try {
        const res = await fetch("/api/inbox", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: "update_member_profile",
            fullName: next.fullName.trim(),
            companyName: next.companyName.trim(),
            avatarUrl: next.avatarUrl,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        if (!res.ok || !data.ok) {
          showToast(String(data.error || "Could not save profile."));
          return;
        }
        showToast(
          next.toastLabel ||
            "Saved Business Picture, Company Name & Account Holder!"
        );
      } catch {
        showToast("Network error saving Business Profile.");
      } finally {
        setIsSavingProfile(false);
      }
    },
    [getAccessToken, showToast]
  );

  const handleAvatarFilePicked = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFileToDataUrl(file);
      setProfileAvatarUrl(compressed);
      await persistProfileToCloud({
        fullName: profileFullName,
        companyName: profileCompany,
        avatarUrl: compressed,
        toastLabel: "Business picture uploaded & synced to your profile!",
      });
    } catch {
      showToast("Could not load that image. Try a PNG or JPG.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveBusinessProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistProfileToCloud({
      fullName: profileFullName,
      companyName: profileCompany,
      avatarUrl: profileAvatarUrl,
    });
  };

  // =========================================================
  // LIVE CLOUD + CONTEXT SUPPORT TICKET HANDLERS
  // =========================================================
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = ticketSubject.trim();
    const cleanDesc = ticketDescription.trim();
    if (!cleanSubject || !cleanDesc || isSubmittingTicket) return;

    const token = await getAccessToken();

    if (!token) {
      const created = createSupportTicket({
        subject: cleanSubject,
        category: ticketCategory,
        priority: ticketPriority,
        description: cleanDesc,
      });
      setTicketSubject("");
      setTicketDescription("");
      setTicketPriority("Normal");
      setNewTicketOpen(false);
      setSelectedTicketId(created.id);
      setActiveTab("tickets");
      return;
    }

    setIsSubmittingTicket(true);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "create_ticket",
          subject: cleanSubject,
          category: ticketCategory,
          priority: ticketPriority,
          description: cleanDesc,
          workspaceId: activeCell.id,
          workspaceName: profileCompany.trim() || activeCell.name,
          clientName: profileFullName.trim() || userEmail || "Voicel Member",
        }),
      });

      const saved = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;

      if (!res.ok || !saved.ok) {
        showToast(String(saved.error || "Could not submit support ticket."));
        return;
      }

      createSupportTicket({
        subject: cleanSubject,
        category: ticketCategory,
        priority: ticketPriority,
        description: cleanDesc,
      });

      if (saved.ticket && typeof saved.ticket === "object") {
        const createdCloud = saved.ticket as SupportTicket;
        setCloudTickets((prev) => [createdCloud, ...(prev || [])]);
        setSelectedTicketId(createdCloud.id);
      } else {
        void fetchAndApplyCloudInbox();
      }

      setTicketSubject("");
      setTicketDescription("");
      setTicketPriority("Normal");
      setTicketFilter("All");
      setNewTicketOpen(false);
      setActiveTab("tickets");
      showToast("Support ticket submitted to Founder Engineering Desk!");
    } catch {
      showToast("Network error submitting support ticket.");
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  const handlePostTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReply = ticketReplyDraft.trim();
    if (!activeTicket || !cleanReply || isUpdatingTicket) return;

    const ticketId = activeTicket.id;
    const role: "founder" | "client" = isFounderUser ? "founder" : "client";
    setTicketReplyDraft("");
    replyToSupportTicket(ticketId, cleanReply, role);

    const token = await getAccessToken();
    if (!token || cloudTickets === null) return;

    const nowLabel = `Today · ${new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })}`;

    setCloudTickets((prev) =>
      prev
        ? prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status:
                    role === "founder" && t.status === "Open"
                      ? ("In Progress" as SupportTicketStatus)
                      : t.status,
                  updatedAt: nowLabel,
                  replies: [
                    ...t.replies,
                    {
                      id: `rep-opt-${Date.now()}`,
                      authorName:
                        role === "founder"
                          ? "Arnold · Founder (Voicel)"
                          : profileFullName.trim() ||
                            userEmail ||
                            "Voicel Member",
                      authorEmail: userEmail || "",
                      authorRole: role,
                      body: cleanReply,
                      createdAt: nowLabel,
                    },
                  ],
                }
              : t
          )
        : prev
    );

    setIsUpdatingTicket(true);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "reply_ticket",
          ticketId,
          body: cleanReply,
          authorName:
            profileFullName.trim() || userEmail || "Voicel Member",
        }),
      });
      const saved = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !saved.ok) {
        showToast(String(saved.error || "Could not post ticket reply."));
      }
      void fetchAndApplyCloudInbox();
    } finally {
      setIsUpdatingTicket(false);
    }
  };

  const handleChangeTicketStatus = async (
    ticketId: string,
    nextStatus: SupportTicketStatus
  ) => {
    updateSupportTicketStatus(ticketId, nextStatus);

    const token = await getAccessToken();
    if (!token || cloudTickets === null) return;

    setCloudTickets((prev) =>
      prev
        ? prev.map((t) =>
            t.id === ticketId
              ? { ...t, status: nextStatus, updatedAt: "Just now" }
              : t
          )
        : prev
    );

    setIsUpdatingTicket(true);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "update_ticket_status",
          ticketId,
          status: nextStatus,
        }),
      });
      const saved = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!res.ok || !saved.ok) {
        showToast(String(saved.error || "Could not update ticket status."));
        void fetchAndApplyCloudInbox();
      }
    } finally {
      setIsUpdatingTicket(false);
    }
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
              Active Cell: {profileCompany || activeCell.name}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Messages, Support Tickets &amp; Account Notifications
          </h1>
          <p className="text-xs text-slate-400">
            Message Arnold &amp; the Voicel engineering team 1-on-1 inside the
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
              <span>Open 2-Pane Founder Messenger →</span>
            </Link>
          )}
        </div>
      </div>

      {/* FOUNDER BANNER SHORTCUT IF LOGGED IN AS GETVOICEL@GMAIL.COM */}
      {isFounderUser && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-400/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-200">
            <Crown className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              You&apos;re signed in as <strong>Founder ({userEmail})</strong>.
              To search all members and open isolated 1-on-1 chats by member,
              use your 2-pane iOS Messenger inside{" "}
              <strong className="text-white">Founder HQ</strong>.
            </span>
          </div>
          <Link
            href="/founder"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#0B0D10] font-extrabold px-3.5 py-1.5 shrink-0"
          >
            <span>Go to Founder 1-on-1 Messenger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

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
                1-on-1 iOS chat with Founder Desk
              </div>
            </div>
          </div>
          {liveUnreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#2DD4BF] text-[#0B0D10] font-mono text-[10px] font-extrabold">
              {liveUnreadCount} new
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
              effectiveOpenTicketsCount > 0
                ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                : "bg-white/6 text-slate-300"
            }`}
          >
            {effectiveOpenTicketsCount} open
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
          TAB 1: iOS 1-ON-1 DIRECT CLIENT <-> FOUNDER MESSAGING
          ========================================================= */}
      {activeTab === "messages" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 8 Cols: iOS 1-on-1 Chat Thread */}
          <div className="lg:col-span-8 bg-[#11151A] border border-white/12 rounded-3xl flex flex-col overflow-hidden h-150 shadow-2xl">
            {/* Sticky Contact Header */}
            <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#0E1217]">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <FounderAvatar sizeClass="w-10 h-10 text-xs" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0E1217] absolute bottom-0 right-0" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <span>Arnold · Founder &amp; Principal Architect</span>
                    <span className="rounded-md bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 px-1.5 py-0.2 font-mono text-[9px] font-bold text-[#2DD4BF]">
                      1-ON-1 PRIVATE
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Voicel / Sivectra Direct Engineering Line · Live Cloud Sync
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleManualSyncClick()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D10] hover:border-[#2DD4BF]/40 border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 text-[#2DD4BF] ${
                    isSyncing ? "animate-spin" : ""
                  }`}
                />
                <span>Sync</span>
              </button>
            </div>

            {/* iOS Bubble Stream */}
            <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-[#0B0D10]">
              {displayedMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-3 py-8">
                  <FounderAvatar sizeClass="w-14 h-14 text-sm" />
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-white">
                      Direct 1-on-1 Line to Arnold (Founder)
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Send a message below for Offer Nucleus reviews, Caller ID
                      setup, or AI Zoe questions. Replies appear right here in
                      real time.
                    </p>
                  </div>
                </div>
              ) : (
                displayedMessages.map((msg) => {
                  const fromFounder = msg.senderRole === "founder";
                  const isMine = isFounderUser ? fromFounder : !fromFounder;

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2.5 ${
                        isMine ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isMine && (
                        <FounderAvatar sizeClass="w-7 h-7 text-[10px]" />
                      )}

                      <div
                        className={`max-w-[78%] sm:max-w-md flex flex-col ${
                          isMine ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-sm ${
                            isMine
                              ? "rounded-2xl rounded-br-sm bg-linear-to-br from-[#2DD4BF] to-emerald-400 text-[#071312] font-semibold"
                              : "rounded-2xl rounded-bl-sm bg-[#1A2029] border border-white/10 text-slate-100"
                          }`}
                        >
                          {msg.body}
                        </div>
                        <div className="flex items-center gap-1 mt-1 px-1 font-mono text-[10px] text-slate-500">
                          <span>
                            {fromFounder ? "Arnold · Founder · " : ""}
                            {msg.createdAt}
                          </span>
                          {isMine && (
                            <CheckCheck className="w-3 h-3 text-[#2DD4BF]" />
                          )}
                        </div>
                      </div>

                      {isMine && !isFounderUser && (
                        <ClientSelfAvatar
                          avatarUrl={profileAvatarUrl}
                          company={profileCompany || activeCell.name}
                          fullName={profileFullName || userEmail || "VM"}
                          sizeClass="w-7 h-7 text-[10px]"
                        />
                      )}
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Starter Chips */}
            <div className="px-4 py-2 bg-[#0E1217] border-t border-white/8 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="font-mono text-[10px] uppercase text-slate-400 shrink-0 mr-1">
                Quick Ask:
              </span>
              {QUICK_CHAT_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setChatDraft(starter)}
                  className="px-2.5 py-1 rounded-full bg-[#11151A] hover:bg-white/8 border border-white/10 text-[11px] text-slate-300 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>

            {/* iOS Pill Composer */}
            <form
              onSubmit={handleSendChat}
              className="p-3.5 bg-[#11151A] border-t border-white/10 flex items-end gap-2.5"
            >
              <textarea
                rows={2}
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void submitClientDirectMessage();
                  }
                }}
                placeholder="iMessage Arnold & Voicel Founder Desk (Enter to send)..."
                className="flex-1 bg-[#0B0D10] border border-white/12 rounded-2xl px-4 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#2DD4BF] resize-none"
              />
              <button
                type="submit"
                disabled={!chatDraft.trim() || isSending}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-4 py-3 cursor-pointer shrink-0"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Send</span>
              </button>
            </form>
          </div>

          {/* Right 4 Cols: Business Picture & Company Identity Card + Concierge */}
          <div className="lg:col-span-4 space-y-4 text-xs">
            {/* Business Picture, Company Name & Account Holder Card */}
            <form
              onSubmit={(e) => void handleSaveBusinessProfile(e)}
              className="bg-[#11151A] border border-white/10 rounded-2xl p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Your Business Chat Identity
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  Shown in 1-on-1 Chat
                </span>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="relative group">
                  <ClientSelfAvatar
                    avatarUrl={profileAvatarUrl}
                    company={profileCompany || activeCell.name}
                    fullName={profileFullName || userEmail || "VM"}
                    sizeClass="w-14 h-14 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload Business Logo or Photo"
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#2DD4BF] text-[#0B0D10] flex items-center justify-center shadow cursor-pointer hover:bg-[#26bba8]"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleAvatarFilePicked(e)}
                    className="hidden"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-bold text-white truncate">
                    {profileCompany || activeCell.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {profileFullName || userEmail || "Account Holder"}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-semibold text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    {profileAvatarUrl
                      ? "Change Business Picture"
                      : "+ Upload Business Picture"}
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div>
                  <label className="flex items-center gap-1 text-[11px] text-slate-400 mb-1">
                    <Building2 className="w-3 h-3 text-[#2DD4BF]" />
                    <span>Company / Business Name</span>
                  </label>
                  <input
                    type="text"
                    value={profileCompany}
                    onChange={(e) => setProfileCompany(e.target.value)}
                    placeholder="e.g. Apex MedSpa & Laser"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] text-slate-400 mb-1">
                    <User className="w-3 h-3 text-[#2DD4BF]" />
                    <span>Account Holder Full Name</span>
                  </label>
                  <input
                    type="text"
                    value={profileFullName}
                    onChange={(e) => setProfileFullName(e.target.value)}
                    placeholder="e.g. Sarah Lemuz"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/15 hover:bg-[#2DD4BF]/25 disabled:opacity-50 py-2 font-bold text-[#2DD4BF] cursor-pointer"
              >
                {isSavingProfile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save Business Profile</span>
              </button>
            </form>

            {/* Concierge Escalation Card */}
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
                    Sivectra deliverables, or anything needing tracked status.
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
                      ? effectiveTickets.length
                      : effectiveTickets.filter((t) => t.status === st).length;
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleManualSyncClick()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D10] hover:border-[#2DD4BF]/40 border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 text-[#2DD4BF] ${
                    isSyncing ? "animate-spin" : ""
                  }`}
                />
                <span>Sync</span>
              </button>

              <button
                type="button"
                onClick={() => setNewTicketOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-3.5 py-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>New Ticket</span>
              </button>
            </div>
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
                            disabled={isUpdatingTicket}
                            onClick={() =>
                              void handleChangeTicketStatus(
                                activeTicket.id,
                                "Closed"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/40 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Close Ticket</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isUpdatingTicket}
                            onClick={() =>
                              void handleChangeTicketStatus(
                                activeTicket.id,
                                "Open"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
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
                    onSubmit={(e) => void handlePostTicketReply(e)}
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
                      disabled={!ticketReplyDraft.trim() || isUpdatingTicket}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-40 text-[#0B0D10] font-extrabold text-xs px-4 py-3 cursor-pointer"
                    >
                      {isUpdatingTicket ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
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
            onSubmit={(e) => void handleCreateTicket(e)}
            className="bg-[#11151A] border border-white/12 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                  Priority Support &amp; Engineering Desk
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Open Support Ticket · {profileCompany || activeCell.name}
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
                disabled={isSubmittingTicket}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 text-[#0B0D10] font-extrabold cursor-pointer"
              >
                {isSubmittingTicket && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Submit Ticket</span>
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