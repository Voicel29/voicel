"use client";

import { useEffect } from "react";

export type SignupChannelKey =
  | "cold_call"
  | "six_channel_blitz"
  | "build_in_public"
  | "chrome_organic"
  | "referral"
  | "founder_sms";

export interface StoredAttribution {
  inferredChannel: SignupChannelKey;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referralCode: string;
  referrerUrl: string;
  landingPath: string;
  capturedAt: string;
}

const STORAGE_KEY = "voicel_first_touch_attribution";
const COOKIE_KEY = "voicel_ft_attr";

export function inferChannelFromParams(input: {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referralCode: string;
  referrerUrl: string;
}): SignupChannelKey {
  const combined =
    `${input.utmSource} ${input.utmMedium} ${input.utmCampaign} ${input.referrerUrl}`.toLowerCase();

  if (input.referralCode || combined.includes("referral") || combined.includes("partner")) {
    return "referral";
  }
  if (combined.includes("cold_call") || combined.includes("dialer") || combined.includes("outbound_call")) {
    return "cold_call";
  }
  if (
    combined.includes("founder_sms") ||
    combined.includes("7028612056") ||
    combined.includes("text_founder")
  ) {
    return "founder_sms";
  }
  if (
    combined.includes("blitz") ||
    combined.includes("whatsapp") ||
    combined.includes("ig_dm") ||
    combined.includes("instagram") ||
    combined.includes("tiktok") ||
    combined.includes("facebook")
  ) {
    return "six_channel_blitz";
  }
  if (
    combined.includes("youtube") ||
    combined.includes("youtu.be") ||
    combined.includes("twitter") ||
    combined.includes("x.com") ||
    combined.includes("t.co") ||
    combined.includes("linkedin") ||
    combined.includes("build_in_public")
  ) {
    return "build_in_public";
  }
  return "chrome_organic";
}

function readCookieValue(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name.replace(/[.$?*|{}()[\]\\/+^]/g, "\\$&")}=([^;]*)`)
  );
  return match ? decodeURIComponent(match[1]) : "";
}

export function readStoredAttribution(): StoredAttribution | null {
  if (typeof window === "undefined") return null;

  try {
    const rawLocal = window.localStorage.getItem(STORAGE_KEY);
    if (rawLocal) {
      return JSON.parse(rawLocal) as StoredAttribution;
    }
  } catch {
    // Fallback to cookie below
  }

  try {
    const rawCookie = readCookieValue(COOKIE_KEY);
    if (rawCookie) {
      return JSON.parse(rawCookie) as StoredAttribution;
    }
  } catch {
    // Ignore malformed cookie
  }

  return null;
}

export default function AttributionTracker() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const utmSource = (params.get("utm_source") || "").trim();
      const utmMedium = (params.get("utm_medium") || "").trim();
      const utmCampaign = (params.get("utm_campaign") || "").trim();
      const referralCode = (params.get("ref") || params.get("via") || "").trim();

      const rawReferrer = (document.referrer || "").trim();
      const isInternalReferrer =
        rawReferrer.includes(window.location.hostname) ||
        rawReferrer.includes("voicel.xyz") ||
        rawReferrer.includes("localhost:3000");
      const externalReferrer = isInternalReferrer ? "" : rawReferrer;

      const existing = readStoredAttribution();
      const hasNewUrlSignals = Boolean(
        utmSource || utmMedium || utmCampaign || referralCode
      );

      // Keep first-touch attribution unless explicit new UTM/ref tags arrive
      if (existing && !hasNewUrlSignals) {
        return;
      }

      const payload: StoredAttribution = {
        inferredChannel: inferChannelFromParams({
          utmSource: utmSource || existing?.utmSource || "",
          utmMedium: utmMedium || existing?.utmMedium || "",
          utmCampaign: utmCampaign || existing?.utmCampaign || "",
          referralCode: referralCode || existing?.referralCode || "",
          referrerUrl: externalReferrer || existing?.referrerUrl || "",
        }),
        utmSource: utmSource || existing?.utmSource || "",
        utmMedium: utmMedium || existing?.utmMedium || "",
        utmCampaign: utmCampaign || existing?.utmCampaign || "",
        referralCode: referralCode || existing?.referralCode || "",
        referrerUrl: externalReferrer || existing?.referrerUrl || "",
        landingPath: existing?.landingPath || window.location.pathname,
        capturedAt: existing?.capturedAt || new Date().toISOString(),
      };

      const serialized = JSON.stringify(payload);
      window.localStorage.setItem(STORAGE_KEY, serialized);

      const maxAgeSeconds = 60 * 60 * 24 * 90; // 90 days
      document.cookie = `${COOKIE_KEY}=${encodeURIComponent(
        serialized
      )}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
    } catch {
      // Never disrupt marketing page rendering if storage is restricted
    }
  }, []);

  return null;
}