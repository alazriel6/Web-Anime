import { Router } from "express";
import { mapDiscoveryAnime } from "./animeDiscovery.js";

const DAY = 86400000;
const WEEK = 7 * DAY;
const WIB = 7 * 3600000;
const PAGE_SIZE = 24;
const badRequest = message => Object.assign(new Error(message), { status: 400 });
const unavailable = () => Object.assign(new Error("Anime belum bisa dimuat. Coba lagi sebentar."), { status: 503, retryAfter: 60 });
const youtube = id => typeof id === "string" && /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : "";
const plain = value => typeof value === "string" ? value.replace(/<br\s*\/?\s*>/gi, "\n").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim().slice(0, 20000) : "";

export function weekInJakarta(now = Date.now()) {
  const shifted = new Date(now + WIB);
  const monday = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - ((shifted.getUTCDay() + 6) % 7) * DAY;
  return { start: monday - WIB, end: monday - WIB + WEEK, date: new Date(monday).toISOString().slice(0, 10) };
}

export function broadcastInJakarta(broadcast, week) {
  const names = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];
  const day = names.indexOf(broadcast?.day);
  const match = typeof broadcast?.time === "string" && broadcast.time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  const offset = { "Asia/Tokyo": 9, "Asia/Jakarta": 7, UTC: 0, "Etc/UTC": 0 }[broadcast?.timezone];
  if (day < 0 || !match || offset == null) return { airing_at: null, day_index: null };
  let time = week.start + WIB + day * DAY + (Number(match[1]) * 60 + Number(match[2])) * 60000 - offset * 3600000;
  if (time < week.start) time += WEEK;
  if (time >= week.end) time -= WEEK;
  return { airing_at: Math.floor(time / 1000), day_index: Math.floor((time - week.start) / DAY) };
}

function mapJikanMedia(item) {
  const mapped = mapDiscoveryAnime(item);
  if (!mapped || /^(Rx|R\+)/.test(item.rating || "")) return null;
  return {
    ...mapped, source_id: `mal:${mapped.mal_id}`, provider: "mal", provider_id: mapped.mal_id,
    synopsis: plain(item.synopsis), genres: (item.genres || []).map(genre => genre.name).filter(name => typeof name === "string"),
    studio: (item.studios || []).map(studio => studio.name).filter(name => typeof name === "string").join(", "),
    status: item.airing === true || item.status === "Currently Airing" ? "ongoing" : item.status === "Not yet aired" ? "upcoming" : item.status === "Finished Airing" ? "finished" : "unknown",
    trailer_url: youtube(item.trailer?.youtube_id), score: mapped.mal_score,
  };
}

export function mapAniListMedia(item) {
  if (!Number.isSafeInteger(item?.id) || item.id < 1 || item.isAdult || !(item.title?.romaji || item.title?.english)) return null;
  let image = "";
  try { const url = new URL(item.coverImage?.large); if (url.protocol === "https:" && url.hostname === "s4.anilist.co" && !url.username && !url.password && !url.port) image = url.href; } catch { /* Keep the metadata without an invalid poster. */ }
  const from = item.startDate;
  const date = from?.year && from?.month && from?.day ? `${from.year}-${String(from.month).padStart(2, "0")}-${String(from.day).padStart(2, "0")}` : null;
  return {
    mal_id: Number.isSafeInteger(item.idMal) && item.idMal > 0 ? item.idMal : null,
    source_id: `anilist:${item.id}`, provider: "anilist", provider_id: item.id,
    title: String(item.title.romaji || item.title.english).slice(0, 500), image, source_url: `https://anilist.co/anime/${item.id}`,
    release_date: date && Number.isFinite(new Date(date).getTime()) ? date : null,
    mal_score: null, score: typeof item.averageScore === "number" && item.averageScore > 0 && item.averageScore <= 100 ? item.averageScore / 10 : null,
    anime_type: ({ TV: "TV", TV_SHORT: "TV", MOVIE: "Movie", OVA: "OVA", ONA: "ONA", SPECIAL: "Special" })[item.format] || "",
    total_episodes: Number.isInteger(item.episodes) && item.episodes > 0 ? item.episodes : null,
    synopsis: plain(item.description), genres: Array.isArray(item.genres) ? item.genres.filter(name => typeof name === "string") : [],
    studio: (item.studios?.nodes || []).map(studio => studio.name).filter(name => typeof name === "string").join(", "),
    status: item.status === "RELEASING" ? "ongoing" : item.status === "NOT_YET_RELEASED" ? "upcoming" : ["FINISHED", "CANCELLED"].includes(item.status) ? "finished" : "unknown",
    trailer_url: item.trailer?.site === "youtube" ? youtube(item.trailer.id) : "",
    next_airing_at: Number.isSafeInteger(item.nextAiringEpisode?.airingAt) ? item.nextAiringEpisode.airingAt : null,
    next_episode: Number.isInteger(item.nextAiringEpisode?.episode) ? item.nextAiringEpisode.episode : null,
  };
}

