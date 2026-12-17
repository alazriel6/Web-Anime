import { Router } from "express";

const paths = {
  season: "/seasons/now?filter=tv&sfw=true&limit=12",
  upcoming: "/seasons/upcoming?filter=tv&sfw=true&limit=12",
  popular: "/top/anime?filter=bypopularity&sfw=true&limit=12",
};
const unavailable = (retryAfter = 60) => Object.assign(new Error("Anime belum bisa dimuat. Coba lagi sebentar."), { status: 503, retryAfter });
function trustedPoster(value, host = "cdn.myanimelist.net") {
  try { const url = new URL(value); return url.protocol === "https:" && url.hostname === host && !url.port && !url.username && !url.password ? url.href : ""; }
  catch { return ""; }
}

export function mapDiscoveryAnime(item) {
  if (!Number.isSafeInteger(item?.mal_id) || item.mal_id < 1 || typeof item.title !== "string" || !item.title.trim()) return null;
  // Discovery posters are public only when supplied by Jikan's known image host.
  const image = trustedPoster(item.images?.jpg?.image_url || item.images?.jpg?.large_image_url || item.images?.webp?.image_url);
  const date = new Date(item.aired?.from || "");
  return {
    mal_id: item.mal_id, title: item.title.trim().slice(0, 500), image,
    source_url: `https://myanimelist.net/anime/${item.mal_id}`,
    release_date: Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : null,
    mal_score: typeof item.score === "number" && item.score > 0 && item.score <= 10 ? item.score : null,
    anime_type: typeof item.type === "string" ? item.type.slice(0, 30) : "",
    total_episodes: Number.isInteger(item.episodes) && item.episodes > 0 ? item.episodes : null,
  };
}

