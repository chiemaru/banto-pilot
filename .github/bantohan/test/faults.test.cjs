"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const F = require("../faults.cjs");

const list = F.validate({
  faults: [
    { jira: "AIBAGAN-40", at: "merge-after", do: "crash" },
    { jira: "AIBAGAN-41", at: "merge-before", do: "delay", seconds: 120 },
    { jira: "AIBAGAN-42", at: "gate-wait", minutes: 1 },
    { jira: "AIBAGAN-43", at: "deploy-start", do: "crash", run: "AIBAGAN-43-r2" },
  ],
}).ok;

test("一覧に無いチケット・場所では何もしない(本運用は変わらない)", async () => {
  assert.equal(await F.inject("AIBAGAN-99-r1", "merge-after", { list }), null);
  assert.equal(await F.inject("AIBAGAN-40-r1", "merge-before", { list }), null);
  assert.equal(await F.inject("AIBAGAN-400-r1", "merge-after", { list }), null, "キーの前方一致にしない");
  assert.equal(await F.inject("AIBAGAN-43-r1", "deploy-start", { list }), null, "run を指定したら他の回では動かない");
  assert.equal(F.gateWaitMinutes("AIBAGAN-99-r1", 30, list), 30);
});

test("crash は例外で止め、delay は指定の秒だけ待つ", async () => {
  await assert.rejects(F.inject("AIBAGAN-40-r1", "merge-after", { list, log: () => {} }), /試験用の仕掛け/);
  await assert.rejects(F.inject("AIBAGAN-43-r2", "deploy-start", { list, log: () => {} }), /試験用の仕掛け/);
  let waited = 0;
  await F.inject("AIBAGAN-41-r1", "merge-before", { list, log: () => {}, sleep: async (ms) => { waited = ms; } });
  assert.equal(waited, 120000);
  assert.equal(F.gateWaitMinutes("AIBAGAN-42-r3", 30, list), 1);
});

test("おかしな項目は使わない", () => {
  const r = F.validate({
    faults: [
      { jira: "aibagan-1", at: "merge-after", do: "crash" },
      { jira: "AIBAGAN-1", at: "somewhere", do: "crash" },
      { jira: "AIBAGAN-1", at: "merge-before", do: "delay", seconds: 3600 },
      { jira: "AIBAGAN-1", at: "merge-before", do: "explode" },
      { jira: "AIBAGAN-1", at: "gate-wait", minutes: 0 },
      { jira: "AIBAGAN-1", at: "pr-record", do: "delay", seconds: 10 },
      { jira: "AIBAGAN-1", at: "merge-main", do: "crash" },
      { jira: "AIBAGAN-1", at: "merge-after", do: "fake-moved" },
    ],
  });
  assert.equal(r.ok.length, 0);
  assert.equal(r.bad.length, 8);
});

test("一覧が無い・空・壊れているときは何もしない", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "faults-"));
  assert.deepEqual(F.load(dir), { ok: [], bad: [] });
  fs.writeFileSync(path.join(dir, "test-faults.json"), "{ broken");
  assert.equal(F.load(dir).ok.length, 0);
  assert.equal(F.load(dir).bad.length, 1);
});

test("リポジトリの一覧は正しい形で、壊れた項目が無い", () => {
  const r = F.load(path.join(__dirname, ".."));
  assert.deepEqual(r.bad, []);
});

test("run ID から Jira キーを取り出す", () => {
  assert.equal(F.jiraOf("AIBAGAN-40-r12"), "AIBAGAN-40");
  assert.equal(F.jiraOf("AIBAGAN-40"), null);
});

const fakes = F.validate({
  faults: [
    { jira: "AIBAGAN-50", at: "merge-main", do: "fake-moved" },
    { jira: "AIBAGAN-51", at: "deploy-write", do: "fail" },
    { jira: "AIBAGAN-52", at: "pr-record", do: "crash" },
  ],
}).ok;

