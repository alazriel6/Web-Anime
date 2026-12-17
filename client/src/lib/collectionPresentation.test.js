import test from "node:test";
import assert from "node:assert/strict";
import { activityWidget, collectionPagination, isAppendingCollection } from "./collectionPresentation.js";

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

test("activity falls back to existing newest IDs when views are insufficient; config can force either mode", () => {
  const items = [{ id: 1, click_count: 1 }, { id: 3, click_count: 0 }, { id: 2, click_count: 1 }];
  assert.deepEqual(activityWidget(items, { activity: "auto", minimumViews: 25 }).items.map(item => item.id), [3, 2, 1]);
  assert.equal(activityWidget(items, { activity: "auto", minimumViews: 25 }).popular, false);
  assert.equal(activityWidget(items, { activity: "popular", minimumViews: 25 }).popular, true);
  const viewed = items.map(item => ({ ...item, click_count: 10 }));
  assert.equal(activityWidget(viewed, { activity: "auto", minimumViews: 25 }).popular, true);
  assert.equal(activityWidget(viewed, { activity: "recent", minimumViews: 25 }).popular, false);
  assert.deepEqual(items.map(item => item.id), [1, 3, 2]);
});
