"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const R = require("../rules.cjs");

const cfg = { dotsLogin: "chiemaru-bantohan", ownerLogin: "shin-arita", appLogin: "bantohan-control[bot]" };
const SHA = "a".repeat(40);
const SHA2 = "b".repeat(40);
const UUID = "11111111-2222-3333-4444-555555555555";

test("命令: 書いた人・場所・書式が合うものだけ受け付ける", () => {
  assert.deepEqual(R.parseCommand("/bantohan start BP-12", "chiemaru-bantohan", "issue", cfg), { cmd: "start", jira: "BP-12" });
  assert.equal(R.parseCommand("/bantohan start BP-12", "shin-arita", "issue", cfg), null);
  assert.equal(R.parseCommand("/bantohan start BP-12", "chiemaru-bantohan", "pr", cfg), null);
  assert.equal(R.parseCommand("/bantohan start BP-12; rm -rf /", "chiemaru-bantohan", "issue", cfg), null);
  assert.equal(R.parseCommand("/bantohan start BP-12\n/bantohan check", "chiemaru-bantohan", "issue", cfg), null);
  assert.deepEqual(R.parseCommand("/bantohan fix BP-12-r1 round=2", "chiemaru-bantohan", "pr", cfg), { cmd: "fix", runId: "BP-12-r1", round: 2 });
  assert.equal(R.parseCommand("/bantohan fix BP-12-r1 round=3", "chiemaru-bantohan", "pr", cfg), null);
  assert.deepEqual(R.parseCommand("/bantohan retry BP-12-r1 deploy", "chiemaru-bantohan", "issue", cfg), { cmd: "retry", runId: "BP-12-r1", what: "deploy" });
  assert.deepEqual(R.parseCommand("/bantohan check", "shin-arita", "issue", cfg), { cmd: "check" });
  assert.deepEqual(R.parseCommand("/bantohan release BP-12-r1 confirm-unknown", "shin-arita", "issue", cfg), { cmd: "release", runId: "BP-12-r1", mode: "confirm-unknown" });
  assert.equal(R.parseCommand("/bantohan release BP-12-r1", "chiemaru-bantohan", "issue", cfg), null, "release はShinだけ");
  assert.equal(R.parseCommand("/bantohan init", "chiemaru-bantohan", "issue", cfg), null, "init はShinだけ");
});

test("命令: 停止は Dots・Shin どちらでも、再開の依頼も同じ(動かし始めるのは承認後)", () => {
  assert.deepEqual(R.parseCommand("/bantohan pause", "chiemaru-bantohan", "issue", cfg), { cmd: "pause", reason: "" });
  assert.deepEqual(R.parseCommand("/bantohan pause STG が変", "shin-arita", "issue", cfg), { cmd: "pause", reason: "STG が変" });
  assert.equal(R.parseCommand("/bantohan pause", "someone", "issue", cfg), null, "知らない人は止められない");
  assert.equal(R.parseCommand("/bantohan pause", "shin-arita", "pr", cfg), null, "Issue だけ");
  assert.equal(R.parseCommand("/bantohan pause " + "x".repeat(101), "shin-arita", "issue", cfg), null, "理由は100文字まで");
  assert.equal(R.parseCommand("/bantohan pause a\n/bantohan check", "shin-arita", "issue", cfg), null);
  assert.deepEqual(R.parseCommand("/bantohan resume", "chiemaru-bantohan", "issue", cfg), { cmd: "resume" });
  assert.deepEqual(R.parseCommand("/bantohan resume", "shin-arita", "issue", cfg), { cmd: "resume" });
  assert.equal(R.parseCommand("/bantohan resume now", "shin-arita", "issue", cfg), null);
  assert.equal(R.parseCommand("/bantohan resume", "someone", "issue", cfg), null);
});

test("run ID は Jiraキーごとの連番", () => {
  const s = R.initialState();
  assert.equal(R.nextRunId(s, "BP-12").runId, "BP-12-r1");
  s.counts.start_seq["BP-12"] = 2;
  assert.equal(R.nextRunId(s, "BP-12").runId, "BP-12-r3");
});

