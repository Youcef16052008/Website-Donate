/*
 * Service worker: makes the app installable and keeps it useful without signal.
 *
 * - Pages come from the network first; the last copy is used only when offline.
 * - The member card is saved on purpose (see "keep-card") so check-in works anywhere.
 * - Team pages (/admin) are never stored: they contain phone numbers.
 */
const VERSION = "v1";
const PAGES = `ajas-pages-${VERSION}`;
const ASSETS = `ajas-assets-${VERSION}`;
const IMAGES = `ajas-images-${VERSION}`;
const CARD = "ajas-card";
const KEEP = [PAGES, ASSETS, IMAGES, CARD];

const OFFLINE_PAGE = "/offline.html";
const PUBLIC_PAGE = /^\/(?:|missions(?:\/[0-9a-f-]{36})?|join|verify)$/;
const MAX_IMAGES = 60;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(ASSETS)
      .then((cache) => cache.addAll([OFFLINE_PAGE, "/brand/logo.svg", "/icons/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith("ajas-") && !KEEP.includes(name)).map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api/health")) return;

  if (request.mode === "navigate") {
    event.respondWith(openPage(request, url));
  } else if (url.pathname.startsWith("/_next/static/") || /^\/(?:brand|icons)\//.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
  } else if (/^\/(?:_next\/image|images\/|api\/media\/)/.test(url.pathname)) {
    event.respondWith(imageFromCacheThenNetwork(event, request));
  }
});

async function openPage(request, url) {
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic" && PUBLIC_PAGE.test(url.pathname)) {
      const copy = response.clone();
      caches.open(PAGES).then((cache) => cache.put(url.pathname, copy));
    }
    return response;
  } catch {
    const card = url.pathname === "/member" ? await (await caches.open(CARD)).match("/member") : undefined;
    return (
      card ?? (await (await caches.open(PAGES)).match(url.pathname)) ?? (await caches.match(OFFLINE_PAGE)) ?? Response.error()
    );
  }
}

/** Build files have a unique name per version, so a stored copy is always right. */
async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const stored = await cache.match(request);
  if (stored) return stored;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function imageFromCacheThenNetwork(event, request) {
  const cache = await caches.open(IMAGES);
  const stored = await cache.match(request);
  const refresh = fetch(request).then(async (response) => {
    if (response.ok) {
      await cache.put(request, response.clone());
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_IMAGES)).map((key) => cache.delete(key)));
    }
    return response;
  });
  if (!stored) return refresh;
  event.waitUntil(refresh.catch(() => undefined));
  return stored;
}

self.addEventListener("message", (event) => {
  const reply = (ok) => event.ports[0]?.postMessage({ ok });
  if (event.data?.type === "keep-card") {
    event.waitUntil(keepCard().then(reply, () => reply(false)));
  }
  if (event.data?.type === "forget-card") {
    event.waitUntil(caches.delete(CARD).then(() => reply(true)));
  }
});

/** Stores the card page together with the styles, scripts and fonts it needs. */
async function keepCard() {
  const response = await fetch("/member", { credentials: "same-origin", cache: "no-store" });
  if (!response.ok || response.redirected) return false;

  const html = await response.clone().text();
  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+/g) ?? []);
  const assets = await caches.open(ASSETS);
  await Promise.all(
    [...files].map(async (file) => {
      if (!(await assets.match(file))) await assets.add(file).catch(() => undefined);
    }),
  );
  await (await caches.open(CARD)).put("/member", response);
  return true;
}
