export const JOURNAL_FIELDS = ["watch_status", "watched_episodes", "synopsis", "jacob_review", "review_spoiler", "studio", "anime_type", "duration_minutes", "trailer_url", "featured", "banner_image", "banner_position_x", "banner_position_y", "banner_zoom", "mal_id", "metadata_source_url", "detail_banner_image", "detail_banner_position_x", "detail_banner_position_y", "detail_banner_zoom"];
export const WATCH_STATUSES = ["untracked", "plan_to_watch", "watching", "completed", "on_hold", "dropped"];

export async function saveJournal(client, animeId, journal) {
  await client.query(`INSERT INTO anime_journal (anime_id, ${JOURNAL_FIELDS.join(", ")})
    VALUES (${Array.from({ length: JOURNAL_FIELDS.length + 1 }, (_, index) => `$${index + 1}`).join(", ")})
    ON CONFLICT (anime_id) DO UPDATE SET ${JOURNAL_FIELDS.map(field => `${field} = EXCLUDED.${field}`).join(", ")}`,
  [animeId, ...JOURNAL_FIELDS.map(field => journal[field])]);
}

function invalid(message) { return Object.assign(new Error(message), { status: 400 }); }

export function validateJournal(body, totalEpisodes, previous = {}) {
  const value = (name, fallback) => Object.hasOwn(body, name) ? body[name] : previous[name] ?? fallback;
  const cleanText = (name, label, max) => {
    const input = value(name, "");
    if (typeof input !== "string" || input.length > max) throw invalid(`${label} maksimal ${max} karakter.`);
    return input.trim();
  };
  const watch_status = value("watch_status", "untracked");
  if (!WATCH_STATUSES.includes(watch_status)) throw invalid("Status tontonan tidak valid.");
  const rawEpisodes = value("watched_episodes", 0);
  let watched_episodes = rawEpisodes === "" ? 0 : Number(rawEpisodes);
  if (!["number", "string"].includes(typeof rawEpisodes) || !Number.isSafeInteger(watched_episodes) || watched_episodes < 0 || watched_episodes > 2147483647) {
    throw invalid("Episode yang ditonton harus berupa bilangan bulat mulai dari 0.");
  }
  if (totalEpisodes > 0 && watched_episodes > totalEpisodes) throw invalid("Episode yang ditonton tidak boleh melebihi jumlah episode anime.");
  if (["untracked", "plan_to_watch"].includes(watch_status)) {
    if (Object.hasOwn(body, "watched_episodes") && watched_episodes > 0) throw invalid("Pilih status sedang ditonton, selesai, ditunda, atau dihentikan untuk mencatat progres episode.");
    watched_episodes = 0;
  }
  if (watch_status === "completed" && totalEpisodes > 0) watched_episodes = totalEpisodes;
  const review_spoiler = value("review_spoiler", false);
  if (typeof review_spoiler !== "boolean") throw invalid("Pilihan spoiler tidak valid.");
  const anime_type = value("anime_type", "");
  if (!["", "TV", "Movie", "OVA", "ONA", "Special"].includes(anime_type)) throw invalid("Format anime tidak valid.");
  const rawDuration = value("duration_minutes", null);
  const duration_minutes = rawDuration === "" || rawDuration === null ? null : Number(rawDuration);
  if (duration_minutes !== null && (!["number", "string"].includes(typeof rawDuration) || !Number.isInteger(duration_minutes) || duration_minutes < 1 || duration_minutes > 600)) {
    throw invalid("Durasi harus berupa bilangan bulat antara 1 dan 600 menit.");
  }
  const trailer_url = cleanText("trailer_url", "Link trailer", 4000);
  if (trailer_url) {
    let url;
    try { url = new URL(trailer_url); } catch { throw invalid("Link trailer tidak valid."); }
    if (!["https:", "http:"].includes(url.protocol)) throw invalid("Link trailer harus menggunakan http atau https.");
  }
  const featured = value("featured", false);
  if (typeof featured !== "boolean") throw invalid("Pilihan banner tidak valid.");
  const banner_image = cleanText("banner_image", "Gambar banner", 4000);
  if (banner_image && !/^(https?:\/\/|\/(?!\/))/i.test(banner_image)) throw invalid("Gambar banner harus berupa path /gambar atau URL http/https.");
  const detail_banner_image = cleanText("detail_banner_image", "Gambar banner detail", 4000);
  if (detail_banner_image && !/^(https?:\/\/|\/(?!\/))/i.test(detail_banner_image)) throw invalid("Gambar banner detail harus berupa path /gambar atau URL http/https.");
  const bannerNumber = (name, fallback, min, max) => {
    const input = value(name, fallback);
    const parsed = Number(input);
    if (!["number", "string"].includes(typeof input) || String(input).trim() === "" || !Number.isFinite(parsed) || parsed < min || parsed > max) throw invalid("Posisi atau pembesaran banner tidak valid.");
    return Number(parsed.toFixed(2));
  };
  const rawMalId = value("mal_id", null);
  const mal_id = rawMalId === null || rawMalId === "" ? null : Number(rawMalId);
  if (mal_id !== null && (!["number", "string"].includes(typeof rawMalId) || !Number.isSafeInteger(mal_id) || mal_id < 1 || mal_id > 2147483647)) throw invalid("ID sumber MyAnimeList tidak valid.");
  const metadata_source_url = cleanText("metadata_source_url", "Tautan sumber metadata", 1000);
  if (metadata_source_url) {
    let parsed;
    try { parsed = new URL(metadata_source_url); } catch { throw invalid("Tautan sumber metadata tidak valid."); }
    if (parsed.protocol !== "https:" || !["myanimelist.net", "www.myanimelist.net", "anilist.co"].includes(parsed.hostname) || parsed.username || parsed.password || parsed.port || !/^\/anime\/[1-9]\d*(?:\/[^/]*)?\/?$/.test(parsed.pathname)) throw invalid("Tautan sumber metadata tidak valid.");
  }
  return {
    watch_status, watched_episodes, synopsis: cleanText("synopsis", "Sinopsis", 20000),
    jacob_review: cleanText("jacob_review", "Ulasan Jacob", 10000), review_spoiler,
    studio: cleanText("studio", "Studio", 200), anime_type, duration_minutes, trailer_url, featured, banner_image,
    banner_position_x: bannerNumber("banner_position_x", 50, 0, 100),
    banner_position_y: bannerNumber("banner_position_y", 50, 0, 100),
    banner_zoom: bannerNumber("banner_zoom", 1, 1, 2),
    mal_id,
    metadata_source_url,
    detail_banner_image,
    detail_banner_position_x: bannerNumber("detail_banner_position_x", 50, 0, 100),
    detail_banner_position_y: bannerNumber("detail_banner_position_y", 50, 0, 100),
    detail_banner_zoom: bannerNumber("detail_banner_zoom", 1, 1, 2),
  };
}
