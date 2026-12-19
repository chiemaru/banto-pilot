"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../pause.cjs");

const names = ["main-protect", "main-update-restrict"];
const active = [
  { id: 1, name: "main-protect", enforcement: "active" },
  { id: 2, name: "main-update-restrict", enforcement: "active" },
];

test("再開: ルールセットが有効でマージ中でなければ再開してよい", () => {
  assert.deepEqual(P.resumeCheck({ rulesets: active, names, busyMerge: [] }), []);
});

test("再開: 守りが外れたまま・マージが終わらないときは再開しない", () => {
  assert.ok(P.resumeCheck({ rulesets: [active[0], { ...active[1], enforcement: "disabled" }], names, busyMerge: [] }).length);
  assert.ok(P.resumeCheck({ rulesets: [active[0]], names, busyMerge: [] }).length, "ルールセットが無い");
  assert.ok(P.resumeCheck({ rulesets: active, names, busyMerge: ["bantohan-protected-merge#1"] }).length);
});

test("理由: 1行・100文字まで、Slack の特殊な書き方は落とす", () => {
  assert.equal(P.cleanReason("STG が変"), "STG が変");
  assert.equal(P.cleanReason("<!channel> 止めて"), "!channel 止めて");
  assert.equal(P.cleanReason("a\nb"), "a b");
  assert.equal(P.cleanReason("x".repeat(150)).length, 100);
  assert.equal(P.cleanReason(undefined), "");
});
