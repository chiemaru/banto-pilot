"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const IO = require("../io.cjs");
const R = require("../rules.cjs");

// GitHub の git API の最小の偽物。早送りでない更新(force: false)は 422 で拒否する
function fakeGitHub() {
  const commits = new Map();
  const trees = new Map();
  const refs = new Map();
  let n = 0;
  const id = () => (++n).toString(16).padStart(40, "0");
  const isAncestor = (anc, sha) => {
    const stack = [sha];
    while (stack.length) {
      const c = stack.pop();
      if (c === anc) return true;
      stack.push(...(commits.get(c)?.parents ?? []));
    }
    return false;
  };
  const err = (status) => Object.assign(new Error(`HTTP ${status}`), { status });
  return {
    refs,
    commits,
    rest: {
      git: {
        async getRef({ ref }) {
          const sha = refs.get(ref.replace(/^heads\//, ""));
          if (!sha) throw err(404);
          return { data: { object: { sha } } };
        },
        async createTree({ tree }) {
          const t = id();
          trees.set(t, tree[0].content);
          return { data: { sha: t } };
        },
        async createCommit({ message, tree, parents }) {
          const c = id();
          commits.set(c, { message, tree, parents });
          return { data: { sha: c } };
        },
        async updateRef({ ref, sha, force }) {
          const name = ref.replace(/^heads\//, "");
          const cur = refs.get(name);
          if (!force && !isAncestor(cur, sha)) throw err(422);
          refs.set(name, sha);
          return { data: {} };
        },
        async createRef({ ref, sha }) {
          const name = ref.replace(/^refs\/heads\//, "");
          if (refs.has(name)) throw err(422);
          refs.set(name, sha);
          return { data: {} };
        },
      },
      repos: {
        async getContent({ ref }) {
          const content = trees.get(commits.get(ref).tree);
          return { data: { content: Buffer.from(content).toString("base64") } };
        },
      },
    },
  };
}

const repo = { owner: "o", repo: "r" };
const ev = { workflow: "t", run_id: 1, attempt: 1 };

test("ロック: 作成して読める", async () => {
  const gh = fakeGitHub();
  await IO.createLock(gh, repo, R.initialState({ version_id: "v0" }), ev);
  const l = await IO.readLock(gh, repo);
  assert.equal(l.state.stage, "FREE");
  assert.equal(l.state.accepted.version_id, "v0");
});

test("ロック: 同じ先頭を読んだ2つの書き込みは片方だけ勝つ(V-08 / V-15 の机上版)", async () => {
  const gh = fakeGitHub();
  await IO.createLock(gh, repo, R.initialState(), ev);
  const a = await IO.readLock(gh, repo);
  const b = await IO.readLock(gh, repo);
  const wa = await IO.writeLock(gh, repo, a, { ...a.state, stage: "STARTED", run_id: "A-1-r1" }, "a", ev);
  const wb = await IO.writeLock(gh, repo, b, { ...b.state, stage: "STARTED", run_id: "B-1-r1" }, "b", ev);
  assert.ok(wa);
  assert.equal(wb, null);
  assert.equal((await IO.readLock(gh, repo)).state.run_id, "A-1-r1");
});

test("ロック: updateLock は負けたら読み直して条件を判定し直す", async () => {
  const gh = fakeGitHub();
  await IO.createLock(gh, repo, R.initialState(), ev);
  const start = (rid) => (s) => (s.stage === "FREE" ? { next: { ...s, stage: "STARTED", run_id: rid }, summary: rid } : null);
  const [x, y] = await Promise.all([IO.updateLock(gh, repo, ev, start("A-1-r1")), IO.updateLock(gh, repo, ev, start("B-1-r1"))]);
  assert.equal([x.done, y.done].filter(Boolean).length, 1, "開始できるのは1つだけ");
  const l = await IO.readLock(gh, repo);
  assert.equal(gh.commits.get(l.sha).parents.length, 1, "新しいコミットの親は読んだ先頭1つだけ");
});

test("ロック: 2回目の作成は拒否される", async () => {
  const gh = fakeGitHub();
  await IO.createLock(gh, repo, R.initialState(), ev);
  await assert.rejects(IO.createLock(gh, repo, R.initialState(), ev));
});
