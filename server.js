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
  "/widget/today.html",
  "/widget/calendar.html",
  "/widget/status.html",
]);

const MIME_TYPES = {
  ".html": "text/html; charset=UTF-8",
  ".js": "application/javascript; charset=UTF-8",
  ".webmanifest": "application/manifest+json; charset=UTF-8",
  ".json": "application/json; charset=UTF-8",
  ".png": "image/png",
};

const assetCache = new Map();

function getCachedAsset(filePath) {
  const st = fs.statSync(filePath);
  const prev = assetCache.get(filePath);
  if (prev && prev.mtimeMs === st.mtimeMs && prev.size === st.size) {
    return prev;
  }
  const raw = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const compressible = ext === ".html" || ext === ".js" || ext === ".webmanifest" || ext === ".json";
  const gzip = compressible ? zlib.gzipSync(raw, { level: 6 }) : null;
  const etag = '"' + crypto.createHash("sha1").update(raw).digest("hex").slice(0, 16) + '"';
  const entry = { mtimeMs: st.mtimeMs, size: st.size, raw, gzip, etag, contentType: MIME_TYPES[ext] || "application/octet-stream" };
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

app.get("/config.js", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Accept-Encoding");
  if (!process.env.FIREBASE_API_KEY) {
    if (!process.env.WIDGET_TOKEN) {
      return sendAsset(req, res, path.join(ROOT, "config.js"), "no-store");
    }
    const rawCfg = fs.readFileSync(path.join(ROOT, "config.js"), "utf8");
    const patched = `${rawCfg}\nwindow.__APP_CONFIG__ = Object.assign({}, window.__APP_CONFIG__ || {}, { widgetToken: ${JSON.stringify(process.env.WIDGET_TOKEN)} });\n`;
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
    hasTmdb: Boolean(process.env.TMDB_API_KEY),
    hasKakao: Boolean(process.env.KAKAO_REST_API_KEY),
    widgetToken: process.env.WIDGET_TOKEN || "",
  };
  const body = `window.__APP_CONFIG__=${JSON.stringify(cfg)};`;
  res.setHeader("Content-Type", "application/javascript; charset=UTF-8");
  if (acceptsGzip(req)) {
    res.setHeader("Content-Encoding", "gzip");
    return res.send(zlib.gzipSync(body));
  }
  res.send(body);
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
    const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${encodeURIComponent(apiKey)}&language=ko-KR`;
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
  if (PUBLIC_FILES.has(req.path)) {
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
