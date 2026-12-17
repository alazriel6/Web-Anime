import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createAnimeDiscoveryRouter, createAnimeDiscoveryService, createAniListDiscovery, mapDiscoveryAnime } from "./animeDiscovery.js";
import { createImageMediaRouter } from "./imageMedia.js";

const source = { mal_id: 52991, title: "Sousou no Frieren", images: { jpg: { image_url: "https://cdn.myanimelist.net/images/anime/frieren.jpg" } }, aired: { from: "2023-09-29T00:00:00Z" }, score: 9.29, episodes: 28, type: "TV", rating: "PG-13" };
const nextTurn = () => new Promise(resolve => setImmediate(resolve));

test("discovery maps public metadata and accepts only known poster hosts, without inventing personal ratings", () => {
  const mapped = mapDiscoveryAnime(source);
  assert.equal(mapped.source_url, "https://myanimelist.net/anime/52991");
  assert.equal(mapped.mal_score, 9.29);
  for (const key of ["rating", "jacob_review", "watch_status"]) assert.equal(key in mapped, false);
  for (const image of ["http://cdn.myanimelist.net/a.jpg", "https://evil.test/a.jpg", "https://cdn.myanimelist.net.evil.test/a.jpg", "https://cdn.myanimelist.net:444/a.jpg"]) {
    assert.equal(mapDiscoveryAnime({ ...source, images: { jpg: { image_url: image } } }).image, "");
  }
  assert.equal(mapDiscoveryAnime({ ...source, score: null, aired: null }).mal_score, null);
  assert.equal(mapDiscoveryAnime({ ...source, aired: null }).release_date, null);
  assert.equal(mapDiscoveryAnime({ ...source, mal_id: -1 }), null);
});

test("fixed discovery categories share requests and cache data; repeated MAL entries are removed", async () => {
  let calls = 0, finish;
  const service = createAnimeDiscoveryService({ minGap: 0, fetchImpl: async url => {
    calls++; assert.match(url, /^https:\/\/api\.jikan\.moe\/v4\/seasons\/now\?/);
    await new Promise(resolve => { finish = resolve; });
    return Response.json({ data: [source, source] });
  } });
  const a = service.get("season"), b = service.get("season");
  await nextTurn(); finish();
  assert.deepEqual(await a, await b);
  assert.equal((await service.get("season")).items.length, 1);
  assert.equal(calls, 1);
  assert.equal(service.isPublicImage(source.images.jpg.image_url), true);
  assert.equal(service.isPublicImage("https://cdn.myanimelist.net/not-from-feed.jpg"), false);
  for (const input of ["bad", "https://evil.test", "toString", ["season"]]) await assert.rejects(service.get(input), { status: 400 });
  assert.equal(calls, 1);
});

test("stale feed remains usable while one background refresh replaces it", async () => {
  let clock = 1000, calls = 0, finish;
  const service = createAnimeDiscoveryService({ now: () => clock, ttl: 100, staleTtl: 1000, minGap: 0, fetchImpl: async () => {
    calls++;
    if (calls > 1) await new Promise(resolve => { finish = resolve; });
    return Response.json({ data: [{ ...source, title: calls > 1 ? "Updated title" : source.title }] });
  } });
  await service.get("season"); clock += 101;
  assert.equal((await service.get("season")).stale, true);
  assert.equal((await service.get("season")).items[0].title, source.title);
  await nextTurn(); assert.equal(calls, 2); finish(); await nextTurn();
  assert.equal((await service.get("season")).items[0].title, "Updated title");
});

test("upstream failure, invalid bodies and throttling preserve cached results and enforce retry cooldown", async () => {
  for (const failed of [() => { throw new Error("offline"); }, () => Response.json({ unexpected: [] }), () => new Response("limited", { status: 429, headers: { "Retry-After": "30" } })]) {
    let clock = 1000, calls = 0;
    const service = createAnimeDiscoveryService({ now: () => clock, ttl: 100, staleTtl: 1000, minGap: 0, fetchImpl: async () => ++calls === 1 ? Response.json({ data: [source] }) : failed() });
    await service.get("season"); clock += 101;
    assert.equal((await service.get("season")).items.length, 1); await nextTurn();
    assert.equal((await service.get("season")).items.length, 1);
    await assert.rejects(service.get("popular"), { status: 503 });
    assert.equal(calls, 2);
  }
});

