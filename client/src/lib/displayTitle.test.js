import test from "node:test";
import assert from "node:assert/strict";
import { formatAnimeTitle } from "./displayTitle.js";

test("display titles normalize connecting words without changing names, acronyms or source data", () => {
  const anime = { title: "Kimetsu No Yaiba S1" };
  assert.equal(formatAnimeTitle(anime.title), "Kimetsu no Yaiba S1");
  assert.equal(anime.title, "Kimetsu No Yaiba S1");
  assert.equal(formatAnimeTitle("Shingeki No Kyojin (Attack On Titan) S3"), "Shingeki no Kyojin (Attack on Titan) S3");
  assert.equal(formatAnimeTitle("Re:ZERO OVA Part 1-2"), "Re:ZERO OVA Part 1-2");
  assert.equal(formatAnimeTitle("No Game No Life"), "No Game no Life");
  assert.equal(formatAnimeTitle(null), "");
});
