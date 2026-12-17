import test from "node:test";
import assert from "node:assert/strict";
import { ratingTone } from "./ratingTone.js";

test("rating colors follow exact boundaries and leave missing scores neutral", () => {
  for (const score of [9, 9.5, "10"]) assert.equal(ratingTone(score), "high");
  for (const score of [7, "8.9", 8.99]) assert.equal(ratingTone(score), "medium");
  for (const score of [0.1, 6.9]) assert.equal(ratingTone(score), "low");
  for (const score of [null, "", 0, undefined, "invalid", -1, 11]) assert.equal(ratingTone(score), "unrated");
});
