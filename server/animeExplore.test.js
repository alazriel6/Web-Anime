import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { broadcastInJakarta, createAnimeExploreRouter, createAnimeExploreService, mapAniListMedia, weekInJakarta } from "./animeExplore.js";

const mal = { mal_id: 52991, title: "Sousou no Frieren", images: { jpg: { image_url: "https://cdn.myanimelist.net/images/anime/frieren.jpg" } }, status: "Currently Airing", airing: true, score: 9.2, aired: { from: "2023-09-29" }, episodes: 28, trailer: { youtube_id: "M7lc1UVf-VE" }, genres: [{ name: "Fantasy" }], broadcast: { day: "Mondays", time: "00:30", timezone: "Asia/Tokyo" } };
const ali = { id: 154587, idMal: 52991, isAdult: false, title: { romaji: mal.title }, coverImage: { large: "https://s4.anilist.co/file/anilistcdn/frieren.jpg" }, status: "RELEASING", averageScore: 92, startDate: { year: 2023, month: 9, day: 29 }, episodes: 28, genres: ["Fantasy"], trailer: { site: "youtube", id: "M7lc1UVf-VE" } };
const instant = { minGap: 0, now: () => Date.parse("2026-12-17T00:00:00Z") };

test("WIB week boundaries and Japanese midnight broadcasts move to the correct local day", () => {
  const week = weekInJakarta(Date.parse("2026-12-13T18:00:00Z"));
  assert.equal(week.date, "2026-12-14");
  assert.equal(new Date(week.start).toISOString(), "2026-12-13T17:00:00.000Z");
  const midnight = broadcastInJakarta(mal.broadcast, week);
  assert.equal(midnight.day_index, 6);
  assert.equal(new Date(midnight.airing_at * 1000).toISOString(), "2026-12-20T15:30:00.000Z");
  assert.equal(broadcastInJakarta({ day: "Mondays", time: "12:00", timezone: "Asia/Tokyo" }, week).day_index, 0);
  assert.deepEqual(broadcastInJakarta({ day: "Mondays", time: null, timezone: "Asia/Tokyo" }, week), { airing_at: null, day_index: null });
});

test("full lists use real pagination, coalesce requests, register images and never expose mutable personal data", async () => {
  const urls = [];
  const service = createAnimeExploreService({ ...instant, fetchImpl: async url => { urls.push(url); return Response.json({ data: [mal], pagination: { has_next_page: true, items: { total: 48 } } }); } });
  const [a, b] = await Promise.all([service.list("ongoing", 2), service.list("ongoing", 2)]);
  assert.deepEqual(a, b); assert.equal(urls.length, 1);
  assert.equal(new URL(urls[0]).searchParams.get("page"), "2");
  assert.equal(new URL(urls[0]).searchParams.get("status"), "airing");
  assert.deepEqual(a.pagination, { page: 2, has_next_page: true, total: 48 });
  assert.equal(service.isPublicImage(a.items[0].image), true);
  for (const key of ["rating", "jacob_review", "watch_status"]) assert.equal(key in a.items[0], false);
  await service.list("upcoming"); assert.equal(new URL(urls[1]).searchParams.get("status"), "upcoming");
  for (const category of ["bad", ["ongoing"], "toString"]) await assert.rejects(service.list(category), { status: 400 });
  for (const page of [0, -1, "bad", 1.5, 201]) await assert.rejects(service.list("ongoing", page), { status: 400 });
});

test("full schedule fetches every source page before displaying a complete week", async () => {
  let calls = 0;
  const service = createAnimeExploreService({ ...instant, fetchImpl: async url => {
    calls++; const page = Number(new URL(url).searchParams.get("page"));
    return Response.json({ data: [{ ...mal, mal_id: page }], pagination: { has_next_page: page === 1 } });
  } });
  const result = await service.schedule();
  assert.equal(calls, 2); assert.equal(result.items.length, 2);
  assert.equal(result.timezone, "Asia/Jakarta");
  assert.equal(result.items[0].airing_episode, null, "series episode total is not presented as the next airing episode");
  assert.equal(result.items[0].day_index, 6);
});

