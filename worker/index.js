const ALLOWED_ORIGINS = new Set([
  "https://st0nny.github.io",
  "http://localhost:3000",
]);

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://st0nny.github.io";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) },
  });
}

const baseWorker = {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405, origin);
    }

    const url = new URL(request.url);
    const q = (url.searchParams.get("query") || "").trim();

    if (url.pathname === "/api/tmdb/search") {
      if (!env.TMDB_API_KEY) return json({ error: "TMDB_API_KEY missing", results: [] }, 503, origin);
      if (!q) return json({ results: [] }, 200, origin);
      const r = await fetch(
        `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(env.TMDB_API_KEY)}&language=ko-KR&query=${encodeURIComponent(q)}`
      );
      return json(await r.json(), r.status, origin);
    }

    if (url.pathname === "/api/tmdb/tv") {
      if (!env.TMDB_API_KEY) return json({ error: "TMDB_API_KEY missing" }, 503, origin);
      const id = (url.searchParams.get("id") || "").trim();
      if (!/^\d+$/.test(id)) return json({ error: "Invalid TV id" }, 400, origin);
      const r = await fetch(
        `https://api.themoviedb.org/3/tv/${id}?api_key=${encodeURIComponent(env.TMDB_API_KEY)}&language=ko-KR`
      );
      return json(await r.json(), r.status, origin);
    }

    if (url.pathname === "/api/tmdb/images") {
      if (!env.TMDB_API_KEY) return json({ error: "TMDB_API_KEY missing", posters: [] }, 503, origin);
      const type = (url.searchParams.get("type") || "").trim();
      const id = (url.searchParams.get("id") || "").trim();
      const season = (url.searchParams.get("season") || "").trim();
      if ((type !== "movie" && type !== "tv") || !/^\d+$/.test(id) || (season && !/^\d+$/.test(season))) {
        return json({ error: "Invalid parameters", posters: [] }, 400, origin);
      }
      const basePath = type === "tv" && season !== ""
        ? `tv/${id}/season/${season}/images`
        : `${type}/${id}/images`;
      const r = await fetch(
        `https://api.themoviedb.org/3/${basePath}?api_key=${encodeURIComponent(env.TMDB_API_KEY)}&include_image_language=ko,en,null`
      );
      return json(await r.json(), r.status, origin);
    }

    if (url.pathname === "/api/kakao/books") {
      if (!env.KAKAO_REST_API_KEY) return json({ error: "KAKAO_REST_API_KEY missing", documents: [] }, 503, origin);
      if (!q) return json({ documents: [] }, 200, origin);
      const r = await fetch(
        `https://dapi.kakao.com/v3/search/book?size=10&query=${encodeURIComponent(q)}`,
        { headers: { Authorization: `KakaoAK ${env.KAKAO_REST_API_KEY}` } }
      );
      return json(await r.json(), r.status, origin);
    }

    return json({ error: "Not found" }, 404, origin);
  },
};

