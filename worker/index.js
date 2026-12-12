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

export default {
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