test("fallback preserves provider scores, complete week episode timestamps, and source identity", async () => {
  let primary = 0;
  const service = createAnimeExploreService({ ...instant, fetchImpl: async (url, options) => {
    if (url.startsWith("https://api.jikan.moe")) { primary++; throw new Error("offline"); }
    const body = JSON.parse(options.body);
    if (body.query.includes("airingSchedules")) {
      const week = weekInJakarta(instant.now());
      return Response.json({ data: { Page: { pageInfo: { hasNextPage: false }, airingSchedules: [{ airingAt: week.start / 1000 + 3600, episode: 7, media: ali }, { airingAt: week.end / 1000 + 1, episode: 8, media: ali }] } } });
    }
    return Response.json({ data: { Page: { pageInfo: { hasNextPage: true, total: 5000 }, media: [ali] } } });
  } });
  const list = await service.list("ongoing");
  assert.equal(list.source, "AniList"); assert.equal(list.items[0].mal_score, null);
  assert.equal(list.items[0].score, 9.2); assert.equal(list.pagination.total, null, "deprecated provider totals are not presented as exact counts");
  const schedule = await service.schedule();
  assert.equal(schedule.items.length, 1); assert.equal(schedule.items[0].airing_episode, 7);
  assert.equal(primary, 1, "unavailable primary is not called again for each operation");
});

test("external details match the requested identity and normalize trailers without writing the collection", async () => {
  const service = createAnimeExploreService({ ...instant, fetchImpl: async url => {
    assert.match(url, /anime\/52991\/full$/); return Response.json({ data: mal });
  } });
  const { anime } = await service.detail("mal", 52991);
  assert.equal(anime.trailer_url, "https://www.youtube.com/watch?v=M7lc1UVf-VE");
  assert.equal(anime.provider, "mal");
  assert.deepEqual(anime.genres, ["Fantasy"]);
  const fallback = createAnimeExploreService({ ...instant, fetchImpl: async (url, options) => {
    assert.equal(url, "https://graphql.anilist.co"); assert.equal(JSON.parse(options.body).variables.id, 154587);
    return Response.json({ data: { Media: ali } });
  } });
  assert.equal((await fallback.detail("anilist", 154587)).anime.provider_id, 154587);
  for (const [provider, id] of [["bad", 1], ["mal", "a"], ["anilist", 0]]) await assert.rejects(service.detail(provider, id), { status: 400 });
  assert.equal(mapAniListMedia({ ...ali, isAdult: true }), null);
  assert.equal(mapAniListMedia({ ...ali, trailer: { site: "youtube", id: "not-valid" } }).trailer_url, "");
});

test("public explore routes validate input and return readable failures", async t => {
  const service = createAnimeExploreService({ ...instant, fetchImpl: async () => { throw new Error("offline"); } });
  const app = express(); app.use("/api/explore", createAnimeExploreRouter(service));
  const server = app.listen(0, "127.0.0.1"); await new Promise(resolve => server.once("listening", resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}/api/explore`;
  assert.equal((await fetch(`${base}/anime?category=invalid`)).status, 400);
  assert.equal((await fetch(`${base}/anime?category=ongoing&page=-1`)).status, 400);
  const response = await fetch(`${base}/anime?category=ongoing`);
  assert.equal(response.status, 503); assert.equal(response.headers.get("retry-after"), "60");
});

test("a nonexistent detail returns 404 without putting the public lists into a cooldown", async () => {
  const service = createAnimeExploreService({ ...instant, fetchImpl: async url => url.includes("graphql.anilist.co") ? new Response("missing", { status: 404 }) : Response.json({ data: [mal], pagination: { has_next_page: false } }) });
  await assert.rejects(service.detail("anilist", 999999), { status: 404 });
  assert.equal((await service.list("ongoing")).items.length, 1);
});
