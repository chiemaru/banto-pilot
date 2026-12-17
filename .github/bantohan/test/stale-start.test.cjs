"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const R = require("../rules.cjs");

const hist = [
  { created: "2026-12-16T00:07:00.000+0000", items: [{ field: "labels", fromString: "", toString: "ai-ready" }] },
  { created: "2026-12-16T01:00:00.000+0000", items: [{ field: "status", fromString: "未着手", toString: "進行中" }] },
  { created: "2026-12-17T07:00:00.000+0000", items: [{ field: "labels", fromString: "ai-ready", toString: "" }] },
];

test("ai-ready が最後に付いた時刻を読む", () => {
  assert.equal(R.lastReadyLabelAt(hist), Date.parse("2026-12-16T00:07:00Z"));
  const again = [...hist, { created: "2026-12-17T08:00:00.000+0000", items: [{ field: "labels", fromString: "foo", toString: "ai-ready foo" }] }];
  assert.equal(R.lastReadyLabelAt(again), Date.parse("2026-12-17T08:00:00Z"));
  assert.equal(R.lastReadyLabelAt(undefined), null);
});

test("初めてのチケットは始める", () => {
  assert.equal(R.staleStart({ status: "未着手", lastClosedAt: undefined, readyAt: null }), null);
});

test("終わった後に ai-ready が付け直されていなければ断る(AIBAGAN-29 の取りこぼし)", () => {
  assert.ok(R.staleStart({ status: "未着手", lastClosedAt: "2026-12-17T00:30:00Z", readyAt: Date.parse("2026-12-17T00:07:00Z") }));
  assert.ok(R.staleStart({ status: "未着手", lastClosedAt: "2026-12-17T00:30:00Z", readyAt: null }));
});

test("終わった後に付け直したら、やり直しとして始める", () => {
  assert.equal(R.staleStart({ status: "未着手", lastClosedAt: "2026-12-17T00:30:00Z", readyAt: Date.parse("2026-12-17T02:00:00Z") }), null);
});

test("Jira で完了のチケットは始めない", () => {
  assert.ok(R.staleStart({ status: "完了", lastClosedAt: undefined, readyAt: null }));
});
