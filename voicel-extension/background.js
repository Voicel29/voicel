// Voicel Lead Extractor — Manifest V3 Background Service Worker
// Zero-Scroll Google Maps /search?tbm=map Engine + High-Yield 8x Parallel Website Contact Enricher ($0 Server Cost)
// + AI Chloe Autonomous Multi-Query Mission Controller (Immune to Google Maps URL rewrites)

const DEFAULT_SETTINGS = {
  voicelBaseUrl: "https://voicel.xyz",
  voicelToken: "",
  voicelUser: null,
  viewerRole: "owner",
  memberPermissions: {
    allowOutbound: false,
    allowWalletTopup: false,
  },
  voicelMode: "local_bridge",
  voicelConnected: false,
  voicelWorkspaces: [
    {
      id: "house",
      name: "Voicel House View",
      kind: "house",
      industry: "House Operations",
      accentHex: "#2DD4BF",
    },
  ],
  selectedWorkspaceId: "house",
  voicelTheme: "dark",
  enrichWebsites: true,
  targetLeadCap: 300,
  voicelLeadQueue: [],
  voicelLastListName: "",
  voicelLastPlatform: "google_maps",
  chloeMission: null,
};

const websiteEnrichCache = new Map();
const websiteEnrichInFlight = new Map();

const SKIP_ENRICH_HOSTS = [
  "google.com",
  "maps.google.",
  "goo.gl",
  "gstatic.com",
  "googleusercontent.com",
  "instagram.com",
  "facebook.com",
  "fb.com",
  "tiktok.com",
  "youtube.com",
  "youtu.be",
  "linkedin.com",
  "twitter.com",
  "x.com",
  "wa.me",
  "whatsapp.com",
  "yelp.com",
  "tripadvisor.com",
  "yellowpages.com",
  "superpages.com",
  "bbb.org",
  "angi.com",
  "angieslist.com",
  "thumbtack.com",
  "homeadvisor.com",
  "houzz.com",
  "porch.com",
  "bark.com",
  "nextdoor.com",
  "mapquest.com",
  "manta.com",
  "chamberofcommerce.com",
  "birdeye.com",
  "vagaro.com",
  "booksy.com",
  "mindbodyonline.com",
  "fresha.com",
  "styleseat.com",
  "calendly.com",
  "acuityscheduling.com",
];

const LINK_HUB_HOSTS = [
  "linktr.ee",
  "beacons.ai",
  "stan.store",
  "bio.site",
  "lnk.bio",
  "campsite.bio",
  "carrd.co",
  "taplink.cc",
  "msha.ke",
  "solo.to",
];

const JUNK_EMAIL_REGEXES = [
  /@sentry\./i,
  /@wixpress\./i,
  /@wix\.com$/i,
  /@squarespace\./i,
  /@example\./i,
  /@domain\./i,
  /@email\.com$/i,
  /@yoursite\./i,
  /@yourdomain\./i,
  /@wpengine\./i,
  /@cloudflare\./i,
  /@w3\.org$/i,
  /@schema\.org$/i,
  /@latofonts\./i,
  /@googleapis\.com$/i,
  /@gstatic\.com$/i,
  /\.(png|jpe?g|gif|webp|svg|avif|css|js|mjs|map|woff2?|ttf|ico|mp4|pdf)$/i,
  /^(noreply|no-reply|donotreply|do-not-reply|postmaster|mailer-daemon)@/i,
  /^[0-9a-f]{24,}@/i,
];

const SOCIAL_SKIP_SEGMENTS = [
  "/sharer",
  "/share",
  "/intent/",
  "/p/",
  "/reel/",
  "/reels/",
  "/explore/",
  "/hashtag/",
  "/watch",
  "/embed",
  "/plugins/",
  "/tr?",
  "/dialog/",
  "/policy",
  "/policies",
  "/privacy",
  "/terms",
  "/help",
  "/login",
  "/signup",
  "/wix",
  "/squarespace",
  "/godaddy",
  "/wordpress",
];

chrome.runtime.onInstalled.addListener((details) => {
  (async () => {
    try {
      const existing = await chrome.storage.local.get(null);
      const merged = { ...DEFAULT_SETTINGS, ...existing };
      await chrome.storage.local.set(merged);
      updateBadgeCount(
        Array.isArray(merged.voicelLeadQueue) ? merged.voicelLeadQueue.length : 0
      );

      if (details && (details.reason === "install" || details.reason === "update")) {
        const tabs = await chrome.tabs.query({
          url: [
            "https://www.google.com/maps*",
            "https://maps.google.com/*",
            "https://www.google.com/search*",
            "https://www.instagram.com/*",
            "https://www.tiktok.com/*",
            "https://www.facebook.com/*",
            "https://voicel.xyz/*",
            "https://www.voicel.xyz/*",
            "https://*.voicel.xyz/*",
            "http://localhost:3000/*",
          ],
        });

        for (const tab of tabs) {
          if (!tab.id) continue;
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              files: ["content.js"],
            });
          } catch {
            // Permission, navigation, or tab shutdown races are harmless.
          }
        }
      }
    } catch {
      // Installed/update setup must never throw out of event handler.
    }
  })();
});

// Cleanly cancel Chloe mission if user manually closes the worker tab mid-run
chrome.tabs.onRemoved.addListener((closedTabId) => {
  (async () => {
    try {
      const state = await chrome.storage.local.get(DEFAULT_SETTINGS);
      const mission = state.chloeMission;
      if (mission && mission.active && mission.workerTabId === closedTabId) {
        await chrome.storage.local.set({ chloeMission: null });
      }
    } catch {
      // Ignore tab cleanup errors
    }
  })();
});

function updateBadgeCount(count) {
  try {
    const text = count > 0 ? (count > 999 ? "999+" : String(count)) : "";
    chrome.action.setBadgeText({ text }, () => {
      void chrome.runtime.lastError;
    });
    chrome.action.setBadgeBackgroundColor({ color: "#0D9488" }, () => {
      void chrome.runtime.lastError;
    });
    if (chrome.action.setBadgeTextColor) {
      chrome.action.setBadgeTextColor({ color: "#FFFFFF" }, () => {
        void chrome.runtime.lastError;
      });
    }
  } catch {
    // Ignore badge errors
  }
}

// ============================================================================
// 1. SUPABASE SESSION DETECTION & VOICEL SYNC
// ============================================================================

function decodeBase64UrlSafe(input) {
  try {
    let str = input.replace(/^base64-/, "").replace(/-/g, "+").replace(/_/g, "/");
    while (str.length % 4 !== 0) str += "=";
    return atob(str);
  } catch {
    return "";
  }
}

function parseSupabaseTokenValue(rawValue) {
  if (!rawValue || typeof rawValue !== "string") return "";
  let candidate = rawValue.trim();

  try {
    candidate = decodeURIComponent(candidate);
  } catch {
    // Keep as-is
  }

  if (candidate.startsWith("base64-")) {
    const decoded = decodeBase64UrlSafe(candidate);
    if (decoded) candidate = decoded;
  }

  if (/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(candidate)) {
    return candidate;
  }

  try {
    const parsed = JSON.parse(candidate);
    if (typeof parsed === "string") return parseSupabaseTokenValue(parsed);
    if (Array.isArray(parsed) && typeof parsed[0] === "string") return parsed[0];
    if (parsed && typeof parsed === "object") {
      if (typeof parsed.access_token === "string") return parsed.access_token;
      if (
        parsed.currentSession &&
        typeof parsed.currentSession.access_token === "string"
      ) {
        return parsed.currentSession.access_token;
      }
      if (parsed.session && typeof parsed.session.access_token === "string") {
        return parsed.session.access_token;
      }
    }
  } catch {
    const match = candidate.match(/"access_token"\s*:\s*"([^"]+)"/);
    if (match && match[1]) return match[1];
  }

  return "";
}

