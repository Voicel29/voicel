// Voicel Lead Extractor — Multi-Platform Content Engine & Shadow-DOM UI
// Features:
// - Google Maps 2-Phase Zero-Scroll Bulk Engine (150 / 300 / 500+ target pills, multi-zone /search?tbm=map harvester)
// - 24-Worker Turbo Sliding Website Enricher Pool + Domain Fan-Out Dedupe (Emails + fallback Phones + IG, FB, TT, LI, X, YT, WA)
// - Instagram, TikTok, Facebook Pages/Places & Google Turbo X-Ray Bulk Extractors
// - Silent Voicel Session Sync, Live Workspace Bridge & Hands-Free AI Chloe Multi-Query Mission Runner (voicel.xyz + localhost:3000)

(() => {
  if (typeof window.__VOICEL_EXTRACTOR_CLEANUP__ === "function") {
    try {
      window.__VOICEL_EXTRACTOR_CLEANUP__();
    } catch (_) {}
  }

  const ACTIVE_INTERVALS = new Set();
  const ACTIVE_TIMEOUTS = new Set();

  function safeSetInterval(callback, delay) {
    const id = setInterval(() => {
      if (isExtensionContextValid()) callback();
    }, delay);
    ACTIVE_INTERVALS.add(id);
    return id;
  }

  function safeSetTimeout(callback, delay) {
    const id = setTimeout(() => {
      ACTIVE_TIMEOUTS.delete(id);
      callback();
    }, delay);
    ACTIVE_TIMEOUTS.add(id);
    return id;
  }

  function isExtensionContextValid() {
    try {
      return Boolean(globalThis.chrome?.runtime?.id);
    } catch (_) {
      return false;
    }
  }

  function showExtensionInvalidatedBanner() {
    if (!isExtensionContextValid()) {
      let banner = document.getElementById("voicel-ext-context-invalid-banner");
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "voicel-ext-context-invalid-banner";
        banner.style.cssText =
          "position:fixed;z-index:2147483647;left:50%;bottom:24px;transform:translateX(-50%);background:#1A1111;color:#FFF7F7;border:1px solid #EF4444;border-radius:12px;padding:12px 14px;font-family:Inter,system-ui,sans-serif;font-size:13px;box-shadow:0 18px 40px rgba(0,0,0,.45);display:flex;align-items:center;gap:12px;";
        banner.innerHTML =
          '<span>Extension updated — press F5 to reconnect tab</span><button id="voicel-ext-refresh-page" style="border:0;border-radius:8px;padding:7px 10px;background:#EF4444;color:white;font-weight:800;cursor:pointer;">Refresh Page</button>';
        document.documentElement.appendChild(banner);
        banner
          .querySelector("#voicel-ext-refresh-page")
          ?.addEventListener("click", () => window.location.reload());
      }
    }
  }

  async function safeSendMessage(message) {
    if (!isExtensionContextValid()) {
      showExtensionInvalidatedBanner();
      return {
        ok: false,
        invalidated: true,
        error: "Extension updated — press F5 to reconnect tab",
      };
    }
    try {
      return await chrome.runtime.sendMessage(message);
    } catch (_) {
      showExtensionInvalidatedBanner();
      return {
        ok: false,
        invalidated: true,
        error: "Extension updated — press F5 to reconnect tab",
      };
    }
  }

  function safeStorageOnChanged(listener) {
    if (!isExtensionContextValid()) return;
    try {
      chrome.storage.onChanged.addListener(listener);
    } catch (_) {
      showExtensionInvalidatedBanner();
    }
  }

  // Capture initial URL at millisecond 0 BEFORE Google Maps rewrites query params or hash
  const INITIAL_BOOT_HREF = window.location.href;

  const HOST = window.location.hostname.toLowerCase();
  const IS_VOICEL_APP =
    HOST === "voicel.xyz" ||
    HOST.endsWith(".voicel.xyz") ||
    (HOST === "localhost" && window.location.port === "3000");
  let voicelBridgeMessageListener = null;
  let storageChangedListener = null;

  // ============================================================================
  // 1. SILENT VOICEL APP BRIDGE + AI CHLOE MULTI-QUERY LISTENER (voicel.xyz & localhost:3000)
  // ============================================================================
  if (IS_VOICEL_APP) {
    const syncAuthToExtension = () => {
      try {
        for (let i = 0; i < window.localStorage.length; i++) {
          const key = window.localStorage.key(i) || "";
          if (
            (key.startsWith("sb-") && key.includes("auth-token")) ||
            key.includes("supabase.auth.token")
          ) {
            const rawToken = window.localStorage.getItem(key);
            if (rawToken) {
              safeSendMessage({
                type: "VOICEL_SYNC_AUTH_TOKEN",
                rawToken,
                originUrl: window.location.origin,
              }).catch(() => {});
              return;
            }
          }
        }
      } catch {
        // Ignore storage read restrictions
      }
    };

    syncAuthToExtension();
    window.addEventListener("focus", syncAuthToExtension);

    // Hands-Free AI Chloe Multi-Query Auto-Scrape Bridge
    window.addEventListener("message", (event) => {
      if (event.source !== window || !event.data) return;
      const msg = event.data;
      if (msg.source !== "voicel-chloe-auto-scrape") return;

      window.postMessage(
        { source: "voicel-chloe-extension-ack", missionId: msg.missionId },
        "*"
      );

      safeSendMessage({
        type: "VOICEL_START_CHLOE_MISSION",
        payload: {
          missionId: msg.missionId,
          workspaceId: msg.workspaceId || msg.targetWorkspaceId || "house",
          queries: Array.isArray(msg.queries) ? msg.queries : [],
          city: msg.city || "",
          targetMax: Number(msg.targetMax || msg.maxLeadsPerQuery) || 200,
          listName: msg.listName || "",
          autoDedupe:
            msg.autoDedupe !== undefined
              ? msg.autoDedupe !== false
              : msg.runDedupeAfter !== false,
          autoVerify:
            msg.autoVerify !== undefined
              ? msg.autoVerify !== false
              : Number(msg.verifyLimit ?? msg.verifyPhoneCap ?? 50) > 0,
          verifyLimit: Number(msg.verifyLimit ?? msg.verifyPhoneCap ?? 50),
        },
      }).catch(() => {});
    });

    voicelBridgeMessageListener = (msg) => {
      if (!msg || typeof msg.type !== "string") return;

      // Forward live Chloe multi-query progress & completion straight to Voicel React app
      if (msg.type === "VOICEL_CHLOE_MISSION_PROGRESS") {
        window.postMessage(
          { source: "voicel-chloe-mission-progress", ...(msg.payload || {}) },
          "*"
        );
        return;
      }

      if (msg.type === "VOICEL_CHLOE_MISSION_COMPLETE") {
        window.postMessage(
          { source: "voicel-chloe-mission-complete", ...(msg.payload || {}) },
          "*"
        );
        return;
      }

      if (msg.type !== "VOICEL_BRIDGE_PROSPECTS_IMPORTED") return;
      const payload = msg.payload || {};

      if (
        payload.mode === "local_bridge" &&
        Array.isArray(payload.prospects) &&
        payload.prospects.length > 0
      ) {
        try {
          const STORAGE_KEY = "voicel_v3_unicorn_workspace";
          const rawStore = window.localStorage.getItem(STORAGE_KEY);
          const parsedStore = rawStore ? JSON.parse(rawStore) : {};
          const existing = Array.isArray(parsedStore.allProspects)
            ? parsedStore.allProspects
            : [];
          const activeWs =
            payload.workspaceId || parsedStore.activeCellId || "house";

          const mappedForLocal = payload.prospects.map((p, idx) => ({
            id: p.id || `ext-${Date.now()}-${idx}`,
            workspaceId: activeWs,
            name: p.name || p.company || "(no name)",
            company: p.company || p.name || "Local Business",
            phone: p.phone || "",
            email: p.email || "",
            website: p.website || "",
            address: p.address || p.street || "",
            street: p.street || undefined,
            rating: p.rating ? String(p.rating) : "4.8",
            reviewCount: Number(p.reviewsCount || p.reviewCount) || 24,
            openingHours: p.openingHours
              ? [String(p.openingHours)]
              : [
                  "Mon–Fri: 8:00 AM – 6:00 PM",
                  "Sat: 9:00 AM – 2:00 PM",
                  "Sun: Closed",
                ],
            status: "New",
            campaign: payload.listName || "Extension Import",
            listName: payload.listName || "Extension Import",
            channelLists: Array.isArray(p.channelLists) ? p.channelLists : [],
            nextStep: "Multi-channel Blitz",
            leadScore: p.leadScore || 84,
            owner: "Voicel Extractor",
            lastCallAt: "-",
            lastCallOutcome: "Direct Import",
            dials: 0,
            notes:
              Array.isArray(p.notes) && p.notes[0]
                ? p.notes[0].text
                : typeof p.notes === "string"
                ? p.notes
                : "",
            tags: ["Extension"],
            lineType: p.lineType || "unverified",
            smsEligible: p.lineType === "mobile",
            carrier: p.carrier || "",
            socials: p.socials || {},
            noteHistory: [],
            touchpoints: [
              {
                id: `tp-ext-${Date.now()}-${idx}`,
                kind: "note",
                title: `Imported via Voicel Extension into "${payload.listName}"`,
                author: "Voicel Extractor",
                createdAt: "Just now",
              },
            ],
            attachments: [],
          }));

          parsedStore.allProspects = [...mappedForLocal, ...existing];
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsedStore));
        } catch {
          // Ignore localStorage parse error
        }
      }

      const summaryInserted = Number(
        (payload.summary && payload.summary.inserted) ??
          payload.insertedCount ??
          payload.inserted ??
          0
      );
      const summaryEnriched = Number(
        (payload.summary && payload.summary.enriched) ??
          payload.enrichedCount ??
          payload.updatedCount ??
          0
      );
      const count =
        summaryInserted + summaryEnriched ||
        (Array.isArray(payload.prospects) ? payload.prospects.length : 0);

      // Notify Voicel tab (Cloud Synced AND Local Bridge) when leads land
      window.postMessage(
        {
          source: "voicel-extension-leads-imported",
          count,
          listName: payload.listName || "Extension Import",
          workspaceId: payload.workspaceId || "house",
          mode: payload.mode || "cloud",
        },
        "*"
      );

      if (count > 0) {
        const existingBanner = document.getElementById(
          "voicel-ext-import-toast"
        );
        if (existingBanner) existingBanner.remove();

        const banner = document.createElement("div");
        banner.id = "voicel-ext-import-toast";
        banner.style.cssText =
          "position:fixed;bottom:22px;right:22px;z-index:2147483647;background:#0B0D10;color:#F8FAFC;border:1px solid rgba(45,212,191,0.45);border-radius:14px;padding:12px 16px;font-family:Inter,system-ui,sans-serif;font-size:13px;box-shadow:0 18px 40px rgba(0,0,0,0.45);display:flex;align-items:center;gap:12px;";
        banner.innerHTML = `
          <span style="width:9px;height:9px;border-radius:999px;background:#2DD4BF;box-shadow:0 0 10px #2DD4BF;display:inline-block;"></span>
          <span><strong>${count} leads</strong> pushed into <strong>${
          payload.listName || "Voicel"
        }</strong></span>
          <button id="voicel-ext-reload-btn" style="background:#2DD4BF;color:#042F2E;border:none;border-radius:8px;padding:5px 10px;font-weight:700;font-size:12px;cursor:pointer;">Refresh View</button>
        `;
        document.body.appendChild(banner);
        const btn = banner.querySelector("#voicel-ext-reload-btn");
        if (btn) btn.addEventListener("click", () => window.location.reload());
        safeSetTimeout(() => banner.remove(), 8000);
      }
    };
    chrome.runtime.onMessage.addListener(voicelBridgeMessageListener);

    return; // Do not mount floating scraper panel inside Voicel itself
  }

  // ============================================================================
  // 2. PLATFORM DETECTION
  // ============================================================================
  function detectCurrentPlatform() {
    const url = new URL(window.location.href);
    const h = url.hostname.toLowerCase();
    const p = url.pathname.toLowerCase();

    if (
      (h.includes("google.") && p.startsWith("/maps")) ||
      h.startsWith("maps.google.")
    ) {
      return "google_maps";
    }

    if (h.includes("google.") && p.startsWith("/search")) {
      const xrayParam = url.searchParams.get("voicel_xray");
      const q = (url.searchParams.get("q") || "").toLowerCase();
      if (
        xrayParam ||
        q.includes("site:instagram.com") ||
        q.includes("site:tiktok.com") ||
        q.includes("site:facebook.com")
      ) {
        return "google_xray";
      }
      return "unsupported_google_search";
    }

    if (h.includes("instagram.com")) return "instagram";
    if (h.includes("tiktok.com")) return "tiktok";
    if (h.includes("facebook.com")) return "facebook";

    return "unknown";
  }

  const initialPlatform = detectCurrentPlatform();
  if (
    initialPlatform === "unknown" ||
    initialPlatform === "unsupported_google_search"
  ) {
    return;
  }

  // ============================================================================
  // 3. STATE & 24-WORKER TURBO SLIDING CONCURRENCY POOL
  // ============================================================================
  const MAX_ENRICH_WORKERS = 24;

  const state = {
    platform: initialPlatform,
    theme: "dark",
    minimized: false,
    isRunning: false,
    autoImportOnComplete: false,
    isChloeWorkerTab: false,
    phase: "idle", // idle | harvesting | enriching | done
    targetMax: 300, // 150 | 300 | 550 (displayed as 150 / 300 / 500+)
    harvestProgressPct: 0,
    enrichWebsites: true,
    activeWorkers: 0,
    enrichCompleted: 0,
    enrichTotalQueued: 0,
    deepIgEnrichedCount: 0,
    voicelConnected: false,
    voicelMode: "local_bridge",
    voicelBaseUrl: "https://voicel.xyz",
    workspaces: [{ id: "house", name: "Voicel House View", kind: "house" }],
    selectedWorkspaceId: "house",
    listName: "",
    listNameTouched: false,
    keywordInput: "",
    leadsMap: new Map(), // dedupKey -> lead
    featureIdIndex: new Map(), // Google 0x...:0x... -> dedupKey
    phoneIndex: new Map(), // last-10 digits -> dedupKey
    statusText:
      initialPlatform === "google_maps"
        ? "Zero-Scroll 2-Phase Turbo Engine ready."
        : "Ready to extract leads directly into Voicel.",
    isImporting: false,
    lastImportResult: null,
    errorMessage: "",
  };

  let runAbortToken = 0;
  let loopTimer = null;
  let idleRounds = 0;
  let scheduledRender = null;

  // 24-worker sliding website enrichment queue with domain-level fan-out deduplication
  const enrichPendingQueue = []; // Array<{ domainKey: string, url: string }>
  const domainSubscribers = new Map(); // domainKey -> Set<leadKey>
  const finishedDomainResults = new Map(); // domainKey -> enrichment response
  const deepCheckedHandles = new Set();

  // ============================================================================
  // 4. CONTACT PARSING, PHONE HYDRATION & URL HELPERS
  // ============================================================================
  const EMAIL_RX =
    /\b[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,100}\.[a-zA-Z]{2,10}\b/g;
  const US_PHONE_RX =
    /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g;
  const STRICT_FORMATTED_PHONE_RX =
    /(?:\+\d{1,3}[\s.-]?)?\(\d{3}\)[\s.-]?\d{3}[\s.-]\d{4}\b|(?:\+1[\s.-])\d{3}[\s.-]\d{3}[\s.-]\d{4}\b|\b[2-9]\d{2}-\d{3}-\d{4}\b|\+\d{1,3}[\s.-]\d{2,4}[\s.-]\d{3,4}[\s.-]\d{3,4}\b/;
  const DOMAIN_IN_BIO_RX =
    /\b(?:https?:\/\/)?(?:www\.)?([a-zA-Z0-9-]{2,50}\.(?:com|co|io|net|org|xyz|ai|med|spa|clinic|dental|roofing|solar|agency|studio|shop|store|us|biz|health|care|law|vet)(?:\/[^\s"'<>)]*)?)\b/gi;

  const RESERVED_IG_PATHS = new Set([
    "explore",
    "reels",
    "reel",
    "direct",
    "accounts",
    "stories",
    "p",
    "tv",
    "about",
    "legal",
    "privacy",
    "terms",
    "session",
    "challenge",
    "popular",
    "directory",
  ]);

  const RESERVED_FB_PATHS = new Set([
    "search",
    "watch",
    "marketplace",
    "groups",
    "gaming",
    "events",
    "messages",
    "notifications",
    "bookmarks",
    "settings",
    "help",
    "policies",
    "privacy",
    "login",
    "reg",
    "photo",
    "photo.php",
    "permalink.php",
    "story.php",
    "share",
    "sharer",
    "hashtag",
    "reel",
    "reels",
    "friends",
  ]);

  const INTERNAL_GOOGLE_HOSTS = [
    "google.com",
    "google.",
    "gstatic.com",
    "googleusercontent.com",
    "ggpht.com",
    "g.co",
    "goo.gl/maps",
    "maps.app.goo.gl",
    "schema.org",
    "w3.org",
  ];

  function safeDecodeURIComponent(val) {
    try {
      return decodeURIComponent(val);
    } catch {
      return val;
    }
  }

  function unwrapUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl
      .trim()
      .replace(/&amp;/gi, "&")
      .replace(/&#38;/g, "&");
    if (!trimmed) return "";

    try {
      const base = trimmed.startsWith("/")
        ? "https://www.google.com"
        : window.location.origin;
      const u = new URL(trimmed, base);
      const h = u.hostname.toLowerCase();

      if (
        h.includes("l.instagram.com") ||
        h.includes("l.facebook.com") ||
        h.includes("lm.facebook.com")
      ) {
        const target = u.searchParams.get("u");
        if (target) return unwrapUrl(safeDecodeURIComponent(target).trim());
      }
      if (
        h.includes("google.") &&
        (u.pathname === "/url" ||
          u.pathname.startsWith("/url/") ||
          u.pathname === "/aclk")
      ) {
        const target =
          u.searchParams.get("q") ||
          u.searchParams.get("url") ||
          u.searchParams.get("adurl");
        if (target) return unwrapUrl(safeDecodeURIComponent(target).trim());
      }
      if (h.includes("tiktok.com") && u.pathname.includes("/link/")) {
        const target = u.searchParams.get("target");
        if (target) return unwrapUrl(safeDecodeURIComponent(target).trim());
      }
      return u.toString();
    } catch {
      return trimmed;
    }
  }

  function extractGoogleMapsBusinessWebsite(scope) {
    if (!scope) return "";

    const preferredSelectors = [
      'a[data-value="Website"]',
      'a[aria-label*="Website" i]',
      'a[data-item-id="authority"]',
    ];

    for (const selector of preferredSelectors) {
      const anchor = scope.querySelector(selector);
      if (!anchor) continue;
      const raw = anchor.href || anchor.getAttribute("href") || "";
      const clean = unwrapUrl(raw);
      if (clean && /^https?:\/\//i.test(clean) && !isInternalGoogleUrl(clean)) {
        return clean;
      }
    }

    for (const anchor of scope.querySelectorAll("a[href]")) {
      const raw = anchor.href || anchor.getAttribute("href") || "";
      const clean = unwrapUrl(raw);
      if (
        clean &&
        /^https?:\/\//i.test(clean) &&
        !isInternalGoogleUrl(clean) &&
        !/^(tel|mailto):/i.test(clean)
      ) {
        return clean;
      }
    }

    return "";
  }

  function isInternalGoogleUrl(urlStr) {
    if (!urlStr) return true;
    try {
      const u = new URL(urlStr);
      const h = u.hostname.toLowerCase();
      const full = `${h}${u.pathname.toLowerCase()}`;
      return INTERNAL_GOOGLE_HOSTS.some(
        (bad) => h === bad || h.endsWith(`.${bad}`) || full.includes(bad)
      );
    } catch {
      return true;
    }
  }

  function classifySocialOrWebsite(rawUrl) {
    const clean = unwrapUrl(rawUrl);
    const socials = {};
    if (!clean || !/^https?:\/\//i.test(clean) || isInternalGoogleUrl(clean)) {
      return { website: "", socials };
    }

    const lower = clean.toLowerCase();
    const stripped = clean.split("?")[0].replace(/\/$/, "");

    if (lower.includes("instagram.com/")) {
      socials.instagram = stripped;
      return { website: "", socials };
    }
    if (lower.includes("facebook.com/") || lower.includes("fb.com/")) {
      socials.facebook = stripped;
      return { website: "", socials };
    }
    if (lower.includes("tiktok.com/")) {
      socials.tiktok = stripped;
      return { website: "", socials };
    }
    if (lower.includes("linkedin.com/")) {
      socials.linkedin = stripped;
      return { website: "", socials };
    }
    if (lower.includes("x.com/") || lower.includes("twitter.com/")) {
      socials.x = stripped;
      return { website: "", socials };
    }
    if (lower.includes("youtube.com/") || lower.includes("youtu.be/")) {
      socials.youtube = stripped;
      return { website: "", socials };
    }
    if (lower.includes("wa.me/") || lower.includes("whatsapp.com/")) {
      socials.whatsapp = clean;
      return { website: "", socials };
    }

    return { website: clean, socials };
  }

  function normalizePhoneDisplay(rawPhone) {
    if (!rawPhone || typeof rawPhone !== "string") return "";
    let s = safeDecodeURIComponent(rawPhone.trim());
    const hadTelPrefix = /^tel:/i.test(s);
    s = s.replace(/^tel:/i, "").trim();

    // Reject hex IDs, decimal coordinates, and URLs
    if (
      /0x[0-9a-f]{4,}/i.test(s) ||
      /\d+\.\d{3,}/.test(s) ||
      /https?:\/\//i.test(s)
    ) {
      return "";
    }

    // Reject bare unformatted integer timestamps unless explicitly prefixed with tel: or +
    if (!hadTelPrefix && !s.startsWith("+") && /^\d{10,15}$/.test(s)) {
      return "";
    }

    const digits = s.replace(/\D/g, "");
    if (digits.length === 10 && /^[2-9]/.test(digits)) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    if (
      digits.length === 11 &&
      digits.startsWith("1") &&
      /^[2-9]/.test(digits.slice(1))
    ) {
      const d = digits.slice(1);
      return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
    }
    if (
      (s.startsWith("+") || hadTelPrefix) &&
      digits.length >= 10 &&
      digits.length <= 15
    ) {
      return s.startsWith("+") ? s : `+${digits}`;
    }
    return "";
  }

  function extractFirstEmail(text) {
    if (!text) return "";
    const matches = String(text).match(EMAIL_RX) || [];
    for (const m of matches) {
      const lower = m.toLowerCase();
      if (
        !lower.endsWith(".png") &&
        !lower.endsWith(".jpg") &&
        !lower.endsWith(".jpeg") &&
        !lower.endsWith(".webp") &&
        !lower.endsWith(".svg") &&
        !lower.includes("@sentry") &&
        !lower.includes("@example")
      ) {
        return lower;
      }
    }
    return "";
  }

  function extractFirstPhone(text) {
    if (!text) return "";
    const matches = String(text).match(US_PHONE_RX) || [];
    for (const m of matches) {
      const formatted = normalizePhoneDisplay(m);
      if (formatted) return formatted;
    }
    return "";
  }

  function extractDomainFromText(text) {
    if (!text) return "";
    const cleaned = String(text).replace(EMAIL_RX, " ");
    let match;
    DOMAIN_IN_BIO_RX.lastIndex = 0;
    while ((match = DOMAIN_IN_BIO_RX.exec(cleaned)) !== null) {
      const candidate = match[0].trim();
      const lower = candidate.toLowerCase();
      if (
        lower.includes("instagram.com") ||
        lower.includes("tiktok.com") ||
        lower.includes("facebook.com") ||
        lower.includes("google.com") ||
        lower.includes("gmail.com") ||
        lower.includes("yahoo.com") ||
        lower.includes("outlook.com") ||
        lower.includes("hotmail.com")
      ) {
        continue;
      }
      return /^https?:\/\//i.test(candidate)
        ? candidate
        : `https://${candidate}`;
    }
    return "";
  }

  // ============================================================================
  // 5. LEAD QUEUE MANAGEMENT + 24-WORKER TURBO SLIDING ENRICHER
  // ============================================================================
  function scheduleRender() {
    if (scheduledRender) return;
    scheduledRender = safeSetTimeout(() => {
      scheduledRender = null;
      renderUI();
    }, 150);
  }

  let persistTimer = null;
  function persistQueueDebounced(immediate = false) {
    if (persistTimer) clearTimeout(persistTimer);
    // Use lighter storage write frequency while active workers are streaming so IPC stays unblocked
    const delayMs = immediate
      ? 60
      : state.isRunning || state.activeWorkers > 0
      ? 900
      : 300;
    persistTimer = safeSetTimeout(() => {
      persistTimer = null;
      const leads = Array.from(state.leadsMap.values());
      safeSendMessage({
        type: "VOICEL_UPDATE_QUEUE",
        leads,
        listName: state.listName,
        sourcePlatform: state.platform,
      }).catch(() => {});
    }, delayMs);
  }

  function makeLeadKey(lead) {
    if (lead.featureId && state.featureIdIndex.has(lead.featureId)) {
      return state.featureIdIndex.get(lead.featureId);
    }
    const digits = String(lead.phone || "").replace(/\D/g, "");
    if (digits.length >= 10) {
      const p10 = digits.slice(-10);
      if (state.phoneIndex.has(p10)) return state.phoneIndex.get(p10);
      return `tel:${p10}`;
    }
    if (lead.featureId) {
      return `fid:${lead.featureId}`;
    }
    if (lead.handle && lead.sourcePlatform) {
      return `${lead.sourcePlatform}:@${String(lead.handle)
        .replace(/^@/, "")
        .toLowerCase()}`;
    }
    if (lead.profileUrl && !lead.profileUrl.includes("/maps/")) {
      return `url:${lead.profileUrl
        .toLowerCase()
        .split("?")[0]
        .replace(/\/$/, "")}`;
    }
    const nameKey = String(lead.company || lead.title || lead.name || "")
      .toLowerCase()
      .trim();
    const addrKey = String(lead.street || lead.address || lead.website || "")
      .toLowerCase()
      .trim();
    return `biz:${nameKey}|${addrKey}`;
  }

  function normalizeDomainKey(websiteUrl) {
    try {
      const u = new URL(websiteUrl);
      const host = u.hostname.toLowerCase().replace(/^www\./, "");
      if (
        /linktr\.ee|beacons\.ai|stan\.store|bio\.site|lnk\.bio|carrd\.co|taplink\.cc|msha\.ke|solo\.to/i.test(
          host
        )
      ) {
        return `${host}${u.pathname.toLowerCase().replace(/\/$/, "")}`;
      }
      return host;
    } catch {
      return "";
    }
  }

  function applyEnrichmentToLead(leadKey, res, originalUrl) {
    const item = state.leadsMap.get(leadKey);
    if (!item) return;

    if (res && res.ok) {
      if (!item.email) {
        const bestEmail =
          (Array.isArray(res.emails) && res.emails[0]) || res.email || "";
        if (bestEmail) item.email = bestEmail;
      }
      if (!item.phone && Array.isArray(res.phones) && res.phones[0]) {
        const formatted = normalizePhoneDisplay(res.phones[0]);
        if (formatted) {
          item.phone = formatted;
          const d = formatted.replace(/\D/g, "").slice(-10);
          if (d.length === 10) state.phoneIndex.set(d, leadKey);
        }
      }
      if (res.website && res.website !== originalUrl) {
        item.website = res.website;
      }
      if (res.socials && typeof res.socials === "object") {
        for (const [k, v] of Object.entries(res.socials)) {
          if (v && !item.socials[k]) item.socials[k] = v;
        }
      }
    }

    item.enriched = true;
    state.leadsMap.set(leadKey, item);
  }

  function enqueueWebsiteForEnrichment(leadKey, websiteUrl) {
    if (!state.enrichWebsites || !websiteUrl) return;
    const domainKey = normalizeDomainKey(websiteUrl);
    if (!domainKey) return;

    // 0ms instant fan-out if this domain already finished during the current session
    if (finishedDomainResults.has(domainKey)) {
      applyEnrichmentToLead(
        leadKey,
        finishedDomainResults.get(domainKey),
        websiteUrl
      );
      persistQueueDebounced();
      scheduleRender();
      return;
    }

    // Attach lead to in-flight/queued domain subscriber set so 1 HTTP crawl enriches all franchise locations
    if (domainSubscribers.has(domainKey)) {
      domainSubscribers.get(domainKey).add(leadKey);
      return;
    }

    domainSubscribers.set(domainKey, new Set([leadKey]));
    enrichPendingQueue.push({ domainKey, url: websiteUrl });
    state.enrichTotalQueued += 1;
    pumpEnrichWorkers();
  }

  function pumpEnrichWorkers() {
    if (!state.enrichWebsites) return;

    while (
      state.activeWorkers < MAX_ENRICH_WORKERS &&
      enrichPendingQueue.length > 0
    ) {
      const job = enrichPendingQueue.shift();
      if (!job) break;
      runSingleEnrichWorker(job);
    }
  }

  function finalizeCompletedRun() {
    state.phase = "done";
    state.isRunning = false;
    state.harvestProgressPct = 100;
    const m = computeMetrics();
    state.statusText = `Complete · ${m.total} leads (${m.phones} phones, ${m.emails} emails, ${m.socials} w/ socials).`;
    persistQueueDebounced(true);

    if (state.autoImportOnComplete) {
      state.autoImportOnComplete = false;
      if (state.leadsMap.size > 0) {
        safeSetTimeout(() => {
          pushDirectlyToVoicel();
        }, 350);
      } else if (state.isChloeWorkerTab) {
        state.isChloeWorkerTab = false;
        safeSendMessage({
          type: "VOICEL_CHLOE_STEP_FINISHED",
          importedCount: 0,
          listName: state.listName,
        }).catch(() => {});
      }
    }
  }

  async function runSingleEnrichWorker(job) {
    state.activeWorkers += 1;
    scheduleRender();

    try {
      const res = await safeSendMessage({
        type: "VOICEL_ENRICH_WEBSITE",
        url: job.url,
      });

      finishedDomainResults.set(job.domainKey, res || { ok: false });
      const subscribers = domainSubscribers.get(job.domainKey);
      if (subscribers && subscribers.size > 0) {
        for (const leadKey of subscribers) {
          applyEnrichmentToLead(leadKey, res, job.url);
        }
        persistQueueDebounced();
      }
    } catch {
      // Non-fatal timeout on external business site
    } finally {
      domainSubscribers.delete(job.domainKey);
      state.activeWorkers = Math.max(0, state.activeWorkers - 1);
      state.enrichCompleted += 1;

      if (state.phase === "enriching") {
        if (enrichPendingQueue.length === 0 && state.activeWorkers === 0) {
          finalizeCompletedRun();
        } else {
          state.statusText = `Phase 2 · Enriching sites (${state.enrichCompleted}/${state.enrichTotalQueued}) · ${state.activeWorkers}x turbo`;
        }
      }

      scheduleRender();
      pumpEnrichWorkers();
    }
  }

  function upsertLead(rawLead) {
    const company = String(
      rawLead.company || rawLead.title || rawLead.name || rawLead.handle || ""
    ).trim();
    if (!company && !rawLead.phone && !rawLead.handle) return false;

    const cleanPhone = rawLead.phone
      ? normalizePhoneDisplay(rawLead.phone) || rawLead.phone.trim()
      : "";
    const leadWithPhone = { ...rawLead, phone: cleanPhone };

    const key = makeLeadKey(leadWithPhone);
    const existing = state.leadsMap.get(key);

    const socials = {
      instagram: "",
      facebook: "",
      tiktok: "",
      whatsapp: "",
      linkedin: "",
      x: "",
      youtube: "",
      ...(existing ? existing.socials : {}),
      ...(rawLead.socials || {}),
    };

    const merged = {
      key,
      featureId: rawLead.featureId || (existing && existing.featureId) || "",
      sourcePlatform: rawLead.sourcePlatform || state.platform,
      company: company || (existing && existing.company) || "Local Business",
      title: company || (existing && existing.title) || "Local Business",
      name:
        rawLead.name ||
        (existing && existing.name) ||
        company ||
        "Business Owner",
      handle: rawLead.handle || (existing && existing.handle) || "",
      profileUrl: rawLead.profileUrl || (existing && existing.profileUrl) || "",
      phone: cleanPhone || (existing && existing.phone) || "",
      email: rawLead.email || (existing && existing.email) || "",
      website: rawLead.website || (existing && existing.website) || "",
      address: rawLead.address || (existing && existing.address) || "",
      street: rawLead.street || (existing && existing.street) || "",
      category: rawLead.category || (existing && existing.category) || "",
      rating: rawLead.rating || (existing && existing.rating) || "",
      reviewsCount:
        rawLead.reviewsCount || (existing && existing.reviewsCount) || "",
      openingHours:
        rawLead.openingHours || (existing && existing.openingHours) || "",
      followers: rawLead.followers || (existing && existing.followers) || "",
      bio: rawLead.bio || (existing && existing.bio) || "",
      socials,
      enriched: Boolean(existing && existing.enriched),
    };

    if (merged.featureId) {
      state.featureIdIndex.set(merged.featureId, key);
    }
    const phoneDigits = String(merged.phone || "").replace(/\D/g, "");
    if (phoneDigits.length >= 10) {
      state.phoneIndex.set(phoneDigits.slice(-10), key);
    }

    const isNew = !existing;
    state.leadsMap.set(key, merged);

    if (state.enrichWebsites && merged.website && !merged.enriched) {
      enqueueWebsiteForEnrichment(key, merged.website);
    }

    if (isNew) {
      persistQueueDebounced();
    }
    return isNew;
  }

  // ============================================================================
  // 6. GOOGLE MAPS 2-PHASE ZERO-SCROLL BULK ENGINE (/search?tbm=map + DOM)
  // ============================================================================
  function getGoogleMapsSearchContext() {
    const url = new URL(window.location.href);
    let query = "";

    const searchBox = document.querySelector(
      "input#searchboxinput, input[name='q']"
    );
    if (
      searchBox &&
      typeof searchBox.value === "string" &&
      searchBox.value.trim()
    ) {
      query = searchBox.value.trim();
    }

    if (!query) {
      const m = url.pathname.match(/\/maps\/search\/([^/@?]+)/i);
      if (m && m[1]) {
        query = safeDecodeURIComponent(m[1]).replace(/\+/g, " ").trim();
      }
    }

    if (!query) {
      query = (
        url.searchParams.get("q") ||
        url.searchParams.get("query") ||
        ""
      ).trim();
    }

    if (!query) {
      const pageTitle = (document.title || "")
        .replace(/\s*-\s*Google Maps.*$/i, "")
        .trim();
      if (pageTitle && pageTitle.toLowerCase() !== "google maps") {
        query = pageTitle;
      }
    }

    // Extract viewport coordinates from @lat,lng,zoom
    let lat = null;
    let lng = null;
    let altitude = 14500;

    const coordMatch = window.location.href.match(
      /@(-?\d+\.\d+),(-?\d+\.\d+),(\d+(?:\.\d+)?)(z|m)/i
    );
    if (coordMatch) {
      lat = parseFloat(coordMatch[1]);
      lng = parseFloat(coordMatch[2]);
      const val = parseFloat(coordMatch[3]);
      const unit = coordMatch[4].toLowerCase();
      if (unit === "z") {
        const computed = Math.round(591657550.5 / Math.pow(2, val));
        altitude = Math.max(3500, Math.min(28000, computed));
      } else {
        altitude = Math.max(3500, Math.min(28000, Math.round(val)));
      }
    } else {
      // Fallback: inspect meta og:image / staticmap center if URL hasn't updated @lat,lng yet
      const metaImg = document.querySelector(
        'meta[itemprop="image"], meta[property="og:image"]'
      );
      const content = (metaImg && metaImg.getAttribute("content")) || "";
      const cMatch = content.match(/center=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)/i);
      if (cMatch) {
        lat = parseFloat(cMatch[1]);
        lng = parseFloat(cMatch[2]);
      }
    }

    return { query, lat, lng, altitude };
  }

  function buildMapsTbmUrl(query, lat, lng, altitude, offset) {
    const safeLat = Number.isFinite(lat) ? lat : 39.8283;
    const safeLng = Number.isFinite(lng) ? lng : -98.5795;
    const safeAlt = Number.isFinite(lat)
      ? Math.round(altitude || 14500)
      : 1800000;

    // Exact 12-token !4m12 viewport protobuf block + top-level count (!7i20) & offset (!8i)
    const pb =
      `!4m12!1m3!1d${safeAlt}!2d${safeLng}!3d${safeLat}` +
      `!2m3!1f0!2f0!3f0!3m2!1i1280!2i900!4f13.1` +
      `!7i20!8i${offset}!10b1`;

    return `${
      window.location.origin
    }/search?tbm=map&authuser=0&hl=en&gl=us&pb=${pb}&q=${encodeURIComponent(
      query
    )}`;
  }

  function extractPhoneFromPlaceNode(placeArr) {
    // 1. Primary phone block in Google Maps Place protobuf (index 178 / nearby indices)
    const priorityBlocks = [placeArr[178], placeArr[177], placeArr[179]];
    for (const block of priorityBlocks) {
      if (!block) continue;
      const found = findPhoneInSubtree(block, 0);
      if (found) return found;
    }

    // 2. Shallow scan across placeArr for tel: URIs or strictly formatted phone strings
    for (let i = 0; i < placeArr.length; i++) {
      if (i === 9 || i === 10 || i === 7) continue;
      const found = findPhoneInSubtree(placeArr[i], 0, 3);
      if (found) return found;
    }

    return "";
  }

  function findPhoneInSubtree(node, depth, maxDepth = 6) {
    if (!node || depth > maxDepth) return "";
    if (typeof node === "string") {
      const s = node.trim();
      if (/^tel:/i.test(s)) {
        return normalizePhoneDisplay(s);
      }
      if (
        s.length >= 10 &&
        s.length <= 26 &&
        STRICT_FORMATTED_PHONE_RX.test(s)
      ) {
        const m = s.match(STRICT_FORMATTED_PHONE_RX);
        if (m) return normalizePhoneDisplay(m[0]);
      }
      return "";
    }
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const hit = findPhoneInSubtree(node[i], depth + 1, maxDepth);
        if (hit) return hit;
      }
    }
    return "";
  }

  function extractHoursFromPlaceNode(placeArr) {
    // Check structured schedule at [203][0] or summary text at [34]
    const sched = placeArr[203];
    if (Array.isArray(sched) && Array.isArray(sched[0])) {
      const parts = [];
      for (const dayRow of sched[0].slice(0, 3)) {
        if (Array.isArray(dayRow) && typeof dayRow[0] === "string") {
          const dayName = dayRow[0].slice(0, 3);
          const hrs =
            Array.isArray(dayRow[3]) && Array.isArray(dayRow[3][0])
              ? dayRow[3][0][0]
              : "";
          if (hrs && typeof hrs === "string") parts.push(`${dayName}: ${hrs}`);
        }
      }
      if (parts.length > 0) return parts.join(" · ");
    }

    if (Array.isArray(placeArr[34])) {
      const flat = JSON.stringify(placeArr[34]);
      const m = flat.match(/"((?:Open|Closed|Closes|Opens)[^"]{0,40})"/i);
      if (m && m[1]) return m[1];
    }
    return "";
  }

  function parsePlacesFromTbmMapResponse(rawText) {
    if (!rawText || typeof rawText !== "string") return [];

    let cleaned = rawText.trim();
    cleaned = cleaned.replace(/^\)\]\}'[^\n]*\n?/, "");
    cleaned = cleaned.replace(/\/\*""\*\/\s*$/, "").trim();
    if (!cleaned) return [];

    let root;
    try {
      root = JSON.parse(cleaned);
      if (root && !Array.isArray(root) && typeof root.d === "string") {
        const inner = root.d
          .replace(/^\)\]\}'[^\n]*\n?/, "")
          .replace(/\/\*""\*\/\s*$/, "")
          .trim();
        root = JSON.parse(inner);
      }
    } catch {
      return [];
    }

    if (!Array.isArray(root)) return [];

    const discovered = [];
    const seenFeatureIds = new Set();
    const stack = [root];

    while (stack.length > 0) {
      const curr = stack.pop();
      if (!Array.isArray(curr)) continue;

      // Signature of a Google Maps Place record array:
      // [10] = "0x...:0x..." hex Feature ID, [11] = Title string, [9] = [.., .., lat, lng]
      const fid = curr[10];
      const title = curr[11];
      const coords = curr[9];

      if (
        typeof fid === "string" &&
        /0x[0-9a-f]+:0x[0-9a-f]+/i.test(fid) &&
        typeof title === "string" &&
        title.trim().length >= 2 &&
        Array.isArray(coords) &&
        typeof coords[2] === "number" &&
        typeof coords[3] === "number"
      ) {
        if (!seenFeatureIds.has(fid)) {
          seenFeatureIds.add(fid);

          const cleanTitle = title.trim();
          const lat = coords[2];
          const lng = coords[3];
          const placeId =
            typeof curr[78] === "string" && curr[78].startsWith("ChI")
              ? curr[78]
              : "";

          const category =
            Array.isArray(curr[13]) && typeof curr[13][0] === "string"
              ? curr[13][0].trim()
              : "";

          let rating = "";
          let reviewsCount = "";
          if (Array.isArray(curr[4])) {
            if (curr[4][7] !== undefined && curr[4][7] !== null) {
              rating = String(curr[4][7]);
            }
            if (curr[4][8] !== undefined && curr[4][8] !== null) {
              reviewsCount = String(curr[4][8]).replace(/\D/g, "");
            }
          }

          let rawWebsite = "";
          if (Array.isArray(curr[7]) && typeof curr[7][0] === "string") {
            rawWebsite = curr[7][0];
          }
          const { website, socials } = classifySocialOrWebsite(rawWebsite);

          let address = "";
          if (typeof curr[39] === "string" && curr[39].trim()) {
            address = curr[39].trim();
          } else if (Array.isArray(curr[2])) {
            address = curr[2]
              .filter((x) => typeof x === "string" && x.trim())
              .join(", ");
          } else if (typeof curr[18] === "string" && curr[18].trim()) {
            address = curr[18].trim();
            if (address.toLowerCase().startsWith(cleanTitle.toLowerCase())) {
              address = address.slice(cleanTitle.length).replace(/^,\s*/, "");
            }
          }

          const street =
            Array.isArray(curr[2]) && typeof curr[2][0] === "string"
              ? curr[2][0].trim()
              : (address.split(",")[0] || "").trim();

          const phone = extractPhoneFromPlaceNode(curr);
          const openingHours = extractHoursFromPlaceNode(curr);

          const profileUrl = placeId
            ? `https://www.google.com/maps/place/?q=place_id:${placeId}`
            : `https://www.google.com/maps/place/${encodeURIComponent(
                cleanTitle
              )}/@${lat},${lng},17z`;

          discovered.push({
            featureId: fid,
            sourcePlatform: "google_maps",
            company: cleanTitle,
            title: cleanTitle,
            name: cleanTitle,
            phone,
            website,
            address,
            street,
            category,
            rating,
            reviewsCount,
            openingHours,
            socials,
            profileUrl,
            lat,
            lng,
          });
        }
        continue; // Do not descend inside a matched place record
      }

      for (let i = curr.length - 1; i >= 0; i--) {
        if (Array.isArray(curr[i])) {
          stack.push(curr[i]);
        }
      }
    }

    return discovered;
  }

  // Concentric 25-zone spatial spiral around city center (~6km step per ring)
  const ZONE_SPIRAL = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
    [2, 1],
    [2, -1],
    [-2, 1],
    [-2, -1],
    [1, 2],
    [-1, 2],
    [1, -2],
    [-1, -2],
    [2, 2],
    [2, -2],
    [-2, 2],
    [-2, -2],
  ];

  function sleep(ms) {
    return new Promise((resolve) => safeSetTimeout(resolve, ms));
  }

  // Fallback / single-pass visible DOM clipper on Google Maps
  function scrapeGoogleMapsVisibleDom(shouldScroll = false) {
    let added = 0;

    const cardNodes = document.querySelectorAll(
      'div[role="feed"] div[role="article"], div.Nv2PK'
    );

    cardNodes.forEach((card) => {
      const placeAnchor = card.querySelector('a[href*="/maps/place/"]');
      const title =
        (placeAnchor && placeAnchor.getAttribute("aria-label")) ||
        (card.querySelector(".qBF1Pd") &&
          card.querySelector(".qBF1Pd").textContent) ||
        card.getAttribute("aria-label") ||
        "";
      const cleanTitle = title.trim();
      if (!cleanTitle) return;

      let rating = "";
      let reviewsCount = "";
      const ratingImg = card.querySelector(
        'span[role="img"][aria-label*="star"], span.MW4etd'
      );
      if (ratingImg) {
        const aria =
          ratingImg.getAttribute("aria-label") || ratingImg.textContent || "";
        const rMatch = aria.match(/([0-5][.,]\d)/);
        if (rMatch) rating = rMatch[1].replace(",", ".");
        const revEl = card.querySelector("span.UY7F9");
        if (revEl && revEl.textContent) {
          reviewsCount = revEl.textContent.replace(/\D/g, "");
        } else {
          const revMatch = aria.match(/([\d,]+)\s*review/i);
          if (revMatch) reviewsCount = revMatch[1].replace(/\D/g, "");
        }
      }

      const rawWebsite = extractGoogleMapsBusinessWebsite(card);
      const { website, socials } = classifySocialOrWebsite(rawWebsite);

      const rawText = card.innerText || "";
      const phoneSpan = card.querySelector("span.UsdlK");
      const phone =
        (phoneSpan && normalizePhoneDisplay(phoneSpan.textContent)) ||
        extractFirstPhone(rawText);

      const infoRows = card.querySelectorAll(".W4Efsd");
      let category = "";
      let street = "";
      let openingHours = "";

      infoRows.forEach((row) => {
        const txt = (row.textContent || "").trim();
        if (!txt) return;
        if (
          /(open|closed|closes|opens|24 hours)/i.test(txt) &&
          !openingHours
        ) {
          const parts = txt.split("·").map((s) => s.trim());
          const hrPart = parts.find((p) =>
            /(open|closed|closes|opens|24 hours)/i.test(p)
          );
          if (hrPart) openingHours = hrPart;
        }
        const segments = txt
          .split("·")
          .map((s) => s.trim())
          .filter(Boolean);
        segments.forEach((seg) => {
          if (
            seg.length < 3 ||
            /^[0-5]\.\d/.test(seg) ||
            /^\(\d+\)$/.test(seg) ||
            /^\$+$/.test(seg) ||
            /(open|closed|closes|opens)/i.test(seg)
          ) {
            return;
          }
          if (/\d+\s+[A-Za-z]/.test(seg) && !street) {
            street = seg.replace(/\s+/g, " ");
          } else if (
            !category &&
            !/\d{3}/.test(seg) &&
            seg.length <= 42 &&
            seg !== cleanTitle
          ) {
            category = seg;
          }
        });
      });

      if (
        upsertLead({
          sourcePlatform: "google_maps",
          company: cleanTitle,
          title: cleanTitle,
          name: cleanTitle,
          phone,
          website,
          street,
          address: street,
          category,
          rating,
          reviewsCount,
          openingHours,
          socials,
          profileUrl: placeAnchor ? placeAnchor.href : "",
        })
      ) {
        added++;
      }
    });

    // Also clip open Place Detail Drawer if open
    const detailHeading = document.querySelector("h1.DUwDvf");
    if (detailHeading && detailHeading.textContent) {
      const dTitle = detailHeading.textContent.trim();
      const addrBtn = document.querySelector('button[data-item-id="address"]');
      const phoneBtn = document.querySelector(
        'button[data-item-id^="phone:tel:"]'
      );
      const webAnchor =
        document.querySelector('a[data-value="Website"]') ||
        document.querySelector('a[aria-label*="Website" i]') ||
        document.querySelector('a[data-item-id="authority"]');
      const catBtn = document.querySelector(
        'button[jsaction*="pane.rating.category"]'
      );

      const dPhone = phoneBtn
        ? normalizePhoneDisplay(
            (phoneBtn.getAttribute("data-item-id") || "").replace(
              "phone:tel:",
              ""
            ) || phoneBtn.textContent.trim()
          )
        : "";
      const dAddr = addrBtn
        ? (addrBtn.getAttribute("aria-label") || addrBtn.textContent || "")
            .replace(/^Address:\s*/i, "")
            .trim()
        : "";
      const dRawWebsite = webAnchor
        ? unwrapUrl(webAnchor.href || webAnchor.getAttribute("href") || "")
        : "";
      const { website: dWeb, socials: dSocials } =
        classifySocialOrWebsite(dRawWebsite);
      const dCat = catBtn ? catBtn.textContent.trim() : "";

      if (
        dTitle &&
        (dPhone || dWeb || dAddr) &&
        upsertLead({
          sourcePlatform: "google_maps",
          company: dTitle,
          title: dTitle,
          name: dTitle,
          phone: dPhone,
          website: dWeb,
          address: dAddr,
          street: dAddr.split(",")[0] || dAddr,
          category: dCat,
          socials: dSocials,
        })
      ) {
        added++;
      }
    }

    let reachedEnd = false;
    if (shouldScroll) {
      const feed = document.querySelector('div[role="feed"]');
      if (feed) {
        feed.scrollBy({ top: 780, behavior: "smooth" });
        if (
          (feed.innerText || "").includes("You've reached the end of the list")
        ) {
          reachedEnd = true;
        }
      }
    }

    return { added, reachedEnd };
  }

  async function runGoogleMapsZeroScrollBulk(myToken) {
    // Clip any already-rendered cards on screen right away (zero scroll)
    scrapeGoogleMapsVisibleDom(false);
    scheduleRender();

    const ctx = getGoogleMapsSearchContext();
    if (!ctx.query) {
      stopExtraction(
        "Search a niche + city on Google Maps first (e.g. 'roofers in Houston TX')."
      );
      return;
    }

    let baseLat = ctx.lat;
    let baseLng = ctx.lng;
    let altitude = ctx.altitude || 14500;
    const startBaseline = state.leadsMap.size;
    const goalTotal = Math.max(state.targetMax, startBaseline + 50);

    const maxZones =
      state.targetMax >= 500 ? 25 : state.targetMax >= 300 ? 15 : 9;
    const stepDeg = 0.055; // ~6.1 km shift per zone ring
    let totalTbmFetched = 0;

    for (let z = 0; z < maxZones; z++) {
      if (!state.isRunning || runAbortToken !== myToken) return;
      if (state.leadsMap.size >= goalTotal) break;

      const [dLatIdx, dLngIdx] = ZONE_SPIRAL[z];
      // If initial URL didn't have coordinates yet, Zone 0 resolves coordinates from the text query
      if (z > 0 && (!Number.isFinite(baseLat) || !Number.isFinite(baseLng))) {
        break;
      }

      const cosLat = Number.isFinite(baseLat)
        ? Math.max(0.25, Math.cos((baseLat * Math.PI) / 180))
        : 1;
      const zoneLat = Number.isFinite(baseLat)
        ? baseLat + dLatIdx * stepDeg
        : null;
      const zoneLng = Number.isFinite(baseLng)
        ? baseLng + (dLngIdx * stepDeg) / cosLat
        : null;

      let emptyStreakInZone = 0;

      for (
        let offset = 0;
        offset <= 100;
        offset += state.targetMax >= 300 ? 40 : 20
      ) {
        if (!state.isRunning || runAbortToken !== myToken) return;
        if (state.leadsMap.size >= goalTotal) break;

        let places = [];
        const concurrentOffsets =
          state.targetMax >= 300
            ? [offset, offset + 20].filter((value) => value <= 100)
            : [offset];
        try {
          const responses = await Promise.all(
            concurrentOffsets.map((concurrentOffset) =>
              fetch(
                buildMapsTbmUrl(
                  ctx.query,
                  zoneLat,
                  zoneLng,
                  altitude,
                  concurrentOffset
                ),
                {
                  method: "GET",
                  credentials: "same-origin",
                  headers: { Accept: "*/*" },
                }
              ).catch(() => null)
            )
          );
          const parsedPages = await Promise.all(
            responses.map(async (res) => {
              if (!res || !res.ok) return [];
              return parsePlacesFromTbmMapResponse(await res.text());
            })
          );
          const seen = new Set();
          for (const page of parsedPages) {
            for (const place of page) {
              const key =
                place.featureId ||
                `${place.title || ""}|${place.phone || ""}|${
                  place.address || ""
                }`;
              if (!seen.has(key)) {
                seen.add(key);
                places.push(place);
              }
            }
          }
        } catch {
          // Network hiccup on concurrent pages; continue safely
        }

        if (!state.isRunning || runAbortToken !== myToken) return;

        // Lock onto real city centroid from Batch 1 if URL lacked @lat,lng
        if (
          (!Number.isFinite(baseLat) || !Number.isFinite(baseLng)) &&
          places.length > 0
        ) {
          const validCoords = places.filter(
            (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)
          );
          if (validCoords.length > 0) {
            baseLat =
              validCoords.reduce((acc, p) => acc + p.lat, 0) /
              validCoords.length;
            baseLng =
              validCoords.reduce((acc, p) => acc + p.lng, 0) /
              validCoords.length;
            altitude = 14500;
          }
        }

        let addedOnPage = 0;
        for (const place of places) {
          if (upsertLead(place)) {
            addedOnPage += 1;
            totalTbmFetched += 1;
          }
          if (state.leadsMap.size >= goalTotal) break;
        }

        const pct = Math.min(
          92,
          Math.round((state.leadsMap.size / goalTotal) * 92)
        );
        state.harvestProgressPct = Math.max(state.harvestProgressPct, pct);
        state.statusText = `Phase 1 · Zone ${z + 1}/${maxZones} · ${
          state.leadsMap.size
        } leads harvested (0 scroll)`;
        scheduleRender();

        if (places.length < 8) {
          break; // End of results in this geographic zone
        }

        if (addedOnPage === 0) {
          emptyStreakInZone += 1;
          if (emptyStreakInZone >= 2) break;
        } else {
          emptyStreakInZone = 0;
        }

        await sleep(90 + Math.floor(Math.random() * 65));
      }
    }

    if (!state.isRunning || runAbortToken !== myToken) return;

    // Fallback: if /search?tbm=map returned 0 leads for any unexpected reason, run DOM feed loop
    if (totalTbmFetched === 0 && state.leadsMap.size <= startBaseline) {
      state.statusText = "Fallback feed scan active...";
      scheduleRender();
      for (let pass = 0; pass < 18; pass++) {
        if (!state.isRunning || runAbortToken !== myToken) return;
        const { reachedEnd } = scrapeGoogleMapsVisibleDom(true);
        scheduleRender();
        if (reachedEnd || state.leadsMap.size >= goalTotal) break;
        await sleep(1400);
      }
    }

    // Transition seamlessly into Phase 2 (24-Worker Turbo Sliding Website Enricher)
    if (
      state.enrichWebsites &&
      (enrichPendingQueue.length > 0 || state.activeWorkers > 0)
    ) {
      state.phase = "enriching";
      state.harvestProgressPct = 95;
      state.statusText = `Phase 2 · Enriching sites (${state.enrichCompleted}/${state.enrichTotalQueued}) · ${MAX_ENRICH_WORKERS}x turbo`;
      pumpEnrichWorkers();
      scheduleRender();
    } else {
      finalizeCompletedRun();
      scheduleRender();
    }
  }

  // ============================================================================
  // 7. SOCIAL & TURBO X-RAY EXTRACTION ENGINES (FB, TIKTOK, IG, X-RAY)
  // ============================================================================
  function scrapeFacebookPass() {
    let added = 0;
    const url = new URL(window.location.href);
    const isSearch = url.pathname.toLowerCase().startsWith("/search");

    if (isSearch) {
      const cards = document.querySelectorAll(
        'div[role="feed"] > div, div[role="article"]'
      );

      cards.forEach((card) => {
        const links = card.querySelectorAll(
          'a[href*="facebook.com/"], a[href^="/"]'
        );
        let pageUrl = "";
        let pageName = "";
        let slug = "";

        for (const a of links) {
          const rawHref = a.getAttribute("href") || "";
          if (!rawHref || rawHref.startsWith("#")) continue;
          try {
            const parsed = new URL(rawHref, "https://www.facebook.com");
            const segs = parsed.pathname.split("/").filter(Boolean);
            if (segs.length === 0) continue;
            const firstSeg = segs[0];
            if (
              RESERVED_FB_PATHS.has(firstSeg.toLowerCase()) &&
              firstSeg.toLowerCase() !== "profile.php"
            ) {
              continue;
            }
            const label = (a.textContent || "").trim();
            if (label.length >= 2 && label.length <= 90) {
              pageName = label;
              slug =
                firstSeg.toLowerCase() === "profile.php"
                  ? parsed.searchParams.get("id") || "profile"
                  : firstSeg;
              pageUrl =
                firstSeg.toLowerCase() === "profile.php"
                  ? `https://www.facebook.com/profile.php?id=${slug}`
                  : `https://www.facebook.com/${firstSeg}`;
              break;
            }
          } catch {
            // Skip invalid URL
          }
        }

        if (!pageName || !pageUrl) return;

        const cardText = (card.innerText || "").replace(/\s+/g, " ").trim();
        const phone = extractFirstPhone(cardText);
        const email = extractFirstEmail(cardText);
        const website = extractDomainFromText(cardText);

        let followers = "";
        const folMatch = cardText.match(
          /([\d.,]+[KMB]?)\s*(?:followers|likes)/i
        );
        if (folMatch) followers = folMatch[1];

        let category = "";
        const lines = (card.innerText || "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length >= 2 && lines[1] !== pageName && lines[1].length < 55) {
          category = lines[1].split("·")[0].trim();
        }

        if (
          upsertLead({
            sourcePlatform: "facebook",
            company: pageName,
            title: pageName,
            name: pageName,
            handle: slug,
            profileUrl: pageUrl,
            phone,
            email,
            website,
            category,
            followers,
            bio: cardText.slice(0, 260),
            socials: { facebook: pageUrl },
          })
        ) {
          added++;
        }
      });

      window.scrollBy({ top: 850, behavior: "smooth" });
      return { added, reachedEnd: false };
    }

    const h1 = document.querySelector("h1");
    const pageTitle = h1 ? h1.textContent.trim() : "";
    if (pageTitle) {
      const mainEl =
        document.querySelector('div[role="main"]') || document.body;
      const bodyText = (mainEl.innerText || "").slice(0, 8000);
      const phone = extractFirstPhone(bodyText);
      const email = extractFirstEmail(bodyText);

      let website = "";
      const extLinks = mainEl.querySelectorAll(
        'a[href*="l.facebook.com/l.php"]'
      );
      for (const a of extLinks) {
        const unwrapped = unwrapUrl(a.href);
        if (
          unwrapped &&
          !unwrapped.includes("facebook.com") &&
          !unwrapped.includes("instagram.com")
        ) {
          website = unwrapped;
          break;
        }
      }
      if (!website) website = extractDomainFromText(bodyText);

      const cleanPageUrl = window.location.href.split("?")[0].replace(/\/$/, "");
      let followers = "";
      const folMatch = bodyText.match(
        /([\d.,]+[KMB]?)\s*(?:followers|likes)/i
      );
      if (folMatch) followers = folMatch[1];

      if (
        upsertLead({
          sourcePlatform: "facebook",
          company: pageTitle,
          title: pageTitle,
          name: pageTitle,
          profileUrl: cleanPageUrl,
          phone,
          email,
          website,
          followers,
          socials: { facebook: cleanPageUrl },
        })
      ) {
        added++;
      }
    }

    return { added, reachedEnd: true };
  }

  function scrapeTikTokPass() {
    let added = 0;
    const anchors = document.querySelectorAll('a[href*="/@"]');
    const seenInPass = new Set();

    anchors.forEach((a) => {
      const href = a.getAttribute("href") || "";
      const m = href.match(/\/@([a-zA-Z0-9._-]+)/);
      if (!m || !m[1]) return;
      if (href.includes("/video/") || href.includes("/photo/")) return;

      const handle = m[1];
      const lowerHandle = handle.toLowerCase();
      if (seenInPass.has(lowerHandle)) return;
      seenInPass.add(lowerHandle);

      let container = a;
      for (let i = 0; i < 4; i++) {
        if (
          container.parentElement &&
          container.parentElement.innerText.length < 700
        ) {
          container = container.parentElement;
        }
      }

      const rawText = (container.innerText || "").trim();
      const lines = rawText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      let displayName =
        lines.find(
          (l) =>
            l.toLowerCase() !== lowerHandle &&
            l.toLowerCase() !== `@${lowerHandle}` &&
            !l.toLowerCase().includes("follower") &&
            l.toLowerCase() !== "follow"
        ) || handle;

      let followers = "";
      const folMatch = rawText.match(/([\d.,]+[KMB]?)\s*Followers/i);
      if (folMatch) followers = folMatch[1];

      const email = extractFirstEmail(rawText);
      const phone = extractFirstPhone(rawText);
      let website = extractDomainFromText(rawText);

      if (
        window.location.pathname.toLowerCase().startsWith(`/@${lowerHandle}`)
      ) {
        const titleEl = document.querySelector('[data-e2e="user-subtitle"]');
        if (titleEl && titleEl.textContent) {
          displayName = titleEl.textContent.trim();
        }
        const bioEl = document.querySelector('[data-e2e="user-bio"]');
        const bioText = bioEl ? bioEl.textContent.trim() : rawText;
        const linkEl = document.querySelector('a[data-e2e="user-link"]');
        if (linkEl && linkEl.href) {
          website = unwrapUrl(linkEl.href);
        } else if (!website) {
          website = extractDomainFromText(bioText);
        }
      }

      const profileUrl = `https://www.tiktok.com/@${handle}`;
      if (
        upsertLead({
          sourcePlatform: "tiktok",
          company: displayName,
          title: displayName,
          name: displayName,
          handle: `@${handle}`,
          profileUrl,
          phone,
          email,
          website,
          followers,
          bio: rawText.slice(0, 300),
          socials: { tiktok: profileUrl },
        })
      ) {
        added++;
      }
    });

    const isSingleProfile = /^\/@[a-zA-Z0-9._-]+\/?$/.test(
      window.location.pathname
    );
    if (!isSingleProfile) {
      window.scrollBy({ top: 820, behavior: "smooth" });
    }
    return { added, reachedEnd: isSingleProfile };
  }

  let lastIgDeepFetchAt = 0;
  async function humanPacedInstagramBioCheck(handle, leadKey) {
    if (state.deepIgEnrichedCount >= 35) return;
    const now = Date.now();
    if (now - lastIgDeepFetchAt < 4200) return;
    if (deepCheckedHandles.has(handle.toLowerCase())) return;

    deepCheckedHandles.add(handle.toLowerCase());
    lastIgDeepFetchAt = now;
    state.deepIgEnrichedCount += 1;

    try {
      const res = await fetch(`https://www.instagram.com/${handle}/`, {
        method: "GET",
        credentials: "omit",
        headers: { Accept: "text/html" },
      });
      if (!res.ok) return;
      const html = (await res.text()).slice(0, 120000);

      const descMatch =
        html.match(
          /<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i
        ) ||
        html.match(
          /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i
        );
      const titleMatch = html.match(
        /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i
      );

      const lead = state.leadsMap.get(leadKey);
      if (!lead) return;

      if (titleMatch && titleMatch[1]) {
        const cleanName = titleMatch[1]
          .split("(@")[0]
          .replace(/• Instagram.*$/i, "")
          .trim();
        if (cleanName && cleanName.length < 70) {
          lead.company = cleanName;
          lead.name = cleanName;
        }
      }

      if (descMatch && descMatch[1]) {
        const desc = descMatch[1]
          .replace(/&#x27;/g, "'")
          .replace(/&quot;/g, '"')
          .replace(/&amp;/g, "&");
        const folMatch = desc.match(/^([\d.,]+[KMB]?)\s*Followers/i);
        if (folMatch && !lead.followers) lead.followers = folMatch[1];
        if (!lead.bio) lead.bio = desc.slice(0, 300);
        if (!lead.email) lead.email = extractFirstEmail(desc);
        if (!lead.phone) lead.phone = extractFirstPhone(desc);
        if (!lead.website) {
          const domain = extractDomainFromText(desc);
          if (domain) {
            lead.website = domain;
            enqueueWebsiteForEnrichment(leadKey, domain);
          }
        }
      }

      state.leadsMap.set(leadKey, lead);
      persistQueueDebounced();
      scheduleRender();
    } catch {
      // Non-fatal
    }
  }

  function scrapeInstagramPass() {
    let added = 0;
    const pathParts = window.location.pathname.split("/").filter(Boolean);
    const isSingleProfile =
      pathParts.length === 1 && !RESERVED_IG_PATHS.has(pathParts[0]);

    if (isSingleProfile) {
      const handle = pathParts[0];
      const headerEl = document.querySelector("header") || document.body;
      const headerText = headerEl.innerText || "";
      const h2 = headerEl.querySelector("h2, h1");
      const lines = headerText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      const displayName =
        lines.find(
          (l) =>
            l.toLowerCase() !== handle.toLowerCase() &&
            !/(followers|following|posts|edit profile|message|follow)/i.test(
              l
            ) &&
            l.length >= 2 &&
            l.length <= 65
        ) || (h2 ? h2.textContent.trim() : handle);

      let followers = "";
      const folMatch = headerText.match(/([\d.,]+[KMB]?)\s*followers/i);
      if (folMatch) followers = folMatch[1];

      let website = "";
      const bioLinks = headerEl.querySelectorAll(
        'a[href*="l.instagram.com"], a[target="_blank"]'
      );
      for (const a of bioLinks) {
        const unwrapped = unwrapUrl(a.href);
        if (unwrapped && !unwrapped.includes("instagram.com")) {
          website = unwrapped;
          break;
        }
      }
      if (!website) website = extractDomainFromText(headerText);

      const email = extractFirstEmail(headerText);
      const phone = extractFirstPhone(headerText);
      const profileUrl = `https://www.instagram.com/${handle}`;

      if (
        upsertLead({
          sourcePlatform: "instagram",
          company: displayName,
          title: displayName,
          name: displayName,
          handle: `@${handle}`,
          profileUrl,
          phone,
          email,
          website,
          followers,
          bio: headerText.slice(0, 320),
          socials: { instagram: profileUrl },
        })
      ) {
        added++;
      }

      return { added, reachedEnd: true };
    }

    const anchors = document.querySelectorAll('a[href^="/"]');
    let candidateForDeepCheck = null;

    anchors.forEach((a) => {
      const rawHref = a.getAttribute("href") || "";
      const cleanPath = rawHref.split("?")[0];
      const segs = cleanPath.split("/").filter(Boolean);
      if (segs.length !== 1) return;

      const handle = segs[0];
      if (
        RESERVED_IG_PATHS.has(handle.toLowerCase()) ||
        (handle.startsWith("_") && handle.length < 3) ||
        !/^[a-zA-Z0-9._]{2,30}$/.test(handle)
      ) {
        return;
      }

      const rowText = (a.innerText || "").trim();
      if (!rowText && !a.querySelector("span")) return;
      if (
        /^(home|search|explore|reels|messages|notifications|create|profile|more)$/i.test(
          rowText
        )
      ) {
        return;
      }

      const lines = rowText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const displayName =
        lines.find(
          (l) =>
            l.toLowerCase() !== handle.toLowerCase() &&
            !l.includes("followers")
        ) || handle;

      let followers = "";
      const folMatch = rowText.match(/([\d.,]+[KMB]?)\s*followers/i);
      if (folMatch) followers = folMatch[1];

      const profileUrl = `https://www.instagram.com/${handle}`;
      const isNew = upsertLead({
        sourcePlatform: "instagram",
        company: displayName,
        title: displayName,
        name: displayName,
        handle: `@${handle}`,
        profileUrl,
        followers,
        email: extractFirstEmail(rowText),
        phone: extractFirstPhone(rowText),
        website: extractDomainFromText(rowText),
        socials: { instagram: profileUrl },
      });

      if (isNew) added++;

      const key = `instagram:@${handle.toLowerCase()}`;
      if (
        !candidateForDeepCheck &&
        !deepCheckedHandles.has(handle.toLowerCase())
      ) {
        candidateForDeepCheck = { handle, key };
      }
    });

    if (candidateForDeepCheck) {
      humanPacedInstagramBioCheck(
        candidateForDeepCheck.handle,
        candidateForDeepCheck.key
      );
    }

    window.scrollBy({ top: 720, behavior: "smooth" });
    return { added, reachedEnd: false };
  }

  function scrapeGoogleXrayPass() {
    let added = 0;
    const resultBlocks = document.querySelectorAll("div.g, div.MjjYud");

    resultBlocks.forEach((block) => {
      const linkEl = block.querySelector("a[href^='http']");
      const h3 = block.querySelector("h3");
      if (!linkEl || !h3) return;

      const href = unwrapUrl(linkEl.href);
      const lowerHref = href.toLowerCase();
      if (lowerHref.includes("google.com")) return;

      const rawHeading = (h3.textContent || "").trim();
      const snippet = (block.innerText || "").replace(/\s+/g, " ").trim();

      let targetPlatform = "google_xray";
      let handle = "";
      const socials = {};

      if (lowerHref.includes("instagram.com/")) {
        const m = href.match(/instagram\.com\/([a-zA-Z0-9._]+)/i);
        if (!m || RESERVED_IG_PATHS.has(m[1].toLowerCase())) return;
        handle = `@${m[1]}`;
        targetPlatform = "instagram";
        socials.instagram = `https://www.instagram.com/${m[1]}`;
      } else if (lowerHref.includes("tiktok.com/@")) {
        const m = href.match(/tiktok\.com\/@([a-zA-Z0-9._-]+)/i);
        if (!m) return;
        handle = `@${m[1]}`;
        targetPlatform = "tiktok";
        socials.tiktok = `https://www.tiktok.com/@${m[1]}`;
      } else if (lowerHref.includes("facebook.com/")) {
        const m = href.match(/facebook\.com\/([a-zA-Z0-9._-]+)/i);
        if (!m || RESERVED_FB_PATHS.has(m[1].toLowerCase())) return;
        handle = m[1];
        targetPlatform = "facebook";
        socials.facebook = `https://www.facebook.com/${m[1]}`;
      } else {
        return;
      }

      const cleanTitle =
        rawHeading
          .replace(/\(@[^)]+\).*$/i, "")
          .replace(/[•|·-]\s*(Instagram|TikTok|Facebook).*$/i, "")
          .trim() || handle;

      const email = extractFirstEmail(snippet);
      const phone = extractFirstPhone(snippet);
      const website = extractDomainFromText(snippet);

      let followers = "";
      const folMatch = snippet.match(/([\d.,]+[KMB]?)\s*(?:Followers|likes)/i);
      if (folMatch) followers = folMatch[1];

      if (
        upsertLead({
          sourcePlatform: targetPlatform,
          company: cleanTitle,
          title: cleanTitle,
          name: cleanTitle,
          handle,
          profileUrl: href.split("?")[0],
          phone,
          email,
          website,
          followers,
          bio: snippet.slice(0, 280),
          socials,
        })
      ) {
        added++;
      }
    });

    window.scrollBy({ top: 900, behavior: "smooth" });

    const nearBottom =
      window.innerHeight + window.scrollY >= document.body.offsetHeight - 250;
    const nextPageLink = document.querySelector("a#pnnext");
    if (nearBottom && nextPageLink && nextPageLink.href && state.isRunning) {
      state.statusText = `Saved ${state.leadsMap.size} leads — advancing to next X-Ray page...`;
      scheduleRender();
      safeSetTimeout(() => {
        if (state.isRunning) window.location.href = nextPageLink.href;
      }, 1400);
      return { added, reachedEnd: false };
    }

    const reachedEnd = nearBottom && !nextPageLink;
    return { added, reachedEnd };
  }

  // ============================================================================
  // 8. LIST NAMING, ORCHESTRATION & CHUNKED DIRECT VOICEL IMPORT
  // ============================================================================
  function inferSuggestedListName() {
    const url = new URL(window.location.href);
    const platformLabels = {
      google_maps: "Maps",
      instagram: "IG",
      tiktok: "TikTok",
      facebook: "FB",
      google_xray: "X-Ray",
    };
    const suffix = platformLabels[state.platform] || "Extract";

    let query = "";
    if (state.platform === "google_maps") {
      query = getGoogleMapsSearchContext().query;
    } else if (state.platform === "google_xray") {
      query =
        url.searchParams.get("voicel_kw") ||
        (url.searchParams.get("q") || "")
          .replace(/site:[^\s]+/gi, "")
          .replace(/-inurl:[^\s]+/gi, "")
          .replace(/[()"']/g, " ")
          .replace(/\bOR\b/g, " ");
    } else if (state.platform === "facebook" || state.platform === "tiktok") {
      query = url.searchParams.get("q") || "";
    } else if (state.platform === "instagram") {
      query = url.searchParams.get("q") || "";
      if (!query) {
        const parts = url.pathname.split("/").filter(Boolean);
        if (
          parts.length === 1 &&
          !RESERVED_IG_PATHS.has(parts[0].toLowerCase())
        ) {
          query = `@${parts[0]}`;
        } else if (parts[0] === "explore" && parts[1] === "tags" && parts[2]) {
          query = `#${parts[2]}`;
        }
      }
    }

    const cleanQuery = query.replace(/\s+/g, " ").trim().slice(0, 38);
    if (cleanQuery) {
      const titled = cleanQuery
        .split(" ")
        .map((w) =>
          w.startsWith("@") || w.startsWith("#")
            ? w
            : w.charAt(0).toUpperCase() + w.slice(1)
        )
        .join(" ");
      return `${titled} · ${suffix}`;
    }

    const shortDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    return `Voicel ${suffix} · ${shortDate}`;
  }

  function runSingleVisiblePass() {
    state.platform = detectCurrentPlatform();
    if (!state.listNameTouched && !state.listName) {
      state.listName = inferSuggestedListName();
    }

    switch (state.platform) {
      case "google_maps":
        return scrapeGoogleMapsVisibleDom(false);
      case "facebook":
        return scrapeFacebookPass();
      case "tiktok":
        return scrapeTikTokPass();
      case "instagram":
        return scrapeInstagramPass();
      case "google_xray":
        return scrapeGoogleXrayPass();
      default:
        return { added: 0, reachedEnd: true };
    }
  }

  function startExtraction() {
    if (state.isRunning) return;
    state.platform = detectCurrentPlatform();
    state.isRunning = true;
    state.phase = "harvesting";
    state.harvestProgressPct = 6;
    state.errorMessage = "";
    state.lastImportResult = null;
    idleRounds = 0;
    runAbortToken += 1;
    const myToken = runAbortToken;

    if (!state.listNameTouched) {
      state.listName = inferSuggestedListName();
    }

    if (state.platform === "google_maps") {
      state.statusText = `Phase 1 · Zero-scroll Maps harvest (target ${
        state.targetMax >= 500 ? "500+" : state.targetMax
      })...`;
      renderUI();
      runGoogleMapsZeroScrollBulk(myToken);
      return;
    }

    // Social & Google X-Ray auto-scroll loop
    state.statusText = "Auto-scrolling & enriching leads live...";
    renderUI();

    const step = () => {
      if (!state.isRunning || runAbortToken !== myToken) return;
      const { added, reachedEnd } = runSingleVisiblePass();

      if (added > 0) {
        idleRounds = 0;
        state.statusText = `Extracting live · +${added} new (${state.leadsMap.size} total)`;
      } else {
        idleRounds += 1;
        state.statusText = `Scanning feed... (${state.leadsMap.size} leads captured)`;
      }

      scheduleRender();

      if (reachedEnd || idleRounds >= 9) {
        if (
          state.enrichWebsites &&
          (enrichPendingQueue.length > 0 || state.activeWorkers > 0)
        ) {
          state.phase = "enriching";
          state.statusText = `Phase 2 · Enriching sites (${state.enrichCompleted}/${state.enrichTotalQueued}) · ${MAX_ENRICH_WORKERS}x turbo`;
          pumpEnrichWorkers();
          scheduleRender();
        } else {
          finalizeCompletedRun();
          renderUI();
        }
        return;
      }

      const nextDelay =
        state.platform === "instagram"
          ? 2400 + Math.floor(Math.random() * 800)
          : 1550 + Math.floor(Math.random() * 550);

      loopTimer = safeSetTimeout(step, nextDelay);
    };

    step();
  }

  function stopExtraction(customStatus) {
    state.isRunning = false;
    state.autoImportOnComplete = false;
    state.phase = "idle";
    runAbortToken += 1;
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
    enrichPendingQueue.length = 0;
    domainSubscribers.clear();
    state.statusText =
      customStatus || `Paused · ${state.leadsMap.size} leads queued for Voicel.`;
    persistQueueDebounced(true);
    renderUI();
  }

  function clearQueue() {
    runAbortToken += 1;
    state.isRunning = false;
    state.autoImportOnComplete = false;
    state.phase = "idle";
    state.harvestProgressPct = 0;
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
    enrichPendingQueue.length = 0;
    domainSubscribers.clear();
    finishedDomainResults.clear();
    state.enrichCompleted = 0;
    state.enrichTotalQueued = 0;
    state.leadsMap.clear();
    state.featureIdIndex.clear();
    state.phoneIndex.clear();
    state.lastImportResult = null;
    state.errorMessage = "";
    state.statusText = "Queue cleared · Ready for bulk extraction.";
    safeSendMessage({ type: "VOICEL_CLEAR_QUEUE" }).catch(() => {});
    renderUI();
  }

  async function pushDirectlyToVoicel() {
    const leads = Array.from(state.leadsMap.values());
    if (leads.length === 0 || state.isImporting) return;

    if (state.isRunning) {
      stopExtraction(`Importing ${leads.length} leads into Voicel...`);
    }

    state.isImporting = true;
    state.errorMessage = "";
    state.lastImportResult = null;
    renderUI();

    try {
      const finalListName =
        (state.listName || "").trim() || inferSuggestedListName();

      // Chunk in batches of 250 so 300–550+ imports finish cleanly
      const CHUNK_SIZE = 250;
      const chunks = [];
      for (let i = 0; i < leads.length; i += CHUNK_SIZE) {
        chunks.push(leads.slice(i, i + CHUNK_SIZE));
      }

      let totalInserted = 0;
      let totalEnriched = 0;
      let lastRes = null;

      for (let idx = 0; idx < chunks.length; idx++) {
        state.statusText =
          chunks.length > 1
            ? `Pushing batch ${idx + 1} of ${chunks.length} into Voicel...`
            : `Pushing ${leads.length} leads directly into Voicel...`;
        renderUI();

        const res = await safeSendMessage({
          type: "VOICEL_IMPORT_LEADS",
          workspaceId: state.selectedWorkspaceId,
          listName: finalListName,
          sourcePlatform: state.platform,
          leads: chunks[idx],
        });

        if (!res || !res.ok) {
          throw new Error(
            (res && res.error) ||
              "Could not reach Voicel. Check your Voicel URL in the toolbar popup."
          );
        }

        lastRes = res;
        totalInserted += Number(
          (res.summary && res.summary.inserted) ??
            res.insertedCount ??
            res.inserted ??
            0
        );
        totalEnriched += Number(
          (res.summary && res.summary.enriched) ??
            res.enrichedCount ??
            res.updatedCount ??
            0
        );
      }

      if (lastRes) {
        state.lastImportResult = {
          ...lastRes,
          listName: finalListName,
          summary: {
            ...(lastRes.summary || {}),
            inserted: totalInserted,
            enriched: totalEnriched,
          },
        };
        state.statusText = `Done! ${totalInserted} imported${
          totalEnriched > 0 ? ` + ${totalEnriched} enriched` : ""
        } in "${finalListName}".`;

        if (state.isChloeWorkerTab) {
          state.isChloeWorkerTab = false;
          const importedTotal = totalInserted + totalEnriched || leads.length;
          state.statusText = `Imported ${importedTotal} leads · advancing Chloe mission...`;
          renderUI();
          safeSetTimeout(() => {
            safeSendMessage({
              type: "VOICEL_CHLOE_STEP_FINISHED",
              importedCount: importedTotal,
              listName: finalListName,
            }).catch(() => {});
          }, 600);
        }
      }
    } catch (err) {
      state.errorMessage =
        err instanceof Error ? err.message : "Extension communication error.";
      state.statusText = "Import failed — your extracted leads are still safe.";
    } finally {
      state.isImporting = false;
      renderUI();
    }
  }

  function downloadBackupCsv() {
    const leads = Array.from(state.leadsMap.values());
    if (leads.length === 0) return;

    const headers = [
      "title",
      "phone",
      "email",
      "website",
      "address",
      "street",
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

    const rows = leads.map((l) =>
      [
        l.company || l.title,
        l.phone,
        l.email,
        l.website,
        l.address || l.street,
        l.street,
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
    a.download = `${(state.listName || "voicel-leads")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ============================================================================
  // 9. SHADOW-DOM FLOATING UI (OBSIDIAN DARK + CALLCLOUD EDITORIAL LIGHT)
  // ============================================================================
  const hostEl = document.createElement("div");
  hostEl.id = "voicel-extractor-shadow-host";
  hostEl.style.cssText =
    "position:fixed;top:80px;right:20px;z-index:2147483646;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;";
  document.documentElement.appendChild(hostEl);

  const shadow = hostEl.attachShadow({ mode: "open" });

  // Isolate typing inside Shadow DOM from Google Maps / IG / FB keyboard shortcuts
  ["keydown", "keyup", "keypress"].forEach((evtName) => {
    shadow.addEventListener(evtName, (e) => {
      e.stopPropagation();
    });
  });

  const STYLES = `
    :host {
      all: initial;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    * {
      box-sizing: border-box;
    }
    .vc-shell[data-theme="dark"] {
      --bg-card: rgba(11, 13, 16, 0.96);
      --bg-elev: #13171E;
      --bg-input: #0F1319;
      --border-main: rgba(255, 255, 255, 0.10);
      --border-accent: rgba(45, 212, 191, 0.38);
      --text-primary: #F8FAFC;
      --text-secondary: #94A3B8;
      --text-muted: #64748B;
      --accent: #2DD4BF;
      --accent-strong: #14B8A6;
      --accent-fg: #042F2E;
      --accent-soft: rgba(45, 212, 191, 0.12);
      --danger-soft: rgba(244, 63, 94, 0.14);
      --danger-text: #FDA4AF;
      --shadow: 0 24px 55px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(45, 212, 191, 0.12);
    }
    .vc-shell[data-theme="light"] {
      --bg-card: rgba(255, 255, 255, 0.97);
      --bg-elev: #F1F5F9;
      --bg-input: #F8FAFC;
      --border-main: rgba(15, 23, 42, 0.11);
      --border-accent: rgba(13, 148, 136, 0.38);
      --text-primary: #0F172A;
      --text-secondary: #475569;
      --text-muted: #64748B;
      --accent: #0D9488;
      --accent-strong: #0F766E;
      --accent-fg: #FFFFFF;
      --accent-soft: rgba(13, 148, 136, 0.10);
      --danger-soft: rgba(225, 29, 72, 0.10);
      --danger-text: #BE123C;
      --shadow: 0 22px 48px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(15, 23, 42, 0.06);
    }

    .vc-card {
      width: 364px;
      background: var(--bg-card);
      color: var(--text-primary);
      border: 1px solid var(--border-main);
      border-radius: 18px;
      box-shadow: var(--shadow);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      overflow: hidden;
      transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
    }

    .vc-pill-min {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: var(--bg-card);
      color: var(--text-primary);
      border: 1px solid var(--border-accent);
      border-radius: 999px;
      padding: 9px 15px;
      box-shadow: var(--shadow);
      cursor: pointer;
      user-select: none;
      font-size: 12.5px;
      font-weight: 700;
    }

    .vc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border-main);
      cursor: grab;
      user-select: none;
    }
    .vc-header:active {
      cursor: grabbing;
    }
    .vc-brand {
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .vc-logo {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: var(--accent-soft);
      border: 1px solid var(--border-accent);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--accent);
      font-weight: 900;
      font-size: 13px;
      letter-spacing: -0.03em;
    }
    .vc-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .vc-title {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: -0.02em;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .vc-platform-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid var(--border-accent);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .vc-sub {
      font-size: 10.5px;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .vc-dot {
      width: 6.5px;
      height: 6.5px;
      border-radius: 999px;
      background: var(--accent);
      display: inline-block;
    }
    .vc-dot.pulse {
      box-shadow: 0 0 0 3px var(--accent-soft);
      animation: vcPulse 1.4s infinite;
    }
    @keyframes vcPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }

    .vc-head-actions {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .vc-icon-btn {
      width: 27px;
      height: 27px;
      border-radius: 8px;
      border: 1px solid var(--border-main);
      background: var(--bg-elev);
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 12px;
      font-weight: 700;
      transition: all 0.14s ease;
    }
    .vc-icon-btn:hover {
      color: var(--text-primary);
      border-color: var(--border-accent);
    }

    .vc-progress-track {
      width: 100%;
      height: 3px;
      background: var(--bg-elev);
      overflow: hidden;
    }
    .vc-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--accent), var(--accent-strong));
      transition: width 0.25s ease;
    }

    .vc-body {
      padding: 12px 14px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .vc-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 7px;
    }
    .vc-stat {
      background: var(--bg-elev);
      border: 1px solid var(--border-main);
      border-radius: 11px;
      padding: 8px 6px;
      text-align: center;
    }
    .vc-stat-val {
      font-size: 16px;
      font-weight: 800;
      color: var(--text-primary);
      line-height: 1.1;
      letter-spacing: -0.02em;
    }
    .vc-stat-val.accent {
      color: var(--accent);
    }
    .vc-stat-lbl {
      font-size: 9.5px;
      font-weight: 600;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-top: 3px;
    }

    .vc-social-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      background: var(--bg-elev);
      border: 1px solid var(--border-main);
      border-radius: 9px;
      padding: 5px 8px;
      font-size: 9.5px;
      font-weight: 700;
      color: var(--text-muted);
    }
    .vc-soc-chip {
      padding: 1.5px 4px;
      border-radius: 5px;
    }
    .vc-soc-chip.lit {
      background: var(--accent-soft);
      color: var(--accent);
    }

    .vc-target-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--bg-elev);
      border: 1px solid var(--border-main);
      border-radius: 10px;
      padding: 5px 8px;
      gap: 8px;
    }
    .vc-target-lbl {
      font-size: 10px;
      font-weight: 700;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .vc-target-pills {
      display: flex;
      gap: 4px;
    }
    .vc-target-pill {
      border: 1px solid var(--border-main);
      background: var(--bg-input);
      color: var(--text-secondary);
      border-radius: 7px;
      padding: 3.5px 9px;
      font-size: 10.5px;
      font-weight: 800;
      cursor: pointer;
      transition: all 0.12s ease;
    }
    .vc-target-pill.active {
      background: var(--accent-soft);
      color: var(--accent);
      border-color: var(--border-accent);
    }

    .vc-controls-row {
      display: flex;
      gap: 6px;
    }
    .vc-btn {
      border: none;
      border-radius: 11px;
      padding: 9px 11px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: transform 0.1s ease, opacity 0.15s ease;
    }
    .vc-btn:active {
      transform: scale(0.985);
    }
    .vc-btn:disabled {
      opacity: 0.48;
      cursor: not-allowed;
    }
    .vc-btn-extract {
      flex: 1;
      background: var(--bg-elev);
      color: var(--text-primary);
      border: 1px solid var(--border-accent);
    }
    .vc-btn-extract.running {
      background: var(--danger-soft);
      color: var(--danger-text);
      border-color: rgba(244, 63, 94, 0.35);
    }
    .vc-btn-secondary {
      background: var(--bg-elev);
      color: var(--text-secondary);
      border: 1px solid var(--border-main);
      padding: 9px 9px;
    }
    .vc-btn-secondary:hover {
      color: var(--text-primary);
    }

    .vc-btn-primary {
      width: 100%;
      padding: 11px 14px;
      font-size: 12.5px;
      font-weight: 800;
      background: linear-gradient(135deg, var(--accent), var(--accent-strong));
      color: var(--accent-fg);
      box-shadow: 0 8px 20px var(--accent-soft);
    }

    .vc-field-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .vc-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .vc-label {
      font-size: 10px;
      font-weight: 700;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .vc-input, .vc-select {
      width: 100%;
      background: var(--bg-input);
      color: var(--text-primary);
      border: 1px solid var(--border-main);
      border-radius: 9px;
      padding: 7px 9px;
      font-size: 11.5px;
      font-family: inherit;
      outline: none;
    }
    .vc-input:focus, .vc-select:focus {
      border-color: var(--accent);
    }

    .vc-toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--bg-elev);
      border: 1px solid var(--border-main);
      border-radius: 10px;
      padding: 7px 10px;
      font-size: 11px;
      color: var(--text-secondary);
      cursor: pointer;
    }
    .vc-toggle-row strong {
      color: var(--text-primary);
      font-weight: 600;
    }
    .vc-check {
      accent-color: #14B8A6;
      width: 14px;
      height: 14px;
      cursor: pointer;
    }

    .vc-xray-box {
      background: var(--bg-elev);
      border: 1px dashed var(--border-accent);
      border-radius: 11px;
      padding: 8px 9px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .vc-xray-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--accent);
    }
    .vc-xray-row {
      display: flex;
      gap: 5px;
    }

    .vc-preview-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      max-height: 116px;
      overflow-y: auto;
    }
    .vc-preview-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 9px;
      background: var(--bg-elev);
      border: 1px solid var(--border-main);
      font-size: 11px;
    }
    .vc-preview-name {
      font-weight: 600;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 170px;
    }
    .vc-tags {
      display: flex;
      gap: 3px;
      flex-shrink: 0;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .vc-tag {
      font-size: 8.5px;
      font-weight: 800;
      padding: 1.5px 4px;
      border-radius: 5px;
      background: var(--accent-soft);
      color: var(--accent);
    }

    .vc-status {
      font-size: 10.5px;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      line-height: 1.3;
    }
    .vc-error {
      background: var(--danger-soft);
      color: var(--danger-text);
      border-radius: 9px;
      padding: 7px 9px;
      font-size: 11px;
      line-height: 1.35;
    }
    .vc-success-box {
      background: var(--accent-soft);
      border: 1px solid var(--border-accent);
      border-radius: 11px;
      padding: 9px 10px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .vc-success-title {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--accent);
    }
    .vc-deep-links {
      display: flex;
      gap: 5px;
      flex-wrap: wrap;
    }
    .vc-deep-link {
      text-decoration: none;
      font-size: 10.5px;
      font-weight: 700;
      padding: 5px 8px;
      border-radius: 7px;
      background: var(--bg-card);
      color: var(--text-primary);
      border: 1px solid var(--border-accent);
    }
    .vc-deep-link:hover {
      border-color: var(--accent);
    }
  `;

  const styleEl = document.createElement("style");
  styleEl.textContent = STYLES;
  shadow.appendChild(styleEl);

  const rootWrap = document.createElement("div");
  rootWrap.className = "vc-shell";
  rootWrap.setAttribute("data-theme", state.theme);
  shadow.appendChild(rootWrap);

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function platformDisplayLabel() {
    switch (state.platform) {
      case "google_maps":
        return "Maps 2-Phase";
      case "instagram":
        return "Instagram";
      case "tiktok":
        return "TikTok";
      case "facebook":
        return "Facebook";
      case "google_xray":
        return "Turbo X-Ray";
      default:
        return "Extractor";
    }
  }

  function computeMetrics() {
    const all = Array.from(state.leadsMap.values());
    let phones = 0;
    let emails = 0;
    let socials = 0;
    const channelTotals = {
      ig: 0,
      fb: 0,
      tt: 0,
      li: 0,
      x: 0,
      yt: 0,
      wa: 0,
    };

    for (const l of all) {
      if (l.phone) phones++;
      if (l.email) emails++;
      const s = l.socials || {};
      if (Object.values(s).some(Boolean)) socials++;
      if (s.instagram) channelTotals.ig++;
      if (s.facebook) channelTotals.fb++;
      if (s.tiktok) channelTotals.tt++;
      if (s.linkedin) channelTotals.li++;
      if (s.x) channelTotals.x++;
      if (s.youtube) channelTotals.yt++;
      if (s.whatsapp) channelTotals.wa++;
    }

    return {
      total: all.length,
      phones,
      emails,
      socials,
      channelTotals,
      recent: all.slice(-4).reverse(),
    };
  }

  function renderUI() {
    // Preserve input cursor if user is actively typing while background workers update counters
    const activeEl = shadow.activeElement;
    const activeId = activeEl && activeEl.id ? activeEl.id : "";
    const selStart =
      activeEl && typeof activeEl.selectionStart === "number"
        ? activeEl.selectionStart
        : null;
    const selEnd =
      activeEl && typeof activeEl.selectionEnd === "number"
        ? activeEl.selectionEnd
        : null;

    rootWrap.setAttribute("data-theme", state.theme);
    const metrics = computeMetrics();
    const isBusy = state.isRunning || state.activeWorkers > 0;

    if (state.minimized) {
      rootWrap.innerHTML = `
        <div class="vc-pill-min" id="vc-expand-pill" title="Expand Voicel Lead Extractor">
          <span class="vc-dot ${isBusy ? "pulse" : ""}"></span>
          <span>Voicel · ${metrics.total} Leads</span>
          <span style="color:var(--accent);">▲</span>
        </div>
      `;
      const pill = rootWrap.querySelector("#vc-expand-pill");
      if (pill) {
        pill.addEventListener("click", () => {
          state.minimized = false;
          renderUI();
        });
      }
      return;
    }

    const isMaps = state.platform === "google_maps";
    const showSocialXrayLauncher =
      state.platform === "instagram" ||
      state.platform === "tiktok" ||
      state.platform === "facebook" ||
      state.platform === "google_xray";

    const workspaceOptionsHtml = state.workspaces
      .map(
        (w) =>
          `<option value="${escapeHtml(w.id)}" ${
            w.id === state.selectedWorkspaceId ? "selected" : ""
          }>${w.kind === "house" ? "🏠 " : "🧬 "}${escapeHtml(w.name)}</option>`
      )
      .join("");

    const ct = metrics.channelTotals;
    const socialStripHtml =
      metrics.total > 0
        ? `<div class="vc-social-strip">
            <span class="vc-soc-chip ${ct.ig ? "lit" : ""}">IG ${ct.ig}</span>
            <span class="vc-soc-chip ${ct.fb ? "lit" : ""}">FB ${ct.fb}</span>
            <span class="vc-soc-chip ${ct.tt ? "lit" : ""}">TT ${ct.tt}</span>
            <span class="vc-soc-chip ${ct.li ? "lit" : ""}">LI ${ct.li}</span>
            <span class="vc-soc-chip ${ct.x ? "lit" : ""}">X ${ct.x}</span>
            <span class="vc-soc-chip ${ct.yt ? "lit" : ""}">YT ${ct.yt}</span>
            <span class="vc-soc-chip ${ct.wa ? "lit" : ""}">WA ${ct.wa}</span>
          </div>`
        : "";

    const previewHtml =
      metrics.recent.length > 0
        ? `<div class="vc-preview-list">
            ${metrics.recent
              .map((item) => {
                const tags = [];
                if (item.phone) tags.push("TEL");
                if (item.email) tags.push("EMAIL");
                if (item.socials?.instagram) tags.push("IG");
                if (item.socials?.facebook) tags.push("FB");
                if (item.socials?.tiktok) tags.push("TT");
                if (item.socials?.linkedin) tags.push("LI");
                if (item.socials?.x) tags.push("X");
                if (item.socials?.youtube) tags.push("YT");
                if (item.socials?.whatsapp) tags.push("WA");
                if (!tags.length && item.website) tags.push("WEB");
                return `
                  <div class="vc-preview-item">
                    <span class="vc-preview-name">${escapeHtml(
                      item.company || item.name
                    )}</span>
                    <span class="vc-tags">
                      ${tags
                        .slice(0, 5)
                        .map((t) => `<span class="vc-tag">${t}</span>`)
                        .join("")}
                    </span>
                  </div>
                `;
              })
              .join("")}
          </div>`
        : "";

    const links = state.lastImportResult && state.lastImportResult.deepLinks;
    const successHtml = state.lastImportResult
      ? `<div class="vc-success-box">
          <div class="vc-success-title">✓ Pushed directly to "${escapeHtml(
            state.lastImportResult.listName
          )}" (0 CSV mapping)</div>
          ${
            links
              ? `<div class="vc-deep-links">
                  <a class="vc-deep-link" href="${escapeHtml(
                    links.prospectsUrl
                  )}" target="_blank" rel="noopener">Open Prospects ↗</a>
                  <a class="vc-deep-link" href="${escapeHtml(
                    links.blitzUrl
                  )}" target="_blank" rel="noopener">6-Channel Blitz ⚡</a>
                  <a class="vc-deep-link" href="${escapeHtml(
                    links.dialerUrl
                  )}" target="_blank" rel="noopener">Power Dialer 📞</a>
                </div>`
              : ""
          }
        </div>`
      : "";

    const progressWidth =
      state.phase === "enriching" && state.enrichTotalQueued > 0
        ? Math.min(
            99,
            70 +
              Math.round(
                (state.enrichCompleted / state.enrichTotalQueued) * 29
              )
          )
        : state.harvestProgressPct;

    rootWrap.innerHTML = `
      <div class="vc-card">
        <div class="vc-header" id="vc-drag-handle">
          <div class="vc-brand">
            <div class="vc-logo">V</div>
            <div class="vc-title-wrap">
              <div class="vc-title">
                <span>Voicel</span>
                <span class="vc-platform-badge">${escapeHtml(
                  platformDisplayLabel()
                )}</span>
              </div>
              <div class="vc-sub">
                <span class="vc-dot ${isBusy ? "pulse" : ""}"></span>
                <span>${
                  state.voicelConnected
                    ? state.voicelMode === "cloud"
                      ? "Cloud Synced"
                      : "Local Voicel Bridge"
                    : "Direct Zero-CSV Engine"
                }</span>
              </div>
            </div>
          </div>
          <div class="vc-head-actions">
            <button class="vc-icon-btn" id="vc-theme-btn" title="Switch Obsidian Dark / Editorial Light Mode">
              ${state.theme === "dark" ? "☀" : "☾"}
            </button>
            <button class="vc-icon-btn" id="vc-min-btn" title="Minimize to floating pill">—</button>
          </div>
        </div>

        ${
          progressWidth > 0
            ? `<div class="vc-progress-track">
                <div class="vc-progress-fill" style="width:${progressWidth}%;"></div>
              </div>`
            : ""
        }

        <div class="vc-body">
          <div class="vc-stats">
            <div class="vc-stat">
              <div class="vc-stat-val accent">${metrics.total}</div>
              <div class="vc-stat-lbl">Leads</div>
            </div>
            <div class="vc-stat">
              <div class="vc-stat-val">${metrics.phones}</div>
              <div class="vc-stat-lbl">Phones</div>
            </div>
            <div class="vc-stat">
              <div class="vc-stat-val">${metrics.emails}</div>
              <div class="vc-stat-lbl">Emails</div>
            </div>
            <div class="vc-stat">
              <div class="vc-stat-val">${metrics.socials}</div>
              <div class="vc-stat-lbl">Socials</div>
            </div>
          </div>

          ${socialStripHtml}

          ${
            isMaps
              ? `<div class="vc-target-bar">
                  <span class="vc-target-lbl">Max Leads Target</span>
                  <div class="vc-target-pills">
                    <button class="vc-target-pill ${
                      state.targetMax === 150 ? "active" : ""
                    }" data-target="150">150</button>
                    <button class="vc-target-pill ${
                      state.targetMax === 300 ? "active" : ""
                    }" data-target="300">300</button>
                    <button class="vc-target-pill ${
                      state.targetMax >= 500 ? "active" : ""
                    }" data-target="550">500+</button>
                  </div>
                </div>`
              : ""
          }

          <div class="vc-controls-row">
            <button class="vc-btn vc-btn-extract ${
              state.isRunning ? "running" : ""
            }" id="vc-run-btn">
              ${
                state.isRunning
                  ? "⏸ Pause Extract"
                  : isMaps
                  ? "▶ Start Bulk Extract"
                  : "▶ Start Auto-Extracting"
              }
            </button>
            <button class="vc-btn vc-btn-secondary" id="vc-snap-btn" title="Clip visible results right now">+1 Pass</button>
            <button class="vc-btn vc-btn-secondary" id="vc-csv-btn" title="Optional backup CSV download" ${
              metrics.total === 0 ? "disabled" : ""
            }>CSV</button>
            <button class="vc-btn vc-btn-secondary" id="vc-clear-btn" title="Clear queued leads" ${
              metrics.total === 0 && !state.isRunning ? "disabled" : ""
            }>✕</button>
          </div>

          ${
            showSocialXrayLauncher
              ? `<div class="vc-xray-box">
                  <div class="vc-xray-head">
                    <span>⚡ Keyword / Turbo X-Ray Bulk Search</span>
                    <span style="font-weight:500;color:var(--text-secondary);">0% Ban Risk</span>
                  </div>
                  <div class="vc-xray-row">
                    <input class="vc-input" id="vc-kw-input" placeholder="e.g. med spa Las Vegas" value="${escapeHtml(
                      state.keywordInput
                    )}" />
                    <button class="vc-btn vc-btn-extract" id="vc-xray-go" style="flex:0 0 auto;padding:7px 10px;">X-Ray ↗</button>
                  </div>
                </div>`
              : ""
          }

          <div class="vc-field-grid">
            <div class="vc-field">
              <label class="vc-label">Target Living Cell</label>
              <select class="vc-select" id="vc-ws-select">
                ${workspaceOptionsHtml}
              </select>
            </div>
            <div class="vc-field">
              <label class="vc-label">Voicel List Name</label>
              <input class="vc-input" id="vc-list-input" placeholder="Roofers · Houston" value="${escapeHtml(
                state.listName
              )}" />
            </div>
          </div>

          <label class="vc-toggle-row">
            <span><strong>24x Turbo Website Enricher</strong> (Emails + 7 Socials)</span>
            <input type="checkbox" class="vc-check" id="vc-enrich-toggle" ${
              state.enrichWebsites ? "checked" : ""
            } />
          </label>

          ${previewHtml}

          ${
            state.errorMessage
              ? `<div class="vc-error">${escapeHtml(state.errorMessage)}</div>`
              : ""
          }

          ${successHtml}

          <button class="vc-btn vc-btn-primary" id="vc-import-btn" ${
            metrics.total === 0 || state.isImporting ? "disabled" : ""
          }>
            ${
              state.isImporting
                ? "Pushing Directly to Voicel..."
                : `Import ${metrics.total} Leads Directly to Voicel →`
            }
          </button>

          <div class="vc-status">
            <span>${escapeHtml(state.statusText)}</span>
            ${
              state.activeWorkers > 0
                ? `<span style="color:var(--accent);font-weight:700;flex-shrink:0;">${state.activeWorkers}x crawling</span>`
                : ""
            }
          </div>
        </div>
      </div>
    `;

    bindUiEvents();

    if (activeId) {
      const restored = rootWrap.querySelector(`#${activeId}`);
      if (restored && typeof restored.focus === "function") {
        restored.focus();
        if (
          selStart !== null &&
          selEnd !== null &&
          typeof restored.setSelectionRange === "function"
        ) {
          try {
            restored.setSelectionRange(selStart, selEnd);
          } catch {
            // Non-text element
          }
        }
      }
    }
  }

  // Draggable Floating Header
  let isDragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  window.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    const nextLeft = Math.max(
      8,
      Math.min(window.innerWidth - 372, e.clientX - dragOffsetX)
    );
    const nextTop = Math.max(
      8,
      Math.min(window.innerHeight - 80, e.clientY - dragOffsetY)
    );
    hostEl.style.left = `${nextLeft}px`;
    hostEl.style.top = `${nextTop}px`;
    hostEl.style.right = "auto";
  });

  window.addEventListener("mouseup", () => {
    isDragging = false;
  });

  function bindUiEvents() {
    const dragHandle = rootWrap.querySelector("#vc-drag-handle");
    if (dragHandle) {
      dragHandle.addEventListener("mousedown", (e) => {
        if (e.target.closest("button")) return;
        const rect = hostEl.getBoundingClientRect();
        isDragging = true;
        dragOffsetX = e.clientX - rect.left;
        dragOffsetY = e.clientY - rect.top;
      });
    }

    const themeBtn = rootWrap.querySelector("#vc-theme-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        state.theme = state.theme === "dark" ? "light" : "dark";
        safeSendMessage({
          type: "VOICEL_SAVE_SETTINGS",
          voicelTheme: state.theme,
        }).catch(() => {});
        renderUI();
      });
    }

    const minBtn = rootWrap.querySelector("#vc-min-btn");
    if (minBtn) {
      minBtn.addEventListener("click", () => {
        state.minimized = true;
        renderUI();
      });
    }

    rootWrap.querySelectorAll(".vc-target-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        const val = Number(pill.getAttribute("data-target")) || 300;
        state.targetMax = val;
        renderUI();
      });
    }

    );

    const runBtn = rootWrap.querySelector("#vc-run-btn");
    if (runBtn) {
      runBtn.addEventListener("click", () => {
        if (state.isRunning) stopExtraction();
        else startExtraction();
      });
    }

    const snapBtn = rootWrap.querySelector("#vc-snap-btn");
    if (snapBtn) {
      snapBtn.addEventListener("click", () => {
        const { added } = runSingleVisiblePass();
        state.statusText =
          added > 0
            ? `Clipped +${added} lead(s) (${state.leadsMap.size} queued)`
            : `Scanned visible screen (${state.leadsMap.size} queued)`;
        renderUI();
      });
    }

    const csvBtn = rootWrap.querySelector("#vc-csv-btn");
    if (csvBtn) csvBtn.addEventListener("click", downloadBackupCsv);

    const clearBtn = rootWrap.querySelector("#vc-clear-btn");
    if (clearBtn) clearBtn.addEventListener("click", clearQueue);

    const wsSelect = rootWrap.querySelector("#vc-ws-select");
    if (wsSelect) {
      wsSelect.addEventListener("change", (e) => {
        state.selectedWorkspaceId = e.target.value;
        safeSendMessage({
          type: "VOICEL_SAVE_SETTINGS",
          selectedWorkspaceId: state.selectedWorkspaceId,
        }).catch(() => {});
      });
    }

    const listInput = rootWrap.querySelector("#vc-list-input");
    if (listInput) {
      listInput.addEventListener("input", (e) => {
        state.listName = e.target.value;
        state.listNameTouched = true;
      });
    }

    const enrichToggle = rootWrap.querySelector("#vc-enrich-toggle");
    if (enrichToggle) {
      enrichToggle.addEventListener("change", (e) => {
        state.enrichWebsites = Boolean(e.target.checked);
        safeSendMessage({
          type: "VOICEL_SAVE_SETTINGS",
          enrichWebsites: state.enrichWebsites,
        }).catch(() => {});
        if (state.enrichWebsites) {
          for (const [k, item] of state.leadsMap.entries()) {
            if (item.website && !item.enriched) {
              enqueueWebsiteForEnrichment(k, item.website);
            }
          }
        }
      });
    }

    const kwInput = rootWrap.querySelector("#vc-kw-input");
    if (kwInput) {
      kwInput.addEventListener("input", (e) => {
        state.keywordInput = e.target.value;
      });
    }

    const xrayBtn = rootWrap.querySelector("#vc-xray-go");
    if (xrayBtn) {
      xrayBtn.addEventListener("click", () => {
        const kw =
          (state.keywordInput || "").trim() ||
          inferSuggestedListName().split("·")[0].trim() ||
          "med spa Miami";
        const xrayPlatform =
          state.platform === "tiktok"
            ? "xray_tiktok"
            : state.platform === "facebook"
            ? "xray_facebook"
            : "xray_instagram";

        safeSendMessage({
          type: "VOICEL_OPEN_SEARCH",
          platform: xrayPlatform,
          keyword: kw,
        }).catch(() => {});
      });
    }

    const importBtn = rootWrap.querySelector("#vc-import-btn");
    if (importBtn) {
      importBtn.addEventListener("click", pushDirectlyToVoicel);
    }
  }

  // ============================================================================
  // 10. INITIAL HYDRATION, CHLOE TAB DETECTION, AUTO-TRIGGER & SPA URL WATCHER
  // ============================================================================
  async function bootstrap() {
    try {
      const saved = await safeSendMessage({
        type: "VOICEL_GET_STATE",
      });
      if (saved && saved.ok) {
        state.theme = saved.voicelTheme || "dark";
        state.enrichWebsites = saved.enrichWebsites !== false;
        state.voicelConnected = Boolean(saved.voicelConnected);
        state.voicelMode = saved.voicelMode || "local_bridge";
        state.voicelBaseUrl = saved.voicelBaseUrl || "https://voicel.xyz";
        if (
          Array.isArray(saved.voicelWorkspaces) &&
          saved.voicelWorkspaces.length > 0
        ) {
          state.workspaces = saved.voicelWorkspaces;
        }
        state.selectedWorkspaceId = saved.selectedWorkspaceId || "house";

        if (Array.isArray(saved.voicelLeadQueue)) {
          for (const item of saved.voicelLeadQueue) {
            const k = item.key || makeLeadKey(item);
            state.leadsMap.set(k, { ...item, key: k });
            if (item.featureId) state.featureIdIndex.set(item.featureId, k);
            const d = String(item.phone || "").replace(/\D/g, "");
            if (d.length >= 10) state.phoneIndex.set(d.slice(-10), k);
          }
        }
      }
    } catch {
      // Use defaults if background worker is waking up
    }

    // Use INITIAL_BOOT_HREF captured at millisecond 0 so Google Maps URL rewrites never erase auto-run flags
    const bootUrl = new URL(INITIAL_BOOT_HREF);
    let isChloeAutoRun =
      bootUrl.searchParams.get("voicel_auto") === "1" ||
      INITIAL_BOOT_HREF.includes("voicel_chloe=1") ||
      INITIAL_BOOT_HREF.includes("voicel_auto=1") ||
      window.location.hash.includes("voicel_chloe=1");
    let rawAutoTarget = Number(bootUrl.searchParams.get("voicel_target"));
    let autoTarget =
      rawAutoTarget >= 450
        ? 550
        : rawAutoTarget >= 220
        ? 300
        : rawAutoTarget > 0
        ? 150
        : 0;
    let autoWs = bootUrl.searchParams.get("voicel_ws");
    let autoList = bootUrl.searchParams.get("voicel_list");
    let chloeStepLabel = "";

    // Check background mission controller by Chrome Tab ID
    try {
      const chloeCheck = await safeSendMessage({
        type: "VOICEL_GET_CHLOE_TAB_MISSION",
      });
      if (
        chloeCheck &&
        chloeCheck.ok &&
        chloeCheck.isChloeWorker &&
        chloeCheck.mission
      ) {
        const m = chloeCheck.mission;
        isChloeAutoRun = true;
        state.isChloeWorkerTab = true;
        autoTarget = m.targetMax || 300;
        autoWs = m.workspaceId || "house";
        autoList = m.currentListName || "";
        chloeStepLabel = `(${(m.currentIndex || 0) + 1}/${
          (m.queries && m.queries.length) || 1
        })`;
      }
    } catch {
      // Fallback to URL check
    }

    if (autoTarget && [150, 300, 550].includes(autoTarget)) {
      state.targetMax = autoTarget;
    }
    if (autoWs) {
      state.selectedWorkspaceId = autoWs;
    }
    if (autoList) {
      state.listName = autoList;
      state.listNameTouched = true;
    } else {
      state.listName = inferSuggestedListName();
    }

    renderUI();

    safeSendMessage({ type: "VOICEL_SYNC_SESSION" })
      .then((session) => {
        if (session && session.ok) {
          state.voicelConnected = Boolean(session.voicelConnected);
          state.voicelMode = session.voicelMode || "local_bridge";
          if (
            Array.isArray(session.voicelWorkspaces) &&
            session.voicelWorkspaces.length > 0
          ) {
            state.workspaces = session.voicelWorkspaces;
          }
          if (!autoWs) {
            state.selectedWorkspaceId =
              session.selectedWorkspaceId || state.selectedWorkspaceId;
          }
          scheduleRender();
        }
      })
      .catch(() => {});

    // Hands-free AI Chloe Auto-Start & Auto-Import once Google Maps hydrates
    if (isChloeAutoRun && state.platform === "google_maps") {
      state.autoImportOnComplete = true;
      state.leadsMap.clear();
      state.featureIdIndex.clear();
      state.phoneIndex.clear();
      state.statusText =
        `AI Chloe Mission ${chloeStepLabel} active · auto-starting harvest...`.trim();
      renderUI();

      const tryAutoStart = (attempt = 1) => {
        if (state.isRunning) return;
        const ctx = getGoogleMapsSearchContext();
        if (ctx.query || attempt >= 4) {
          startExtraction();
        } else {
          safeSetTimeout(() => tryAutoStart(attempt + 1), 800);
        }
      };
      safeSetTimeout(() => tryAutoStart(1), 1500);
    }
  }

  storageChangedListener = (changes, area) => {
    if (area !== "local") return;
    let needsRender = false;

    if (changes.voicelTheme && changes.voicelTheme.newValue) {
      state.theme = changes.voicelTheme.newValue;
      needsRender = true;
    }
    if (changes.selectedWorkspaceId && changes.selectedWorkspaceId.newValue) {
      state.selectedWorkspaceId = changes.selectedWorkspaceId.newValue;
      needsRender = true;
    }
    if (
      changes.voicelWorkspaces &&
      Array.isArray(changes.voicelWorkspaces.newValue)
    ) {
      state.workspaces = changes.voicelWorkspaces.newValue;
      needsRender = true;
    }
    if (
      changes.voicelLeadQueue &&
      Array.isArray(changes.voicelLeadQueue.newValue) &&
      changes.voicelLeadQueue.newValue.length === 0 &&
      !state.isRunning
    ) {
      state.leadsMap.clear();
      state.featureIdIndex.clear();
      state.phoneIndex.clear();
      needsRender = true;
    }

    if (needsRender) scheduleRender();
  };
  safeStorageOnChanged(storageChangedListener);

  let lastHref = window.location.href;
  const hrefWatcherTimer = safeSetInterval(() => {
    if (window.location.href !== lastHref) {
      lastHref = window.location.href;
      state.platform = detectCurrentPlatform();
      if (!state.listNameTouched) {
        state.listName = inferSuggestedListName();
        scheduleRender();
      }
    }
  }, 1500);

  window.__VOICEL_EXTRACTOR_CLEANUP__ = () => {
    try {
      runAbortToken += 1;
      if (typeof loopTimer === "number") clearTimeout(loopTimer);
      if (typeof scheduledRender === "number") clearTimeout(scheduledRender);
      if (typeof persistTimer === "number") clearTimeout(persistTimer);
      if (typeof hrefWatcherTimer === "number") clearInterval(hrefWatcherTimer);
      ACTIVE_INTERVALS.forEach((id) => clearInterval(id));
      ACTIVE_TIMEOUTS.forEach((id) => clearTimeout(id));
      ACTIVE_INTERVALS.clear();
      ACTIVE_TIMEOUTS.clear();
      enrichPendingQueue.length = 0;
      domainSubscribers.clear();
      finishedDomainResults.clear();
      if (voicelBridgeMessageListener) {
        try {
          chrome.runtime.onMessage.removeListener(voicelBridgeMessageListener);
        } catch (_) {}
      }
      if (storageChangedListener) {
        try {
          chrome.storage.onChanged.removeListener(storageChangedListener);
        } catch (_) {}
      }
      document.getElementById("voicel-extractor-shadow-host")?.remove();
      document.getElementById("voicel-ext-context-invalid-banner")?.remove();
      delete window.__VOICEL_EXTRACTOR_CLEANUP__;
    } catch (_) {}
  };

  bootstrap();
})();