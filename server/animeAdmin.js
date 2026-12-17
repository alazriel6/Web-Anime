import { Router } from "express";
import { JOURNAL_FIELDS, saveJournal, validateJournal } from "./animeJournal.js";

function invalid(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function text(value, label, max = 10000) {
  if (value == null) return "";
  if (typeof value !== "string" || value.length > max) throw invalid(`${label} tidak valid.`);
  return value.trim();
}

function number(value, label, { fallback = null, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  if (value === "" || value == null) return fallback;
  if (typeof value !== "number" && typeof value !== "string") throw invalid(`${label} tidak valid.`);
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0 || result > max || (integer && !Number.isSafeInteger(result))) {
    throw invalid(`${label} harus berupa ${integer ? "bilangan bulat" : "angka"} antara 0 dan ${max}.`);
  }
  return result;
}

function animeId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) throw invalid("ID anime tidak valid.");
  return Number(value);
}

export function validateAnime(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw invalid("Data anime tidak valid.");
  const title = text(body.title, "Judul", 500);
  if (!title) throw invalid("Judul anime wajib diisi.");
  const date = text(body.release_date, "Tanggal rilis", 10);
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw invalid("Tanggal rilis wajib diisi dengan tanggal yang valid.");
  }
  const image = text(body.image, "Gambar", 4000);
  if (image && !/^(https?:\/\/|\/(?!\/))/i.test(image)) throw invalid("Gambar harus berupa path /gambar atau URL http/https.");
  const url = text(body.url, "Link", 4000);
  if (url) {
    let parsedUrl;
    try { parsedUrl = new URL(url); } catch { throw invalid("Link streaming / download tidak valid."); }
    if (!["http:", "https:"].includes(parsedUrl.protocol)) throw invalid("Link harus menggunakan http atau https.");
  }
  if (body.selected_genres != null && !Array.isArray(body.selected_genres)) throw invalid("Daftar genre tidak valid.");
  const genres = [...new Set((body.selected_genres || []).map(item => text(item, "Genre", 100)).filter(Boolean))];
  const rawSeasons = body.selected_seasons ?? (body.season ? [{ season: body.season, year: body.year }] : []);
  if (!Array.isArray(rawSeasons)) throw invalid("Daftar musim tidak valid.");
  const seasons = [];
  for (const item of rawSeasons) {
    const season = text(item?.season, "Musim", 30);
    const year = number(item?.year, "Tahun", { max: 2100, integer: true });
    if (!["Winter", "Spring", "Summer", "Fall"].includes(season) || year < 1900) throw invalid("Musim atau tahun rilis tidak valid.");
    if (!seasons.some(entry => entry.season === season && entry.year === year)) seasons.push({ season, year });
  }
  return {
    values: [title, image, date,
      number(body.rating, "Rating admin", { max: 10 }), text(body.note, "Sinopsis"), url,
      number(body.total_episodes, "Jumlah episode", { integer: true, max: 2147483647 }),
      number(body.mal_score, "Skor MAL", { max: 10, fallback: 0 })],
    genres, seasons,
    clickCount: number(body.click_count, "Jumlah klik", { integer: true, fallback: 0, max: 2147483647 }),
  };
}

async function transaction(pool, operation) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function saveRelations(client, id, data) {
  for (const name of data.genres) {
    let result = await client.query("SELECT id FROM genres WHERE name = $1", [name]);
    if (!result.rows.length) result = await client.query("INSERT INTO genres (name) VALUES ($1) RETURNING id", [name]);
    await client.query("INSERT INTO anime_genres (anime_id, genre_id) VALUES ($1, $2) ON CONFLICT (anime_id, genre_id) DO NOTHING", [id, result.rows[0].id]);
  }
  for (const { season, year } of data.seasons) {
    let result = await client.query("SELECT id FROM seasons WHERE season = $1 AND year = $2", [season, year]);
    if (!result.rows.length) result = await client.query("INSERT INTO seasons (season, year) VALUES ($1, $2) RETURNING id", [season, year]);
    await client.query("INSERT INTO anime_seasons (anime_id, season_id) VALUES ($1, $2) ON CONFLICT (anime_id, season_id) DO NOTHING", [id, result.rows[0].id]);
  }
}

