import { NextRequest, NextResponse } from "next/server";

const RESERVED_SLUGS = new Set([
  "www",
  "app",
  "api",
  "admin",
  "founder",
  "mail",
  "support",
  "billing",
  "voicel",
]);

function slugFromHost(hostHeader: string): string | null {
  const hostname = hostHeader.split(",")[0].trim().toLowerCase();
  if (!hostname) return null;

  if (hostname.endsWith(".localhost")) {
    const subdomain = hostname.replace(/\.localhost$/, "");
    return subdomain && !RESERVED_SLUGS.has(subdomain) ? subdomain : null;
  }

  if (hostname.endsWith(".localhost:3000")) {
    const subdomain = hostname.replace(/\.localhost:3000$/, "");
    return subdomain && !RESERVED_SLUGS.has(subdomain) ? subdomain : null;
  }

  if (hostname.endsWith(".vercel.app")) return null;
  if (hostname === "voicel.xyz" || hostname === "www.voicel.xyz") return null;

  if (hostname.endsWith(".voicel.xyz")) {
    const subdomain = hostname.slice(0, -".voicel.xyz".length);
    if (!subdomain || subdomain.includes(".")) return null;
    if (RESERVED_SLUGS.has(subdomain)) return null;
    return subdomain;
  }

  return null;
}

export function proxy(req: NextRequest) {
  const url = req.nextUrl;
  const publicFastPath =
    url.pathname.startsWith("/_next/") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/p/") ||
    url.pathname.startsWith("/book/") ||
    url.pathname.startsWith("/room/");
  if (publicFastPath) return NextResponse.next();
  const wlParam = url.searchParams.get("wl");

  if (wlParam === "off") {
    const response = NextResponse.next();
    response.cookies.delete("voicel_wl_slug");
    return response;
  }

  let slug: string | null = null;
  if (wlParam) {
    const clean = wlParam
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    if (clean && !RESERVED_SLUGS.has(clean)) slug = clean;
  }

  if (!slug) {
    slug =
      slugFromHost(req.headers.get("host") || "") ||
      req.cookies.get("voicel_wl_slug")?.value ||
      null;
  }

  const safeSlug =
    slug &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    !RESERVED_SLUGS.has(slug)
      ? slug
      : null;

  if (!safeSlug) {
    return NextResponse.next();
  }

  const response =
    wlParam && safeSlug
      ? (() => {
          const next = NextResponse.next();
          next.cookies.set("voicel_wl_slug", safeSlug, {
            path: "/",
            sameSite: "lax",
            maxAge: 60 * 60 * 24 * 30,
          });
          return next;
        })()
      : NextResponse.next();

  response.headers.set("x-wl-slug", safeSlug);

  if (url.pathname === "/") {
    const loginUrl = url.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = wlParam ? url.search : "";
    const redirect = NextResponse.redirect(loginUrl);
    redirect.cookies.set("voicel_wl_slug", safeSlug, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });
    redirect.headers.set("x-wl-slug", safeSlug);
    return redirect;
  }

  return response;
}
