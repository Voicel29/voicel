"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface WhiteLabelBrand {
  slug: string;
  brandName: string;
  logoUrl: string | null;
  accentHex: string;
  supportEmail: string | null;
  hideVoicelBranding: boolean;
  allowClientWalletTopup: boolean;
}

interface WhiteLabelContextValue {
  brand: WhiteLabelBrand | null;
  isWhiteLabeled: boolean;
  refreshBrand: () => Promise<void>;
}

const WhiteLabelContext = createContext<WhiteLabelContextValue | null>(null);

export function WhiteLabelProvider({ children }: { children: React.ReactNode }) {
  const [brand, setBrand] = useState<WhiteLabelBrand | null>(null);

  const refreshBrand = useCallback(async () => {
    if (typeof window === "undefined") return;

    const cookieSlug = document.cookie
      .split("; ")
      .find((item) => item.startsWith("voicel_wl_slug="))
      ?.split("=")[1];
    const querySlug = new URLSearchParams(window.location.search).get("wl");
    const host = window.location.hostname.toLowerCase();
    const subdomain =
      host.endsWith(".localhost") || host.endsWith(".voicel.xyz")
        ? host.split(".")[0]
        : "";
    const customDomain =
      host &&
      host !== "localhost" &&
      host !== "voicel.xyz" &&
      !host.endsWith(".localhost") &&
      !host.endsWith(".voicel.xyz") &&
      !host.endsWith(".vercel.app")
        ? host
        : "";
    const candidate =
      querySlug && querySlug !== "off"
        ? querySlug
        : cookieSlug || subdomain || customDomain;

    if (!candidate && !customDomain) {
      setBrand(null);
      return;
    }

    try {
      const resolveUrl =
        candidate && candidate !== customDomain
          ? `/api/white-label/resolve?wl=${encodeURIComponent(candidate)}`
          : "/api/white-label/resolve";
      const response = await fetch(resolveUrl, { cache: "no-store" });
      const data = (await response.json().catch(() => ({}))) as {
        brand?: WhiteLabelBrand | null;
      };
      setBrand(data.brand || null);
    } catch {
      setBrand(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) void refreshBrand();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [refreshBrand]);

  const value = useMemo(
    () => ({
      brand,
      isWhiteLabeled: Boolean(brand),
      refreshBrand,
    }),
    [brand, refreshBrand]
  );

  return (
    <WhiteLabelContext.Provider value={value}>
      {children}
    </WhiteLabelContext.Provider>
  );
}

export function useWhiteLabel(): WhiteLabelContextValue {
  const context = useContext(WhiteLabelContext);
  if (!context) {
    throw new Error(
      "useWhiteLabel must be used inside <WhiteLabelProvider>"
    );
  }
  return context;
}