async function detectTokenFromCookies(baseUrl) {
  try {
    const cookies = await chrome.cookies.getAll({ url: baseUrl });
    if (!Array.isArray(cookies) || cookies.length === 0) return "";

    const authCookies = cookies.filter(
      (c) => c.name.includes("auth-token") && !c.name.includes("code-verifier")
    );
    if (authCookies.length === 0) return "";

    const groups = new Map();
    for (const c of authCookies) {
      const chunkMatch = c.name.match(/^(.*)\.(\d+)$/);
      if (chunkMatch) {
        const base = chunkMatch[1];
        const idx = Number(chunkMatch[2]);
        if (!groups.has(base)) groups.set(base, []);
        groups.get(base).push({ idx, value: c.value });
      } else {
        const direct = parseSupabaseTokenValue(c.value);
        if (direct) return direct;
      }
    }

    for (const [, parts] of groups.entries()) {
      parts.sort((a, b) => a.idx - b.idx);
      const joined = parts.map((p) => p.value).join("");
      const token = parseSupabaseTokenValue(joined);
      if (token) return token;
    }
  } catch {
    // Ignore cookie errors
  }
  return "";
}

async function detectTokenFromOpenVoicelTabs(baseUrl) {
  try {
    const cleanBase = baseUrl.replace(/\/$/, "");
    const tabs = await chrome.tabs.query({});
    const matchingTabs = tabs.filter(
      (t) =>
        typeof t.url === "string" &&
        (t.url.startsWith(cleanBase) ||
          (cleanBase.includes("voicel.xyz") && t.url.includes("voicel.xyz")) ||
          (cleanBase.includes("localhost:3000") && t.url.includes("localhost:3000")))
    );

    for (const tab of matchingTabs) {
      if (!tab.id) continue;
      try {
        const results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            try {
              for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i) || "";
                if (
                  (key.startsWith("sb-") && key.includes("auth-token")) ||
                  key.includes("supabase.auth.token")
                ) {
                  const val = localStorage.getItem(key);
                  if (val) return val;
                }
              }
            } catch {
              return "";
            }
            return "";
          },
        });
        const raw = results && results[0] ? results[0].result : "";
        const parsed = parseSupabaseTokenValue(raw);
        if (parsed) return parsed;
      } catch {
        // Ignore restricted tab
      }
    }
  } catch {
    // Ignore tab query errors
  }
  return "";
}

async function resolveBestAuthToken(baseUrl, existingToken) {
  const cookieToken = await detectTokenFromCookies(baseUrl);
  if (cookieToken) return cookieToken;
  const tabToken = await detectTokenFromOpenVoicelTabs(baseUrl);
  if (tabToken) return tabToken;
  return existingToken || "";
}

async function syncVoicelSession(overrideBaseUrl) {
  const state = await chrome.storage.local.get(DEFAULT_SETTINGS);
  const baseUrl = (overrideBaseUrl || state.voicelBaseUrl || "https://voicel.xyz")
    .trim()
    .replace(/\/$/, "");
  const token = await resolveBestAuthToken(baseUrl, state.voicelToken);

  try {
    const headers = { Accept: "application/json" };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      headers["x-voicel-token"] = token;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${baseUrl}/api/extension/session`, {
      method: "GET",
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`Voicel server returned HTTP ${res.status}`);

    const data = await res.json();
    const workspaces =
      Array.isArray(data.workspaces) && data.workspaces.length > 0
        ? data.workspaces
        : DEFAULT_SETTINGS.voicelWorkspaces;

    const currentSelected = state.selectedWorkspaceId || "house";
    const validSelected = workspaces.some((w) => w.id === currentSelected)
      ? currentSelected
      : workspaces[0].id;

    const nextState = {
      voicelBaseUrl: baseUrl,
      voicelToken: token,
      voicelConnected: Boolean(data.connected),
      voicelMode: data.mode || (token ? "cloud" : "local_bridge"),
      voicelUser: data.user || null,
      viewerRole: data.viewerRole || "owner",
      memberPermissions:
        data.memberPermissions && typeof data.memberPermissions === "object"
          ? data.memberPermissions
          : { allowOutbound: false, allowWalletTopup: false },
      voicelWorkspaces: workspaces,
      selectedWorkspaceId: validSelected,
    };

    await chrome.storage.local.set(nextState);
    return { ok: true, ...nextState };
  } catch (err) {
    const msg =
      err && err.name === "AbortError"
        ? `Timed out connecting to ${baseUrl}`
        : err instanceof Error
        ? err.message
        : "Unable to reach Voicel";

    await chrome.storage.local.set({
      voicelBaseUrl: baseUrl,
      voicelConnected: false,
    });

    return {
      ok: false,
      error: msg,
      voicelBaseUrl: baseUrl,
      voicelConnected: false,
      voicelWorkspaces:
        state.voicelWorkspaces || DEFAULT_SETTINGS.voicelWorkspaces,
      selectedWorkspaceId: state.selectedWorkspaceId || "house",
    };
  }
}

// ============================================================================
// 2. ZERO-SCROLL GOOGLE MAPS /search?tbm=map ENGINE (150–450+ LEADS + PHONES)
// ============================================================================

function unwrapRedirectUrl(rawUrl) {
  const trimmed = String(rawUrl || "")
    .trim()
    .replace(/&amp;/gi, "&")
    .replace(/&#38;/g, "&");
  if (!trimmed) return "";

  try {
    if (
      trimmed.startsWith("/url?") ||
      trimmed.startsWith("/url/") ||
      trimmed.startsWith("url?")
    ) {
      const rel = new URL(trimmed, "https://www.google.com");
      const q =
        rel.searchParams.get("q") ||
        rel.searchParams.get("url") ||
        rel.searchParams.get("adurl") ||
        rel.searchParams.get("u");
      if (q) return unwrapRedirectUrl(decodeURIComponent(q).trim());
    }

    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.startsWith("//")
      ? `https:${trimmed}`
      : `https://${trimmed}`;
    const u = new URL(normalized);
    const host = u.hostname.toLowerCase();

    if (
      host.includes("l.instagram.com") ||
      host.includes("l.facebook.com") ||
      host.includes("lm.facebook.com")
    ) {
      const target = u.searchParams.get("u");
      if (target) return unwrapRedirectUrl(decodeURIComponent(target).trim());
    }

    if (
      (host.includes("google.") &&
        (u.pathname === "/url" ||
          u.pathname.startsWith("/url/") ||
          u.pathname === "/aclk")) ||
      (host.includes("google.") && u.searchParams.has("url"))
    ) {
      const target =
        u.searchParams.get("q") ||
        u.searchParams.get("url") ||
        u.searchParams.get("adurl") ||
        u.searchParams.get("u");
      if (target) return unwrapRedirectUrl(decodeURIComponent(target).trim());
    }

    if (host.includes("tiktok.com") && u.pathname.includes("/link/")) {
      const target = u.searchParams.get("target");
      if (target) return unwrapRedirectUrl(decodeURIComponent(target).trim());
    }

    return u.toString();
  } catch {
    return trimmed;
  }
}

function zoomToAltitudeMeters(zoom, lat) {
  const safeZoom = Number.isFinite(zoom) && zoom >= 3 && zoom <= 21 ? zoom : 12.5;
  const safeLat = Number.isFinite(lat) ? lat : 30.0;
  const metersPerPx =
    (156543.03392 * Math.cos((safeLat * Math.PI) / 180)) / Math.pow(2, safeZoom);
  return Math.max(2500, Math.round(metersPerPx * 950));
}