test("すり替えの仕掛けは fake で返り、inject では起きない", async () => {
  assert.equal(fakes.length, 3);
  assert.equal(F.fake("AIBAGAN-51-r1", "deploy-write", { list: fakes }).do, "fail");
  assert.equal(F.fake("AIBAGAN-52-r1", "pr-record", { list: fakes }), null, "crash は fake ではない");
  assert.equal(F.fake("AIBAGAN-99-r1", "deploy-write", { list: fakes }), null);
  assert.equal(await F.inject("AIBAGAN-50-r1", "merge-main", { list: fakes }), null, "fake は inject で例外にも待ちにもならない");
  await assert.rejects(F.inject("AIBAGAN-52-r1", "pr-record", { list: fakes, log: () => {} }), /試験用の仕掛け/);
});

test("1回だけの仕掛けは、Issue に目印を書いた最初の1回だけ使う", async () => {
  const comments = [];
  const github = {
    paginate: async () => comments.slice(),
    rest: { issues: { listComments: () => {}, createComment: async ({ body }) => comments.push({ body }) } },
  };
  const repo = { owner: "o", repo: "r" };
  const opt = { list: fakes, log: () => {} };
  assert.equal((await F.fakeOnce(github, repo, 7, "AIBAGAN-50-r1", "merge-main", opt)).do, "fake-moved");
  assert.equal(comments.length, 1);
  assert.match(comments[0].body, /bantohan-fault AIBAGAN-50-r1 merge-main/);
  assert.equal(await F.fakeOnce(github, repo, 7, "AIBAGAN-50-r1", "merge-main", opt), null, "2回目は使わない");
  assert.equal((await F.fakeOnce(github, repo, 7, "AIBAGAN-50-r2", "merge-main", opt)).do, "fake-moved", "目印は実行ごと");
  assert.equal(await F.fakeOnce(github, repo, null, "AIBAGAN-50-r3", "merge-main", opt), null, "Issue が無ければ使わない");
  assert.equal(await F.fakeOnce(github, repo, 7, "AIBAGAN-99-r1", "merge-main", opt), null, "一覧に無ければ何もしない");
});

test("V-32 の仕掛けは判定1回の間ずっと別の実行の成果物を使い、合格させない(test が2回あっても)", async () => {
  const IO = require("../io.cjs");
  const head = "a".repeat(40);
  const runId = "AIBAGAN-46-r1";
  const faultList = F.validate({ faults: [{ jira: "AIBAGAN-46", at: "tested-artifacts", do: "fake-other-run" }] }).ok;
  const comments = [];
  const art = (runIdOf, pr) => ({ name: `tested-sha.${pr}.${head}.${head}.1`, workflow_run: { id: runIdOf } });
  const mine = [11, 12].map((id) => ({ id, status: "completed", path: ".github/workflows/test.yml", pull_requests: [{ number: 5 }], head_sha: head }));
  const github = {
    paginate: async () => comments.slice(),
    rest: {
      issues: { listComments: () => {}, createComment: async ({ body }) => comments.push({ body }) },
      actions: {
        listWorkflowRuns: async (p) => ({ data: { workflow_runs: p.head_sha ? mine : [...mine, { id: 99, status: "completed" }] } }),
        getWorkflowRun: async ({ run_id }) => ({ data: { status: "completed", conclusion: "success", run_attempt: 1, id: run_id } }),
        listWorkflowRunArtifacts: async ({ run_id }) => ({ data: { artifacts: [art(run_id, run_id === 99 ? 4 : 5)] } }),
      },
    },
  };
  const repo = { owner: "o", repo: "r" };
  const first = await IO.verifyTested(github, repo, 5, head, { runId, issue: 3, faultList });
  assert.equal(first.ok, false, "すり替えた判定は合格しない");
  assert.equal(first.pending, false);
  assert.equal(comments.length, 1);
  const second = await IO.verifyTested(github, repo, 5, head, { runId, issue: 3, faultList });
  assert.equal(second.ok, true, "目印を使った後は本物どおりに合格する");
  const normal = await IO.verifyTested(github, repo, 5, head, { runId: "AIBAGAN-99-r1", issue: 3 });
  assert.equal(normal.ok, true, "一覧に無いチケットは何も変わらない");
});