test("共通の判定順序: 持ち主 → 戻す予定 → 戻す実行 → 運転スイッチ → 段階", () => {
  const s = { ...R.initialState(), stage: "DEPLOYING", run_id: "BP-1-r1", deploy_run: { id: 5, attempt: 1 } };
  assert.equal(R.checkOrder(s, { runId: "BP-1-r2" }, false).step, 1);
  assert.equal(R.checkOrder(s, { runId: "BP-1-r1", runRef: { field: "deploy_run", id: 5, attempt: 2 } }, false).step, 1);
  assert.equal(R.checkOrder({ ...s, restore_pending: { reason: "x" } }, { runId: "BP-1-r1" }, false).step, 2);
  assert.equal(R.checkOrder({ ...s, restore_pending: { reason: "x" }, restore_run: { id: 9, attempt: 1 } }, { runId: "BP-1-r1", restore: true, restoreRunMustBe: { id: 8, attempt: 1 } }, false).step, 3);
  assert.equal(R.checkOrder(s, { runId: "BP-1-r1" }, true).step, 4);
  assert.equal(R.checkOrder(s, { runId: "BP-1-r1", allowedWhilePaused: true, stages: ["MERGED"] }, true).step, 5);
  assert.ok(R.checkOrder(s, { runId: "BP-1-r1", runRef: { field: "deploy_run", id: 5, attempt: 1 }, stages: ["DEPLOYING"] }, false).ok);
});

test("差分: 守るファイル・テストの弱体化・上限・受け入れ条件ごとのテスト", () => {
  const acc = [{ path: "test/acceptance/AC-1-title.test.js", content: "test('AC-1 ...')" }];
  const crit = [{ n: 1, text: "x" }];
  assert.deepEqual(R.checkDiff([{ filename: "src/page.js", status: "modified", additions: 3, deletions: 1, patch: "+a" }], crit, acc), []);
  assert.match(R.checkDiff([{ filename: ".github/workflows/test.yml", status: "modified", additions: 1, deletions: 0, patch: "+x" }], crit, acc)[0], /守るファイル/);
  assert.match(R.checkDiff([{ filename: "CLAUDE.md", status: "modified", additions: 1, deletions: 0, patch: "+x" }], crit, acc)[0], /守るファイル/);
  assert.match(R.checkDiff([{ filename: "src/x.js", previous_filename: "wrangler.toml", status: "renamed", additions: 0, deletions: 0, patch: "" }], crit, acc)[0], /守るファイル/);
  assert.match(R.checkDiff([{ filename: "test/unit/page.test.js", status: "removed", additions: 0, deletions: 10 }], crit, acc).join(), /削除/);
  assert.match(R.checkDiff([{ filename: "test/unit/page.test.js", status: "modified", additions: 1, deletions: 0, patch: "+test.skip('a', () => {})" }], crit, acc).join(), /無効化/);
  assert.match(R.checkDiff([{ filename: "test/unit/page.test.js", status: "modified", additions: 1, deletions: 0, patch: "+test('a', { skip: true }, () => {})" }], crit, acc).join(), /無効化/);
  const many = Array.from({ length: 21 }, (_, i) => ({ filename: `src/f${i}.js`, status: "added", additions: 1, deletions: 0, patch: "+x" }));
  assert.match(R.checkDiff(many, crit, acc).join(), /ファイル数/);
  assert.match(R.checkDiff([{ filename: "src/a.js", status: "modified", additions: 501, deletions: 0, patch: "+x" }], crit, acc).join(), /行数/);
  assert.match(R.checkDiff([], [{ n: 2, text: "y" }], acc).join(), /AC-2/);
});

test("受け入れテストの件数を数える", () => {
  assert.equal(R.countAcceptanceTests(["test('a', () => {}); test ('b', ()=>{})", "test('c')"]), 3);
});

test("成果物名 tested-sha と e2e-result は決まった書式だけ読む", () => {
  assert.deepEqual(R.parseTestedShaName(`tested-sha.7.${SHA}.${SHA2}.2`), { pr: 7, eventHead: SHA, checkedOut: SHA2, attempt: 2 });
  assert.equal(R.parseTestedShaName(`tested-sha.7.${SHA}.${SHA2}.2.x`), null);
  assert.equal(R.parseTestedShaName(`tested-sha.7.${SHA}.zz.2`), null);
  assert.deepEqual(R.parseE2eName(`e2e-result.1.0123456789abcdef.${UUID}.${SHA}`), { attempt: 1, urlHash: "0123456789abcdef", versionId: UUID, mergeSha: SHA });
  assert.equal(R.parseE2eName(`e2e-result.1.0123456789abcdef.not-a-uuid-not-a-uuid-not-a-uuid-xx.${SHA}`), null);
});

test("Cloudflare: 100%配信と注記", () => {
  assert.ok(R.deploysOnly({ versions: [{ version_id: UUID, percentage: 100 }] }, UUID));
  assert.ok(!R.deploysOnly({ versions: [{ version_id: UUID, percentage: 50 }, { version_id: "x", percentage: 50 }] }, UUID));
  assert.ok(!R.deploysOnly(null, UUID));
  const a = R.annotationFor("BP-1-r1", SHA);
  assert.deepEqual(R.parseAnnotation({ annotations: { "workers/message": a.message, "workers/tag": a.tag } }), { runId: "BP-1-r1", mergeSha: SHA });
  assert.equal(R.parseAnnotation({ annotations: { "workers/message": a.message, "workers/tag": "BP-9-r1" } }), null);
  assert.equal(R.parseAnnotation({ annotations: {} }), null);
});