export function createAniListDiscovery(fetchImpl = fetch, now = Date.now) {
  return async category => {
    const date = new Date(now());
    const quarter = Math.floor(date.getUTCMonth() / 3);
    const season = ["WINTER", "SPRING", "SUMMER", "FALL"][(quarter + (category === "upcoming" ? 1 : 0)) % 4];
    const year = date.getUTCFullYear() + (category === "upcoming" && quarter === 3 ? 1 : 0);
    const query = `query${category !== "popular" ? "($season:MediaSeason,$year:Int)" : ""} { Page(page:1,perPage:12) { media(type:ANIME,isAdult:false,format:TV,${category === "season" ? "season:$season,seasonYear:$year,sort:POPULARITY_DESC" : category === "upcoming" ? "season:$season,seasonYear:$year,status:NOT_YET_RELEASED,sort:START_DATE" : "sort:POPULARITY_DESC"}) { id idMal isAdult title { romaji english } coverImage { large } averageScore format startDate { year month day } episodes } } }`;
    const response = await fetchImpl("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, signal: AbortSignal.timeout(8000), redirect: "error", body: JSON.stringify({ query, variables: category !== "popular" ? { season, year } : {} }) });
    if (!response.ok) throw unavailable();
    const body = await response.json();
    if (body?.errors?.length || !Array.isArray(body?.data?.Page?.media)) throw unavailable();
    const items = body.data.Page.media.filter(item => Number.isSafeInteger(item?.id) && item.id > 0 && !item.isAdult && (item.title?.romaji || item.title?.english)).map(item => {
      const from = item.startDate;
      const release = from?.year && from?.month && from?.day ? `${from.year}-${String(from.month).padStart(2, "0")}-${String(from.day).padStart(2, "0")}` : null;
      return {
        mal_id: Number.isSafeInteger(item.idMal) && item.idMal > 0 ? item.idMal : null, source_id: `anilist:${item.id}`,
        title: (item.title.romaji || item.title.english).slice(0, 500), image: trustedPoster(item.coverImage?.large, "s4.anilist.co"), source_url: `https://anilist.co/anime/${item.id}`,
        release_date: release && Number.isFinite(new Date(release).getTime()) ? release : null,
        mal_score: null, score: typeof item.averageScore === "number" && item.averageScore > 0 && item.averageScore <= 100 ? item.averageScore / 10 : null,
        anime_type: item.format === "TV" ? "TV" : "", total_episodes: Number.isInteger(item.episodes) && item.episodes > 0 ? item.episodes : null,
      };
    });
    return { items, source: "AniList" };
  };
}

export function createAnimeDiscoveryService({ fetchImpl = fetch, now = Date.now, ttl = 30 * 60 * 1000, staleTtl = 24 * 60 * 60 * 1000, minGap = 1100, fallbackLookup = null } = {}) {
  const cache = new Map(), pending = new Map(), images = new Map();
  let queue = Promise.resolve(), nextRequest = 0, blockedUntil = 0, primaryUnavailableUntil = 0;
  const snapshot = (entry, stale = false) => ({ items: entry.items, source: entry.source, source_url: entry.source === "AniList" ? "https://anilist.co/" : "https://myanimelist.net/", updated_at: entry.updatedAt, stale });

  function refresh(category) {
    if (pending.has(category)) return pending.get(category);
    const work = queue.then(async () => {
      if (now() < blockedUntil) throw unavailable(Math.max(1, Math.ceil((blockedUntil - now()) / 1000)));
      const wait = Math.max(0, nextRequest - now());
      if (wait) await new Promise(resolve => setTimeout(resolve, wait));
      nextRequest = now() + minGap;
      try {
        let items, source = "MyAnimeList";
        try {
          if (fallbackLookup && now() < primaryUnavailableUntil) throw unavailable();
          const response = await fetchImpl(`https://api.jikan.moe/v4${paths[category]}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000), redirect: "error" });
          if (response.status === 429) throw unavailable(Math.min(120, Math.max(5, Number(response.headers.get("retry-after")) || 60)));
          if (!response.ok) throw unavailable();
          const body = await response.json();
          if (!Array.isArray(body?.data)) throw unavailable();
          // SFW is also checked locally; duplicate MAL entries can occur in seasonal lists.
          items = [...new Map(body.data.filter(item => !/^(Rx|R\+)/.test(item?.rating || "")).map(mapDiscoveryAnime).filter(Boolean).map(item => [item.mal_id, item])).values()];
          if (body.data.length && !items.length) throw unavailable();
        } catch (error) {
          if (!fallbackLookup) throw error;
          primaryUnavailableUntil = Math.max(primaryUnavailableUntil, now() + 300000);
          const result = await fallbackLookup(category);
          if (!Array.isArray(result?.items) || result.source !== "AniList") throw unavailable();
          items = result.items; source = result.source;
        }
        if (category === "upcoming") items.sort((a, b) => (a.release_date || "9999").localeCompare(b.release_date || "9999"));
        const entry = { items: items.slice(0, 5), source, updatedAt: new Date(now()).toISOString(), fetchedAt: now() };
        cache.set(category, entry);
        for (const item of entry.items) if (item.image) { images.delete(item.image); images.set(item.image, now() + staleTtl); }
        while (images.size > 500) images.delete(images.keys().next().value);
        return snapshot(entry);
      } catch (error) {
        const failure = error.status === 503 ? error : unavailable();
        blockedUntil = now() + failure.retryAfter * 1000;
        throw failure;
      }
    });
    queue = work.catch(() => {});
    const task = work.finally(() => pending.delete(category));
    pending.set(category, task);
    return task;
  }

  return {
    async get(category) {
      if (typeof category !== "string" || !Object.hasOwn(paths, category)) throw Object.assign(new Error("Pilihan anime tidak dikenal."), { status: 400 });
      const entry = cache.get(category);
      if (entry && now() - entry.fetchedAt < ttl) return snapshot(entry);
      if (entry && now() - entry.fetchedAt < staleTtl) {
        if (now() >= blockedUntil) refresh(category).catch(() => {});
        return snapshot(entry, true);
      }
      return refresh(category);
    },
    isPublicImage(url) {
      if ((images.get(url) || 0) > now()) return true;
      images.delete(url);
      return false;
    },
  };
}

export function createAnimeDiscoveryRouter(service) {
  const router = Router();
  router.get("/", async (req, res) => {
    res.set("Cache-Control", "no-store");
    try { res.json(await service.get(req.query.category || "season")); }
    catch (error) {
      if (error.retryAfter) res.set("Retry-After", String(error.retryAfter));
      res.status(error.status || 503).json({ error: error.status ? error.message : "Anime belum bisa dimuat." });
    }
  });
  return router;
}