const mediaFields = "id idMal isAdult title { romaji english } coverImage { large } averageScore format status startDate { year month day } episodes description(asHtml:false) genres studios(isMain:true) { nodes { name } } trailer { id site } nextAiringEpisode { airingAt episode }";

export function createAnimeExploreService({ fetchImpl = fetch, now = Date.now, minGap = 1100, ttl = 1800000, staleTtl = DAY } = {}) {
  const cache = new Map(), pending = new Map(), images = new Map();
  let queue = Promise.resolve(), nextRequest = 0, jikanUnavailableUntil = 0, blockedUntil = 0;

  function request(url, options = {}) {
    const task = queue.then(async () => {
      if (now() < blockedUntil) throw unavailable();
      const wait = Math.max(0, nextRequest - now());
      if (wait) await new Promise(resolve => setTimeout(resolve, wait));
      nextRequest = now() + minGap;
      const response = await fetchImpl(url, { ...options, headers: { Accept: "application/json", ...options.headers }, signal: AbortSignal.timeout(url.startsWith("https://api.jikan.moe/") ? 5000 : 10000), redirect: "error" });
      if (response.status === 404) throw Object.assign(new Error("Anime tidak ditemukan."), { status: 404 });
      if (!response.ok) throw unavailable();
      return response.json();
    });
    queue = task.catch(() => {});
    return task;
  }
  const jikan = async path => {
    if (now() < jikanUnavailableUntil) throw unavailable();
    try { return await request(`https://api.jikan.moe/v4${path}`); }
    catch (error) { if (error.status !== 404) jikanUnavailableUntil = now() + 300000; throw error; }
  };
  const anilist = async (query, variables = {}) => {
    const body = await request("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
    if (body?.errors?.some(error => error.status === 404)) throw Object.assign(new Error("Anime tidak ditemukan."), { status: 404 });
    if (body?.errors?.length || !body?.data) throw unavailable();
    return body.data;
  };
  const result = (source, body) => ({ ...body, source, source_url: source === "AniList" ? "https://anilist.co/" : "https://myanimelist.net/" });
  function store(key, value) {
    cache.delete(key); cache.set(key, { value, at: now() });
    while (cache.size > 100) cache.delete(cache.keys().next().value);
    for (const item of value.items || [value.anime]) if (item?.image) { images.delete(item.image); images.set(item.image, now() + staleTtl); }
    while (images.size > 1000) images.delete(images.keys().next().value);
    return value;
  }
  async function cached(key, load) {
    function refresh() {
      if (pending.has(key)) return pending.get(key);
      const task = load().then(value => store(key, value)).catch(error => {
        if (error.status !== 404) blockedUntil = now() + 60000;
        throw error.status ? error : unavailable();
      }).finally(() => pending.delete(key));
      pending.set(key, task);
      return task;
    }
    const entry = cache.get(key);
    if (entry && now() - entry.at < ttl) return entry.value;
    if (entry && now() - entry.at < staleTtl) { if (now() >= blockedUntil) refresh().catch(() => {}); return entry.value; }
    return refresh();
  }

  return {
    async list(category, inputPage = 1) {
      const page = Number(inputPage);
      if (!["ongoing", "upcoming"].includes(category) || !Number.isSafeInteger(page) || page < 1 || page > 200) throw badRequest("Halaman anime tidak valid.");
      return cached(`list:${category}:${page}`, async () => {
        try {
          const query = new URLSearchParams({ status: category === "ongoing" ? "airing" : "upcoming", order_by: "popularity", sort: "asc", sfw: "true", limit: String(PAGE_SIZE), page: String(page) });
          const body = await jikan(`/anime?${query}`);
          if (!Array.isArray(body?.data)) throw unavailable();
          const items = [...new Map(body.data.map(mapJikanMedia).filter(Boolean).map(item => [item.source_id, item])).values()];
          return result("MyAnimeList", { items, pagination: { page, has_next_page: body.pagination?.has_next_page === true, total: body.pagination?.items?.total ?? null } });
        } catch {
          const data = await anilist(`query($page:Int) { Page(page:$page,perPage:24) { pageInfo { hasNextPage } media(type:ANIME,isAdult:false,status:${category === "ongoing" ? "RELEASING" : "NOT_YET_RELEASED"},sort:POPULARITY_DESC) { ${mediaFields} } } }`, { page });
          if (!Array.isArray(data.Page?.media)) throw unavailable();
          return result("AniList", { items: data.Page.media.map(mapAniListMedia).filter(Boolean), pagination: { page, has_next_page: data.Page.pageInfo?.hasNextPage === true, total: null } });
        }
      });
    },
    async schedule() {
      const week = weekInJakarta(now());
      return cached(`schedule:${week.date}`, async () => {
        try {
          const all = [];
          for (let page = 1; page <= 20; page++) {
            const body = await jikan(`/schedules?sfw=true&limit=25&page=${page}`);
            if (!Array.isArray(body?.data)) throw unavailable();
            all.push(...body.data.map(item => { const anime = mapJikanMedia(item); return anime ? { ...anime, ...broadcastInJakarta(item.broadcast, week), airing_episode: null } : null; }).filter(Boolean));
            if (!body.pagination?.has_next_page) return result("MyAnimeList", { items: [...new Map(all.map(item => [item.source_id, item])).values()], week_start: week.date, timezone: "Asia/Jakarta" });
          }
          throw unavailable();
        } catch {
          const all = [];
          for (let page = 1; page <= 20; page++) {
            const data = await anilist(`query($page:Int,$start:Int,$end:Int) { Page(page:$page,perPage:50) { pageInfo { hasNextPage } airingSchedules(airingAt_greater:$start,airingAt_lesser:$end,sort:TIME) { airingAt episode media { ${mediaFields} } } } }`, { page, start: Math.floor(week.start / 1000) - 1, end: Math.floor(week.end / 1000) });
            if (!Array.isArray(data.Page?.airingSchedules)) throw unavailable();
            for (const row of data.Page.airingSchedules) {
              const anime = mapAniListMedia(row.media);
              const time = Number(row.airingAt) * 1000;
              if (anime && Number.isFinite(time) && time >= week.start && time < week.end) all.push({ ...anime, airing_at: row.airingAt, airing_episode: Number.isInteger(row.episode) ? row.episode : null, day_index: Math.floor((time - week.start) / DAY) });
            }
            if (!data.Page.pageInfo?.hasNextPage) return result("AniList", { items: [...new Map(all.map(item => [`${item.source_id}:${item.airing_at}:${item.airing_episode}`, item])).values()].sort((a, b) => a.airing_at - b.airing_at), week_start: week.date, timezone: "Asia/Jakarta" });
          }
          throw unavailable();
        }
      });
    },
    async detail(provider, inputId) {
      const id = Number(inputId);
      if (!["mal", "anilist"].includes(provider) || !Number.isSafeInteger(id) || id < 1 || id > 2147483647) throw badRequest("Anime tidak dikenal.");
      return cached(`detail:${provider}:${id}`, async () => {
        if (provider === "mal") {
          try { const body = await jikan(`/anime/${id}/full`); const anime = mapJikanMedia(body.data); if (!anime || anime.mal_id !== id) throw unavailable(); return result("MyAnimeList", { anime }); }
          catch { /* Read the same MAL identity through AniList if needed. */ }
        }
        const data = await anilist(`query($id:Int) { Media(${provider === "mal" ? "idMal" : "id"}:$id,type:ANIME,isAdult:false) { ${mediaFields} } }`, { id });
        const anime = mapAniListMedia(data.Media);
        if (!anime || provider === "mal" && anime.mal_id !== id || provider === "anilist" && anime.provider_id !== id) throw Object.assign(new Error("Anime tidak ditemukan."), { status: 404 });
        return result("AniList", { anime });
      });
    },
    isPublicImage(url) { if ((images.get(url) || 0) > now()) return true; images.delete(url); return false; },
  };
}

export function createAnimeExploreRouter(service) {
  const router = Router();
  const send = action => async (req, res) => {
    res.set("Cache-Control", "no-store");
    try { res.json(await action(req)); }
    catch (error) { if (error.retryAfter) res.set("Retry-After", String(error.retryAfter)); res.status(error.status || 503).json({ error: error.status ? error.message : "Anime belum bisa dimuat." }); }
  };
  router.get("/anime", send(req => service.list(req.query.category, req.query.page || 1)));
  router.get("/schedule", send(() => service.schedule()));
  router.get("/anime/:provider/:id", send(req => service.detail(req.params.provider, req.params.id)));
  return router;
}
