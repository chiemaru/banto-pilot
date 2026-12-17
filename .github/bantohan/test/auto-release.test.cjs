"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const R = require("../rules.cjs");

const now = Date.parse("2026-12-17T05:00:00Z");
const base = (over = {}) => {
  const s = { stage: "BLOCKED", run_id: "AIBAGAN-99-r1", blocked_from: "DEPLOYING", reason: "受け入れ失敗", counts: R.initialState().counts, ...over };
  return { ...s, blocked_seen: over.blocked_seen ?? { key: R.blockedKey(s), at: "2026-12-17T04:40:00Z" } };
};
const ok = { paused: false, now, stgIsAccepted: true, busy: false, lastRunDoneAt: Date.parse("2026-12-17T04:30:00Z") };

test("条件がそろえば自動で後始末してよい", () => {
  assert.deepEqual(R.autoReleaseCheck(base(), ok), []);
});

test("成否不明は自動にしない", () => {
  for (const reason of ["unknown-deploy", "unknown-restore", "デプロイの書き込みの成否が不明", "STGの状態を取得できない(STGが戻ったか未確認): x"]) {
    assert.ok(R.isUnknownReason(reason), reason);
    assert.ok(R.autoReleaseCheck(base({ reason }), ok).length > 0, reason);
  }
  assert.equal(R.isUnknownReason("受け入れ失敗"), false);
});

test("停止中・戻す予定あり・動いている実行あり・STG未確認は自動にしない", () => {
  assert.ok(R.autoReleaseCheck(base(), { ...ok, paused: true }).length);
  assert.ok(R.autoReleaseCheck(base({ restore_pending: { reason: "x" } }), ok).length);
  assert.ok(R.autoReleaseCheck(base(), { ...ok, busy: true }).length);
  assert.ok(R.autoReleaseCheck(base(), { ...ok, stgIsAccepted: false }).length);
  assert.ok(R.autoReleaseCheck(base(), { ...ok, stgIsAccepted: undefined }).length);
});

test("止まってから10分、最後の実行から10分たつまで待つ", () => {
  assert.ok(R.autoReleaseCheck(base({ blocked_seen: { key: "x", at: "2026-12-17T04:00:00Z" } }), ok).length, "印が違う");
  const s = base();
  s.blocked_seen = { key: R.blockedKey(s), at: "2026-12-17T04:55:00Z" };
  assert.ok(R.autoReleaseCheck(s, ok).length);
  assert.ok(R.autoReleaseCheck(base(), { ...ok, lastRunDoneAt: Date.parse("2026-12-17T04:55:00Z") }).length);
});

test("retry で回数が増えると止まり方の印が変わる", () => {
  const a = base();
  const b = { ...a, counts: { ...a.counts, deploy_retry: 1 } };
  assert.notEqual(R.blockedKey(a), R.blockedKey(b));
  assert.ok(R.autoReleaseCheck(b, ok).length, "前の印のままでは後始末しない");
});
