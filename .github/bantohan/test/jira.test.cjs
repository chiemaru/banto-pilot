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

test("履歴から終わった実行を拾う(次の start で今のロックが変わっても取りこぼさない)", () => {
  const now = Date.parse("2026-12-19T12:00:00Z");
  const c = (sha, msg, date) => ({ sha, commit: { message: msg, committer: { date } } });
  const commits = [
    c("d", "bantohan-lock: start AIBAGAN-51-r1\n\nSTARTED AIBAGAN-51-r1", "2026-12-19T11:59:00Z"),
    c("c", "bantohan-lock: accepted AIBAGAN-50-r1\n\nFREE -", "2026-12-19T11:58:00Z"),
    c("b", "bantohan-lock: release AIBAGAN-49-r1\n\nFREE -", "2026-12-19T10:00:00Z"),
    c("a", "bantohan-lock: accepted AIBAGAN-48-r1\n\nFREE -", "2026-12-17T10:00:00Z"),
    c("z", "bantohan-lock: init\n\nFREE -", "2026-12-19T11:00:00Z"),
  ];
  assert.deepEqual(J.terminalCommits(commits, now), ["b", "c"], "古い順、24時間より前と init は見ない");
  assert.deepEqual(J.terminalCommits(undefined, now), []);
});

test("同じチケットは一番新しい予定だけ(古い release のやり直しで新しい実行を戻さない)", () => {
  const old = J.plan({ stage: "FREE", last_run_id: "AIBAGAN-50-r1", reason: "release" }, owner);
  const now = J.plan({ stage: "STARTED", run_id: "AIBAGAN-50-r2", jira: "AIBAGAN-50" }, owner);
  const other = J.plan({ stage: "FREE", last_run_id: "AIBAGAN-49-r1", reason: "release" }, owner);
  assert.deepEqual(J.latestPerKey([other, old, null, now]).map((p) => p.marker), ["[番頭はん] AIBAGAN-49-r1 release", "[番頭はん] AIBAGAN-50-r2 STARTED"]);
});
