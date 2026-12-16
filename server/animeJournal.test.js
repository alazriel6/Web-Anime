import test from "node:test";
import assert from "node:assert/strict";
import { validateJournal } from "./animeJournal.js";

test("legacy anime remain untracked with empty review and synopsis", () => {
  const journal = validateJournal({}, 12);
  assert.equal(journal.watch_status, "untracked");
  assert.equal(journal.watched_episodes, 0);
  assert.equal(journal.jacob_review, "");
  assert.equal(journal.synopsis, "");
  assert.equal(journal.review_spoiler, false);
});

test("completion uses known episode count; unknown totals remain explicit", () => {
  assert.equal(validateJournal({ watch_status: "completed", watched_episodes: 6 }, 12).watched_episodes, 12);
  assert.equal(validateJournal({ watch_status: "completed", watched_episodes: 6 }, null).watched_episodes, 6);
  assert.equal(validateJournal({ watch_status: "watching", watched_episodes: "6" }, 12).watched_episodes, 6);
});

test("rejects invalid status, progress, spoiler flags, formats, and trailer URLs", () => {
  for (const body of [
    { watch_status: "unknown" }, { watch_status: "watching", watched_episodes: -1 },
    { watch_status: "watching", watched_episodes: 1.5 }, { watch_status: "watching", watched_episodes: 13 },
    { watch_status: "plan_to_watch", watched_episodes: 2 }, { watch_status: "untracked", watched_episodes: 2 },
    { watched_episodes: true }, { review_spoiler: "false" }, { anime_type: "invalid" },
    { duration_minutes: 0 }, { duration_minutes: 601 }, { duration_minutes: true },
    { trailer_url: "javascript:alert(1)" }, { trailer_url: "invalid" },
    { studio: "x".repeat(201) }, { jacob_review: "x".repeat(10001) },
  ]) assert.throws(() => validateJournal(body, 12), { status: 400 });
});

test("older clients preserve the journal; explicit empty values clear selected fields", () => {
  const previous = { watch_status: "watching", watched_episodes: 6, synopsis: "Story", jacob_review: "Review", review_spoiler: true, studio: "Studio", anime_type: "TV", duration_minutes: 24, trailer_url: "https://example.com/trailer", featured: true, banner_image: "/gambar/banner.jpg", banner_position_x: 50, banner_position_y: 50, banner_zoom: 1 };
  assert.deepEqual(validateJournal({}, 12, previous), previous);
  const cleared = validateJournal({ synopsis: "", jacob_review: "", review_spoiler: false, duration_minutes: "", trailer_url: "" }, 12, previous);
  assert.equal(cleared.watch_status, "watching");
  assert.equal(cleared.watched_episodes, 6);
  assert.equal(cleared.jacob_review, "");
  assert.equal(cleared.review_spoiler, false);
  assert.equal(cleared.duration_minutes, null);
  assert.equal(cleared.trailer_url, "");
});

test("banner selections persist across older edits and validate image paths and flags", () => {
  const previous = { featured: true, banner_image: "https://example.com/anime.jpg" };
  assert.equal(validateJournal({}, 12, previous).featured, true);
  assert.equal(validateJournal({}, 12, previous).banner_image, previous.banner_image);
  assert.equal(validateJournal({ featured: false, banner_image: "" }, 12, previous).banner_image, "");
  assert.equal(validateJournal({ banner_image: "/gambar/banner.jpg" }, 12).banner_image, "/gambar/banner.jpg");
  for (const body of [{ featured: "false" }, { banner_image: "javascript:alert(1)" }, { banner_image: "//example.com/image.jpg" }, { banner_image: "x".repeat(4001) }]) {
    assert.throws(() => validateJournal(body, 12), { status: 400 });
  }
});

test("changing to a planned watch resets implicit progress; reducing total cannot erase existing progress", () => {
  const previous = { watch_status: "watching", watched_episodes: 6 };
  assert.equal(validateJournal({ watch_status: "plan_to_watch" }, 12, previous).watched_episodes, 0);
  assert.throws(() => validateJournal({}, 5, previous), { status: 400 });
});

test("banner position and zoom validate bounds, accept edges, and survive older edits", () => {
  const previous = { banner_position_x: 0, banner_position_y: 100, banner_zoom: 2 };
  const preserved = validateJournal({}, 12, previous);
  assert.equal(preserved.banner_position_x, 0);
  assert.equal(preserved.banner_position_y, 100);
  assert.equal(preserved.banner_zoom, 2);
  assert.equal(validateJournal({ banner_position_x: '32.75' }, 12).banner_position_x, 32.75);
  for (const body of [{ banner_position_x: -1 }, { banner_position_y: 101 }, { banner_zoom: 0.9 }, { banner_zoom: 2.1 }, { banner_position_x: true }, { banner_position_y: null }, { banner_zoom: '' }, { banner_position_y: 'NaN' }]) {
    assert.throws(() => validateJournal(body, 12), { status: 400 });
  }
});