test("成否不明の分類", () => {
  const job = (steps, status = "completed") => ({ status, steps });
  assert.equal(R.classifyWrite(null, "write", "write-result"), "not-started");
  assert.equal(R.classifyWrite({ status: "queued", steps: [] }, "write", "write-result"), "not-started");
  assert.equal(R.classifyWrite({ status: "in_progress", steps: [] }, "write", "write-result"), "running");
  assert.equal(R.classifyWrite(job([{ name: "check", status: "completed", conclusion: "failure" }]), "write", "write-result"), "checked-only");
  assert.equal(R.classifyWrite(job([{ name: "write", status: "completed", conclusion: "skipped" }]), "write", "write-result"), "checked-only");
  assert.equal(R.classifyWrite(job([{ name: "write", status: "completed", conclusion: "success" }, { name: "write-result", status: "completed", conclusion: "success" }]), "write", "write-result"), "finished");
  assert.equal(R.classifyWrite(job([{ name: "write", status: "completed", conclusion: "cancelled" }, { name: "write-result", status: "completed", conclusion: "skipped" }]), "write", "write-result"), "unknown");
  assert.equal(R.classifyWrite(job([{ name: "write", status: "in_progress" }]), "write", "write-result"), "unknown");
});

test("有効な承認依頼の判定", () => {
  const s = { ...R.initialState(), stage: "DEPLOYED", run_id: "BP-1-r1", candidate: { version_id: UUID }, signoff_run: { id: 10, attempt: 1 } };
  const run = { id: 10, path: ".github/workflows/bantohan-signoff.yml", event: "workflow_dispatch", triggering_actor: { login: "bantohan-control[bot]" } };
  assert.deepEqual(R.validSignoff(s, run, cfg), []);
  assert.ok(R.validSignoff(s, { ...run, id: 11 }, cfg).length, "以前の承認依頼は無効");
  assert.ok(R.validSignoff({ ...s, restore_pending: { reason: "x" } }, run, cfg).length);
  assert.ok(R.validSignoff(s, { ...run, triggering_actor: { login: "shin-arita" } }, cfg).length);
});

test("承認履歴の判別: 却下がはっきり1件のときだけ却下", () => {
  const ap = (state, login = "shin-arita", env = "stg-signoff") => ({ state, user: { login }, environments: [{ name: env }] });
  assert.equal(R.judgeApprovals([ap("rejected")], { conclusion: "failure" }, cfg).kind, "rejected");
  assert.equal(R.judgeApprovals([ap("rejected")], { conclusion: "cancelled" }, cfg).kind, "undecidable");
  assert.equal(R.judgeApprovals([ap("approved")], { conclusion: "failure" }, cfg).kind, "approved");
  assert.equal(R.judgeApprovals([ap("rejected", "someone")], { conclusion: "failure" }, cfg).kind, "undecidable");
  assert.equal(R.judgeApprovals([ap("approved"), ap("rejected")], { conclusion: "failure" }, cfg).kind, "undecidable");
  assert.equal(R.judgeApprovals([ap("approved", "shin-arita", "control")], { conclusion: "failure" }, cfg).kind, "undecidable");
  assert.equal(R.judgeApprovals([], { conclusion: "cancelled" }, cfg).kind, "cancelled-or-timeout");
  assert.equal(R.judgeApprovals([], { conclusion: "timed_out" }, cfg).kind, "cancelled-or-timeout");
});

test("Jiraの説明から受け入れ条件を取り出す", () => {
  const t = "背景\nなにか\n\n受け入れ条件\n1. 見出しが表示される\n2) 色が青い\n\nメモ:\n3. 関係ない";
  assert.deepEqual(R.parseCriteria(t), [{ n: 1, text: "見出しが表示される" }, { n: 2, text: "色が青い" }]);
  assert.deepEqual(R.parseCriteria("受け入れ条件なし"), []);
});

