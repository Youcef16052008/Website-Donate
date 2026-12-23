import "server-only";
import { cookies, headers } from "next/headers";

/**
 * Set by the proxy when the app is loaded inside another site's frame (an
 * embedded preview, for example). Browsers only keep a framed site's cookies
 * when they are SameSite=None, Secure and Partitioned.
 */
export const EMBED_COOKIE = "ajas_embed";

const LOCAL_HOST = /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.)/;

/** The address the visitor sees, e.g. "https://club.example". */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host")?.split(",")[0].trim() || h.get("host") || "localhost:3000";
  // Public hosts are always HTTPS, even when a proxy in between forgets to say so.
  const protocol = LOCAL_HOST.test(host) ? (h.get("x-forwarded-proto")?.split(",")[0].trim() ?? "http") : "https";
  return `${protocol}://${host}`;
}

/** Base for links that leave the site: QR codes, PDFs and WhatsApp messages. */
export async function baseUrl(): Promise<string> {
  const configured = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  return configured || requestOrigin();
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

/** Cookie attributes that work both on the site itself and inside an embedded preview. */
export async function cookieOptions(maxAgeSeconds: number, httpOnly = true) {
  const embedded = (await cookies()).has(EMBED_COOKIE);
  return {
    httpOnly,
    path: "/",
    maxAge: maxAgeSeconds,
    secure: embedded || (await requestOrigin()).startsWith("https://"),
    sameSite: embedded ? ("none" as const) : ("lax" as const),
    ...(embedded ? { partitioned: true } : {}),
  };
}
