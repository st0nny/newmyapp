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
