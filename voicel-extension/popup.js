// Voicel Lead Extractor — Toolbar Popup Controller

(() => {
  const popupState = {
    theme: "dark",
    baseUrl: "https://voicel.xyz",
    connected: false,
    mode: "local_bridge",
    user: null,
    workspaces: [{ id: "house", name: "Voicel House View", kind: "house" }],
    selectedWorkspaceId: "house",
    enrichWebsites: true,
    selectedPlatform: "google_maps",
    leads: [],
    listName: "",
  };

  const els = {
    themeBtn: document.getElementById("theme-toggle"),
    openVoicelLink: document.getElementById("open-voicel-link"),
    connDot: document.getElementById("conn-dot"),
    connLabel: document.getElementById("conn-label"),
    modePill: document.getElementById("mode-pill"),
    envLive: document.getElementById("env-live"),
    envLocal: document.getElementById("env-local"),
    baseUrlInput: document.getElementById("base-url-input"),
    syncBtn: document.getElementById("sync-btn"),
    kwInput: document.getElementById("kw-input"),
    platBtns: Array.from(document.querySelectorAll(".plat-btn")),
    launchSearchBtn: document.getElementById("launch-search-btn"),
    queuePlatLabel: document.getElementById("queue-platform-label"),
    statLeads: document.getElementById("stat-leads"),
    statPhones: document.getElementById("stat-phones"),
    statEmails: document.getElementById("stat-emails"),
    statSocials: document.getElementById("stat-socials"),
    wsSelect: document.getElementById("ws-select"),
    listInput: document.getElementById("list-input"),
    enrichToggle: document.getElementById("enrich-toggle"),
    feedbackBox: document.getElementById("feedback-box"),
    importBtn: document.getElementById("import-btn"),
    csvBtn: document.getElementById("csv-btn"),
    clearBtn: document.getElementById("clear-btn"),
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function applyTheme(theme) {
    popupState.theme = theme === "light" ? "light" : "dark";
    document.body.setAttribute("data-theme", popupState.theme);
    els.themeBtn.textContent = popupState.theme === "dark" ? "☀" : "☾";
  }

  function updateEnvPills(url) {
    const clean = (url || "").toLowerCase();
    const isLocal = clean.includes("localhost") || clean.includes("127.0.0.1");
    els.envLocal.classList.toggle("active", isLocal);
    els.envLive.classList.toggle("active", !isLocal);
    els.openVoicelLink.href = `${(url || "https://voicel.xyz").replace(
      /\/$/,
      ""
    )}/prospects`;
  }

  function renderWorkspaces() {
    els.wsSelect.innerHTML = popupState.workspaces
      .map(
        (w) =>
          `<option value="${escapeHtml(w.id)}" ${
            w.id === popupState.selectedWorkspaceId ? "selected" : ""
          }>${w.kind === "house" ? "🏠 " : "🧬 "}${escapeHtml(w.name)}</option>`
      )
      .join("");
  }

  function renderStats() {
    const leads = popupState.leads;
    let phones = 0;
    let emails = 0;
    let socials = 0;
    for (const l of leads) {
      if (l.phone) phones++;
      if (l.email) emails++;
      if (l.socials && Object.values(l.socials).some(Boolean)) socials++;
    }

    els.statLeads.textContent = String(leads.length);
    els.statPhones.textContent = String(phones);
    els.statEmails.textContent = String(emails);
    els.statSocials.textContent = String(socials);

    els.importBtn.disabled = leads.length === 0;
    els.csvBtn.disabled = leads.length === 0;
    els.clearBtn.disabled = leads.length === 0;
    els.importBtn.textContent =
      leads.length > 0
        ? `Import ${leads.length} Leads Directly to Voicel →`
        : "Import Directly to Voicel →";
  }

  function renderConnection() {
    if (popupState.connected) {
      els.connDot.classList.add("live");
      if (popupState.mode === "cloud" && popupState.user?.email) {
        els.connLabel.textContent = `Cloud Synced · ${popupState.user.email}`;
        els.modePill.textContent = "Cloud UUID";
      } else {
        els.connLabel.textContent = `Connected · Local Bridge`;
        els.modePill.textContent = "Local Bridge";
      }
    } else {
      els.connDot.classList.remove("live");
      els.connLabel.textContent = "Not synced yet — click Sync below";
      els.modePill.textContent = "Standby";
    }
  }

  function showFeedback(kind, htmlContent) {
    els.feedbackBox.className = `feedback ${kind}`;
    els.feedbackBox.innerHTML = htmlContent;
  }

  async function syncSessionWithUrl(targetUrl) {
    const cleanUrl = (targetUrl || els.baseUrlInput.value || "https://voicel.xyz")
      .trim()
      .replace(/\/$/, "");
    els.baseUrlInput.value = cleanUrl;
    updateEnvPills(cleanUrl);

    els.syncBtn.disabled = true;
    els.syncBtn.textContent = "...";

    try {
      const res = await chrome.runtime.sendMessage({
        type: "VOICEL_SYNC_SESSION",
        baseUrl: cleanUrl,
      });

      if (res && res.ok) {
        popupState.baseUrl = res.voicelBaseUrl || cleanUrl;
        popupState.connected = Boolean(res.voicelConnected);
        popupState.mode = res.voicelMode || "local_bridge";
        popupState.user = res.voicelUser || null;
        if (Array.isArray(res.voicelWorkspaces) && res.voicelWorkspaces.length > 0) {
          popupState.workspaces = res.voicelWorkspaces;
        }
        popupState.selectedWorkspaceId =
          res.selectedWorkspaceId || popupState.selectedWorkspaceId;

        renderConnection();
        renderWorkspaces();
        showFeedback(
          "ok",
          `✓ Connected to <strong>${escapeHtml(cleanUrl)}</strong> (${
            popupState.workspaces.length
          } Living Cell${popupState.workspaces.length === 1 ? "" : "s"} loaded)`
        );
      } else {
        popupState.connected = false;
        renderConnection();
        showFeedback(
          "err",
          escapeHtml(
            (res && res.error) ||
              `Could not connect to ${cleanUrl}. Make sure Voicel is running or deployed.`
          )
        );
      }
    } finally {
      els.syncBtn.disabled = false;
      els.syncBtn.textContent = "Sync";
    }
  }

  function downloadCsvBackup() {
    if (popupState.leads.length === 0) return;

    const headers = [
      "title",
      "phone",
      "email",
      "website",
      "address",
      "category",
      "rating",
      "reviews",
      "opening_hours",
      "instagram",
      "facebook",
      "tiktok",
      "whatsapp",
      "linkedin",
      "x_twitter",
      "youtube",
      "bio",
    ];

    const esc = (v) => {
      const s = String(v ?? "").replace(/"/g, '""');
      return /[",\n\r]/.test(s) ? `"${s}"` : s;
    };

    const rows = popupState.leads.map((l) =>
      [
        l.company || l.title,
        l.phone,
        l.email,
        l.website,
        l.address || l.street,
        l.category,
        l.rating,
        l.reviewsCount,
        l.openingHours,
        l.socials?.instagram || "",
        l.socials?.facebook || "",
        l.socials?.tiktok || "",
        l.socials?.whatsapp || "",
        l.socials?.linkedin || "",
        l.socials?.x || "",
        l.socials?.youtube || "",
        l.bio,
      ]
        .map(esc)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(els.listInput.value || "voicel-leads")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Event Listeners
  els.themeBtn.addEventListener("click", () => {
    const next = popupState.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    chrome.runtime
      .sendMessage({ type: "VOICEL_SAVE_SETTINGS", voicelTheme: next })
      .catch(() => {});
  });

  els.envLive.addEventListener("click", () => {
    syncSessionWithUrl("https://voicel.xyz");
  });

  els.envLocal.addEventListener("click", () => {
    syncSessionWithUrl("http://localhost:3000");
  });

  els.syncBtn.addEventListener("click", () => {
    syncSessionWithUrl(els.baseUrlInput.value);
  });

  els.platBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      popupState.selectedPlatform = btn.getAttribute("data-plat") || "google_maps";
      els.platBtns.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  els.launchSearchBtn.addEventListener("click", async () => {
    const kw = els.kwInput.value.trim() || "med spa Miami";
    await chrome.runtime.sendMessage({
      type: "VOICEL_OPEN_SEARCH",
      platform: popupState.selectedPlatform,
      keyword: kw,
    });
    window.close();
  });

  els.kwInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      els.launchSearchBtn.click();
    }
  });

  els.wsSelect.addEventListener("change", () => {
    popupState.selectedWorkspaceId = els.wsSelect.value;
    chrome.runtime
      .sendMessage({
        type: "VOICEL_SAVE_SETTINGS",
        selectedWorkspaceId: popupState.selectedWorkspaceId,
      })
      .catch(() => {});
  });

  els.listInput.addEventListener("input", () => {
    popupState.listName = els.listInput.value;
    chrome.runtime
      .sendMessage({
        type: "VOICEL_SAVE_SETTINGS",
        voicelLastListName: popupState.listName,
      })
      .catch(() => {});
  });

  els.enrichToggle.addEventListener("change", () => {
    popupState.enrichWebsites = els.enrichToggle.checked;
    chrome.runtime
      .sendMessage({
        type: "VOICEL_SAVE_SETTINGS",
        enrichWebsites: popupState.enrichWebsites,
      })
      .catch(() => {});
  });

  els.csvBtn.addEventListener("click", downloadCsvBackup);

  els.clearBtn.addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "VOICEL_CLEAR_QUEUE" });
    popupState.leads = [];
    renderStats();
    showFeedback("ok", "Queue cleared.");
  });

  els.importBtn.addEventListener("click", async () => {
    if (popupState.leads.length === 0) return;

    els.importBtn.disabled = true;
    els.importBtn.textContent = "Pushing Directly to Voicel...";

    try {
      const res = await chrome.runtime.sendMessage({
        type: "VOICEL_IMPORT_LEADS",
        workspaceId: els.wsSelect.value,
        listName: els.listInput.value.trim(),
        leads: popupState.leads,
      });

      if (!res || !res.ok) {
        showFeedback(
          "err",
          escapeHtml(
            (res && res.error) ||
              "Import failed. Verify your Voicel Target URL above and click Sync."
          )
        );
      } else {
        const ins = (res.summary && res.summary.inserted) || 0;
        const enr = (res.summary && res.summary.enriched) || 0;
        const links = res.deepLinks || {};
        showFeedback(
          "ok",
          `<div><strong>✓ ${ins} imported${
            enr > 0 ? ` + ${enr} enriched` : ""
          }</strong> into "${escapeHtml(res.listName)}"</div>
           <div class="deep-links">
             ${
               links.prospectsUrl
                 ? `<a class="deep-link" href="${escapeHtml(
                     links.prospectsUrl
                   )}" target="_blank" rel="noopener">Prospects ↗</a>`
                 : ""
             }
             ${
               links.blitzUrl
                 ? `<a class="deep-link" href="${escapeHtml(
                     links.blitzUrl
                   )}" target="_blank" rel="noopener">6-Ch Blitz ⚡</a>`
                 : ""
             }
             ${
               links.dialerUrl
                 ? `<a class="deep-link" href="${escapeHtml(
                     links.dialerUrl
                   )}" target="_blank" rel="noopener">Power Dialer 📞</a>`
                 : ""
             }
           </div>`
        );
      }
    } finally {
      renderStats();
    }
  });

  // Hydrate initial popup state
  async function init() {
    const saved = await chrome.runtime.sendMessage({ type: "VOICEL_GET_STATE" });
    if (saved && saved.ok) {
      applyTheme(saved.voicelTheme || "dark");
      popupState.baseUrl = saved.voicelBaseUrl || "https://voicel.xyz";
      popupState.connected = Boolean(saved.voicelConnected);
      popupState.mode = saved.voicelMode || "local_bridge";
      popupState.user = saved.voicelUser || null;
      if (Array.isArray(saved.voicelWorkspaces) && saved.voicelWorkspaces.length > 0) {
        popupState.workspaces = saved.voicelWorkspaces;
      }
      popupState.selectedWorkspaceId = saved.selectedWorkspaceId || "house";
      popupState.enrichWebsites = saved.enrichWebsites !== false;
      popupState.leads = Array.isArray(saved.voicelLeadQueue)
        ? saved.voicelLeadQueue
        : [];
      popupState.listName = saved.voicelLastListName || "";

      els.baseUrlInput.value = popupState.baseUrl;
      els.listInput.value = popupState.listName;
      els.enrichToggle.checked = popupState.enrichWebsites;
      els.queuePlatLabel.textContent = (
        saved.voicelLastPlatform || "Ready"
      ).replace("_", " ");

      updateEnvPills(popupState.baseUrl);
      renderConnection();
      renderWorkspaces();
      renderStats();
    }

    // Silently refresh live workspace list on popup open
    syncSessionWithUrl(popupState.baseUrl);
  }

  init();
})();