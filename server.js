const express = require("express");
const path = require("path");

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
]);

app.get("/config.js", (_req, res) => {
  res.type("application/javascript");
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.FIREBASE_API_KEY) {
    return res.sendFile(path.join(ROOT, "config.js"));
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
  };
  res.send(`window.__APP_CONFIG__=${JSON.stringify(cfg)};`);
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
    return res.sendFile(path.join(ROOT, req.path.slice(1)));
  }
  if (path.extname(req.path) && req.path !== "/") {
    return res.status(404).send("Not found");
  }
  return res.sendFile(path.join(ROOT, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`powerHOME running at http://${HOST}:${PORT}`);
});
