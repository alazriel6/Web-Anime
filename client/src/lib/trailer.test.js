import test from "node:test";
import assert from "node:assert/strict";
import { trailerEmbed } from "./trailer.js";
import { exploreAnimePath, airingTime } from "./exploreAnime.js";

test("trailer embeds accept canonical YouTube and Vimeo URLs and discard untrusted parameters", () => {
  for (const url of ["https://www.youtube.com/watch?v=M7lc1UVf-VE&autoplay=1", "https://youtu.be/M7lc1UVf-VE?t=40", "https://www.youtube.com/embed/M7lc1UVf-VE", "https://youtube.com/shorts/M7lc1UVf-VE"]) {
    const video = trailerEmbed(url);
    assert.equal(video.src, "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0");
    assert.equal(video.provider, "YouTube");
  }
  assert.equal(trailerEmbed("https://vimeo.com/123456789").src, "https://player.vimeo.com/video/123456789?dnt=1");
  for (const url of ["javascript:alert(1)", "https://youtube.com.evil.test/watch?v=M7lc1UVf-VE", "https://user@youtube.com/watch?v=M7lc1UVf-VE", "https://youtube.com:444/watch?v=M7lc1UVf-VE", "http://youtube.com/watch?v=M7lc1UVf-VE", "https://youtube.com/watch?v=invalid", "https://evil.test/video/123"]) assert.equal(trailerEmbed(url), null);
});

test("source anime keep identity when routed locally or to the external-metadata detail page", () => {
  const local = new Map([[52991, 3]]);
  assert.equal(exploreAnimePath({ mal_id: 52991, provider: "anilist", provider_id: 154587 }, local), "/anime/3");
  assert.equal(exploreAnimePath({ mal_id: 52991 }), "/jelajahi/anime/mal/52991");
  assert.equal(exploreAnimePath({ source_id: "anilist:154587" }), "/jelajahi/anime/anilist/154587");
  assert.equal(exploreAnimePath({ provider: "anilist", provider_id: 154587 }), "/jelajahi/anime/anilist/154587");
  assert.equal(exploreAnimePath({}), null);
});

test("episode timestamps display WIB and missing times stay explicit", () => {
  assert.equal(airingTime(Date.parse("2026-12-14T17:30:00Z") / 1000), "00:30 WIB");
  assert.equal(airingTime(null), "Jam belum tersedia");
});
