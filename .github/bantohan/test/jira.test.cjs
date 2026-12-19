"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const J = require("../jira.cjs");

const owner = "shin-arita";

test("進行中の段階は「進行中」、段階ごとに1回だけ", () => {
  const p = J.plan({ stage: "PR_OPEN", run_id: "AIBAGAN-50-r1", jira: "AIBAGAN-50" }, owner);
  assert.equal(p.key, "AIBAGAN-50");
  assert.equal(p.status, "進行中");
  assert.equal(p.marker, "[番頭はん] AIBAGAN-50-r1 PR_OPEN");
});

test("止まったら進行中のまま bantohan-blocked", () => {
  const p = J.plan({ stage: "BLOCKED", run_id: "AIBAGAN-50-r1", jira: "AIBAGAN-50", reason: "デプロイ失敗" }, owner);
  assert.deepEqual([p.status, p.add], ["進行中", ["bantohan-blocked"]]);
});

test("終わった実行は last_run_id から Jira キーを出す", () => {
  const base = { stage: "FREE", jira: null, last_run_id: "AIBAGAN-50-r2" };
  assert.equal(J.plan({ ...base, reason: "accepted", accepted: { approved_by: owner } }, owner).status, "完了");
  assert.equal(J.plan({ ...base, reason: "accepted", accepted: { approved_by: "someone" } }, owner), null, "Shin の承認でなければ完了にしない");
  const r = J.plan({ ...base, reason: "rejected" }, owner);
  assert.deepEqual([r.key, r.status, r.remove], ["AIBAGAN-50", "未着手", ["ai-ready"]]);
  assert.equal(J.plan({ ...base, reason: "release" }, owner).status, "未着手");
  const a = J.plan({ ...base, reason: "auto-release", release_why: "x" }, owner);
  assert.deepEqual([a.add, a.remove], [["bantohan-blocked"], ["ai-ready"]]);
  assert.equal(J.plan({ ...base, reason: "init" }, owner), null);
  assert.equal(J.plan({ stage: "FREE", last_run_id: null, reason: "accepted" }, owner), null);
});

test("おかしなキーには書かない", () => {
  assert.equal(J.plan({ stage: "STARTED", run_id: "x", jira: "../evil" }, owner), null);
  assert.equal(J.plan(null, owner), null);
});

test("同じ印のコメントがあれば合わせ済み", () => {
  const comments = [{ body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "[番頭はん] AIBAGAN-50-r1 PR_OPEN: x" }] }] } }];
  assert.equal(J.hasMarker(comments, "[番頭はん] AIBAGAN-50-r1 PR_OPEN"), true);
  assert.equal(J.hasMarker(comments, "[番頭はん] AIBAGAN-50-r1 MERGED"), false);
  assert.equal(J.hasMarker([], "x"), false);
});
