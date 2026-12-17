import test from "node:test";
import assert from "node:assert/strict";
import { collectionPagination, isAppendingCollection } from "./collectionPresentation.js";

test("load more appends pages, ordinary pagination remains available and invalid pages clamp", () => {
  const items = Array.from({ length: 23 }, (_, id) => ({ id }));
  assert.deepEqual(collectionPagination(items, 10, 2).visible, items.slice(10, 20));
  assert.deepEqual(collectionPagination(items, 10, 2, true).visible, items.slice(0, 20));
  assert.equal(collectionPagination(items, 10, 999, true).end, 23);
  for (const page of ["NaN", -2, 1.5]) assert.equal(collectionPagination(items, 10, page).page, 1);
  assert.equal(collectionPagination([], 10, 1).pages, 1);
});

test("only appended results preserve scroll; sorting, filters and browser back are distinct", () => {
  const location = search => ({ pathname: "/", search });
  assert.equal(isAppendingCollection(location("?browse=more"), location("?browse=more&page=2")), true);
  assert.equal(isAppendingCollection(location("?browse=more&page=2"), location("?browse=more&page=3&genre=Action")), false);
  assert.equal(isAppendingCollection(location("?browse=more&page=2"), location("?browse=more")), false);
  assert.equal(isAppendingCollection(location(""), location("?page=2")), false);
});
