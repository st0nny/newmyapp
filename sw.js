const APP_CACHE = "powerhome-app-v107";
const CDN_CACHE = "powerhome-cdn-v4";
const IMG_CACHE = "powerhome-img-v4";
const KEEP_CACHES = new Set([APP_CACHE, CDN_CACHE, IMG_CACHE]);

const PRECACHE_URLS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "fanfic-icon.svg",
  "style.css?v=79",
  "app-0-native.js?v=16",
  "app-1-core.js?v=26",
  "app-2-ui.js?v=54",
  "app-3-watched.js?v=7",
  "app-4-bookmark.js?v=2",
  "app-5-todo.js?v=3",
  "app-6-calendar.js?v=6",
  "app-7-military.js?v=12",
  "app-8-fanfic.js?v=56",
  "app-9-boot.js?v=3",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(APP_CACHE)
      .then((c) => Promise.all(PRECACHE_URLS.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP_CACHES.has(k)).map((k) => caches.delete(k))))
      .then(() => clients.claim())
  );
});

function trimCache(cacheName, maxEntries) {
  caches.open(cacheName).then((c) =>
    c.keys().then((keys) => {
      if (keys.length <= maxEntries) return;
      const excess = keys.slice(0, keys.length - maxEntries);
      return Promise.all(excess.map((k) => c.delete(k)));
    })
  ).catch(() => {});
}

function isCacheableRes(res) {
  return res && (res.status === 200 || res.type === "opaque");
}

function swr(e, cacheName, fallbackShell) {
  const req = e.request;
  e.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(req);
    const netPromise = fetch(req).then((res) => {
      const ct = (res && res.headers && res.headers.get("content-type")) || "";
      const badScript = req.destination === "script" && ct && !/javascript/i.test(ct);
      if (isCacheableRes(res) && !badScript) cache.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);

    if (cached) {
      e.waitUntil(netPromise);
      return cached;
    }
    const netRes = await netPromise;
    if (netRes) return netRes;
    if (fallbackShell) {
      return (await cache.match("index.html")) || (await cache.match("./"));
    }
    return Response.error();
  })());
}

function cacheFirst(e, cacheName, maxEntries) {
  const req = e.request;
  e.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (isCacheableRes(res)) {
        await cache.put(req, res.clone());
        if (maxEntries) trimCache(cacheName, maxEntries);
      }
      return res;
    } catch (_err) {
      return cached || Response.error();
    }
  })());
}

function networkFirst(e, cacheName) {
  const req = e.request;
  e.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const res = await fetch(req, { cache: "no-cache" });
      if (isCacheableRes(res)) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (_err) {
      return (await cache.match(req)) || (await cache.match("index.html")) || (await cache.match("./")) || Response.error();
    }
  })());
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  let u;
  try {
    u = new URL(e.request.url);
  } catch (_err) {
    return;
  }

  // Never intercept API calls or Firebase dynamic Auth/Firestore endpoints
  if (u.origin === location.origin) {
    if (u.pathname.indexOf("/api/") >= 0 || u.pathname.indexOf("/__/") >= 0 || /\/config\.js$/i.test(u.pathname)) return;
    const isNav = e.request.mode === "navigate";
    if (isNav) networkFirst(e, APP_CACHE);
    else swr(e, APP_CACHE, false);
    return;
  }

  const host = u.hostname;
  const isCdnAsset =
    (host === "www.gstatic.com" && u.pathname.indexOf("/firebasejs/") >= 0) ||
    host === "cdn.jsdelivr.net" ||
    host === "cdnjs.cloudflare.com" ||
    host === "fonts.googleapis.com" ||
    host === "fonts.gstatic.com";

  if (isCdnAsset) {
    if (host === "fonts.googleapis.com" || (host === "cdn.jsdelivr.net" && /\.css$/i.test(u.pathname))) {
      swr(e, CDN_CACHE, false);
    } else {
      cacheFirst(e, CDN_CACHE, 80);
    }
    return;
  }

  const isMediaImage =
    host === "image.tmdb.org" ||
    host.endsWith(".kakaocdn.net") ||
    host === "kakaocdn.net" ||
    e.request.destination === "image";

  if (isMediaImage) {
    cacheFirst(e, IMG_CACHE, 220);
  }
});

// FCM 푸시(data 메시지) 수신 -> 알림 표시
self.addEventListener("push", (e) => {
  let j = {};
  try { j = e.data.json(); } catch (_x) {}
  const d = j.data || j.notification || j;
  e.waitUntil(
    self.registration.showNotification(d.title || "나의 공간", {
      body: d.body || "",
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: d.title,
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((l) => (l.length ? l[0].focus() : clients.openWindow("./")))
  );
});
