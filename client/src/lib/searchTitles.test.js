import test from "node:test";
import assert from "node:assert/strict";
import { getTitleSuggestions, matchesAnimeTitle, normalizeTitle } from "./searchTitles.js";

const anime = [
  { id: 1, title: "Boruto: Naruto Next Generations" },
  { id: 2, title: "Naruto: Shippuden" },
  { id: 3, title: "Naruto" },
  { id: 4, title: "K-On!" },
  { id: 5, title: "Pokémon" },
];

test("normalizes accents and punctuation consistently in suggestions and full search", () => {
  assert.equal(normalizeTitle("  Pokémon: THE Movie!  "), "pokemon the movie");
  assert.equal(matchesAnimeTitle("K-On!", "kon"), true);
  assert.equal(matchesAnimeTitle("Pokémon", "POKEMON"), true);
  assert.equal(getTitleSuggestions(anime, "kon")[0].id, 4);
  assert.equal(getTitleSuggestions(anime, "pokemon")[0].id, 5);
});

test("exact titles and title prefixes rank before matches later in the title", () => {
  assert.deepEqual(getTitleSuggestions(anime, "naruto").map(item => item.id), [3, 2, 1]);
  assert.deepEqual(getTitleSuggestions(anime, "nar").map(item => item.id), [3, 2, 1]);
});

test("limits suggestions, keeps full search available, and handles empty/no matches", () => {
  assert.equal(getTitleSuggestions(anime, "nar", 2).length, 2);
  assert.equal(anime.filter(item => matchesAnimeTitle(item.title, "nar")).length, 3);
  assert.deepEqual(getTitleSuggestions(anime, "x"), []);
  assert.deepEqual(getTitleSuggestions(anime, "..."), []);
  assert.deepEqual(getTitleSuggestions(anime, "missing anime"), []);
  assert.equal(matchesAnimeTitle("Naruto", ""), true);
});

test("matching treats query input as plain text and does not mutate catalog order", () => {
  const original = anime.map(item => item.id);
  assert.doesNotThrow(() => getTitleSuggestions(anime, "[naruto]"));
  getTitleSuggestions(anime, "nar");
  assert.deepEqual(anime.map(item => item.id), original);
});