function buildFallbackTbmMapUrl(query, lat, lng, zoom, offset) {
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const cLat = hasCoords ? lat : 37.0902;
  const cLng = hasCoords ? lng : -95.7129;
  const alt = hasCoords ? zoomToAltitudeMeters(zoom || 12.5, cLat) : 3500000;

  const pb =
    `!4m8!1m3!1d${alt}!2d${cLng}!3d${cLat}` +
    `!3m2!1i1280!2i800!4f13.1!7i20!8i${offset}` +
    `!10b1!12m16!1m1!18b1!2m3!5m1!6e2!20e3` +
    `!6m8!4b1!10b1!12b1!13b1!14b1!16b1!17m1!3e1` +
    `!20m3!5e2!6b1!14b1`;

  return `https://www.google.com/search?tbm=map&authuser=0&hl=en&gl=us&pb=${pb}&q=${encodeURIComponent(
    query
  )}`;
}

async function resolveGoogleSignedTbmTemplate(query, lat, lng, zoom) {
  try {
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
    const coordPart = hasCoords
      ? `/@${lat},${lng},${Number.isFinite(zoom) ? zoom : 12.5}z`
      : "";
    const searchPageUrl = `https://www.google.com/maps/search/${encodeURIComponent(
      query
    )}${coordPart}?hl=en&gl=us`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(searchPageUrl, {
      method: "GET",
      credentials: "omit",
      signal: controller.signal,
      headers: { Accept: "text/html" },
    });
    clearTimeout(timer);

    if (res.ok) {
      const html = await res.text();
      const preloadMatch = html.match(/href="(\/search\?tbm=map[^"]+)"/i);
      if (preloadMatch && preloadMatch[1]) {
        const decodedHref = preloadMatch[1]
          .replace(/&amp;/g, "&")
          .replace(/&#38;/g, "&");
        return `https://www.google.com${decodedHref}`;
      }
    }
  } catch {
    // Fallback below
  }

  return buildFallbackTbmMapUrl(query, lat, lng, zoom, 0);
}

function injectPaginationAndZoneIntoTbmUrl(
  templateUrl,
  offset,
  zoneLat,
  zoneLng,
  zoneAlt
) {
  try {
    const u = new URL(templateUrl, "https://www.google.com");
    let pb = u.searchParams.get("pb") || "";

    if (/!8i\d+/.test(pb)) {
      pb = pb.replace(/!8i\d+/, `!8i${offset}`);
      if (/!7i\d+/.test(pb)) {
        pb = pb.replace(/!7i\d+/, "!7i20");
      }
    } else if (/!4f[\d.]+/.test(pb)) {
      pb = pb.replace(/(!4f[\d.]+)/, `$1!7i20!8i${offset}`);
    } else {
      pb += `!7i20!8i${offset}`;
    }

    if (Number.isFinite(zoneLat) && Number.isFinite(zoneLng)) {
      if (/!2d-?[\d.]+!3d-?[\d.]+/.test(pb)) {
        pb = pb.replace(
          /!2d-?[\d.]+!3d-?[\d.]+/,
          `!2d${zoneLng.toFixed(6)}!3d${zoneLat.toFixed(6)}`
        );
      }
      if (Number.isFinite(zoneAlt) && /!1m3!1d[\d.]+/.test(pb)) {
        pb = pb.replace(/!1m3!1d[\d.]+/, `!1m3!1d${Math.round(zoneAlt)}`);
      }
    }

    u.searchParams.set("pb", pb);
    u.searchParams.delete("ech");
    u.searchParams.delete("psi");
    return u.toString();
  } catch {
    return templateUrl;
  }
}

function parseGoogleMapRpcPayload(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  let txt = rawText.trim();
  txt = txt.replace(/^\/\*.*?\*\//s, "").replace(/\/\*.*?\*\/$/s, "").trim();

  if (txt.startsWith(")]}'")) {
    const clean = txt.replace(/^\)\]\}'\s*/, "");
    return JSON.parse(clean);
  }

  const outer = JSON.parse(txt);
  if (outer && typeof outer.d === "string") {
    const inner = outer.d.replace(/^\)\]\}'\s*/, "").trim();
    return JSON.parse(inner);
  }
  return outer;
}

function collectPlaceInfoArrays(node, found, depth = 0) {
  if (!Array.isArray(node) || depth > 10) return;

  if (
    node.length >= 15 &&
    typeof node[11] === "string" &&
    node[11].trim().length >= 2 &&
    node[11].length <= 160 &&
    ((typeof node[10] === "string" && /0x[0-9a-f]+:0x[0-9a-f]+/i.test(node[10])) ||
      (typeof node[78] === "string" && node[78].startsWith("ChIJ")) ||
      (Array.isArray(node[9]) &&
        typeof node[9][2] === "number" &&
        typeof node[9][3] === "number"))
  ) {
    found.push(node);
    return;
  }

  for (let i = 0; i < node.length; i++) {
    if (Array.isArray(node[i])) {
      collectPlaceInfoArrays(node[i], found, depth + 1);
    }
  }
}

function findDeepStringsInPlace(node, acc, depth = 0) {
  if (depth > 6 || acc.length > 250) return;
  if (typeof node === "string") {
    acc.push(node);
    return;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      findDeepStringsInPlace(node[i], acc, depth + 1);
    }
  }
}

