import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createAnimeAdminRouter, validateAnime } from "./animeAdmin.js";

const payload = {
  title: "Frieren", image: "/gambar/SousounoFrieren.jpg", release_date: "2023-09-29",
  rating: "9.5", mal_score: "9.32", total_episodes: "28", note: "Test synopsis", url: "https://example.com/anime",
  selected_genres: ["Adventure", "Fantasy", "Adventure"],
  selected_seasons: [{ season: "Fall", year: 2023 }, { season: "Winter", year: 2024 }],
};

async function fixture(t, respond = () => ({ rows: [{ id: 7 }] })) {
  const queries = [];
  let released = 0;
  let connections = 0;
  const client = {
    query: async (sql, values) => { queries.push({ sql, values, connection: "client" }); return respond(sql, values); },
    release: () => { released++; },
  };
  const pool = {
    connect: async () => { connections++; return client; },
    query: async (sql, values) => { queries.push({ sql, values, connection: "pool" }); return respond(sql, values); },
  };
  const app = express();
  app.use(express.json());
  app.use("/api/anime", createAnimeAdminRouter(pool, (req, res, next) => req.headers.authorization === "Bearer test-admin"
    ? next() : res.status(401).json({ error: "Login required" })));
  app.post("/api/anime/:id/click", (req, res) => res.json({ success: true }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const request = (path, method = "GET", body, authorized = true) => fetch(`http://127.0.0.1:${server.address().port}/api/anime${path}`, {
    method, headers: { "Content-Type": "application/json", ...(authorized ? { Authorization: "Bearer test-admin" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { request, queries, released: () => released, connections: () => connections };
}

test("validates dates, score bounds, episode counts, URLs, and all seasons", () => {
  const data = validateAnime(payload);
  assert.equal(data.values[0], "Frieren");
  assert.deepEqual(data.genres, ["Adventure", "Fantasy"]);
  assert.equal(data.seasons.length, 2);
  for (const patch of [
    { title: "  " }, { release_date: "2023-02-30" }, { rating: 11 }, { mal_score: -1 },
    { total_episodes: 1.5 }, { url: "javascript:alert(1)" }, { image: "javascript:alert(1)" },
    { selected_genres: "Fantasy" }, { selected_seasons: [{ season: "Invalid", year: 2024 }] },
    { selected_seasons: [{ season: "Fall", year: null }] },
  ]) assert.throws(() => validateAnime({ ...payload, ...patch }), { status: 400 });
});

test("create/update/delete require admin; detail and click remain public", async t => {
  const f = await fixture(t);
  for (const [path, method, body] of [["", "POST", payload], ["/7", "PUT", payload], ["/7", "DELETE"]]) {
    assert.equal((await f.request(path, method, body, false)).status, 401);
  }
  assert.equal(f.queries.length, 0);
  assert.equal((await f.request("/7", "GET", null, false)).status, 200);
  assert.equal((await f.request("/7/click", "POST", null, false)).status, 200);
});

test("invalid IDs and payloads do not connect or mutate the database", async t => {
  const f = await fixture(t);
  assert.equal((await f.request("/bad", "DELETE")).status, 400);
  assert.equal((await f.request("/7", "PUT", { ...payload, release_date: "2023-02-30" })).status, 400);
  assert.equal(f.connections(), 0);
});

test("create commits anime and every genre/season on one connection", async t => {
  const f = await fixture(t, sql => ({ rows: sql.startsWith("SELECT id FROM genres") || sql.startsWith("SELECT id FROM seasons") ? [] : [{ id: 7 }] }));
  assert.equal((await f.request("", "POST", { ...payload, featured: true, banner_image: "/gambar/banner.jpg", banner_position_x: 25, banner_position_y: 75, banner_zoom: 1.2, mal_id: 52991 })).status, 201);
  assert.equal(f.queries[0].sql, "BEGIN");
  assert.equal(f.queries.at(-1).sql, "COMMIT");
  assert.ok(f.queries.every(q => q.connection === "client"));
  assert.equal(f.queries.filter(q => q.sql.startsWith("INSERT INTO anime_seasons")).length, 2);
  assert.equal(f.queries.filter(q => q.sql.startsWith("INSERT INTO anime_genres")).length, 2);
  assert.equal(f.queries.filter(q => q.sql.startsWith("INSERT INTO anime_journal")).length, 1);
  const journal = f.queries.find(q => q.sql.startsWith("INSERT INTO anime_journal"));
  assert.equal(journal.values[10], true);
  assert.equal(journal.values[11], "/gambar/banner.jpg");
  assert.deepEqual(journal.values.slice(12, 15), [25, 75, 1.2]);
  assert.equal(journal.values[15], 52991);
  assert.equal(f.released(), 1);
});

test("update replaces relationships and preserves the live click count", async t => {
  const f = await fixture(t);
  const response = await f.request("/7", "PUT", payload);
  assert.equal(response.status, 200);
  const update = f.queries.find(q => q.sql.startsWith("UPDATE anime"));
  assert.ok(!update.sql.includes("click_count"));
  assert.equal(update.values.at(-1), 7);
  assert.equal(f.queries.filter(q => q.sql.startsWith("DELETE FROM anime_")).length, 2);
  assert.equal(f.queries.at(-1).sql, "COMMIT");
  assert.equal(f.released(), 1);
});

test("clearing genre and season selections removes old relationships", async t => {
  const f = await fixture(t);
  assert.equal((await f.request("/7", "PUT", { ...payload, selected_genres: [], selected_seasons: [] })).status, 200);
  assert.equal(f.queries.filter(q => q.sql.startsWith("DELETE FROM anime_")).length, 2);
  assert.equal(f.queries.filter(q => q.sql.startsWith("INSERT INTO anime_genres") || q.sql.startsWith("INSERT INTO anime_seasons")).length, 0);
});

test("missing anime returns 404 and rolls back update and delete", async t => {
  const f = await fixture(t, () => ({ rows: [] }));
  assert.equal((await f.request("/7", "PUT", payload)).status, 404);
  assert.equal(f.queries.at(-1).sql, "ROLLBACK");
  assert.equal((await f.request("/7", "DELETE")).status, 404);
  assert.equal(f.queries.at(-1).sql, "ROLLBACK");
  assert.equal((await f.request("/7")).status, 404);
  assert.equal(f.released(), 2);
});

test("delete removes only the anime and its links, keeping shared genres/seasons", async t => {
  const f = await fixture(t);
  assert.equal((await f.request("/7", "DELETE")).status, 200);
  assert.deepEqual(f.queries.map(q => q.sql), ["BEGIN", "SELECT id FROM anime WHERE id = $1 FOR UPDATE", "DELETE FROM anime_genres WHERE anime_id = $1", "DELETE FROM anime_seasons WHERE anime_id = $1", "DELETE FROM anime WHERE id = $1", "COMMIT"]);
  assert.equal(f.released(), 1);
});

test("relation failure rolls back the whole edit and releases connection", async t => {
  const f = await fixture(t, sql => {
    if (sql.startsWith("INSERT INTO anime_genres")) throw new Error("Simulated constraint failure");
    return { rows: [{ id: 7 }] };
  });
  assert.equal((await f.request("/7", "PUT", payload)).status, 500);
  assert.equal(f.queries.at(-1).sql, "ROLLBACK");
  assert.ok(!f.queries.some(q => q.sql === "COMMIT"));
  assert.equal(f.released(), 1);
});

test("public detail exposes journal data without requiring an admin token", async t => {
  const f = await fixture(t, () => ({ rows: [{ id: 7, title: "Frieren", watch_status: "watching", watched_episodes: 6, jacob_review: "A considered review", review_spoiler: true, selected_seasons: [{ season: "Fall", year: 2023 }] }] }));
  const response = await f.request("/7", "GET", null, false);
  assert.equal(response.status, 200);
  const anime = await response.json();
  assert.equal(anime.watched_episodes, 6);
  assert.equal(anime.jacob_review, "A considered review");
  assert.deepEqual(anime.seasons, ["Fall 2023"]);
});

test("an old-client edit preserves the journal and writes it in the same transaction", async t => {
  const previous = { id: 7, watch_status: "watching", watched_episodes: 6, jacob_review: "Keep this review", review_spoiler: true, featured: true, banner_image: "/gambar/banner.jpg", banner_position_x: "82.50", banner_position_y: "35.00", banner_zoom: "1.25" };
  const f = await fixture(t, sql => ({ rows: [sql.includes("FOR UPDATE OF a") ? previous : { id: 7 }] }));
  assert.equal((await f.request("/7", "PUT", payload)).status, 200);
  const journal = f.queries.find(q => q.sql.startsWith("INSERT INTO anime_journal"));
  assert.equal(journal.connection, "client");
  assert.equal(journal.values[1], "watching");
  assert.equal(journal.values[2], 6);
  assert.equal(journal.values[4], "Keep this review");
  assert.equal(journal.values[5], true);
  assert.deepEqual(journal.values.slice(12, 15), [82.5, 35, 1.25]);
  assert.equal(journal.values[10], true);
  assert.equal(journal.values[11], "/gambar/banner.jpg");
  assert.equal(f.queries.at(-1).sql, "COMMIT");
});

test("invalid progress rolls back before updating an existing anime", async t => {
  const f = await fixture(t);
  assert.equal((await f.request("/7", "PUT", { ...payload, watch_status: "watching", watched_episodes: 29 })).status, 400);
  assert.equal(f.queries.at(-1).sql, "ROLLBACK");
  assert.ok(!f.queries.some(q => q.sql.startsWith("UPDATE anime")));
});

test("a duplicate MAL source rolls back the complete insert and returns a useful conflict", async t => {
  const f = await fixture(t, sql => {
    if (sql.startsWith("INSERT INTO anime_journal")) throw Object.assign(new Error("duplicate"), { code: "23505", constraint: "anime_journal_mal_id_unique" });
    return { rows: [{ id: 7 }] };
  });
  const response = await f.request("", "POST", { ...payload, mal_id: 52991 });
  assert.equal(response.status, 409);
  assert.match((await response.json()).error, /sudah ada/);
  assert.equal(f.queries.at(-1).sql, "ROLLBACK");
  assert.equal(f.released(), 1);
});
