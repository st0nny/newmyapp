const express = require("express");
const path = require("path");
const fs = require("fs");
const zlib = require("zlib");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";
const ROOT = __dirname;

const PUBLIC_FILES = new Set([
  "/index.html",
  "/404.html",
  "/manifest.webmanifest",
  "/sw.js",
  "/icon-192.png",
  "/icon-512.png",
  "/fanfic-icon.svg",
]);

const MIME_TYPES = {
  ".html": "text/html; charset=UTF-8",
  ".js": "application/javascript; charset=UTF-8",
  ".css": "text/css; charset=UTF-8",
  ".webmanifest": "application/manifest+json; charset=UTF-8",
  ".json": "application/json; charset=UTF-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=UTF-8",
};

const assetCache = new Map();

// style.css, app-*.js는 목록에 따로 적지 않아도 내려줌
const isAppAsset = (p) => p === "/style.css" || /^\/app-[\w-]+\.js$/.test(p);

// 파일 내용이 바뀌면 값이 바뀌는 버전 (직접 올릴 필요 없음)
function buildVersion() {
  const hash = crypto.createHash("sha1");
  fs.readdirSync(ROOT).filter((f) => isAppAsset("/" + f)).sort()
    .forEach((f) => hash.update(f).update(fs.readFileSync(path.join(ROOT, f))));
  return hash.digest("hex").slice(0, 10);
}

function getCachedAsset(filePath) {
  const st = fs.statSync(filePath);
  const prev = assetCache.get(filePath);
  const name = path.basename(filePath);
  const stamped = name === "index.html" || name === "404.html" || name === "sw.js";
  const version = stamped ? buildVersion() : "";
  if (prev && prev.mtimeMs === st.mtimeMs && prev.size === st.size && prev.version === version) {
    return prev;
  }
  let raw = fs.readFileSync(filePath);
  if (stamped) {
    let text = raw.toString("utf8").replace(/\?v=\w+/g, "?v=" + version);
    if (name === "sw.js") text = text.replace(/powerhome-app-v\w+/, "powerhome-app-v" + version);
    raw = Buffer.from(text);
  }
  const ext = path.extname(filePath).toLowerCase();
  const compressible = ext === ".html" || ext === ".js" || ext === ".css" || ext === ".webmanifest" || ext === ".json" || ext === ".svg";
  const gzip = compressible ? zlib.gzipSync(raw, { level: 6 }) : null;
  const etag = '"' + crypto.createHash("sha1").update(raw).digest("hex").slice(0, 16) + '"';
  const entry = { version, mtimeMs: st.mtimeMs, size: st.size, raw, gzip, etag, contentType: MIME_TYPES[ext] || "application/octet-stream" };
  assetCache.set(filePath, entry);
  return entry;
}

function acceptsGzip(req) {
  return /\bgzip\b/i.test(String(req.headers["accept-encoding"] || ""));
}

function sendAsset(req, res, filePath, cacheControl) {
  let entry;
  try {
    entry = getCachedAsset(filePath);
  } catch (_err) {
    return res.status(404).send("Not found");
  }
  res.setHeader("Content-Type", entry.contentType);
  res.setHeader("Cache-Control", cacheControl);
  res.setHeader("ETag", entry.etag);
  if (entry.gzip) {
    res.setHeader("Vary", "Accept-Encoding");
  }
  if (req.headers["if-none-match"] === entry.etag) {
    return res.status(304).end();
  }
  if (entry.gzip && acceptsGzip(req)) {
    res.setHeader("Content-Encoding", "gzip");
    return res.send(entry.gzip);
  }
  return res.send(entry.raw);
}

const jwkCache = { keys: null, exp: 0 };

function b64urlToBuf(s) {
  const norm = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(norm, "base64");
}

