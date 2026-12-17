import { Router } from "express";

const failure = (message, status, retryAfter) => Object.assign(new Error(message), { status, retryAfter });
const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const httpUrl = value => {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; } catch { return ""; }
};

export function parseImportQuery(input) {
  if (typeof input !== "string" || input.trim().length > 250) throw failure("Masukkan judul, ID, atau tautan anime MyAnimeList yang valid.", 400);
  const query = input.trim();
  let id = /^\d+$/.test(query) ? query : null;
  if (/^(?:https?:\/\/|www\.|myanimelist\.net\/)/i.test(query) || /^[a-z]+:\/\//i.test(query)) {
    let url;
    try { url = new URL(/^https?:\/\//i.test(query) ? query : `https://${query}`); } catch { throw failure("Tautan MyAnimeList tidak valid.", 400); }
    const match = url.pathname.match(/^\/anime\/([1-9]\d*)(?:\/[^/]*)?\/?$/);
    if (!["http:", "https:"].includes(url.protocol) || !["myanimelist.net", "www.myanimelist.net"].includes(url.hostname) || url.port || url.username || url.password || !match) throw failure("Gunakan tautan anime dari myanimelist.net/anime/ID atau cari dengan judul.", 400);
    id = match[1];
  }
  if (id !== null) {
    const number = Number(id);
    if (!Number.isSafeInteger(number) || number < 1 || number > 2147483647) throw failure("ID MyAnimeList tidak valid.", 400);
    return { key: `id:${number}`, path: `/anime/${number}`, byId: true };
  }
  if (query.length < 2 || query.length > 150) throw failure("Judul pencarian harus berisi 2–150 karakter.", 400);
  return { key: `search:${query.toLowerCase()}`, path: `/anime?${new URLSearchParams({ q: query, limit: "6" })}`, byId: false };
}

export function mapImportedAnime(item) {
  if (!item || !Number.isInteger(item.mal_id) || item.mal_id < 1 || item.mal_id > 2147483647 || !text(item.title, 500)) return null;
  const names = list => Array.isArray(list) ? list.map(value => text(value?.name, 100)).filter(Boolean) : [];
  const from = item.aired?.prop?.from;
  let date = "";
  if (Number.isInteger(from?.year) && Number.isInteger(from?.month) && Number.isInteger(from?.day)) {
    const value = `${String(from.year).padStart(4, "0")}-${String(from.month).padStart(2, "0")}-${String(from.day).padStart(2, "0")}`;
    const parsed = new Date(`${value}T00:00:00Z`);
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value) date = value;
  }
  const duration = text(item.duration, 200);
  const hours = Number(duration.match(/(\d+)\s*hr\b/i)?.[1] || 0);
  const minutes = Number(duration.match(/(\d+)\s*min\b/i)?.[1] || 0);
  const length = hours * 60 + minutes;
  const season = { winter: "Winter", spring: "Spring", summer: "Summer", fall: "Fall" }[item.season];
  return {
    mal_id: item.mal_id, source_url: `https://myanimelist.net/anime/${item.mal_id}`, source_name: "MyAnimeList",
    title: text(item.title, 500), image: httpUrl(item.images?.jpg?.large_image_url || item.images?.webp?.large_image_url),
    release_date: date, total_episodes: Number.isInteger(item.episodes) && item.episodes > 0 && item.episodes <= 2147483647 ? item.episodes : "",
    mal_score: typeof item.score === "number" && item.score >= 0 && item.score <= 10 ? item.score : "",
    synopsis: text(item.synopsis, 20000), selected_genres: [...new Set([...names(item.genres), ...names(item.themes), ...names(item.demographics)])],
    selected_seasons: season && Number.isInteger(item.year) && item.year >= 1900 && item.year <= 2100 ? [{ season, year: item.year }] : [],
    studio: names(item.studios).join(", ").slice(0, 200),
    anime_type: ["TV", "Movie", "OVA", "ONA", "Special"].includes(item.type) ? item.type : item.type === "TV Special" ? "Special" : "",
    duration_minutes: length > 0 && length <= 600 ? length : "", trailer_url: httpUrl(item.trailer?.url),
  };
}

export function createAniListLookup(fetchImpl = fetch) {
  return async input => {
    const request = parseImportQuery(input);
    const fields = 'id idMal title { romaji english } coverImage { extraLarge large } description(asHtml:false) startDate { year month day } episodes genres season seasonYear studios(isMain:true) { nodes { name } } format duration trailer { id site }';
    const query = request.byId ? `query($id:Int) { Media(idMal:$id,type:ANIME) { ${fields} } }` : `query($search:String) { Page(page:1,perPage:6) { media(search:$search,type:ANIME,sort:SEARCH_MATCH) { ${fields} } } }`;
    let response, body;
    try {
      response = await fetchImpl('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(12000), redirect: 'error', body: JSON.stringify({ query, variables: request.byId ? { id: Number(request.key.slice(3)) } : { search: input.trim() } }) });
      body = await response.json();
    } catch { throw failure("Sumber metadata belum dapat dihubungi. Coba lagi atau isi form secara manual.", 502); }
    if (response.status === 429) throw failure("Sumber cadangan sedang membatasi pencarian. Tunggu sebentar lalu coba lagi.", 429, 60);
    if (response.status === 404 || body?.errors?.some(error => error.status === 404)) throw failure("Anime belum ditemukan. Coba judul lain atau periksa tautannya.", 404);
    if (!response.ok || body?.errors?.length || !body?.data) throw failure("Sumber cadangan belum dapat memuat data anime.", 502);
    const rows = request.byId ? [body.data.Media] : body.data.Page?.media;
    if (!Array.isArray(rows)) throw failure("Respons sumber cadangan tidak valid.", 502);
    const plain = value => text(value, 30000).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[name]).replace(/&#(\d+);/g, (_, number) => Number(number) <= 1114111 ? String.fromCodePoint(Number(number)) : '');
    const results = rows.slice(0, 6).filter(item => Number.isInteger(item?.id) && item.id > 0).map(item => {
      const formats = { TV: 'TV', TV_SHORT: 'TV', MOVIE: 'Movie', OVA: 'OVA', ONA: 'ONA', SPECIAL: 'Special', TV_SPECIAL: 'Special' };
      const mapped = mapImportedAnime({ mal_id: item.idMal, title: item.title?.romaji || item.title?.english,
        images: { jpg: { large_image_url: item.coverImage?.extraLarge || item.coverImage?.large } }, aired: { prop: { from: item.startDate } }, episodes: item.episodes,
        score: null, synopsis: plain(item.description), season: item.season?.toLowerCase(), year: item.seasonYear,
        genres: item.genres?.map(name => ({ name })), studios: item.studios?.nodes, type: formats[item.format] || '', duration: item.duration ? `${item.duration} min` : '',
        trailer: { url: item.trailer?.site === 'youtube' && /^[\w-]+$/.test(item.trailer.id) ? `https://www.youtube.com/watch?v=${item.trailer.id}` : '' },
      });
      return mapped ? { ...mapped, source_url: `https://anilist.co/anime/${item.id}`, source_name: 'AniList' } : null;
    }).filter(Boolean);
    if (request.byId && (!results.length || `id:${results[0].mal_id}` !== request.key)) throw failure("Data anime dari sumber cadangan tidak cocok.", 502);
    return results;
  };
}

export function createJikanLookup({ fetchImpl = fetch, now = Date.now, minGap = 1100, fallbackLookup = null } = {}) {
  const cache = new Map(), pending = new Map();
  let nextRequest = 0, unavailableUntil = 0;
  async function fallback(input) {
    try { return await fallbackLookup(input); }
    catch (error) {
      if (error.status === 429) nextRequest = now() + Math.min(60, Math.max(1, error.retryAfter || 60)) * 1000;
      throw error;
    }
  }
  return async input => {
    const request = parseImportQuery(input);
    const cached = cache.get(request.key);
    if (cached && cached.until > now()) return cached.results;
    if (pending.has(request.key)) return pending.get(request.key);
    if (now() < nextRequest) throw failure("Pencarian sedang dibatasi. Tunggu sebentar lalu coba lagi.", 429, Math.max(1, Math.ceil((nextRequest - now()) / 1000)));
    nextRequest = now() + minGap;
    const promise = (async () => {
      let results;
      if (fallbackLookup && now() < unavailableUntil) results = await fallback(input);
      else {
      try {
      let response;
      try { response = await fetchImpl(`https://api.jikan.moe/v4${request.path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000), redirect: "error" }); }
      catch (error) { throw failure(error.name === "TimeoutError" ? "MyAnimeList belum merespons. Coba lagi atau isi form secara manual." : "Sumber MyAnimeList belum dapat dihubungi. Coba lagi atau isi form secara manual.", error.name === "TimeoutError" ? 504 : 502); }
      if (response.status === 429) {
        const wait = Math.min(60, Math.max(5, Number(response.headers.get("retry-after")) || 5));
        nextRequest = now() + wait * 1000;
        throw failure("Sumber MyAnimeList sedang membatasi pencarian. Tunggu sebentar lalu coba lagi.", 429, Math.ceil(wait));
      }
      if (response.status === 404) throw failure("Anime tidak ditemukan di MyAnimeList. Periksa ID atau tautannya.", 404);
      if (!response.ok) throw failure("Data MyAnimeList belum dapat dimuat. Coba lagi atau isi form secara manual.", 502);
      let body;
      try { body = await response.json(); } catch { throw failure("Respons sumber tidak valid. Coba lagi nanti.", 502); }
      if (request.byId ? !body?.data || Array.isArray(body.data) : !Array.isArray(body?.data)) throw failure("Respons sumber tidak valid. Coba lagi nanti.", 502);
      results = (request.byId ? [body.data] : body.data).slice(0, 6).map(mapImportedAnime).filter(Boolean);
      if (request.byId && (!results.length || `id:${results[0].mal_id}` !== request.key)) throw failure("Data anime dari sumber tidak cocok. Coba lagi nanti.", 502);
      } catch (error) {
        if (!fallbackLookup || ![502, 504].includes(error.status)) throw error;
        unavailableUntil = now() + 300000;
        results = await fallback(input);
      }
      }
      cache.delete(request.key);
      cache.set(request.key, { results, until: now() + 600000 });
      while (cache.size > 100) cache.delete(cache.keys().next().value);
      return results;
    })().finally(() => pending.delete(request.key));
    pending.set(request.key, promise);
    return promise;
  };
}

export function createAnimeImportRouter(verifyAdmin, lookup = createJikanLookup({ fallbackLookup: createAniListLookup() })) {
  const router = Router();
  router.get("/", verifyAdmin, async (req, res) => {
    res.set("Cache-Control", "no-store");
    try { res.json({ results: await lookup(req.query.query) }); }
    catch (error) {
      if (error.retryAfter) res.set("Retry-After", String(error.retryAfter));
      res.status(error.status || 502).json({ error: error.status ? error.message : "Pencarian anime belum dapat dilakukan. Silakan coba lagi." });
    }
  });
  return router;
}