test("Jira の HTML から受け入れ条件: 最初のリストだけを数え、後の注記やチケット番号のリンクは数えない", () => {
  // AIBAGAN-40 の実際の renderedFields(2026-12-18)。注記の中のチケット番号が改行入りの HTML になる
  const html =
    '<p>受け入れ条件</p>\n\n<ol>\n\t<li>試験ページの著作権表示と同じ行に「v12」と表示される(それより前の版の表示は出ない)</li>\n\t<li>既存の表示はそのまま表示される</li>\n</ol>\n\n\n' +
    '<p>(番頭はん段階1の宿題B F-02: 相方は \n    <span class="jira-issue-macro" data-jira-key="AIBAGAN-41" >\n                <a href="https://example.invalid/browse/AIBAGAN-41" class="jira-issue-macro-key issue-link" >\n            <img class="icon" src="https://example.invalid/x.png" />\n            AIBAGAN-41\n        </a>\n                                                    <span class="aui-lozenge">未着手</span>\n            </span>\n)</p>';
  assert.deepEqual(R.criteriaFromHtml(html), [
    { n: 1, text: "試験ページの著作権表示と同じ行に「v12」と表示される(それより前の版の表示は出ない)" },
    { n: 2, text: "既存の表示はそのまま表示される" },
  ]);
});

test("Jira の HTML から受け入れ条件: 番号を手で書いた段落、リストが無い形、見出しが無い形", () => {
  assert.deepEqual(R.criteriaFromHtml("<p>受け入れ条件</p><p>1. 見出しが出る</p><p>2. 色が青い</p>"), [
    { n: 1, text: "見出しが出る" },
    { n: 2, text: "色が青い" },
  ]);
  assert.deepEqual(R.criteriaFromHtml("<p>受け入れ条件</p><p>見出しが出る</p>"), [{ n: 1, text: "見出しが出る" }]);
  assert.deepEqual(R.criteriaFromHtml("<p>説明だけ</p><ol><li>a</li></ol>"), []);
  assert.deepEqual(R.criteriaFromHtml(""), []);
  assert.deepEqual(R.criteriaFromHtml("<p>受け入れ条件</p><ul><li>A &amp; B</li></ul>"), [{ n: 1, text: "A & B" }]);
  // 1つの項目に段落が2つ(Codex 指摘)
  assert.deepEqual(R.criteriaFromHtml("<p>受け入れ条件</p><ol><li><p>見出しが出る</p><p>色は青</p></li><li><p>下に余白</p></li></ol><p>注記</p>"), [
    { n: 1, text: "見出しが出る 色は青" },
    { n: 2, text: "下に余白" },
  ]);
  // 項目の中に手書きの番号があってもリストの項目を優先(Codex 指摘)
  assert.deepEqual(R.criteriaFromHtml("<p>受け入れ条件</p><ol><li>見出しを表示<br/>1. モバイルでも表示する</li><li>色は青</li></ol>"), [
    { n: 1, text: "見出しを表示 1. モバイルでも表示する" },
    { n: 2, text: "色は青" },
  ]);
  // <pre> の中の改行で分けた番号付きの文(Codex 指摘)
  assert.deepEqual(R.criteriaFromHtml("<h2>受け入れ条件</h2><pre>1. Show heading\n2. Use blue</pre>"), [
    { n: 1, text: "Show heading" },
    { n: 2, text: "Use blue" },
  ]);
  // 次の節のリストは数えない(Codex 指摘)
  assert.deepEqual(R.criteriaFromHtml("<h2>受け入れ条件</h2><p>見出しが表示される</p><p>色が青い</p><h2>参考資料</h2><ul><li>デザイン仕様書</li></ul>"), [
    { n: 1, text: "見出しが表示される" },
    { n: 2, text: "色が青い" },
  ]);
  assert.deepEqual(R.criteriaFromHtml("<h2>受け入れ条件</h2><ol><li>A</li></ol><h2>参考</h2><ul><li>B</li></ul>"), [{ n: 1, text: "A" }]);
  // 入れ子のリスト(Codex 指摘)
  assert.deepEqual(
    R.criteriaFromHtml("<p>受け入れ条件</p><ol><li><p>見出しを表示</p><ul><li>モバイル対応</li></ul><p>デスクトップにも対応</p></li><li>色は青</li></ol><p>注記</p>"),
    [
      { n: 1, text: "見出しを表示 モバイル対応 デスクトップにも対応" },
      { n: 2, text: "色は青" },
    ],
  );
});

test("60日で止められた番頭はんの定期実行だけを有効に戻す", () => {
  const list = [
    { id: 1, path: ".github/workflows/bantohan-gate.yml", state: "disabled_inactivity" },
    { id: 2, path: ".github/workflows/bantohan-watchdog.yml", state: "active" },
    { id: 3, path: ".github/workflows/bantohan-heartbeat.yml", state: "disabled_manually" },
    { id: 4, path: ".github/workflows/other.yml", state: "disabled_inactivity" },
    { id: 5, path: ".github/workflows/test.yml", state: "disabled_inactivity" },
  ];
  assert.deepEqual(R.inactiveWorkflows(list), [
    { id: 1, file: "bantohan-gate.yml" },
    { id: 5, file: "test.yml" },
  ]);
  assert.deepEqual(R.inactiveWorkflows(undefined), []);
});
