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

function parseFsValue(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(parseFsValue);
  if ("mapValue" in v) {
    const obj = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) {
      obj[k] = parseFsValue(val);
    }
    return obj;
  }
  return null;
}

function escapeIcsText(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldIcsLine(line) {
  const enc = new TextEncoder();
  const chars = Array.from(line);
  const out = [];
  let cur = "";
  let curBytes = 0;
  let limit = 75;
  for (const ch of chars) {
    const b = enc.encode(ch).length;
    if (curBytes + b > limit && cur.length > 0) {
      out.push(cur);
      cur = " " + ch;
      curBytes = 1 + b;
      limit = 75;
    } else {
      cur += ch;
      curBytes += b;
    }
  }
  if (cur.length > 0) out.push(cur);
  return out.join("\r\n");
}

function nextDayYmd(ymdStr) {
  const [y, m, d] = ymdStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

function formatDtstamp(isoStr) {
  const dt = isoStr ? new Date(isoStr) : new Date();
  const valid = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const yy = valid.getUTCFullYear();
  const mo = String(valid.getUTCMonth() + 1).padStart(2, "0");
  const da = String(valid.getUTCDate()).padStart(2, "0");
  const hh = String(valid.getUTCHours()).padStart(2, "0");
  const mi = String(valid.getUTCMinutes()).padStart(2, "0");
  const ss = String(valid.getUTCSeconds()).padStart(2, "0");
  return `${yy}${mo}${da}T${hh}${mi}${ss}Z`;
}

function buildCalendarIcs(todos, { hideDone, appTodoUrl, updatedAt }) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//powerHOME//Todo iCal Feed//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:내 할 일",
    "X-WR-TIMEZONE:Asia/Seoul",
  ];
  const dtstamp = formatDtstamp(updatedAt);
  const desc = escapeIcsText(appTodoUrl);

  for (const item of todos) {
    if (!item || typeof item !== "object") continue;
    const date = String(item.date || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const done = Boolean(item.done);
    if (hideDone && done) continue;

    const rawId = String(item.id || `${date}-${item.text || ""}`).replace(/[\r\n\s]/g, "");
    if (!rawId) continue;
    const dtStart = date.replace(/-/g, "");
    const dtEnd = nextDayYmd(date);
    const title = String(item.text || "").trim() || "(제목 없음)";
    const summary = escapeIcsText(done ? `✅ ${title}` : title);

    lines.push("BEGIN:VEVENT");
    lines.push(foldIcsLine(`UID:todo-${rawId}@personal-dashboard`));
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    lines.push(foldIcsLine(`SUMMARY:${summary}`));
    lines.push(foldIcsLine(`DESCRIPTION:${desc}`));
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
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

    if (url.pathname === "/calendar.ics") {
      const token = (url.searchParams.get("t") || "").trim();
      if (!token) {
        return new Response("Bad Request: missing t parameter", {
          status: 400,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
            ...corsHeaders(origin),
          },
        });
      }

      const projectId = (env.FIREBASE_PROJECT_ID || "myapp-80b2a").trim();
      const appTodoUrl = (env.APP_TODO_URL || "https://st0nny.github.io/powerHOME/?tab=todo").trim();
      const hideDone = url.searchParams.get("hideDone") === "1";

      const fsUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/widget_public/${encodeURIComponent(token)}`;
      let fsRes;
      try {
        fsRes = await fetch(fsUrl, { cache: "no-store" });
      } catch (_err) {
        return new Response("Failed to reach Firestore", {
          status: 502,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
      }

      let todos = [];
      let updatedAt = "";
      if (fsRes.ok) {
        const fsJson = await fsRes.json();
        const data = parseFsValue({ mapValue: { fields: fsJson.fields || {} } }) || {};
        if (Array.isArray(data.calendarTodos)) todos = data.calendarTodos;
        if (typeof data.updatedAt === "string") updatedAt = data.updatedAt;
      } else if (fsRes.status !== 404) {
        return new Response("Firestore upstream error", {
          status: fsRes.status,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
      }

      const ics = buildCalendarIcs(todos, { hideDone, appTodoUrl, updatedAt });
      return new Response(ics, {
        status: 200,
        headers: {
          "Content-Type": "text/calendar; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "Content-Disposition": 'inline; filename="calendar.ics"',
          ...corsHeaders(origin),
        },
      });
    }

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

// Firebase 로그인 토큰의 서명과 내용을 확인
async function verifyUser(request, env) {
  try {
    const token = (request.headers.get("Authorization") || "").replace(/^Bearer /, "");
    const [h, p, sig] = token.split(".");
    const dec = (x) => JSON.parse(new TextDecoder().decode(b64urlBytes(x)));
    const head = dec(h);
    const body = dec(p);
    const projectId = (env.FIREBASE_PROJECT_ID || "myapp-80b2a").trim();
    const now = Math.floor(Date.now() / 1000);
    if (head.alg !== "RS256" || body.aud !== projectId) return false;
    if (body.iss !== `https://securetoken.google.com/${projectId}`) return false;
    if (!(body.exp > now) || !env.ALLOWED_UID || body.sub !== env.ALLOWED_UID.trim()) return false;
    const res = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
    const jwk = (await res.json()).keys.find((k) => k.kid === head.kid);
    if (!jwk) return false;
    const algo = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", jwk, algo, false, ["verify"]);
    return crypto.subtle.verify(algo, key, b64urlBytes(sig), new TextEncoder().encode(`${h}.${p}`));
  } catch (_err) {
    return false;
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

export default {
  async fetch(request, env, ctx) {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/api/cloudinary/upload") return handleUpload(request, env);
    if (pathname === "/api/cloudinary/delete") return handleDelete(request, env);
    return baseWorker.fetch(request, env, ctx);
  },
};
