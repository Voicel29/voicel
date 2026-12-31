"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Copy,
  ArrowRight,
  Home,
  Users,
  CalendarCheck,
  Smartphone,
  DollarSign,
  CheckCircle2,
  Sparkles,
  Search,
  Bot,
  Zap,
  Dna,
  Pencil,
  Trash2,
} from "lucide-react";
import { useVoicel } from "@/context/VoicelContext";
import { getBrowserSupabase } from "@/lib/supabase";

export default function AgencyPage() {
  const router = useRouter();
  const {
    clientCells,
    activeCell,
    allProspects,
    wallet,
    switchCell,
    createClientCell,
    cloneClientCell,
    updateClientCell,
    deleteClientCell,
    showToast,
    viewerRole,
  } = useVoicel();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "client" | "house">(
    "all"
  );

  // Spin up new Client Cell modal state
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [clientNiche, setClientNiche] = useState("");
  const [clientRetainer, setClientRetainer] = useState("3000");
  const [clientIcp, setClientIcp] = useState("");
  const [clientOffer, setClientOffer] = useState("");
  const [clientBooking, setClientBooking] = useState(
    "https://cal.com/client/15min"
  );

  // 10-Second Blueprint Clone modal state
  const [cloneSourceId, setCloneSourceId] = useState<string | null>(null);
  const [cloneName, setCloneName] = useState("");
  const [editCellId, setEditCellId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNiche, setEditNiche] = useState("");
  const [editRetainer, setEditRetainer] = useState("0");
  const [editStatus, setEditStatus] = useState<
    "Active" | "Onboarding" | "Paused"
  >("Active");
  const [editContactName, setEditContactName] = useState("");
  const [editContactEmail, setEditContactEmail] = useState("");
  const [syncBusinessName, setSyncBusinessName] = useState(true);
  const [deleteCellId, setDeleteCellId] = useState<string | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [whiteLabelOpen, setWhiteLabelOpen] = useState(true);
  const [whiteLabelSlug, setWhiteLabelSlug] = useState("");
  const [whiteLabelName, setWhiteLabelName] = useState("");
  const [whiteLabelLogo, setWhiteLabelLogo] = useState("");
  const [whiteLabelAccent, setWhiteLabelAccent] = useState("#2DD4BF");
  const [whiteLabelSupportEmail, setWhiteLabelSupportEmail] = useState("");
  const [whiteLabelWalletTopup, setWhiteLabelWalletTopup] =
    useState(false);
  const [savingWhiteLabel, setSavingWhiteLabel] = useState(false);
  const [memberModalCellId, setMemberModalCellId] = useState<string | null>(null);
  const [memberRole, setMemberRole] =
    useState<"client_viewer" | "agency_team">("client_viewer");
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberPassword, setMemberPassword] = useState("");
  const [memberAllowOutbound, setMemberAllowOutbound] = useState(false);
  const [memberAllowWalletTopup, setMemberAllowWalletTopup] =
    useState(false);
  const [memberInviteUrl, setMemberInviteUrl] = useState("");
  const [memberCredentials, setMemberCredentials] = useState("");
  const [cellMembers, setCellMembers] = useState<
    Array<{
      id: string;
      member_name?: string | null;
      member_email: string;
      role: "agency_team" | "client_viewer";
      status: "invited" | "active" | "revoked";
      permissions?: Record<string, unknown>;
    }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        const sb = getBrowserSupabase();
        const session = sb ? await sb.auth.getSession() : null;
        const token = session?.data.session?.access_token;
        if (!token || cancelled) return;
        try {
          const response = await fetch("/api/white-label/config", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          const data = (await response.json().catch(() => ({}))) as {
            config?: {
              slug?: string;
              brand_name?: string;
              logo_url?: string | null;
              accent_hex?: string;
              support_email?: string | null;
              allow_client_wallet_topup?: boolean;
            } | null;
          };
          if (cancelled || !data.config) return;
          setWhiteLabelSlug(data.config.slug || "");
          setWhiteLabelName(data.config.brand_name || "");
          setWhiteLabelLogo(data.config.logo_url || "");
          setWhiteLabelAccent(data.config.accent_hex || "#2DD4BF");
          setWhiteLabelSupportEmail(data.config.support_email || "");
          setWhiteLabelWalletTopup(
            Boolean(data.config.allow_client_wallet_topup)
          );
        } catch {
          // Optional setup remains usable even if migration is not installed.
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!memberModalCellId) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        const sb = getBrowserSupabase();
        const session = sb ? await sb.auth.getSession() : null;
        const token = session?.data.session?.access_token;
        if (!token || cancelled) return;
        const response = await fetch(
          `/api/white-label/members?workspaceId=${encodeURIComponent(memberModalCellId)}`,
          { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
        );
        const data = (await response.json().catch(() => ({}))) as {
          members?: typeof cellMembers;
        };
        if (!cancelled) setCellMembers(data.members || []);
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [memberModalCellId]);

  const agencyStats = useMemo(() => {
    const clients = clientCells.filter((c) => c.type === "client");
    const mrr = clients.reduce((sum, c) => sum + c.monthlyRetainerUsd, 0);
    const totalBooked = clientCells.reduce(
      (sum, c) => sum + c.bookedMeetings,
      0
    );
    const totalRented = clientCells.reduce((sum, c) => sum + c.rentedCells, 0);
    const totalMinutes = clientCells.reduce(
      (sum, c) => sum + c.minutesUsed,
      0
    );
    const estUsageUsd =
      totalRented * wallet.rentedCellRatePerMoUsd +
      totalMinutes * wallet.zoeRatePerMinUsd;

    return {
      clientCount: clients.length,
      mrr,
      totalBooked,
      totalRented,
      totalMinutes,
      estUsageUsd,
    };
  }, [
    clientCells,
    wallet.rentedCellRatePerMoUsd,
    wallet.zoeRatePerMinUsd,
  ]);

  const visibleCells = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clientCells.filter((c) => {
      if (filterType !== "all" && c.type !== filterType) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.niche.toLowerCase().includes(q) ||
        c.nucleus.coreOffer.toLowerCase().includes(q)
      );
    });
  }, [clientCells, filterType, searchQuery]);

  const handleEnterCell = (
    cellId: string,
    destination: "/dashboard" | "/blitz" | "/zoe" | "/nucleus" = "/dashboard"
  ) => {
    switchCell(cellId);
    router.push(destination);
  };

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createClientCell({
      name: clientName,
      niche: clientNiche,
      monthlyRetainerUsd: Number(clientRetainer) || 2500,
      icpSummary: clientIcp,
      coreOffer: clientOffer,
      bookingLink: clientBooking,
    });
    setClientName("");
    setClientNiche("");
    setClientIcp("");
    setClientOffer("");
    setNewModalOpen(false);
    switchCell(created.id);
    router.push("/nucleus");
  };

  const handleCloneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloneSourceId) return;
    const cloned = cloneClientCell(cloneSourceId, cloneName);
    setCloneSourceId(null);
    setCloneName("");
    switchCell(cloned.id);
    router.push("/dashboard");
  };

  const handleSaveWhiteLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWhiteLabel(true);
    try {
      const sb = getBrowserSupabase();
      const session = sb ? await sb.auth.getSession() : null;
      const token = session?.data.session?.access_token;
      if (!token) {
        showToast("Sign in to save your white-label portal");
        return;
      }
      const response = await fetch("/api/white-label/config", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          slug: whiteLabelSlug,
          brandName: whiteLabelName,
          logoUrl: whiteLabelLogo,
          accentHex: whiteLabelAccent,
          supportEmail: whiteLabelSupportEmail,
          allowClientWalletTopup: whiteLabelWalletTopup,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        config?: { slug?: string };
      };
      if (!response.ok || !data.ok) {
        showToast(data.error || "Unable to save white-label settings");
        return;
      }
      if (data.config?.slug) setWhiteLabelSlug(data.config.slug);
      showToast("White-label portal saved");
    } finally {
      setSavingWhiteLabel(false);
    }
  };

  const portalLoginUrl = whiteLabelSlug
    ? `https://${whiteLabelSlug}.voicel.xyz/login`
    : "";

  const handleCopyPortalUrl = async () => {
    if (!portalLoginUrl) return;
    try {
      await navigator.clipboard.writeText(portalLoginUrl);
      showToast("Portal login URL copied");
    } catch {
      showToast(portalLoginUrl);
    }
  };

  const handleProvisionMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberModalCellId) return;
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    if (!token) {
      showToast("Sign in to provision members");
      return;
    }
    const response = await fetch("/api/white-label/members", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        workspaceId: memberModalCellId,
        memberName,
        memberEmail,
        role: memberRole,
        tempPassword: memberPassword || undefined,
        permissions: {
          allowOutbound:
            memberRole === "agency_team" || memberAllowOutbound,
          allowWalletTopup: memberAllowWalletTopup,
        },
      }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      member?: (typeof cellMembers)[number];
      inviteUrl?: string | null;
      credentialsPassword?: string | null;
    };
    if (!response.ok || !data.ok) {
      showToast(data.error || "Unable to provision member");
      return;
    }
    setMemberInviteUrl(data.inviteUrl || "");
    const portalUrl =
      data.inviteUrl ||
      (whiteLabelSlug
        ? `https://${whiteLabelSlug}.voicel.xyz/login`
        : "https://voicel.xyz/login");
    const password = data.credentialsPassword || memberPassword;
    setMemberCredentials(
      [
        `Portal: ${portalUrl}`,
        `Email: ${memberEmail}`,
        password ? `Temporary Password: ${password}` : "Invite: Tap the link above",
      ].join("\n")
    );
    if (data.member) {
      setCellMembers((members) => [
        data.member!,
        ...members.filter((member) => member.id !== data.member!.id),
      ]);
    }
    showToast(
      data.inviteUrl
        ? "Magic invite link created"
        : "Member login created"
    );
  };

  const handleCopyMemberCredentials = async () => {
    if (!memberCredentials) return;
    try {
      await navigator.clipboard.writeText(memberCredentials);
      showToast("Member credentials copied");
    } catch {
      showToast(memberCredentials);
    }
  };

  const handleRevokeMember = async (memberId: string) => {
    const sb = getBrowserSupabase();
    const session = sb ? await sb.auth.getSession() : null;
    const token = session?.data.session?.access_token;
    if (!token) return;
    await fetch(`/api/white-label/members?memberId=${encodeURIComponent(memberId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setCellMembers((members) =>
      members.filter((member) => member.id !== memberId)
    );
  };


  const openEditCell = (cellId: string) => {
    const cell = clientCells.find((item) => item.id === cellId);
    if (!cell) return;
    setEditCellId(cellId);
    setEditName(cell.name);
    setEditNiche(cell.niche);
    setEditRetainer(String(cell.monthlyRetainerUsd));
    setEditStatus(cell.status);
    setEditContactName("");
    setEditContactEmail("");
    setSyncBusinessName(true);
  };

  const handleEditCell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCellId) return;
    await updateClientCell({
      cellId: editCellId,
      name: editName,
      niche: editNiche,
      monthlyRetainerUsd: Number(editRetainer) || 0,
      status: editStatus,
      contactName: editContactName,
      contactEmail: editContactEmail,
      syncBusinessNameToNucleus: syncBusinessName,
    });
    setEditCellId(null);
  };

  const handleDeleteCell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteCellId) return;
    if (deleteConfirmation !== "DELETE") return;
    await deleteClientCell(deleteCellId);
    setDeleteCellId(null);
    setDeleteConfirmation("");
  };

  if (viewerRole !== "owner") {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#11151A] p-6 text-sm text-slate-300">
        Agency white-label administration is restricted to workspace owners.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] text-[10px] font-extrabold uppercase tracking-wider">
              Agency Command ($1,997/mo Tier)
            </span>
            <span className="text-xs text-slate-400">
              · Multi-Cell Biological Isolation
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-1">
            Agency View &amp; Living Client Cells
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Swap into any client workspace in 1 click—reloading leads, Offer
            Nucleus, 6-Channel AI Blitz &amp; AI Zoe cleanly—or jump right back
            to House View anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeCell.type === "client" && (
            <button
              type="button"
              onClick={() => handleEnterCell("house", "/dashboard")}
              className="inline-flex items-center gap-1.5 bg-[#11151A] hover:bg-[#1A2027] border border-white/12 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Back to House View</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold text-xs px-4 py-2 rounded-xl cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Spin Up Client Cell</span>
          </button>
        </div>
      </div>

      <div className="bg-[#11151A] border border-white/8 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setWhiteLabelOpen((open) => !open)}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer"
        >
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
              White-Label Portal
            </span>
            <p className="text-sm font-bold text-white mt-0.5">
              {whiteLabelSlug
                ? `${whiteLabelSlug}.voicel.xyz`
                : "Configure your agency subdomain"}
            </p>
          </div>
          <span className="text-xs text-slate-400">
            {whiteLabelOpen ? "Collapse" : "Expand"}
          </span>
        </button>

        {whiteLabelOpen && (
          <form
            onSubmit={handleSaveWhiteLabel}
            className="border-t border-white/8 p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <label className="text-xs text-slate-400">
              Subdomain Slug
              <input
                value={whiteLabelSlug}
                onChange={(e) =>
                  setWhiteLabelSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, "")
                      .replace(/-+/g, "-")
                  )
                }
                placeholder="thrivefuel"
                className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
              {whiteLabelSlug && (
                <span className="mt-1 block font-mono text-[10px] text-slate-500">
                  {whiteLabelSlug}.voicel.xyz
                </span>
              )}
            </label>
            <label className="text-xs text-slate-400">
              Agency Display Name
              <input
                value={whiteLabelName}
                onChange={(e) => setWhiteLabelName(e.target.value)}
                placeholder="ThriveFuel Agency"
                className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </label>
            <label className="text-xs text-slate-400">
              Logo URL
              <input
                value={whiteLabelLogo}
                onChange={(e) => setWhiteLabelLogo(e.target.value)}
                placeholder="https://cdn.example.com/logo.png"
                className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </label>
            <label className="text-xs text-slate-400">
              Accent Hex
              <input
                value={whiteLabelAccent}
                onChange={(e) => setWhiteLabelAccent(e.target.value)}
                placeholder="#2DD4BF"
                className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 font-mono text-white outline-none focus:border-[#2DD4BF]"
              />
            </label>
            <label className="text-xs text-slate-400">
              Support Email
              <input
                type="email"
                value={whiteLabelSupportEmail}
                onChange={(e) => setWhiteLabelSupportEmail(e.target.value)}
                placeholder="support@agency.com"
                className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300 md:self-end rounded-xl border border-white/8 bg-[#0B0D10] px-3 py-2">
              <input
                type="checkbox"
                checked={whiteLabelWalletTopup}
                onChange={(e) =>
                  setWhiteLabelWalletTopup(e.target.checked)
                }
                className="accent-[#2DD4BF]"
              />
              Allow Client Wallet Top-Up
            </label>
            <div className="md:col-span-2 flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={!portalLoginUrl}
                onClick={() => void handleCopyPortalUrl()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Portal Login URL
              </button>
              <a
                href={whiteLabelSlug ? `/?wl=${encodeURIComponent(whiteLabelSlug)}` : "#"}
                target={whiteLabelSlug ? "_blank" : undefined}
                rel="noopener noreferrer"
                onClick={(event) => {
                  if (!whiteLabelSlug) event.preventDefault();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0B0D10] px-3 py-2 text-xs font-semibold text-slate-200"
              >
                Preview Locally (?wl=...)
              </a>
              <button
                type="submit"
                disabled={savingWhiteLabel}
                className="rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] disabled:opacity-50 px-4 py-2 text-xs font-extrabold text-[#0B0D10] cursor-pointer"
              >
                {savingWhiteLabel ? "Saving..." : "Save White-Label"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* AGENCY PORTFOLIO KPI STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Isolated Client Cells</span>
            <Building2 className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {agencyStats.clientCount}
          </p>
          <p className="text-[11px] text-slate-400">
            + 1 Voicel House Master Cell
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Client Retainer MRR</span>
            <DollarSign className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            ${agencyStats.mrr.toLocaleString()}/mo
          </p>
          <p className="text-[11px] text-[#2DD4BF]">
            Managed under 1 Agency seat
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Appointments Booked</span>
            <CalendarCheck className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {agencyStats.totalBooked}
          </p>
          <p className="text-[11px] text-slate-400">
            6-Ch Blitz + Dialer + AI Zoe
          </p>
        </div>

        <div className="bg-[#11151A] border border-white/8 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cells &amp; Zoe Minutes</span>
            <Smartphone className="w-4 h-4 text-[#2DD4BF]" />
          </div>
          <p className="text-2xl font-extrabold text-white font-mono">
            {agencyStats.totalRented} cells{" "}
            <span className="text-xs font-normal text-slate-400">
              · {agencyStats.totalMinutes}m
            </span>
          </p>
          <p className="text-[11px] text-slate-400">
            Est. usage: ${agencyStats.estUsageUsd.toFixed(2)} billed via wallet
          </p>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-[#11151A] border border-white/8 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: `All Workspaces (${clientCells.length})` },
              {
                id: "client",
                label: `Client Cells (${agencyStats.clientCount})`,
              },
              { id: "house", label: "House View (1)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                filterType === tab.id
                  ? "bg-[#1A2027] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search client cell, niche, offer..."
            className="bg-[#0B0D10] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF] w-full sm:w-64"
          />
        </div>
      </div>

      {/* CLIENT & HOUSE CELLS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleCells.map((cell) => {
          const isCurrent = cell.id === activeCell.id;
          const leadCount = allProspects.filter(
            (p) => (p.workspaceId || "house") === cell.id
          ).length;

          return (
            <div
              key={cell.id}
              className={`bg-[#11151A] rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                isCurrent
                  ? "border-[#2DD4BF]/55 shadow-lg"
                  : "border-white/8 hover:border-white/18"
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: cell.accentHex }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-white truncate">
                          {cell.name}
                        </h2>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2DD4BF]/15 text-[#2DD4BF] text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Active View
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {cell.niche}
                        {cell.monthlyRetainerUsd > 0
                          ? ` · $${cell.monthlyRetainerUsd.toLocaleString()}/mo retainer`
                          : " · Internal Master Workspace"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {cell.type !== "house" && viewerRole === "owner" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMemberModalCellId(cell.id);
                          setMemberName("");
                          setMemberEmail("");
                          setMemberPassword("");
                          setMemberRole("client_viewer");
                          setMemberAllowOutbound(false);
                          setMemberAllowWalletTopup(false);
                          setMemberInviteUrl("");
                          setMemberCredentials("");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D10] hover:bg-[#2DD4BF]/10 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-[#2DD4BF] cursor-pointer"
                      >
                        <Users className="w-3 h-3" />
                        <span>Logins &amp; Client View</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditCell(cell.id)}
                      title="Edit / Rename Cell"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3 h-3 text-[#2DD4BF]" />
                      <span>Edit / Rename</span>
                    </button>
                    {cell.type !== "house" && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteCellId(cell.id);
                          setDeleteConfirmation("");
                        }}
                        title="Delete Client Cell"
                        className="inline-flex items-center px-2 py-1 rounded-lg bg-[#0B0D10] hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 text-[11px] font-semibold text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCloneSourceId(cell.id);
                        setCloneName(`${cell.name} — Territory 2`);
                      }}
                      title="10-Second Cell Blueprint Clone"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      <Copy className="w-3 h-3 text-[#2DD4BF]" />
                      <span>Clone</span>
                    </button>
                  </div>
                </div>

                {/* Nucleus Offer Snapshot */}
                <div className="bg-[#0B0D10] border border-white/8 rounded-xl p-3 text-xs space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#2DD4BF]" />
                    Cell Offer Nucleus
                  </span>
                  <p className="text-slate-200 line-clamp-2 leading-relaxed">
                    {cell.nucleus.coreOffer}
                  </p>
                </div>

                {/* Cell Telemetry Row */}
                <div className="grid grid-cols-4 gap-2 text-center bg-[#0B0D10] border border-white/6 rounded-xl py-2.5 px-2 text-xs">
                  <div>
                    <p className="font-mono font-bold text-white">
                      {leadCount}
                    </p>
                    <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Users className="w-3 h-3" /> Leads
                    </p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-[#2DD4BF]">
                      {cell.bookedMeetings}
                    </p>
                    <p className="text-[10px] text-slate-400">Booked</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-white">
                      {cell.rentedCells}
                    </p>
                    <p className="text-[10px] text-slate-400">Cells</p>
                  </div>
                  <div>
                    <p className="font-mono font-bold text-white">
                      {cell.minutesUsed}m
                    </p>
                    <p className="text-[10px] text-slate-400">Zoe Mins</p>
                  </div>
                </div>
              </div>

              {/* 1-CLICK DEEP JUMP CONTROLS */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEnterCell(cell.id, "/blitz")}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-[#2DD4BF]" />
                    <span>Blitz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnterCell(cell.id, "/zoe")}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    <Bot className="w-3 h-3 text-[#2DD4BF]" />
                    <span>Zoe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnterCell(cell.id, "/nucleus")}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0B0D10] hover:bg-[#1A2027] border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    <Dna className="w-3 h-3 text-[#2DD4BF]" />
                    <span>DNA</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleEnterCell(cell.id, "/dashboard")}
                  className={`flex-1 min-w-42.5 inline-flex items-center justify-center gap-1.5 font-extrabold text-xs py-2.5 px-4 rounded-xl transition-colors cursor-pointer ${
                    cell.type === "house"
                      ? "bg-white hover:bg-slate-100 text-[#0B0D10]"
                      : "bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10]"
                  }`}
                >
                  <span>
                    {cell.type === "house"
                      ? isCurrent
                        ? "Open House Dashboard"
                        : "Switch to House View"
                      : isCurrent
                        ? "Open Client Dashboard"
                        : "Enter Client View"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE NEW CLIENT CELL MODAL */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateClient}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                Spin Up New Client Cell
              </h3>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Client Business Name
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Lone Star Solar Pros"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">
                  Industry / Niche
                </label>
                <input
                  type="text"
                  value={clientNiche}
                  onChange={(e) => setClientNiche(e.target.value)}
                  placeholder="Residential Solar"
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                  required
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">
                  Monthly Retainer ($)
                </label>
                <input
                  type="number"
                  value={clientRetainer}
                  onChange={(e) => setClientRetainer(e.target.value)}
                  className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Target ICP (Optional)
              </label>
              <input
                type="text"
                value={clientIcp}
                onChange={(e) => setClientIcp(e.target.value)}
                placeholder="Texas homeowners with $250+/mo electric bills"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Client Core Offer (Seeds AI Blitz &amp; Zoe)
              </label>
              <textarea
                rows={2}
                value={clientOffer}
                onChange={(e) => setClientOffer(e.target.value)}
                placeholder="Free satellite solar savings audit + $1,000 installation credit"
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl p-3 text-white outline-none focus:border-[#2DD4BF] resize-none"
                required
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                Client Booking Calendar URL
              </label>
              <input
                type="text"
                value={clientBooking}
                onChange={(e) => setClientBooking(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="px-4 py-2 text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 rounded-xl cursor-pointer"
              >
                Create &amp; Enter Client Cell →
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CELL MEMBER PROVISIONING + ACTIVE MEMBERS */}
      {memberModalCellId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-5 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#2DD4BF]">
                  Logins &amp; Client View
                </span>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {clientCells.find((cell) => cell.id === memberModalCellId)?.name}
                </h3>
              </div>
              <button type="button" onClick={() => setMemberModalCellId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleProvisionMember} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-slate-400">
                Login Type
                <select
                  value={memberRole}
                  onChange={(e) =>
                    setMemberRole(
                      e.target.value as "client_viewer" | "agency_team"
                    )
                  }
                  className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white"
                >
                  <option value="client_viewer">Client-View Portal</option>
                  <option value="agency_team">Team Rep</option>
                </select>
              </label>
              <label className="text-slate-400">
                Name
                <input value={memberName} onChange={(e) => setMemberName(e.target.value)} required className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white" />
              </label>
              <label className="text-slate-400">
                Email
                <input type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white" />
              </label>
              <label className="text-slate-400">
                Optional Instant Password
                <input type="text" value={memberPassword} onChange={(e) => setMemberPassword(e.target.value)} placeholder="Leave blank to generate invite link" className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white" />
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-white/8 bg-[#0B0D10] px-3 py-2 text-slate-300">
                <input type="checkbox" checked={memberAllowOutbound} onChange={(e) => setMemberAllowOutbound(e.target.checked)} disabled={memberRole === "agency_team"} className="accent-[#2DD4BF]" />
                Allow Outbound / Dialer
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-white/8 bg-[#0B0D10] px-3 py-2 text-slate-300">
                <input type="checkbox" checked={memberAllowWalletTopup} onChange={(e) => setMemberAllowWalletTopup(e.target.checked)} className="accent-[#2DD4BF]" />
                Allow Wallet Top-Up
              </label>
              <div className="md:col-span-2 flex justify-end gap-2">
                {memberCredentials && (
                  <button type="button" onClick={() => void handleCopyMemberCredentials()} className="rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2 font-extrabold text-[#2DD4BF] cursor-pointer">
                    1-Click Copy Credentials
                  </button>
                )}
                <button type="submit" className="rounded-xl bg-[#2DD4BF] hover:bg-[#26bba8] px-4 py-2 font-extrabold text-[#0B0D10] cursor-pointer">
                  {memberPassword ? "Create Instant Login" : "Generate Invite Link"}
                </button>
              </div>
            </form>

            {memberInviteUrl && (
              <div className="rounded-xl border border-[#2DD4BF]/25 bg-[#0B0D10] px-3 py-2 font-mono text-[10px] text-[#2DD4BF] break-all">
                {memberInviteUrl}
              </div>
            )}

            <div className="space-y-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Active &amp; Invited Members
              </span>
              {cellMembers.length === 0 ? (
                <div className="rounded-xl border border-white/8 bg-[#0B0D10] px-3 py-3 text-slate-500">
                  No members assigned to this Cell.
                </div>
              ) : (
                cellMembers.map((member) => (
                  <div key={member.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#0B0D10] px-3 py-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        {member.member_name || member.member_email}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {member.member_email} · {member.role} · {member.status}
                      </div>
                    </div>
                    <button type="button" onClick={() => void handleRevokeMember(member.id)} className="rounded-lg border border-rose-500/25 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-500/10 cursor-pointer">
                      Revoke
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* EDIT / RENAME CELL MODAL */}
      {editCellId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleEditCell}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Edit / Rename Cell</h3>
              <button type="button" onClick={() => setEditCellId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-slate-400">
                Cell / Business Name
                <input value={editName} onChange={(e) => setEditName(e.target.value)} required className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]" />
              </label>
              <label className="text-slate-400">
                Niche / Industry
                <input value={editNiche} onChange={(e) => setEditNiche(e.target.value)} required className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]" />
              </label>
              <label className="text-slate-400">
                Monthly Retainer ($)
                <input type="number" min="0" value={editRetainer} onChange={(e) => setEditRetainer(e.target.value)} className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]" />
              </label>
              <label className="text-slate-400">
                Status
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as "Active" | "Onboarding" | "Paused")} className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]">
                  <option value="Active">Active</option>
                  <option value="Onboarding">Onboarding</option>
                  <option value="Paused">Paused</option>
                </select>
              </label>
              <label className="text-slate-400">
                Contact Name
                <input value={editContactName} onChange={(e) => setEditContactName(e.target.value)} className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]" />
              </label>
              <label className="text-slate-400">
                Contact Email
                <input type="email" value={editContactEmail} onChange={(e) => setEditContactEmail(e.target.value)} className="mt-1 w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#2DD4BF]" />
              </label>
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-white/8 bg-[#0B0D10] px-3 py-2 text-slate-300 cursor-pointer">
              <input type="checkbox" checked={syncBusinessName} onChange={(e) => setSyncBusinessName(e.target.checked)} className="accent-[#2DD4BF]" />
              Sync Cell Name to Offer Nucleus Business Name
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditCellId(null)} className="px-4 py-2 text-slate-300 hover:text-white cursor-pointer">Cancel</button>
              <button type="submit" className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 rounded-xl cursor-pointer">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE CLIENT CELL CONFIRMATION */}
      {deleteCellId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleDeleteCell} className="bg-[#11151A] border border-rose-500/25 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-rose-300">Delete Client Cell</h3>
            <p className="text-slate-400 leading-relaxed">
              This permanently removes the cell and its workspace data. Type <strong className="text-white">DELETE</strong> to confirm.
            </p>
            <input value={deleteConfirmation} onChange={(e) => setDeleteConfirmation(e.target.value)} placeholder="DELETE" className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-rose-400" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteCellId(null)} className="px-4 py-2 text-slate-300 hover:text-white cursor-pointer">Cancel</button>
              <button type="submit" disabled={deleteConfirmation !== "DELETE"} className="bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white font-extrabold px-4 py-2 rounded-xl cursor-pointer">Delete Cell</button>
            </div>
          </form>
        </div>
      )}

      {/* 10-SECOND CLONE BLUEPRINT MODAL */}
      {cloneSourceId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCloneSubmit}
            className="bg-[#11151A] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                10-Second Cell Blueprint Clone
              </h3>
              <button
                type="button"
                onClick={() => setCloneSourceId(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Duplicates the Offer Nucleus, 6-Channel AI Blitz angles, and AI
              Zoe qualification script into a brand-new isolated client
              workspace.
            </p>
            <div>
              <label className="text-slate-400 block mb-1">
                New Client Workspace Name
              </label>
              <input
                type="text"
                value={cloneName}
                onChange={(e) => setCloneName(e.target.value)}
                className="w-full bg-[#0B0D10] border border-white/10 rounded-xl px-3.5 py-2 text-white outline-none focus:border-[#2DD4BF]"
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCloneSourceId(null)}
                className="px-4 py-2 text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#2DD4BF] hover:bg-[#26bba8] text-[#0B0D10] font-extrabold px-4 py-2 rounded-xl cursor-pointer"
              >
                Clone &amp; Launch Cell →
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}