test("upcoming dates are ordered, unknown scores remain empty, and adult entries are omitted", async () => {
  const service = createAnimeDiscoveryService({ minGap: 0, fetchImpl: async url => {
    assert.match(url, /seasons\/upcoming/);
    return Response.json({ data: [
      { ...source, mal_id: 1, aired: null, score: null },
      { ...source, mal_id: 2, aired: { from: "2027-01-10" } },
      { ...source, mal_id: 3, aired: { from: "2026-12-25" } },
      { ...source, mal_id: 4, rating: "Rx - Hentai" },
    ] });
  } });
  const result = await service.get("upcoming");
  assert.deepEqual(result.items.map(item => item.mal_id), [3, 2, 1]);
  assert.equal(result.items[2].mal_score, null);
});

test("public discovery and its registered posters need no admin session; arbitrary poster URLs stay protected", async t => {
  let databaseReads = 0;
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j6gAAAABJRU5ErkJggg==", "base64");
  const service = createAnimeDiscoveryService({ minGap: 0, fetchImpl: async () => Response.json({ data: [source] }) });
  const app = express();
  app.use("/api/discovery/anime", createAnimeDiscoveryRouter(service));
  app.use("/api/media/image", createImageMediaRouter({ query: async () => { databaseReads++; return { rows: [] }; } }, (_req, res) => res.sendStatus(401), async () => ({ bytes: png, type: ["image/png", "png"] }), service.isPublicImage));
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/api/discovery/anime?category=season`)).status, 200);
  assert.equal((await fetch(`${base}/api/discovery/anime?category=bad`)).status, 400);
  const image = await fetch(`${base}/api/media/image?url=${encodeURIComponent(source.images.jpg.image_url)}`);
  assert.equal(image.status, 200); assert.match(image.headers.get("content-disposition"), /^inline;/);
  assert.equal(databaseReads, 0);
  assert.equal((await fetch(`${base}/api/media/image?url=${encodeURIComponent("https://cdn.myanimelist.net/not-registered.jpg")}`)).status, 401);
});

test("AniList fallback uses each category correctly and keeps its scores and source distinct from MAL", async () => {
  const lookup = createAniListDiscovery(async (url, options) => {
    assert.equal(url, "https://graphql.anilist.co");
    const body = JSON.parse(options.body);
    assert.match(body.query, /isAdult:false/);
    if (body.query.includes("season:$season")) assert.deepEqual(body.variables, body.query.includes("NOT_YET_RELEASED") ? { season: "WINTER", year: 2027 } : { season: "FALL", year: 2026 });
    else { assert.equal(body.query.includes("$season"), false); assert.deepEqual(body.variables, {}); }
    return Response.json({ data: { Page: { media: [{ id: 154587, idMal: 52991, isAdult: false, title: { romaji: source.title }, coverImage: { large: "https://s4.anilist.co/file/anilistcdn/frieren.jpg" }, averageScore: 92, format: "TV", startDate: { year: 2023, month: 9, day: 29 }, episodes: 28 }] } } });
  }, () => Date.parse("2026-12-17"));
  for (const category of ["season", "upcoming", "popular"]) {
    const result = await lookup(category);
    assert.equal(result.source, "AniList");
    assert.equal(result.items[0].score, 9.2);
    assert.equal(result.items[0].mal_score, null);
    assert.match(result.items[0].source_url, /^https:\/\/anilist\.co\/anime\//);
  }
});

test("an unavailable Jikan switches to cached fallback and avoids retrying the primary for every tab", async () => {
  let calls = 0;
  const service = createAnimeDiscoveryService({ minGap: 0, fetchImpl: async () => { calls++; throw new Error("timeout"); }, fallbackLookup: async () => ({ source: "AniList", items: [{ ...mapDiscoveryAnime(source), source_id: "anilist:1", source_url: "https://anilist.co/anime/1", mal_score: null, score: 9.2 }] }) });
  assert.equal((await service.get("season")).source, "AniList");
  assert.equal((await service.get("upcoming")).source, "AniList");
  assert.equal((await service.get("popular")).items[0].mal_score, null);
  assert.equal(calls, 1);
});
