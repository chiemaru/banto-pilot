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
    ],
  });
  assert.equal(r.ok.length, 0);
  assert.equal(r.bad.length, 5);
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