function extractPlaceFromInfoArray(info) {
  const title = String(info[11] || "").trim();
  if (!title) return null;

  const placeId =
    (typeof info[78] === "string" && info[78]) ||
    (typeof info[10] === "string" && info[10]) ||
    "";

  const lat =
    Array.isArray(info[9]) && typeof info[9][2] === "number" ? info[9][2] : null;
  const lng =
    Array.isArray(info[9]) && typeof info[9][3] === "number" ? info[9][3] : null;

  let street = "";
  let address = "";
  if (Array.isArray(info[2]) && info[2].length > 0) {
    const parts = info[2].filter((x) => typeof x === "string" && x.trim());
    street = parts[0] || "";
    address = parts.join(", ");
  }
  if (!address && typeof info[39] === "string") {
    address = info[39].trim();
  }
  if (!address && typeof info[18] === "string") {
    const raw18 = info[18].trim();
    address = raw18.startsWith(`${title},`)
      ? raw18.slice(title.length + 1).trim()
      : raw18;
  }
  if (!street && address) {
    street = address.split(",")[0].trim();
  }

  const category =
    Array.isArray(info[13]) && typeof info[13][0] === "string"
      ? info[13][0].trim()
      : "";

  let rating = "";
  let reviewsCount = "";
  if (Array.isArray(info[4])) {
    if (typeof info[4][7] === "number") rating = String(info[4][7]);
    if (typeof info[4][8] === "number") reviewsCount = String(info[4][8]);
  }

  let phone = "";
  if (Array.isArray(info[178]) && Array.isArray(info[178][0])) {
    const pBlock = info[178][0];
    if (typeof pBlock[0] === "string" && /\d{3}/.test(pBlock[0])) {
      phone = pBlock[0].trim();
    } else if (typeof pBlock[3] === "string") {
      phone = pBlock[3].replace(/^tel:/i, "").trim();
    }
  }

  let website = "";
  if (Array.isArray(info[7])) {
    const rawWeb =
      (typeof info[7][0] === "string" && info[7][0]) ||
      (typeof info[7][1] === "string" && info[7][1]) ||
      "";
    if (rawWeb) {
      website = unwrapRedirectUrl(rawWeb);
    }
  }

  if (!phone || !website) {
    const allStrings = [];
    findDeepStringsInPlace(info, allStrings);

    if (!phone) {
      const telStr = allStrings.find((s) => /^tel:\+?[\d-]{7,}/i.test(s.trim()));
      if (telStr) {
        phone = telStr.replace(/^tel:/i, "").trim();
      } else {
        const formattedTel = allStrings.find((s) =>
          /^(?:\+1\s*)?\(\d{3}\)\s*\d{3}-\d{4}$/.test(s.trim())
        );
        if (formattedTel) phone = formattedTel.trim();
      }
    }

    if (!website) {
      for (const s of allStrings) {
        if (!/^https?:\/\//i.test(s) && !s.startsWith("/url?q=")) continue;
        const candidate = unwrapRedirectUrl(s);
        const lower = candidate.toLowerCase();
        if (
          lower.includes("google.") ||
          lower.includes("gstatic.") ||
          lower.includes("googleusercontent.") ||
          lower.includes("ggpht.") ||
          lower.includes("schema.org") ||
          lower.includes("w3.org")
        ) {
          continue;
        }
        website = candidate;
        break;
      }
    }
  }

  let openingHours = "";
  const hoursCandidate =
    (Array.isArray(info[34]) && Array.isArray(info[34][1]) && info[34][1]) ||
    (Array.isArray(info[203]) && Array.isArray(info[203][0]) && info[203][0]) ||
    null;
  if (Array.isArray(hoursCandidate)) {
    const dayStrings = [];
    for (const row of hoursCandidate) {
      if (
        Array.isArray(row) &&
        typeof row[0] === "string" &&
        Array.isArray(row[1])
      ) {
        dayStrings.push(`${row[0].slice(0, 3)}: ${row[1].join(", ")}`);
      }
    }
    if (dayStrings.length > 0) {
      openingHours = dayStrings.join(" | ");
    }
  }

  const socials = {};
  if (website) {
    const lw = website.toLowerCase();
    if (lw.includes("instagram.com/")) {
      socials.instagram = website.split("?")[0].replace(/\/$/, "");
      website = "";
    } else if (lw.includes("facebook.com/") || lw.includes("fb.com/")) {
      socials.facebook = lw.includes("profile.php")
        ? website.replace(/\/$/, "")
        : website.split("?")[0].replace(/\/$/, "");
      website = "";
    } else if (lw.includes("tiktok.com/")) {
      socials.tiktok = website.split("?")[0].replace(/\/$/, "");
      website = "";
    } else if (lw.includes("linkedin.com/")) {
      socials.linkedin = website.split("?")[0].replace(/\/$/, "");
      website = "";
    } else if (lw.includes("x.com/") || lw.includes("twitter.com/")) {
      socials.x = website.split("?")[0].replace(/\/$/, "");
      website = "";
    } else if (lw.includes("youtube.com/") || lw.includes("youtu.be/")) {
      socials.youtube = website.split("?")[0].replace(/\/$/, "");
      website = "";
    } else if (lw.includes("wa.me/") || lw.includes("whatsapp.com/")) {
      socials.whatsapp = website;
      website = "";
    }
  }

  return {
    placeId,
    lat,
    lng,
    sourcePlatform: "google_maps",
    company: title,
    title,
    name: title,
    phone,
    email: "",
    website,
    address,
    street,
    category,
    rating,
    reviewsCount,
    openingHours,
    socials,
  };
}

async function fetchGoogleMapsRpcPage(options) {
  const {
    templateUrl,
    query,
    lat,
    lng,
    zoom,
    offset = 0,
    zoneLat,
    zoneLng,
    zoneAlt,
  } = options;

  let activeTemplate = templateUrl;
  if (!activeTemplate || !activeTemplate.includes("tbm=map")) {
    activeTemplate = await resolveGoogleSignedTbmTemplate(query, lat, lng, zoom);
  }

  const pageUrl = injectPaginationAndZoneIntoTbmUrl(
    activeTemplate,
    offset,
    zoneLat,
    zoneLng,
    zoneAlt
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(pageUrl, {
      method: "GET",
      credentials: "omit",
      signal: controller.signal,
      headers: {
        Accept: "*/*",
      },
    });
    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: false,
        error: `Google Maps returned HTTP ${res.status}`,
        templateUrl: activeTemplate,
        places: [],
      };
    }

    const rawText = await res.text();
    const parsed = parseGoogleMapRpcPayload(rawText);
    const infoNodes = [];
    collectPlaceInfoArrays(parsed, infoNodes);

    const places = [];
    for (const info of infoNodes) {
      const extracted = extractPlaceFromInfoArray(info);
      if (extracted) places.push(extracted);
    }

    return {
      ok: true,
      templateUrl: activeTemplate,
      places,
      rawCount: places.length,
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to fetch Maps page",
      templateUrl: activeTemplate,
      places: [],
    };
  }
}

// ============================================================================
// 3. HIGH-YIELD 8X PARALLEL WEBSITE ENRICHER (FULL FOOTER + JSON-LD + 7 SOCIALS)
// ============================================================================

function shouldSkipWebsiteCrawl(urlStr) {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase();
    return SKIP_ENRICH_HOSTS.some((skip) => host.includes(skip));
  } catch {
    return true;
  }
}

function isLinkHub(urlStr) {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return LINK_HUB_HOSTS.some((hub) => host.includes(hub));
  } catch {
    return false;
  }
}

function decodeCloudflareHex(hex) {
  try {
    if (!hex || hex.length < 6 || hex.length % 2 !== 0) return "";
    const key = parseInt(hex.slice(0, 2), 16);
    if (Number.isNaN(key)) return "";
    let email = "";
    for (let n = 2; n < hex.length; n += 2) {
      const charCode = parseInt(hex.slice(n, n + 2), 16) ^ key;
      email += String.fromCharCode(charCode);
    }
    return email.includes("@") ? email.trim().toLowerCase() : "";
  } catch {
    return "";
  }
}

