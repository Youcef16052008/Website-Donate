import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE, LOCALE_HEADER } from "@/lib/i18n";

const ADMIN_COOKIE = "ajas_team";
const EMBED_COOKIE = "ajas_embed";
const YEAR = 365 * 24 * 60 * 60;

/**
 * Runs before every page. It only does quick checks: the real permission check
 * happens in src/lib/auth.ts, next to the data, on every page and action.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !request.cookies.has(ADMIN_COOKIE)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const headers = new Headers(request.headers);

  // Only this proxy may set the language header.
  headers.delete(LOCALE_HEADER);
  const linkLocale = searchParams.get("lang");
  if (isLocale(linkLocale)) headers.set(LOCALE_HEADER, linkLocale);

  // Next.js rejects server actions when the Origin and Host differ, which also
  // happens behind reverse proxies that rewrite Host. "Sec-Fetch-Site:
  // same-origin" is written by the browser and cannot be forged by another
  // site, so when it is present the Origin is the real public host.
  const origin = request.headers.get("origin");
  const sameOriginAction =
    request.headers.has("next-action") && request.headers.get("sec-fetch-site") === "same-origin";
  if (sameOriginAction && origin?.startsWith("http")) {
    headers.set("x-forwarded-host", new URL(origin).host);
  }

  const response = NextResponse.next({ request: { headers } });
  const framed = request.headers.get("sec-fetch-dest") === "iframe";
  const embedded = framed || request.cookies.has(EMBED_COOKIE);

  if (framed) {
    response.cookies.set(EMBED_COOKIE, "1", {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "none",
      partitioned: true,
    });
  }

  if (isLocale(linkLocale)) {
    response.cookies.set(LOCALE_COOKIE, linkLocale, {
      path: "/",
      maxAge: YEAR,
      sameSite: embedded ? "none" : "lax",
      secure: embedded || request.nextUrl.protocol === "https:",
      ...(embedded ? { partitioned: true } : {}),
    });
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/health|images/|icons/|brand/|sw\\.js|manifest\\.json|offline\\.html|og\\.jpg|icon\\.png|apple-icon\\.png|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)",
  ],
};
