import test from "node:test";
import assert from "node:assert/strict";
import { sampleAnime } from "./randomAnime.js";

test("samples five distinct IDs without mutating the catalog, including duplicate input IDs", () => {
  const anime = Array.from({ length: 12 }, (_, id) => ({ id: id + 1 }));
  const original = structuredClone(anime);
  const selected = sampleAnime([...anime, anime[0], { id: "1" }]);
  assert.equal(selected.length, 5);
  assert.equal(new Set(selected.map(item => String(item.id))).size, 5);
  assert.deepEqual(anime, original);
});

test("rotation avoids previous picks when enough titles remain and still fills small catalogs", () => {
  const anime = Array.from({ length: 12 }, (_, id) => ({ id: id + 1 }));
  const selected = sampleAnime(anime, 5, [1, 2, 3, 4, 5], () => 0);
  assert.deepEqual(selected.map(item => item.id), [6, 7, 8, 9, 10]);
  const limited = sampleAnime(anime.slice(0, 7), 5, [1, 2, 3, 4, 5], () => 0);
  assert.equal(limited.length, 5);
  assert.deepEqual(limited.slice(0, 2).map(item => item.id), [6, 7]);
  assert.equal(new Set(limited.map(item => item.id)).size, 5);
});

test("empty and undersized catalogs render only existing anime and respect the requested size", () => {
  assert.deepEqual(sampleAnime([]), []);
  assert.deepEqual(sampleAnime([{ id: 1 }, { id: 2 }], 5, [1, 2], () => 0).map(item => item.id), [1, 2]);
  assert.equal(sampleAnime([{ id: 1 }], 0).length, 0);
});