async function getFirebaseJwks() {
  if (jwkCache.keys && Date.now() < jwkCache.exp) return jwkCache.keys;
  const res = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if (!res.ok) throw new Error("Failed to fetch JWKs");
  const data = await res.json();
  jwkCache.keys = Array.isArray(data && data.keys) ? data.keys : [];
  jwkCache.exp = Date.now() + 3600 * 1000;
  return jwkCache.keys;
}

async function verifyFirebaseUser(req) {
  try {
    const authHdr = String(req.headers.authorization || "");
    const token = authHdr.replace(/^Bearer\s+/i, "").trim();
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const head = JSON.parse(b64urlToBuf(parts[0]).toString("utf8"));
    const body = JSON.parse(b64urlToBuf(parts[1]).toString("utf8"));
    const projectId = (process.env.FIREBASE_PROJECT_ID || "myapp-80b2a").trim();
    const now = Math.floor(Date.now() / 1000);
    if (head.alg !== "RS256" || body.aud !== projectId) return false;
    if (body.iss !== `https://securetoken.google.com/${projectId}`) return false;
    if (!(body.exp > now) || !body.sub) return false;
    const allowedUid = (process.env.ALLOWED_UID || "").trim();
    if (allowedUid && body.sub !== allowedUid) return false;
    const keys = await getFirebaseJwks();
    const jwk = keys.find((k) => k && k.kid === head.kid);
    if (!jwk) return false;
    const pubKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(`${parts[0]}.${parts[1]}`);
    return verifier.verify(pubKey, b64urlToBuf(parts[2]));
  } catch (_err) {
    return false;
  }
}

function getCloudinaryCfg() {
  const cloud = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const secret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  return { cloud, apiKey, secret, ready: Boolean(cloud && apiKey && secret) };
}

function extractCloudinaryPublicId(rawUrl, cloud) {
  const s = String(rawUrl || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (!/^res\.cloudinary\.com$/i.test(u.hostname)) return "";
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts[0] !== cloud || parts[1] !== "image" || parts[2] !== "upload") return "";
    let rest = parts.slice(3);
    while (rest.length && (rest[0].includes(",") || /^[a-z]{1,3}_[^/]+$/i.test(rest[0]))) {
      rest.shift();
    }
    if (rest.length && /^v\d+$/i.test(rest[0])) rest.shift();
    if (!rest.length) return "";
    const joined = decodeURIComponent(rest.join("/")).replace(/\.[a-z0-9]+$/i, "");
    if (!/^(fanfic|media|mark|dday|cp|common)\/[a-z0-9._-]+$/i.test(joined)) return "";
    return joined;
  } catch (_err) {
    return "";
  }
}

function getPreviewBuildTime(fallbackBuildTime) {
  try {
    const names = fs.readdirSync(ROOT).filter((name) =>
      /^(index\.html|404\.html|sw\.js|style\.css|server\.js|app-[0-9]+-.*\.js)$/.test(name)
    );
    let latestMs = 0;
    for (const name of names) {
      const st = fs.statSync(path.join(ROOT, name));
      if (st && st.mtimeMs > latestMs) latestMs = st.mtimeMs;
    }
    if (latestMs > 0) return new Date(latestMs).toISOString();
  } catch (_err) {}
  return fallbackBuildTime;
}

