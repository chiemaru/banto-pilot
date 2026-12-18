"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const A = require("../protected-merge.cjs");

const repo = { owner: "chiemaru", repo: "bantohan-pilot" };
const sha = "a".repeat(40);
const names = A.DEFAULT_RULESETS;
const rulesets = [
  { id: 1, name: "main-protect", enforcement: "active" },
  { id: 2, name: "main-update-restrict", enforcement: "active" },
  { id: 3, name: "bantohan-lock", enforcement: "active" },
];
const pr = { state: "open", base: { ref: "main" }, head: { sha, repo: { full_name: "chiemaru/bantohan-pilot" } }, draft: false, mergeable: true };
const files = [{ filename: ".github/workflows/x.yml" }, { filename: "src/page.js" }];
const ok = { lock: { state: { stage: "FREE" } }, busy: [], pr, files, sha, repo, rulesets, names };

test("条件がそろえばマージへ進む", () => {
  assert.deepEqual(A.preflight(ok), []);
});

test("番頭はんが動いている間はマージしない", () => {
  assert.ok(A.preflight({ ...ok, lock: { state: { stage: "PR_OPEN", run_id: "AIBAGAN-1-r1" } } }).length);
  assert.ok(A.preflight({ ...ok, lock: null }).length);
  assert.ok(A.preflight({ ...ok, busy: ["bantohan-deploy#1"] }).length);
});

test("承認したときと HEAD が違えばマージしない", () => {
  assert.ok(A.preflight({ ...ok, pr: { ...pr, head: { ...pr.head, sha: "b".repeat(40) } } }).length);
  assert.ok(A.preflight({ ...ok, sha: "abc" }).length, "短い SHA");
});

test("フォーク・閉じた PR・main 以外・下書き・衝突はマージしない", () => {
  assert.ok(A.preflight({ ...ok, pr: { ...pr, head: { ...pr.head, repo: { full_name: "someone/bantohan-pilot" } } } }).length);
  assert.ok(A.preflight({ ...ok, pr: { ...pr, state: "closed" } }).length);
  assert.ok(A.preflight({ ...ok, pr: { ...pr, base: { ref: "dev" } } }).length);
  assert.ok(A.preflight({ ...ok, pr: { ...pr, draft: true } }).length);
  assert.ok(A.preflight({ ...ok, pr: { ...pr, mergeable: false } }).length);
  assert.deepEqual(A.preflight({ ...ok, pr: { ...pr, mergeable: null } }), [], "計算中は進める(マージ時に GitHub が判定)");
  assert.ok(A.preflight({ ...ok, pr: null }).length);
});

test("守るファイルを含まない PR には使わない", () => {
  assert.ok(A.preflight({ ...ok, files: [{ filename: "src/page.js" }] }).length);
  assert.deepEqual(A.preflight({ ...ok, files: [{ filename: "CLAUDE.md" }] }), []);
  assert.deepEqual(A.preflight({ ...ok, files: [{ filename: "src/x.toml", previous_filename: "wrangler.toml" }] }), []);
});

test("ルールセットが最初から外れていたら始めない", () => {
  assert.ok(A.preflight({ ...ok, rulesets: rulesets.map((r) => (r.name === "main-protect" ? { ...r, enforcement: "disabled" } : r)) }).length);
  assert.ok(A.preflight({ ...ok, rulesets: rulesets.filter((r) => r.name !== "main-update-restrict") }).length);
});

test("後片付けの確認: ルールセットが有効で PAUSED が元の値", () => {
  assert.deepEqual(A.restoredCheck({ rulesets, names, paused: "false", wantPaused: "false" }), []);
  assert.deepEqual(A.restoredCheck({ rulesets, names, paused: "true", wantPaused: "true" }), [], "最初から止まっていたら止めたまま");
  assert.ok(A.restoredCheck({ rulesets, names, paused: "true", wantPaused: "false" }).length);
  assert.ok(A.restoredCheck({ rulesets: rulesets.map((r) => ({ ...r, enforcement: "disabled" })), names, paused: "false", wantPaused: "false" }).length);
});

test("対象のルールセット名は変数で変えられる", () => {
  assert.deepEqual(A.rulesetNames({}), names);
  assert.deepEqual(A.rulesetNames({ BANTOHAN_PM_RULESETS: " a , b " }), ["a", "b"]);
});

test("戻す・読み直すがどちらも失敗しても、緊急通知の道を通って失敗にする", async () => {
  const down = async () => { throw new Error("API が落ちている"); };
  const github = { request: down, rest: { actions: { updateRepoVariable: down, getRepoVariable: down } } };
  await assert.rejects(
    A.restore({ github, repo, cfg: { slackWebhook: "" }, core: {}, names, rulesets: null, pausedBefore: "false", runUrl: "u", prNumber: 1 }),
    /元に戻せていません.*読み直せない.*読めない/,
  );
});