export function createAnimeAdminRouter(pool, verifyAdmin) {
  const router = Router();

  function handleError(res, error) {
    if (error.code === "23505" && error.constraint === "anime_journal_mal_id_unique") return res.status(409).json({ error: "Anime dari MyAnimeList ini sudah ada di koleksi. Buka judul yang sudah ada untuk mengeditnya." });
    if (!error.status) console.error("Anime admin request failed:", error.message);
    res.status(error.status || 500).json({ error: error.status ? error.message : "Permintaan data anime gagal. Silakan coba lagi." });
  }

  // Catalog details are public. Every mutation below still requires verifyAdmin.
  router.get("/:id", async (req, res) => {
    try {
      const id = animeId(req.params.id);
      const result = await pool.query(`
        SELECT a.id, a.title, a.image, TO_CHAR(a.release_date, 'YYYY-MM-DD') AS release_date,
          a.rating, a.note, a.url, a.total_episodes, a.mal_score, a.click_count,
          COALESCE(j.watch_status, 'untracked') AS watch_status, COALESCE(j.watched_episodes, 0) AS watched_episodes,
          j.synopsis, j.jacob_review, j.review_spoiler, j.studio, j.anime_type, j.duration_minutes, j.trailer_url,
          COALESCE(j.featured, FALSE) AS featured, COALESCE(j.banner_image, '') AS banner_image,
          COALESCE(j.banner_position_x, 50) AS banner_position_x, COALESCE(j.banner_position_y, 50) AS banner_position_y, COALESCE(j.banner_zoom, 1) AS banner_zoom,
          j.mal_id, j.metadata_source_url,
          COALESCE(j.detail_banner_image, '') AS detail_banner_image,
          COALESCE(j.detail_banner_position_x, 50) AS detail_banner_position_x, COALESCE(j.detail_banner_position_y, 50) AS detail_banner_position_y, COALESCE(j.detail_banner_zoom, 1) AS detail_banner_zoom,
          COALESCE((SELECT json_agg(g.name ORDER BY g.name) FROM genres g
            JOIN anime_genres ag ON ag.genre_id = g.id WHERE ag.anime_id = a.id), '[]'::json) AS genres,
          COALESCE((SELECT json_agg(json_build_object('season', s.season, 'year', s.year) ORDER BY s.year, s.season)
            FROM seasons s JOIN anime_seasons ans ON ans.season_id = s.id WHERE ans.anime_id = a.id), '[]'::json) AS selected_seasons
        FROM anime a LEFT JOIN anime_journal j ON j.anime_id = a.id WHERE a.id = $1`, [id]);
      if (!result.rows.length) throw invalid("Anime tidak ditemukan. Data mungkin sudah dihapus.", 404);
      const anime = result.rows[0];
      res.json({ ...anime, seasons: (anime.selected_seasons || []).map(item => `${item.season} ${item.year}`) });
    } catch (error) { handleError(res, error); }
  });

  router.post("/", verifyAdmin, async (req, res) => {
    try {
      const data = validateAnime(req.body);
      const journal = validateJournal(req.body, data.values[6]);
      const id = await transaction(pool, async client => {
        const result = await client.query(`INSERT INTO anime
          (title, image, release_date, rating, note, url, total_episodes, mal_score, click_count)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`, [...data.values, data.clickCount]);
        const id = result.rows[0].id;
        await saveJournal(client, id, journal);
        await saveRelations(client, id, data);
        return id;
      });
      res.status(201).json({ success: true, anime_id: id });
    } catch (error) { handleError(res, error); }
  });

  router.put("/:id", verifyAdmin, async (req, res) => {
    try {
      const id = animeId(req.params.id);
      const data = validateAnime(req.body);
      await transaction(pool, async client => {
        const existing = await client.query(`SELECT a.id, ${JOURNAL_FIELDS.map(field => `j.${field}`).join(", ")}
          FROM anime a LEFT JOIN anime_journal j ON j.anime_id = a.id WHERE a.id = $1 FOR UPDATE OF a`, [id]);
        if (!existing.rows.length) throw invalid("Anime tidak ditemukan. Data mungkin sudah dihapus.", 404);
        // Preserve journal fields when an older client edits only the original catalog fields.
        const journal = validateJournal(req.body, data.values[6], existing.rows[0]);
        // Preserve the live click counter while editing catalog fields.
        const result = await client.query(`UPDATE anime SET title = $1, image = $2, release_date = $3,
          rating = $4, note = $5, url = $6, total_episodes = $7, mal_score = $8 WHERE id = $9 RETURNING id`, [...data.values, id]);
        if (!result.rows.length) throw invalid("Anime tidak ditemukan. Data mungkin sudah dihapus.", 404);
        await saveJournal(client, id, journal);
        await client.query("DELETE FROM anime_genres WHERE anime_id = $1", [id]);
        await client.query("DELETE FROM anime_seasons WHERE anime_id = $1", [id]);
        await saveRelations(client, id, data);
      });
      res.json({ success: true, anime_id: id });
    } catch (error) { handleError(res, error); }
  });

  router.delete("/:id", verifyAdmin, async (req, res) => {
    try {
      const id = animeId(req.params.id);
      await transaction(pool, async client => {
        const existing = await client.query("SELECT id FROM anime WHERE id = $1 FOR UPDATE", [id]);
        if (!existing.rows.length) throw invalid("Anime tidak ditemukan. Data mungkin sudah dihapus.", 404);
        await client.query("DELETE FROM anime_genres WHERE anime_id = $1", [id]);
        await client.query("DELETE FROM anime_seasons WHERE anime_id = $1", [id]);
        await client.query("DELETE FROM anime WHERE id = $1", [id]);
      });
      res.json({ success: true, anime_id: id });
    } catch (error) { handleError(res, error); }
  });

  return router;
}