app.get("/config.js", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Accept-Encoding");
  const hasLocalCloudinary = getCloudinaryCfg().ready;
  let fallbackBuildTime = "";
  let fallbackApiBase = "";
  let rawLocal = "";
  try {
    rawLocal = fs.readFileSync(path.join(ROOT, "config.js"), "utf8");
    const m = rawLocal.match(/buildTime\s*:\s*["']([^"']+)["']/);
    if (m) fallbackBuildTime = m[1];
    const mApi = rawLocal.match(/apiBase\s*:\s*["']([^"']+)["']/);
    if (mApi) fallbackApiBase = mApi[1];
  } catch (_err) {}
  const apiBase = (process.env.API_BASE || fallbackApiBase || "").trim();
  const previewBuildTime = getPreviewBuildTime(fallbackBuildTime);
  if (!process.env.FIREBASE_API_KEY) {
    const extra = { hasLocalCloudinary, isPreview: true, buildTime: previewBuildTime };
    if (apiBase) extra.apiBase = apiBase;
    const patched = `${rawLocal}\nwindow.__APP_CONFIG__ = Object.assign({}, window.__APP_CONFIG__ || {}, ${JSON.stringify(extra)});\n`;
    res.setHeader("Content-Type", "application/javascript; charset=UTF-8");
    if (acceptsGzip(req)) {
      res.setHeader("Content-Encoding", "gzip");
      return res.send(zlib.gzipSync(patched));
    }
    return res.send(patched);
  }
  const cfg = {
    firebase: {
      apiKey: process.env.FIREBASE_API_KEY,
      authDomain: process.env.FIREBASE_AUTH_DOMAIN || "",
      projectId: process.env.FIREBASE_PROJECT_ID || "",
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "",
      appId: process.env.FIREBASE_APP_ID || "",
    },
    vapidKey: process.env.FIREBASE_VAPID_KEY || "",
    apiBase,
    hasTmdb: Boolean(process.env.TMDB_API_KEY),
    hasKakao: Boolean(process.env.KAKAO_REST_API_KEY),
    hasLocalCloudinary,
    isPreview: true,
    buildTime: previewBuildTime,
  };
  const body = `window.__APP_CONFIG__=${JSON.stringify(cfg)};`;
  res.setHeader("Content-Type", "application/javascript; charset=UTF-8");
  if (acceptsGzip(req)) {
    res.setHeader("Content-Encoding", "gzip");
    return res.send(zlib.gzipSync(body));
  }
  res.send(body);
});

app.post("/api/cloudinary/upload", express.json({ limit: "25mb" }), async (req, res) => {
  if (!(await verifyFirebaseUser(req))) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const { cloud, apiKey, secret, ready } = getCloudinaryCfg();
  if (!ready) {
    return res.status(503).json({ error: "Cloudinary secrets missing" });
  }
  const file = String((req.body && req.body.file) || "");
  if (!/^(https?:\/\/|data:image\/)/i.test(file)) {
    return res.status(400).json({ error: "Invalid file" });
  }
  const rawFolder = String((req.body && req.body.folder) || "").trim().toLowerCase();
  const folder = /^(fanfic|media|mark|dday|cp|common)$/.test(rawFolder) ? rawFolder : "fanfic";
  const publicId = `${folder}/${crypto.randomUUID()}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = crypto
    .createHash("sha1")
    .update(`public_id=${publicId}&timestamp=${timestamp}${secret}`)
    .digest("hex");
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("public_id", publicId);
  form.append("timestamp", timestamp);
  form.append("signature", signature);
  try {
    const upRes = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`, {
      method: "POST",
      body: form,
    });
    const data = await upRes.json().catch(() => ({}));
    if (!upRes.ok || !data.secure_url) {
      return res.status(502).json({ error: (data.error && data.error.message) || "Upload failed" });
    }
    return res.json({ secure_url: data.secure_url });
  } catch (_err) {
    return res.status(502).json({ error: "Failed to reach Cloudinary" });
  }
});