/* ===== 여기부터 추가: Cloudinary 업로드 (본인 로그인만 허용) ===== */
function uploadOrigin(origin, env) {
  if (!origin) return false;
  const extra = String(env.EXTRA_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (ALLOWED_ORIGINS.has(origin) || extra.includes(origin)) return true;
  return /^https:\/\/(?:[a-z0-9-]+\.)+run\.app$/i.test(origin);
}

function b64urlBytes(s) {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

const _jwkCache = { keys: null, exp: 0 };
const FF_BODY_MAX_BYTES = 1900000;
const FF_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;

async function getFirebaseJwks() {
  if (_jwkCache.keys && Date.now() < _jwkCache.exp) return _jwkCache.keys;
  const res = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if (!res.ok) throw new Error("Failed to fetch JWKs");
  const data = await res.json();
  _jwkCache.keys = Array.isArray(data?.keys) ? data.keys : [];
  _jwkCache.exp = Date.now() + 3600 * 1000;
  return _jwkCache.keys;
}

// Firebase 로그인 토큰의 서명과 내용을 확인하고 UID 반환
async function verifyUserWithUid(request, env, requireAllowlist) {
  try {
    const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [h, p, sig] = parts;
    const dec = (x) => JSON.parse(new TextDecoder().decode(b64urlBytes(x)));
    const head = dec(h);
    const body = dec(p);
    const projectId = (env.FIREBASE_PROJECT_ID || "myapp-80b2a").trim();
    const now = Math.floor(Date.now() / 1000);
    if (head.alg !== "RS256" || body.aud !== projectId) return null;
    if (body.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!(body.exp > now) || !body.sub) return null;
    const allowedUid = String(env.ALLOWED_UID || "").trim();
    if (requireAllowlist && !allowedUid) return null;
    if (allowedUid && body.sub !== allowedUid) return null;
    const keys = await getFirebaseJwks();
    const jwk = keys.find((k) => k && k.kid === head.kid);
    if (!jwk) return null;
    const algo = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", jwk, algo, false, ["verify"]);
    const valid = await crypto.subtle.verify(algo, key, b64urlBytes(sig), new TextEncoder().encode(`${h}.${p}`));
    return valid ? String(body.sub) : null;
  } catch (_err) {
    return null;
  }
}

async function verifyUser(request, env) {
  return Boolean(await verifyUserWithUid(request, env, true));
}

async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fanficCorsHeaders(origin, env) {
  return {
    "Access-Control-Allow-Origin": uploadOrigin(origin, env) ? origin : "https://st0nny.github.io",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

async function handleFanficBody(request, env, pathname) {
  const origin = request.headers.get("Origin") || "";
  const headers = fanficCorsHeaders(origin, env);
  const reply = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

  const uid = await verifyUserWithUid(request, env);
  if (!uid) return reply({ error: "Unauthorized" }, 401);

  if (!env.FF_DB) {
    return reply({ error: "D1 binding FF_DB is not configured" }, 503);
  }

  const db = env.FF_DB;
  const url = new URL(request.url);
  const encoder = new TextEncoder();

  try {
    if (pathname === "/api/fanfic/body/status" && request.method === "GET") {
      const row = await db
        .prepare("SELECT COUNT(*) AS cnt, COALESCE(SUM(size_bytes), 0) AS total_bytes FROM novel_contents WHERE uid = ?")
        .bind(uid)
        .first();
      return reply({
        ok: true,
        count: Number(row?.cnt || 0),
        totalBytes: Number(row?.total_bytes || 0),
        maxRowBytes: FF_BODY_MAX_BYTES,
      });
    }

    if (pathname === "/api/fanfic/body/get" && request.method === "GET") {
      const id = String(url.searchParams.get("id") || "").trim();
      if (!FF_ID_RE.test(id)) return reply({ error: "Invalid id" }, 400);
      const row = await db
        .prepare("SELECT id, content_html, content_updated_at, size_bytes, sha256 FROM novel_contents WHERE uid = ? AND id = ?")
        .bind(uid, id)
        .first();
      if (!row) return reply({ found: false, id });
      return reply({
        found: true,
        id: row.id,
        contentHtml: String(row.content_html ?? ""),
        contentUpdatedAt: Number(row.content_updated_at || 0),
        sizeBytes: Number(row.size_bytes || 0),
        sha256: String(row.sha256 || ""),
      });
    }

    if (pathname === "/api/fanfic/body/manifest" && request.method === "GET") {
      const limit = Math.min(2000, Math.max(1, Number(url.searchParams.get("limit") || 1000)));
      const offset = Math.max(0, Number(url.searchParams.get("offset") || 0));
      const totalRow = await db
        .prepare("SELECT COUNT(*) AS cnt FROM novel_contents WHERE uid = ?")
        .bind(uid)
        .first();
      const res = await db
        .prepare("SELECT id, content_updated_at AS cu, size_bytes AS bytes, sha256 FROM novel_contents WHERE uid = ? ORDER BY id LIMIT ? OFFSET ?")
        .bind(uid, limit, offset)
        .all();
      const rows = Array.isArray(res?.results) ? res.results : [];
      return reply({
        ok: true,
        total: Number(totalRow?.cnt || 0),
        offset,
        items: rows.map((r) => ({
          id: String(r.id),
          cu: Number(r.cu || 0),
          bytes: Number(r.bytes || 0),
          sha256: String(r.sha256 || ""),
        })),
      });
    }

    if (pathname === "/api/fanfic/body/put" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      const id = String(body?.id || "").trim();
      if (!FF_ID_RE.test(id)) return reply({ error: "Invalid id" }, 400);
      const html = String(body?.contentHtml ?? "");
      const bytes = encoder.encode(html);
      if (bytes.byteLength > FF_BODY_MAX_BYTES) {
        return reply({ error: "Body exceeds D1 row size limit", maxRowBytes: FF_BODY_MAX_BYTES, sizeBytes: bytes.byteLength }, 413);
      }
      const now = Date.now();
      const cu = Number(body?.contentUpdatedAt || 0) || now;
      const hash = await sha256Hex(bytes);
      await db
        .prepare(
          "INSERT INTO novel_contents (uid, id, content_html, content_updated_at, size_bytes, sha256, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?) " +
          "ON CONFLICT(uid, id) DO UPDATE SET content_html = excluded.content_html, content_updated_at = excluded.content_updated_at, " +
          "size_bytes = excluded.size_bytes, sha256 = excluded.sha256, updated_at = excluded.updated_at"
        )
        .bind(uid, id, html, cu, bytes.byteLength, hash, now)
        .run();
      return reply({ ok: true, id, contentUpdatedAt: cu, sizeBytes: bytes.byteLength, sha256: hash });
    }

    if (pathname === "/api/fanfic/body/batch-put" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      const rawItems = Array.isArray(body?.items) ? body.items : [];
      if (!rawItems.length) return reply({ ok: true, saved: [], failed: [] });
      if (rawItems.length > 40) return reply({ error: "Too many items per batch" }, 400);

      const now = Date.now();
      const stmts = [];
      const saved = [];
      const failed = [];
      const sql =
        "INSERT INTO novel_contents (uid, id, content_html, content_updated_at, size_bytes, sha256, updated_at) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT(uid, id) DO UPDATE SET content_html = excluded.content_html, content_updated_at = excluded.content_updated_at, " +
        "size_bytes = excluded.size_bytes, sha256 = excluded.sha256, updated_at = excluded.updated_at";

      for (const item of rawItems) {
        const id = String(item?.id || "").trim();
        if (!FF_ID_RE.test(id)) {
          failed.push({ id, error: "Invalid id" });
          continue;
        }
        const html = String(item?.contentHtml ?? "");
        const bytes = encoder.encode(html);
        if (bytes.byteLength > FF_BODY_MAX_BYTES) {
          failed.push({ id, error: "Exceeds 1.9MB limit", sizeBytes: bytes.byteLength });
          continue;
        }
        const cu = Number(item?.contentUpdatedAt || 0) || now;
        const hash = await sha256Hex(bytes);
        stmts.push(db.prepare(sql).bind(uid, id, html, cu, bytes.byteLength, hash, now));
        saved.push({ id, contentUpdatedAt: cu, sizeBytes: bytes.byteLength, sha256: hash });
      }
      if (stmts.length) await db.batch(stmts);
      return reply({ ok: true, saved, failed });
    }

    if (pathname === "/api/fanfic/body/delete" && request.method === "POST") {
      const body = await request.json().catch(() => null);
      const rawIds = Array.isArray(body?.ids) ? body.ids : (body?.id ? [body.id] : []);
      const ids = [...new Set(rawIds.map((x) => String(x || "").trim()).filter((x) => FF_ID_RE.test(x)))].slice(0, 100);
      if (!ids.length) return reply({ ok: true, deleted: 0 });
      const stmts = ids.map((id) =>
        db.prepare("DELETE FROM novel_contents WHERE uid = ? AND id = ?").bind(uid, id)
      );
      await db.batch(stmts);
      return reply({ ok: true, deleted: ids.length });
    }

    return reply({ error: "Not found" }, 404);
  } catch (err) {
    return reply({ error: err?.message || "D1 error" }, 500);
  }
}

async function handleUpload(request, env) {
  const origin = request.headers.get("Origin") || "";
  const headers = {
    "Access-Control-Allow-Origin": uploadOrigin(origin, env) ? origin : "https://st0nny.github.io",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
  const reply = (data, status) =>
    new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  if (!(await verifyUser(request, env))) return reply({ error: "Unauthorized" }, 401);

  const cloud = (env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (env.CLOUDINARY_API_KEY || "").trim();
  const secret = (env.CLOUDINARY_API_SECRET || "").trim();
  if (!cloud || !apiKey || !secret) return reply({ error: "Cloudinary secrets missing" }, 503);

  const body = await request.json().catch(() => ({}));
  const file = String(body?.file || "");
  if (!/^(https?:\/\/|data:image\/)/i.test(file)) return reply({ error: "Invalid file" }, 400);
  const rawFolder = String(body?.folder || "").trim().toLowerCase();
  const folder = /^(fanfic|media|mark|dday|cp|common)$/.test(rawFolder) ? rawFolder : "fanfic";

  const publicId = `${folder}/${crypto.randomUUID()}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const toSign = `public_id=${publicId}&timestamp=${timestamp}${secret}`;
  const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(toSign));
  const signature = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");

  const form = new FormData();
  Object.entries({ file, api_key: apiKey, public_id: publicId, timestamp, signature })
    .forEach(([k, v]) => form.append(k, v));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`, { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) return reply({ error: data.error?.message || "Upload failed" }, 502);
  return reply({ secure_url: data.secure_url }, 200);
}

function extractCloudinaryPublicId(rawUrl, cloud) {
  try {
    const u = new URL(String(rawUrl || "").trim());
    if (!/^res\.cloudinary\.com$/i.test(u.hostname)) return "";
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts[0] !== cloud || parts[1] !== "image" || parts[2] !== "upload") return "";
    const rest = parts.slice(3);
    while (rest.length && (rest[0].includes(",") || /^[a-z]{1,3}_[^/]+$/i.test(rest[0]))) rest.shift();
    if (rest.length && /^v\d+$/i.test(rest[0])) rest.shift();
    if (!rest.length) return "";
    const joined = decodeURIComponent(rest.join("/")).replace(/\.[a-z0-9]+$/i, "");
    if (!/^(fanfic|media|mark|dday|cp|common)\/[a-z0-9._-]+$/i.test(joined)) return "";
    return joined;
  } catch (_err) {
    return "";
  }
}

async function handleDelete(request, env) {
  const origin = request.headers.get("Origin") || "";
  const headers = {
    "Access-Control-Allow-Origin": uploadOrigin(origin, env) ? origin : "https://st0nny.github.io",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
  const reply = (data, status) =>
    new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  if (!(await verifyUser(request, env))) return reply({ error: "Unauthorized" }, 401);

  const cloud = (env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (env.CLOUDINARY_API_KEY || "").trim();
  const secret = (env.CLOUDINARY_API_SECRET || "").trim();
  if (!cloud || !apiKey || !secret) return reply({ error: "Cloudinary secrets missing" }, 503);

  const body = await request.json().catch(() => ({}));
  const urls = Array.isArray(body?.urls) ? body.urls : [];
  const publicIds = [...new Set(urls.map((u) => extractCloudinaryPublicId(u, cloud)).filter(Boolean))].slice(0, 60);
  if (!publicIds.length) return reply({ deleted: 0 }, 200);

  let deleted = 0;
  for (const publicId of publicIds) {
    try {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const toSign = `invalidate=true&public_id=${publicId}&timestamp=${timestamp}${secret}`;
      const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(toSign));
      const signature = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
      const form = new FormData();
      Object.entries({ public_id: publicId, invalidate: "true", api_key: apiKey, timestamp, signature })
        .forEach(([k, v]) => form.append(k, v));
      const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/destroy`, { method: "POST", body: form });
      if (res.ok) deleted++;
    } catch (_err) {}
  }
  return reply({ deleted }, 200);
}

const MND_INF_IDS = {
  "7296": {
    infId: "OA-9584",
    dsId: "TB_MNDT_DATEBYMLSVC_7296",
    service: "DS_TB_MNDT_DATEBYMLSVC_7296",
  },
};

function parseIbSheetJson(raw) {
  const s = String(raw || "");
  let out = "";
  let inStr = false;
  let esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      out += ch;
      if (esc) { esc = false; }
      else if (ch === "\\") { esc = true; }
      else if (ch === '"') { inStr = false; }
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      continue;
    }
    if (ch === "{" || ch === ",") {
      out += ch;
      let j = i + 1;
      while (j < s.length && /\s/.test(s[j])) { out += s[j]; j++; }
      if (j < s.length && (s[j] === "]" || s[j] === "}")) {
        if (ch === ",") out = out.slice(0, out.lastIndexOf(","));
        i = j - 1;
        continue;
      }
      const m = s.slice(j).match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:/);
      if (m) {
        out += '"' + m[1] + '":';
        i = j + m[0].length - 1;
        continue;
      }
      i = j - 1;
      continue;
    }
    out += ch;
  }
  return JSON.parse(out);
}

function cleanMealName(raw) {
  return String(raw || "")
    .replace(/\(\s*(?:수의계약|수의|다수공급자|완|백색우유\([^)]*\))\s*\)/g, "")
    .replace(/(?:\(\s*\d{1,2}\s*\))+$/g, "")
    .replace(/\(\s*\d{1,2}\s*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanMealCal(raw) {
  const m = String(raw || "").trim().match(/[\d.]+/);
  if (!m) return "";
  const n = Math.round(parseFloat(m[0]));
  return Number.isFinite(n) && n > 0 ? `${n}kcal` : "";
}

function groupMndRowsByDate(rows, ym, unit) {
  const days = {};
  const byDateRaw = new Map();
  for (const r of rows) {
    const dm = String((r && r.dates) || "").match(/(\d{4}-\d{2}-\d{2})/);
    if (!dm) continue;
    const ds = dm[1];
    if (ym && !ds.startsWith(ym)) continue;
    if (!byDateRaw.has(ds)) byDateRaw.set(ds, []);
    byDateRaw.get(ds).push(r);
  }
  for (const [ds, list] of byDateRaw.entries()) {
    list.sort((a, b) => (Number(a.RN) || 0) - (Number(b.RN) || 0));
    const brst = [], lunc = [], dinr = [];
    const seenB = new Set(), seenL = new Set(), seenD = new Set();
    let brstCalSum = 0, luncCalSum = 0, dinrCalSum = 0, sumCal = "";
    const pushItem = (arr, seen, rawName, rawCal) => {
      const nm = cleanMealName(rawName);
      if (!nm) return 0;
      const calNum = parseFloat(String(rawCal || "").replace(/[^0-9.]/g, "")) || 0;
      if (!seen.has(nm)) {
        seen.add(nm);
        arr.push({ name: nm, cal: calNum > 0 ? Math.round(calNum) : 0 });
      }
      return calNum;
    };
    for (const r of list) {
      brstCalSum += pushItem(brst, seenB, r.brst, r.brst_cal);
      luncCalSum += pushItem(lunc, seenL, r.lunc, r.lunc_cal);
      dinrCalSum += pushItem(dinr, seenD, r.dinr, r.dinr_cal);
      if (!sumCal && r.sum_cal) sumCal = cleanMealCal(r.sum_cal);
    }
    if (!sumCal) {
      const tot = Math.round(brstCalSum + luncCalSum + dinrCalSum);
      if (tot > 0) sumCal = `${tot}kcal`;
    }
    days[ds] = {
      date: ds, unit, brst, lunc, dinr,
      brstCal: brstCalSum > 0 ? `${Math.round(brstCalSum)}kcal` : "",
      luncCal: luncCalSum > 0 ? `${Math.round(luncCalSum)}kcal` : "",
      dinrCal: dinrCalSum > 0 ? `${Math.round(dinrCalSum)}kcal` : "",
      sumCal,
    };
  }
  return days;
}

async function handleMndMeal(request, env) {
  const origin = request.headers.get("Origin") || "";
  const headers = {
    "Access-Control-Allow-Origin": uploadOrigin(origin, env) ? origin : "https://st0nny.github.io",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
  const reply = (data, status) =>
    new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "GET") return reply({ ok: false, error: "Method not allowed" }, 405);

  const url = new URL(request.url);
  const unit = String(url.searchParams.get("unit") || "7296").trim();
  const ym = String(url.searchParams.get("ym") || "").trim();
  if (!/^\d{4,6}$/.test(unit) || !MND_INF_IDS[unit]) return reply({ ok: false, error: "Unsupported unit" }, 400);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) return reply({ ok: false, error: "Invalid ym format" }, 400);

  const meta = MND_INF_IDS[unit];
  const apiKey = String(env.MND_API_KEY || "").trim();
  let days = null, source = "", lastErr = null;
  if (apiKey) {
    try {
      const baseUrl = `https://openapi.mnd.go.kr/${encodeURIComponent(apiKey)}/json/${meta.service}`;
      const headRes = await fetch(`${baseUrl}/1/1/`);
      const headJson = await headRes.json();
      const total = Number(headJson?.[meta.service]?.list_total_count) || 0;
      if (total > 0) {
        const start = Math.max(1, total - 1200);
        const allRows = [];
        for (let s = start; s <= total; s += 500) {
          const e = Math.min(total, s + 499);
          const r = await fetch(`${baseUrl}/${s}/${e}/`);
          if (!r.ok) continue;
          const j = await r.json();
          const rows = j?.[meta.service]?.row || [];
          if (Array.isArray(rows)) allRows.push(...rows);
        }
        const d = groupMndRowsByDate(allRows, ym, unit);
        if (Object.keys(d).length) { days = d; source = "openapi"; }
      }
    } catch (err) { lastErr = err; }
  }
  if (!days) {
    try {
      const allRows = [];
      for (let page = 1; page <= 5; page++) {
        const body = new URLSearchParams({ onepagerow: "500", ibpage: String(page), infId: meta.infId, dsId: meta.dsId, filterCol: "dates", txtFilter: ym });
        const res = await fetch("https://opendata.mnd.go.kr/openinf/sheetexec.jsp", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "User-Agent": "Mozilla/5.0 (compatible; powerHOME/1.0)",
            Referer: `https://opendata.mnd.go.kr/openinf/sheetview2.jsp?infId=${meta.infId}`,
          },
          body: body.toString(),
        });
        if (!res.ok) throw new Error(`opendata_${res.status}`);
        const parsed = parseIbSheetJson(await res.text());
        if (!parsed || !Array.isArray(parsed.DATA)) throw new Error("opendata_bad_payload");
        const total = Number(parsed.TOTAL) || parsed.DATA.length;
        allRows.push(...parsed.DATA);
        if (allRows.length >= total || parsed.DATA.length < 500) break;
      }
      days = groupMndRowsByDate(allRows, ym, unit);
      source = "opendata";
    } catch (err) { lastErr = err; }
  }
  if (!days) return reply({ ok: false, error: lastErr?.message || "Failed to fetch MND meal data", needsKey: !apiKey }, 502);
  return reply({ ok: true, unit, ym, source, count: Object.keys(days).length, days }, 200);
}

export default {
  async fetch(request, env, ctx) {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/api/cloudinary/upload") return handleUpload(request, env);
    if (pathname === "/api/cloudinary/delete") return handleDelete(request, env);
    if (pathname === "/api/mnd/meal") return handleMndMeal(request, env);
    if (pathname.startsWith("/api/fanfic/body/")) return handleFanficBody(request, env, pathname);
    return baseWorker.fetch(request, env, ctx);
  },
};
