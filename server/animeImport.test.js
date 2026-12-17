import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { parseImportQuery, mapImportedAnime, createJikanLookup, createAniListLookup, createAnimeImportRouter } from "./animeImport.js";

const source = { mal_id: 52991, title: 'Sousou no Frieren', images: { jpg: { large_image_url: 'https://cdn.myanimelist.net/frieren.jpg' } }, aired: { prop: { from: { year: 2023, month: 9, day: 29 } } }, episodes: 28, score: 9.29, synopsis: 'A journey.', season: 'fall', year: 2023, genres: [{ name: 'Fantasy' }], themes: [{ name: 'Adventure' }], demographics: [{ name: 'Shounen' }], studios: [{ name: 'Madhouse' }], type: 'TV', duration: '24 min per ep', trailer: { url: 'https://www.youtube.com/watch?v=example' } };

test("lookup accepts MAL IDs/links and encodes plain-title searches without fetching user URLs", () => {
  for (const value of ['52991', 'https://myanimelist.net/anime/52991/Sousou_no_Frieren?cat=anime', 'myanimelist.net/anime/52991']) assert.equal(parseImportQuery(value).path, '/anime/52991');
  assert.match(parseImportQuery('Fate/stay & limit=99').path, /q=Fate%2Fstay\+%26\+limit%3D99&limit=6/);
  for (const value of [undefined, '', 'a', '0', '99999999999999', 'https://localhost/anime/52991', 'https://myanimelist.net.evil.test/anime/52991', 'https://myanimelist.net:4430/anime/52991', 'https://user@myanimelist.net/anime/52991', 'https://myanimelist.net/manga/1']) assert.throws(() => parseImportQuery(value), { status: 400 });
});

test("metadata maps source fields and never assigns Jacob ratings, reviews, watch status or streaming URLs", () => {
  const data = mapImportedAnime(source);
  assert.equal(data.release_date, '2023-09-29');
  assert.equal(data.duration_minutes, 24);
  assert.equal(data.mal_score, 9.29);
  assert.deepEqual(data.selected_genres, ['Fantasy', 'Adventure', 'Shounen']);
  assert.deepEqual(data.selected_seasons, [{ season: 'Fall', year: 2023 }]);
  for (const key of ['rating', 'jacob_review', 'watch_status', 'url', 'banner_image']) assert.equal(key in data, false);
  const incomplete = mapImportedAnime({ ...source, score: null, episodes: null, aired: { prop: { from: { year: 2026, month: null, day: null } } }, season: null, duration: 'Unknown', type: 'Music', images: { jpg: { large_image_url: 'javascript:alert(1)' } } });
  for (const key of ['release_date', 'total_episodes', 'mal_score', 'duration_minutes', 'anime_type', 'image']) assert.equal(incomplete[key], '');
  assert.equal(mapImportedAnime({ ...source, duration: '1 hr. 30 min.' }).duration_minutes, 90);
  assert.equal(mapImportedAnime(null), null);
});

test("cached and simultaneous identical lookups share one upstream request; new requests respect cooldown", async () => {
  let calls = 0, clock = 1000, finish;
  const lookup = createJikanLookup({ now: () => clock, fetchImpl: async url => { calls++; assert.ok(url.startsWith('https://api.jikan.moe/v4/')); await new Promise(resolve => { finish = resolve; }); return Response.json({ data: [source] }); } });
  const first = lookup('Frieren'), second = lookup('Frieren');
  finish();
  assert.deepEqual(await first, await second);
  assert.equal(calls, 1);
  await lookup('frieren');
  assert.equal(calls, 1);
  await assert.rejects(lookup('Naruto'), { status: 429 });
  clock += 1100;
  const third = lookup('Naruto'); finish(); await third;
  assert.equal(calls, 2);
});

test("upstream throttling, missing records, timeouts and invalid responses produce readable errors", async () => {
  for (const [reply, expected] of [[() => new Response('', { status: 429 }), 429], [() => new Response('', { status: 404 }), 404], [() => new Response('', { status: 503 }), 502], [() => Response.json({ data: null }), 502], [() => { throw Object.assign(new Error(), { name: 'TimeoutError' }); }, 504], [() => Response.json({ data: { ...source, mal_id: 20 } }), 502]]) {
    await assert.rejects(createJikanLookup({ fetchImpl: async () => reply() })('52991'), { status: expected });
  }
  let clock = 1;
  const throttled = createJikanLookup({ now: () => clock, fetchImpl: async () => new Response('', { status: 429, headers: { 'Retry-After': '10' } }) });
  await assert.rejects(throttled('Frieren'), { status: 429, retryAfter: 10 });
  clock += 2000;
  await assert.rejects(throttled('Naruto'), { status: 429, retryAfter: 8 });
});

test("import route requires admin and returns source metadata without mutating the database", async t => {
  let calls = 0;
  const app = express();
  app.use('/api/admin/anime-import', createAnimeImportRouter((req, res, next) => req.headers.authorization === 'Bearer test-admin' ? next() : res.sendStatus(401), async () => { calls++; return [mapImportedAnime(source)]; }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const url = `http://127.0.0.1:${server.address().port}/api/admin/anime-import?query=Frieren`;
  assert.equal((await fetch(url)).status, 401);
  assert.equal(calls, 0);
  const response = await fetch(url, { headers: { Authorization: 'Bearer test-admin' } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal((await response.json()).results[0].mal_id, 52991);
});

test("AniList fallback retains MAL identity and source credit without relabeling its score as MAL", async () => {
  const lookup = createAniListLookup(async (url, options) => {
    assert.equal(url, 'https://graphql.anilist.co');
    assert.deepEqual(JSON.parse(options.body).variables, { id: 52991 });
    return Response.json({ data: { Media: { id: 154587, idMal: 52991, title: { romaji: 'Sousou no Frieren' }, startDate: { year: 2023, month: 9, day: 29 }, description: 'A<br>journey &amp; friends.', genres: ['Fantasy'], format: 'TV', duration: 24, averageScore: 93, episodes: 28 } } });
  });
  const [anime] = await lookup('52991');
  assert.equal(anime.source_url, 'https://anilist.co/anime/154587');
  assert.equal(anime.source_name, 'AniList');
  assert.equal(anime.mal_id, 52991);
  assert.equal(anime.mal_score, '');
  assert.equal(anime.synopsis, 'A\njourney & friends.');
});

test("failed primary uses cached fallback and avoids repeated timeouts for subsequent searches", async () => {
  let calls = 0, fallbacks = 0, clock = 100;
  const lookup = createJikanLookup({ now: () => clock, fetchImpl: async () => { calls++; throw new Error('Offline'); }, fallbackLookup: async () => { fallbacks++; return [{ ...mapImportedAnime(source), source_name: 'AniList' }]; } });
  await lookup('Frieren'); await lookup('Frieren');
  clock += 1100; await lookup('Naruto');
  assert.equal(calls, 1);
  assert.equal(fallbacks, 2);
});