app.post("/api/cloudinary/delete", express.json({ limit: "2mb" }), async (req, res) => {
  if (!(await verifyFirebaseUser(req))) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const { cloud, apiKey, secret, ready } = getCloudinaryCfg();
  if (!ready) {
    return res.status(503).json({ error: "Cloudinary secrets missing" });
  }
  const urls = Array.isArray(req.body && req.body.urls) ? req.body.urls : [];
  const publicIds = [...new Set(urls.map((u) => extractCloudinaryPublicId(u, cloud)).filter(Boolean))].slice(0, 60);
  if (!publicIds.length) {
    return res.json({ deleted: 0 });
  }
  let deleted = 0;
  for (const publicId of publicIds) {
    try {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = crypto
        .createHash("sha1")
        .update(`invalidate=true&public_id=${publicId}&timestamp=${timestamp}${secret}`)
        .digest("hex");
      const form = new FormData();
      form.append("public_id", publicId);
      form.append("invalidate", "true");
      form.append("api_key", apiKey);
      form.append("timestamp", timestamp);
      form.append("signature", signature);
      const delRes = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/destroy`, {
        method: "POST",
        body: form,
      });
      if (delRes.ok) deleted++;
    } catch (_err) {}
  }
  return res.json({ deleted });
});

app.get("/api/tmdb/search", async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "TMDB_API_KEY is not configured", results: [] });
  }
  const q = String(req.query.query || "").trim();
  if (!q) {
    return res.json({ results: [] });
  }
  try {
    const url = `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(apiKey)}&language=ko-KR&query=${encodeURIComponent(q)}`;
    const upstream = await fetch(url);
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Failed to reach TMDB API", results: [] });
  }
});

app.get("/api/tmdb/tv", async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "TMDB_API_KEY is not configured" });
  }
  const id = String(req.query.id || "").trim();
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ error: "Invalid TV id" });
  }
  try {
    const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${encodeURIComponent(apiKey)}&language=ko-KR&append_to_response=credits`;
    const upstream = await fetch(url);
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Failed to reach TMDB API" });
  }
});

app.get("/api/tmdb/movie", async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "TMDB_API_KEY is not configured" });
  }
  const id = String(req.query.id || "").trim();
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ error: "Invalid movie id" });
  }
  try {
    const url = `https://api.themoviedb.org/3/movie/${id}?api_key=${encodeURIComponent(apiKey)}&language=ko-KR&append_to_response=credits`;
    const upstream = await fetch(url);
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Failed to reach TMDB API" });
  }
});

app.get("/api/tmdb/images", async (req, res) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "TMDB_API_KEY is not configured", posters: [] });
  }
  const type = String(req.query.type || "").trim();
  const id = String(req.query.id || "").trim();
  const season = String(req.query.season ?? "").trim();
  if ((type !== "movie" && type !== "tv") || !/^\d+$/.test(id) || (season && !/^\d+$/.test(season))) {
    return res.status(400).json({ error: "Invalid parameters", posters: [] });
  }
  try {
    const basePath = type === "tv" && season !== ""
      ? `tv/${id}/season/${season}/images`
      : `${type}/${id}/images`;
    const url = `https://api.themoviedb.org/3/${basePath}?api_key=${encodeURIComponent(apiKey)}&include_image_language=ko,en,null`;
    const upstream = await fetch(url);
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Failed to reach TMDB API", posters: [] });
  }
});

app.get("/api/kakao/books", async (req, res) => {
  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "KAKAO_REST_API_KEY is not configured", documents: [] });
  }
  const q = String(req.query.query || "").trim();
  if (!q) {
    return res.json({ documents: [] });
  }
  try {
    const url = `https://dapi.kakao.com/v3/search/book?size=10&query=${encodeURIComponent(q)}`;
    const upstream = await fetch(url, {
      headers: { Authorization: `KakaoAK ${apiKey}` },
    });
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Failed to reach Kakao Book API", documents: [] });
  }
});

app.get("*", (req, res) => {
  if (PUBLIC_FILES.has(req.path) || isAppAsset(req.path)) {
    const ext = path.extname(req.path).toLowerCase();
    const cc = ext === ".png" ? "public, max-age=86400" : "no-cache";
    return sendAsset(req, res, path.join(ROOT, req.path.slice(1)), cc);
  }
  if (path.extname(req.path) && req.path !== "/") {
    return res.status(404).send("Not found");
  }
  return sendAsset(req, res, path.join(ROOT, "index.html"), "no-cache");
});

app.listen(PORT, HOST, () => {
  console.log(`powerHOME running at http://${HOST}:${PORT}`);
});