function decodeCloudflareEmails(html) {
  const found = [];
  const cfAttrRx = /data-cfemail=["']([0-9a-fA-F]{10,160})["']/g;
  const cfHrefRx = /email-protection#([0-9a-fA-F]{10,160})/g;
  let m;
  while ((m = cfAttrRx.exec(html)) !== null) {
    const decoded = decodeCloudflareHex(m[1]);
    if (decoded) found.push(decoded);
  }
  while ((m = cfHrefRx.exec(html)) !== null) {
    const decoded = decodeCloudflareHex(m[1]);
    if (decoded) found.push(decoded);
  }
  return found;
}

function decodeHtmlEntities(html) {
  return String(html || "")
    .replace(/&#64;/g, "@")
    .replace(/&#46;/g, ".")
    .replace(/&amp;/g, "&")
    .replace(/&#x40;/gi, "@")
    .replace(/&#x2e;/gi, ".")
    .replace(/\\u0040/gi, "@")
    .replace(/\\u002f/gi, "/")
    .replace(/\\u003a/gi, ":")
    .replace(/%2F/gi, "/")
    .replace(/%3A/gi, ":")
    .replace(/\\\//g, "/");
}

function extractDirectSocialFromWebsiteUrl(urlStr) {
  if (!urlStr) return null;
  const lower = urlStr.toLowerCase();
  if (SOCIAL_SKIP_SEGMENTS.some((seg) => lower.includes(seg))) return null;
  const clean = urlStr.split("?")[0].replace(/\/$/, "");

  if (lower.includes("instagram.com/")) return { instagram: clean };
  if (
    lower.includes("facebook.com/") ||
    lower.includes("fb.com/") ||
    lower.includes("fb.me/")
  ) {
    return {
      facebook: lower.includes("profile.php")
        ? urlStr.replace(/\/$/, "")
        : clean,
    };
  }
  if (lower.includes("tiktok.com/")) return { tiktok: clean };
  if (lower.includes("wa.me/") || lower.includes("whatsapp.com/")) {
    return { whatsapp: urlStr };
  }
  if (lower.includes("linkedin.com/")) return { linkedin: clean };
  if (lower.includes("x.com/") || lower.includes("twitter.com/")) {
    return { x: clean };
  }
  if (lower.includes("youtube.com/") || lower.includes("youtu.be/")) {
    return { youtube: clean };
  }
  return null;
}

function extractContactsFromHtml(rawHtml, pageUrl) {
  const emails = new Set();
  const phones = new Set();
  const socials = {
    instagram: "",
    facebook: "",
    tiktok: "",
    whatsapp: "",
    linkedin: "",
    x: "",
    youtube: "",
  };
  let discoveredBusinessSite = "";

  // 0. Decode Cloudflare protected emails first
  for (const cfEmail of decodeCloudflareEmails(rawHtml)) {
    if (!JUNK_EMAIL_REGEXES.some((rx) => rx.test(cfEmail))) {
      emails.add(cfEmail);
    }
  }

  const html = decodeHtmlEntities(rawHtml);

  // 1. Extract mailto: links
  const mailtoRegex =
    /mailto:\s*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,15})/gi;
  let match;
  while ((match = mailtoRegex.exec(html)) !== null) {
    const candidate = match[1].trim().toLowerCase();
    if (!JUNK_EMAIL_REGEXES.some((rx) => rx.test(candidate))) {
      emails.add(candidate);
    }
  }

  // 2. Extract inline & JSON-LD business emails
  const emailRegex =
    /\b[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,120}\.[a-zA-Z]{2,12}\b/g;
  while ((match = emailRegex.exec(html)) !== null) {
    const candidate = match[0].trim().toLowerCase();
    if (!JUNK_EMAIL_REGEXES.some((rx) => rx.test(candidate))) {
      emails.add(candidate);
    }
    if (emails.size >= 8) break;
  }

  // 3. Extract tel: links for missing phone enrichment
  const telRegex = /href=["']tel:([^"']+)["']/gi;
  while ((match = telRegex.exec(html)) !== null) {
    try {
      const rawTel = decodeURIComponent(match[1]).trim();
      const digits = rawTel.replace(/\D/g, "");
      if (digits.length >= 10 && digits.length <= 15) {
        phones.add(rawTel);
      }
      if (phones.size >= 3) break;
    } catch {
      // Ignore malformed tel URI
    }
  }

  // 4. Extract all 7 social platforms (https://, http://, //, and bare domain links in href/JSON-LD)
  const urlRegex =
    /(?:https?:\/\/|\/\/|["'\s(])(?:www\.|m\.|business\.)?(?:instagram\.com|facebook\.com|fb\.com|fb\.me|tiktok\.com|wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|linkedin\.com|x\.com|twitter\.com|youtube\.com|youtu\.be)\/[^\s"'<>\\)\]]+/gi;

  while ((match = urlRegex.exec(html)) !== null) {
    let found = match[0]
      .replace(/^["'\s(]+/, "")
      .replace(/[.,;:'")\]\\]+$/, "");
    if (found.startsWith("//")) {
      found = `https:${found}`;
    } else if (!/^https?:\/\//i.test(found)) {
      found = `https://${found}`;
    }
    const lower = found.toLowerCase();

    if (SOCIAL_SKIP_SEGMENTS.some((seg) => lower.includes(seg))) {
      continue;
    }

    try {
      const parsedSoc = new URL(found);
      const cleanPath = parsedSoc.pathname
        .replace(/\/+/g, "/")
        .replace(/^\/|\/$/g, "");
      if (!cleanPath && !parsedSoc.search) continue;
    } catch {
      continue;
    }

    if (lower.includes("instagram.com/") && !socials.instagram) {
      socials.instagram = found.split("?")[0].replace(/\/$/, "");
    } else if (
      (lower.includes("facebook.com/") ||
        lower.includes("fb.com/") ||
        lower.includes("fb.me/")) &&
      !socials.facebook
    ) {
      socials.facebook = lower.includes("profile.php")
        ? found.replace(/\/$/, "")
        : found.split("?")[0].replace(/\/$/, "");
    } else if (lower.includes("tiktok.com/") && !socials.tiktok) {
      socials.tiktok = found.split("?")[0].replace(/\/$/, "");
    } else if (
      (lower.includes("wa.me/") || lower.includes("whatsapp.com/")) &&
      !socials.whatsapp
    ) {
      socials.whatsapp = found;
    } else if (lower.includes("linkedin.com/") && !socials.linkedin) {
      socials.linkedin = found.split("?")[0].replace(/\/$/, "");
    } else if (
      (lower.includes("x.com/") || lower.includes("twitter.com/")) &&
      !socials.x
    ) {
      socials.x = found.split("?")[0].replace(/\/$/, "");
    } else if (
      (lower.includes("youtube.com/") || lower.includes("youtu.be/")) &&
      !socials.youtube
    ) {
      socials.youtube = found.split("?")[0].replace(/\/$/, "");
    }
  }

  if (isLinkHub(pageUrl)) {
    const extRegex = /href=["'](https?:\/\/[^"']+)["']/gi;
    while ((match = extRegex.exec(html)) !== null) {
      const link = unwrapRedirectUrl(match[1]);
      if (
        link &&
        !shouldSkipWebsiteCrawl(link) &&
        !isLinkHub(link) &&
        !link.includes("mailto:") &&
        !link.includes("tel:")
      ) {
        discoveredBusinessSite = link;
        break;
      }
    }
  }

  return {
    emails: Array.from(emails),
    phones: Array.from(phones),
    socials,
    discoveredBusinessSite,
  };
}

function findInternalContactUrls(rawHtml, baseUrlStr) {
  try {
    const base = new URL(baseUrlStr);
    const linkRegex = /href=["']([^"'#]+)["']/gi;
    let match;
    const seen = new Set();
    const candidates = [];

    while ((match = linkRegex.exec(rawHtml)) !== null) {
      const href = match[1].trim();
      if (
        !href ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      ) {
        continue;
      }
      if (
        !/(contact|about|connect|get-in-touch|reach|team|locations)/i.test(href)
      ) {
        continue;
      }
      try {
        const resolved = new URL(href, base.origin);
        if (
          resolved.hostname.replace(/^www\./, "") ===
            base.hostname.replace(/^www\./, "") &&
          resolved.pathname !== base.pathname
        ) {
          const str = resolved.toString();
          if (!seen.has(str)) {
            seen.add(str);
            candidates.push(str);
          }
        }
      } catch {
        // Ignore invalid relative URL
      }
    }

    candidates.sort((a, b) => {
      const aScore = /contact/i.test(a) ? 0 : /about/i.test(a) ? 1 : 2;
      const bScore = /contact/i.test(b) ? 0 : /about/i.test(b) ? 1 : 2;
      return aScore - bScore;
    });

    return candidates.slice(0, 2);
  } catch {
    return [];
  }
}

// Full-footer HTML reader with hard Promise.race timeout (no reader.cancel() stream hangs!)
async function fetchHtmlSafe(url, timeoutMs = 5500, maxChars = 650000) {
  const controller = new AbortController();
  let timer = null;

  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      try {
        controller.abort();
      } catch {
        // Ignore abort error
      }
      resolve("");
    }, timeoutMs);
  });

  const networkPromise = (async () => {
    try {
      const res = await fetch(url, {
        method: "GET",
        credentials: "omit",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });
      if (!res.ok) return "";

      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (
        contentType &&
        !contentType.includes("text/html") &&
        !contentType.includes("application/xhtml") &&
        !contentType.includes("text/plain")
      ) {
        return "";
      }

      const contentLength = Number(res.headers.get("content-length") || 0);
      if (contentLength > 4500000) {
        try {
          controller.abort();
        } catch {}
        return "";
      }

      const fullText = await res.text();
      if (fullText.length <= maxChars) return fullText;

      // Keep BOTH first 400 KB (header/nav/body) AND last 250 KB (footer socials & emails!)
      return `${fullText.slice(0, 400000)}\n${fullText.slice(-250000)}`;
    } catch {
      return "";
    }
  })();

  try {
    return await Promise.race([networkPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function enrichWebsiteUrl(rawUrl) {
  const unwrapped = unwrapRedirectUrl(rawUrl);
  if (!unwrapped) {
    return {
      ok: false,
      skipped: true,
      email: "",
      emails: [],
      phones: [],
      socials: {},
      website: "",
    };
  }

  // Instant 0ms fast-path if a business put its Facebook/IG/TikTok page as its Maps website
  const directSocial = extractDirectSocialFromWebsiteUrl(unwrapped);
  if (directSocial) {
    return {
      ok: true,
      email: "",
      emails: [],
      phones: [],
      socials: directSocial,
      website: "",
    };
  }

  if (shouldSkipWebsiteCrawl(unwrapped)) {
    return {
      ok: false,
      skipped: true,
      email: "",
      emails: [],
      phones: [],
      socials: {},
      website: unwrapped,
    };
  }

  let cacheKey = unwrapped;
  try {
    const parsed = new URL(unwrapped);
    cacheKey = isLinkHub(unwrapped)
      ? `${parsed.origin.toLowerCase()}${parsed.pathname.toLowerCase()}`
      : parsed.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return {
      ok: false,
      skipped: true,
      email: "",
      emails: [],
      phones: [],
      socials: {},
    };
  }

  if (websiteEnrichCache.has(cacheKey)) {
    return websiteEnrichCache.get(cacheKey);
  }

  if (websiteEnrichInFlight.has(cacheKey)) {
    return websiteEnrichInFlight.get(cacheKey);
  }

  const job = (async () => {
    let homeHtml = await fetchHtmlSafe(unwrapped, 5500);

    // Quick root-origin or HTTPS fallback if deep URL 404'd or timed out
    if (!homeHtml) {
      try {
        const u = new URL(unwrapped);
        if (u.pathname && u.pathname !== "/") {
          homeHtml = await fetchHtmlSafe(u.origin, 4000);
        } else if (u.protocol === "http:") {
          homeHtml = await fetchHtmlSafe(
            unwrapped.replace(/^http:/i, "https:"),
            4000
          );
        }
      } catch {
        // Ignore fallback parse error
      }
    }

    if (!homeHtml) {
      const emptyResult = {
        ok: false,
        email: "",
        emails: [],
        phones: [],
        socials: {},
        website: unwrapped,
      };
      websiteEnrichCache.set(cacheKey, emptyResult);
      return emptyResult;
    }

    const firstPass = extractContactsFromHtml(homeHtml, unwrapped);
    const allEmails = new Set(firstPass.emails);
    const allPhones = new Set(firstPass.phones);
    const mergedSocials = { ...firstPass.socials };
    let finalWebsite = firstPass.discoveredBusinessSite || unwrapped;

    const hasAnySocial = Object.values(mergedSocials).some(Boolean);
    const followUpTargets = [];

    if (
      firstPass.discoveredBusinessSite &&
      !shouldSkipWebsiteCrawl(firstPass.discoveredBusinessSite)
    ) {
      followUpTargets.push(firstPass.discoveredBusinessSite);
    } else if ((allEmails.size === 0 || !hasAnySocial) && !isLinkHub(unwrapped)) {
      const discoveredInternal = findInternalContactUrls(homeHtml, unwrapped);
      if (discoveredInternal.length > 0) {
        followUpTargets.push(discoveredInternal[0]);
      } else if (allEmails.size === 0) {
        try {
          const origin = new URL(unwrapped).origin;
          followUpTargets.push(`${origin}/contact`);
        } catch {}
      }
    }

    for (const target of followUpTargets.slice(0, 1)) {
      const subHtml = await fetchHtmlSafe(target, 4000);
      if (subHtml) {
        const subPass = extractContactsFromHtml(subHtml, target);
        for (const e of subPass.emails) allEmails.add(e);
        for (const p of subPass.phones) allPhones.add(p);
        for (const [k, v] of Object.entries(subPass.socials)) {
          if (v && !mergedSocials[k]) mergedSocials[k] = v;
        }
      }
    }

    const nonEmptySocials = {};
    for (const [k, v] of Object.entries(mergedSocials)) {
      if (v) nonEmptySocials[k] = v;
    }

    const emailArr = Array.from(allEmails);
    const result = {
      ok: true,
      email: emailArr[0] || "",
      emails: emailArr,
      phones: Array.from(allPhones),
      socials: nonEmptySocials,
      website: finalWebsite,
    };

    if (websiteEnrichCache.size > 2500) {
      const firstKey = websiteEnrichCache.keys().next().value;
      websiteEnrichCache.delete(firstKey);
    }
    websiteEnrichCache.set(cacheKey, result);
    return result;
  })();

  websiteEnrichInFlight.set(cacheKey, job);
  try {
    return await job;
  } finally {
    websiteEnrichInFlight.delete(cacheKey);
  }
}

// ============================================================================
// 4. DIRECT VOICEL IMPORTER & SEARCH LAUNCHER
// ============================================================================

async function broadcastToVoicelAppTabs(baseUrl, messagePayload) {
  try {
    const cleanBase = (baseUrl || "https://voicel.xyz").replace(/\/$/, "");
    const tabs = await chrome.tabs.query({});
    const matchingTabs = tabs.filter(
      (t) =>
        typeof t.url === "string" &&
        (t.url.startsWith(cleanBase) ||
          t.url.includes("localhost:3000") ||
          t.url.includes("voicel.xyz"))
    );

    for (const tab of matchingTabs) {
      if (!tab.id) continue;
      try {
        chrome.tabs.sendMessage(tab.id, messagePayload, () => {
          void chrome.runtime.lastError;
        });
      } catch {
        // Non-fatal if tab doesn't have listener mounted yet
      }
    }
  } catch {
    // Non-fatal
  }
}

async function notifyLocalVoicelTabsIfBridge(baseUrl, importPayload) {
  await broadcastToVoicelAppTabs(baseUrl, {
    type: "VOICEL_BRIDGE_PROSPECTS_IMPORTED",
    payload: importPayload,
  });
}

async function importLeadsToVoicel(payload) {
  const state = await chrome.storage.local.get(DEFAULT_SETTINGS);
  if (state.viewerRole === "client_viewer") {
    return {
      ok: false,
      error: "Client View users cannot import scraped leads.",
    };
  }
  if (
    state.viewerRole === "agency_team" &&
    state.memberPermissions &&
    state.memberPermissions.allowOutbound !== true
  ) {
    return {
      ok: false,
      error: "Outbound scraping is not enabled for this team member.",
    };
  }
  const baseUrl = (state.voicelBaseUrl || "https://voicel.xyz")
    .trim()
    .replace(/\/$/, "");
  const token = await resolveBestAuthToken(baseUrl, state.voicelToken);

  const workspaceId =
    payload.workspaceId || state.selectedWorkspaceId || "house";
  const listName =
    (payload.listName || "").trim() ||
    state.voicelLastListName ||
    `Voicel Extract · ${new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })}`;
  const leads = Array.isArray(payload.leads)
    ? payload.leads
    : state.voicelLeadQueue || [];

  if (leads.length === 0) {
    return { ok: false, error: "No extracted leads in queue to import." };
  }

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["x-voicel-token"] = token;
  }

  const CHUNK_SIZE = 250;
  let totalInserted = 0;
  let totalEnriched = 0;
  let totalSkipped = 0;
  let lastData = null;

  for (let i = 0; i < leads.length; i += CHUNK_SIZE) {
    const chunk = leads.slice(i, i + CHUNK_SIZE);
    const res = await fetch(`${baseUrl}/api/extension/import`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        workspaceId,
        listName,
        sourcePlatform:
          payload.sourcePlatform || state.voicelLastPlatform || "google_maps",
        mergeExisting: payload.mergeExisting !== false,
        leads: chunk,
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      return {
        ok: false,
        error:
          (data && data.error) ||
          `Voicel import failed (HTTP ${res.status}). Check that ${baseUrl} is running.`,
      };
    }

    lastData = data;
    totalInserted += Number(
      data.insertedCount ??
        data.inserted ??
        (data.summary && data.summary.inserted) ??
        data.savedCount ??
        0
    );
    totalEnriched += Number(
      data.enrichedCount ??
        data.updatedCount ??
        (data.summary && data.summary.enriched) ??
        data.updated ??
        0
    );
    totalSkipped += Number(
      data.skippedCount ?? data.duplicateCount ?? data.duplicatesSkipped ?? 0
    );
  }

  const combined = {
    ...(lastData || { ok: true }),
    ok: true,
    workspaceId,
    listName: (lastData && lastData.listName) || listName,
    insertedCount: totalInserted || (lastData && lastData.insertedCount) || 0,
    inserted: totalInserted || (lastData && lastData.inserted) || 0,
    enrichedCount: totalEnriched || (lastData && lastData.enrichedCount) || 0,
    updatedCount: totalEnriched || (lastData && lastData.updatedCount) || 0,
    skippedCount: totalSkipped || (lastData && lastData.skippedCount) || 0,
  };

  await notifyLocalVoicelTabsIfBridge(baseUrl, combined);
  return combined;
}

function buildPlatformSearchUrl(platform, keyword) {
  const kw = String(keyword || "").trim() || "med spa Miami";
  const encoded = encodeURIComponent(kw);

  switch (platform) {
    case "google_maps":
      return `https://www.google.com/maps/search/${encoded}`;
    case "facebook":
      return `https://www.facebook.com/search/pages/?q=${encoded}`;
    case "tiktok":
      return `https://www.tiktok.com/search/user?q=${encoded}`;
    case "instagram":
      return `https://www.instagram.com/explore/search/keyword/?q=${encoded}`;
    case "xray_instagram": {
      const q = `site:instagram.com "${kw}" ("@gmail.com" OR "email" OR "call" OR "book" OR "DM") -inurl:/p/ -inurl:/reel/`;
      return `https://www.google.com/search?q=${encodeURIComponent(q)}&num=50&voicel_xray=instagram&voicel_kw=${encoded}`;
    }
    case "xray_tiktok": {
      const q = `site:tiktok.com/@ "${kw}" ("@gmail.com" OR "email" OR "business" OR "book" OR "linktr.ee") -inurl:/video/`;
      return `https://www.google.com/search?q=${encodeURIComponent(q)}&num=50&voicel_xray=tiktok&voicel_kw=${encoded}`;
    }
    case "xray_facebook": {
      const q = `site:facebook.com "${kw}" ("@gmail.com" OR "email" OR "call" OR "www." OR ".com") -inurl:/posts/ -inurl:/photos/ -inurl:/videos/`;
      return `https://www.google.com/search?q=${encodeURIComponent(q)}&num=50&voicel_xray=facebook&voicel_kw=${encoded}`;
    }
    default:
      return `https://www.google.com/maps/search/${encoded}`;
  }
}

// ============================================================================
// 4B. AI CHLOE AUTONOMOUS MULTI-QUERY MISSION RUNNER (IMMUNE TO URL REWRITES)
// ============================================================================

function buildChloeStepSearchTerm(rawQuery, city) {
  const q = String(rawQuery || "").trim();
  const c = String(city || "").trim();
  if (!c) return q;
  const cityToken = c.toLowerCase().split(",")[0].trim();
  if (cityToken && q.toLowerCase().includes(cityToken)) return q;
  return `${q} ${c}`.trim();
}

async function startChloeAutonomousMission(payload) {
  const state = await chrome.storage.local.get(DEFAULT_SETTINGS);
  const rawQueries = Array.isArray(payload.queries)
    ? payload.queries.map((q) => String(q || "").trim()).filter(Boolean)
    : [];

  if (rawQueries.length === 0) {
    return { ok: false, error: "No scrape queries provided by AI Chloe." };
  }

  const city = String(payload.city || "").trim();
  const fullQueries = rawQueries.map((q) => buildChloeStepSearchTerm(q, city));
  const rawTarget = Number(payload.targetMax) || 200;
  const targetMax = rawTarget >= 450 ? 550 : rawTarget >= 220 ? 300 : 150;
  const workspaceId = String(
    payload.workspaceId || state.selectedWorkspaceId || "house"
  );

  const firstQuery = fullQueries[0];
  const firstListName =
    rawQueries.length === 1 && payload.listName
      ? String(payload.listName)
      : `${firstQuery} · Chloe`;

  const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(
    firstQuery
  )}#voicel_chloe=1`;
  const workerTab = await chrome.tabs.create({ url: mapsUrl, active: true });

  const mission = {
    active: true,
    missionId: String(payload.missionId || `chloe-${Date.now()}`),
    workerTabId: workerTab.id,
    workspaceId,
    targetMax,
    verifyLimit: Number(payload.verifyLimit ?? 50),
    autoVerify: payload.autoVerify !== false,
    autoDedupe: payload.autoDedupe !== false,
    queries: fullQueries,
    currentIndex: 0,
    currentListName: firstListName,
    totalImported: 0,
    listsCreated: [],
    startedAt: Date.now(),
  };

  await chrome.storage.local.set({
    selectedWorkspaceId: workspaceId,
    voicelLeadQueue: [],
    chloeMission: mission,
  });
  updateBadgeCount(0);

  await broadcastToVoicelAppTabs(state.voicelBaseUrl, {
    type: "VOICEL_CHLOE_MISSION_PROGRESS",
    payload: {
      missionId: mission.missionId,
      status: "scraping",
      stepIndex: 0,
      totalSteps: fullQueries.length,
      currentQuery: firstQuery,
      totalImported: 0,
      listsCreated: [],
    },
  });

  return { ok: true, mission };
}

async function advanceChloeAutonomousMission(stepReport, senderTabId) {
  const state = await chrome.storage.local.get(DEFAULT_SETTINGS);
  const mission = state.chloeMission;
  if (!mission || !mission.active) {
    return { ok: false, active: false };
  }
  if (
    senderTabId &&
    mission.workerTabId &&
    senderTabId !== mission.workerTabId
  ) {
    return { ok: false, active: false };
  }

  const importedNow = Number(stepReport.importedCount) || 0;
  const completedList = stepReport.listName || mission.currentListName;
  const updatedTotal = (mission.totalImported || 0) + importedNow;
  const updatedLists = completedList
    ? Array.from(new Set([...(mission.listsCreated || []), completedList]))
    : mission.listsCreated || [];

  const nextIndex = (mission.currentIndex || 0) + 1;

  if (nextIndex < mission.queries.length) {
    const nextQuery = mission.queries[nextIndex];
    const nextListName = `${nextQuery} · Chloe`;
    const nextMission = {
      ...mission,
      currentIndex: nextIndex,
      currentListName: nextListName,
      totalImported: updatedTotal,
      listsCreated: updatedLists,
    };

    await chrome.storage.local.set({
      voicelLeadQueue: [],
      chloeMission: nextMission,
    });
    updateBadgeCount(0);

    await broadcastToVoicelAppTabs(state.voicelBaseUrl, {
      type: "VOICEL_CHLOE_MISSION_PROGRESS",
      payload: {
        missionId: mission.missionId,
        status: "scraping",
        stepIndex: nextIndex,
        totalSteps: mission.queries.length,
        currentQuery: nextQuery,
        totalImported: updatedTotal,
        listsCreated: updatedLists,
      },
    });

    const nextUrl = `https://www.google.com/maps/search/${encodeURIComponent(
      nextQuery
    )}#voicel_chloe=1`;
    if (mission.workerTabId) {
      await chrome.tabs.update(mission.workerTabId, { url: nextUrl });
    } else {
      const newTab = await chrome.tabs.create({ url: nextUrl, active: true });
      nextMission.workerTabId = newTab.id;
      await chrome.storage.local.set({ chloeMission: nextMission });
    }

    return { ok: true, done: false, nextQuery };
  }

  const finishedSummary = {
    missionId: mission.missionId,
    workspaceId: mission.workspaceId,
    totalImported: updatedTotal,
    listsCreated: updatedLists,
    queriesCompleted: mission.queries.length,
    autoDedupe: mission.autoDedupe,
    autoVerify: mission.autoVerify,
    verifyLimit: mission.verifyLimit,
  };

  await chrome.storage.local.set({
    voicelLeadQueue: [],
    chloeMission: null,
  });
  updateBadgeCount(0);

  if (mission.workerTabId) {
    try {
      await chrome.tabs.remove(mission.workerTabId);
    } catch {
      // Tab already closed
    }
  }

  await broadcastToVoicelAppTabs(state.voicelBaseUrl, {
    type: "VOICEL_CHLOE_MISSION_COMPLETE",
    payload: finishedSummary,
  });

  return { ok: true, done: true, summary: finishedSummary };
}

// ============================================================================
// 5. MESSAGE ROUTER (GUARDED AGAINST PORT-CLOSED "Error in event handler")
// ============================================================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return false;

  let responded = false;
  const safeRespond = (payload) => {
    if (responded) return;
    responded = true;
    try {
      sendResponse(payload);
    } catch {
      // Sender tab navigated, closed, or port disconnected; swallow cleanly.
    }
  };

  // Hard ceiling for enrichment messages so Chrome never kills an unclosed message channel
  const safetyWatchdog =
    message.type === "VOICEL_ENRICH_WEBSITE" ||
    message.type === "VOICEL_ENRICH_BATCH"
      ? setTimeout(() => {
          safeRespond({
            ok: false,
            timedOut: true,
            email: "",
            emails: [],
            phones: [],
            socials: {},
          });
        }, 10500)
      : null;

  (async () => {
    try {
      switch (message.type) {
        case "VOICEL_GET_STATE": {
          const state = await chrome.storage.local.get(DEFAULT_SETTINGS);
          safeRespond({ ok: true, ...state });
          break;
        }

        case "VOICEL_SAVE_SETTINGS": {
          const allowedKeys = [
            "voicelBaseUrl",
            "selectedWorkspaceId",
            "voicelTheme",
            "enrichWebsites",
            "targetLeadCap",
            "voicelToken",
            "voicelLastListName",
            "voicelLastPlatform",
          ];
          const patch = {};
          for (const key of allowedKeys) {
            if (message[key] !== undefined) {
              patch[key] = message[key];
            } else if (
              message.settings &&
              message.settings[key] !== undefined
            ) {
              patch[key] = message.settings[key];
            }
          }
          if (typeof patch.voicelBaseUrl === "string") {
            patch.voicelBaseUrl = patch.voicelBaseUrl.trim().replace(/\/$/, "");
          }
          await chrome.storage.local.set(patch);
          const updated = await chrome.storage.local.get(DEFAULT_SETTINGS);
          safeRespond({ ok: true, ...updated });
          break;
        }

        case "VOICEL_SYNC_AUTH_TOKEN": {
          const parsedToken = parseSupabaseTokenValue(message.rawToken || "");
          if (parsedToken) {
            const updates = { voicelToken: parsedToken };
            if (message.originUrl) {
              updates.voicelBaseUrl = String(message.originUrl).replace(
                /\/$/,
                ""
              );
            }
            await chrome.storage.local.set(updates);
            const session = await syncVoicelSession(updates.voicelBaseUrl);
            safeRespond(session);
          } else {
            safeRespond({ ok: false, error: "No valid token found" });
          }
          break;
        }

        case "VOICEL_SYNC_SESSION": {
          const result = await syncVoicelSession(message.baseUrl);
          safeRespond(result);
          break;
        }

        case "VOICEL_FETCH_MAPS_RPC_PAGE": {
          const pageResult = await fetchGoogleMapsRpcPage(message);
          safeRespond(pageResult);
          break;
        }

        case "VOICEL_ENRICH_WEBSITE": {
          const enriched = await enrichWebsiteUrl(
            message.url || message.website || ""
          );
          safeRespond(enriched);
          break;
        }

        case "VOICEL_ENRICH_BATCH": {
          const urls = Array.isArray(message.urls)
            ? message.urls.filter((url) => typeof url === "string")
            : [];
          const results = await Promise.all(
            urls.slice(0, 12).map((url) => enrichWebsiteUrl(url))
          );
          safeRespond({ ok: true, results });
          break;
        }

        case "VOICEL_UPDATE_QUEUE": {
          const leads = Array.isArray(message.leads) ? message.leads : [];
          const patch = { voicelLeadQueue: leads };
          if (message.listName !== undefined) {
            patch.voicelLastListName = String(message.listName);
          }
          if (message.sourcePlatform !== undefined) {
            patch.voicelLastPlatform = String(message.sourcePlatform);
          }
          await chrome.storage.local.set(patch);
          updateBadgeCount(leads.length);
          safeRespond({ ok: true, count: leads.length });
          break;
        }

        case "VOICEL_CLEAR_QUEUE": {
          await chrome.storage.local.set({ voicelLeadQueue: [] });
          updateBadgeCount(0);
          safeRespond({ ok: true, count: 0 });
          break;
        }

        case "VOICEL_IMPORT_LEADS": {
          const importResult = await importLeadsToVoicel(message);
          safeRespond(importResult);
          break;
        }

        case "VOICEL_OPEN_SEARCH": {
          const targetUrl = buildPlatformSearchUrl(
            message.platform,
            message.keyword
          );
          const tab = await chrome.tabs.create({
            url: targetUrl,
            active: true,
          });
          safeRespond({ ok: true, tabId: tab.id, url: targetUrl });
          break;
        }

        case "VOICEL_START_CHLOE_MISSION": {
          const started = await startChloeAutonomousMission(
            message.payload || message
          );
          safeRespond(started);
          break;
        }

        case "VOICEL_GET_CHLOE_TAB_MISSION": {
          const state = await chrome.storage.local.get(DEFAULT_SETTINGS);
          const m = state.chloeMission;
          const tabId = sender && sender.tab ? sender.tab.id : null;
          if (m && m.active && tabId && m.workerTabId === tabId) {
            safeRespond({ ok: true, isChloeWorker: true, mission: m });
          } else {
            safeRespond({ ok: true, isChloeWorker: false, mission: null });
          }
          break;
        }

        case "VOICEL_CHLOE_STEP_FINISHED": {
          const tabId = sender && sender.tab ? sender.tab.id : null;
          const nextRes = await advanceChloeAutonomousMission(message, tabId);
          safeRespond(nextRes);
          break;
        }

        default:
          safeRespond({
            ok: false,
            error: `Unknown message type: ${message.type}`,
          });
      }
    } catch (err) {
      safeRespond({
        ok: false,
        error: err instanceof Error ? err.message : "Background worker error",
      });
    } finally {
      if (safetyWatchdog) clearTimeout(safetyWatchdog);
    }
  })();

  return true;
});