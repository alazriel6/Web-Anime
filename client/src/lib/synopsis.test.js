import test from "node:test";
import assert from "node:assert/strict";
import { synopsisParagraphs } from "./synopsis.js";

test("synopsis removes repeated spaces, indentation and soft wrapping while retaining paragraphs", () => {
  const source = "  First   sentence.\r\n    Soft-wrapped\tline.\r\n\r\n\r\n   \r\nSecond   paragraph.\n\n\n";
  assert.deepEqual(synopsisParagraphs(source), ["First sentence. Soft-wrapped line.", "Second paragraph."]);
  assert.ok(source.includes("\r\n\r\n\r\n"), "source text is not rewritten");
});

test("legacy line-break markup and nonbreaking spaces produce compact readable paragraphs", () => {
  assert.deepEqual(synopsisParagraphs("<p>One&nbsp;  sentence.<br />Next line.</p><p>Second&#160;paragraph.</p>"), ["One sentence. Next line.", "Second paragraph."]);
  assert.deepEqual(synopsisParagraphs("  A\u00a0 B\u2029C  "), ["A B", "C"]);
});

test("empty synopsis remains empty and text is returned as text rather than executable markup", () => {
  for (const value of [null, undefined, "", " \n\n &nbsp; "]) assert.deepEqual(synopsisParagraphs(value), []);
  assert.deepEqual(synopsisParagraphs("A <script>alert(1)</script> story."), ["A <script>alert(1)</script> story."]);
});
