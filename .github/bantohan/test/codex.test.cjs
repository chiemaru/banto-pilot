"use strict";
const test = require("node:test");
const assert = require("node:assert");
const IO = require("../io.cjs");

const body = (json) => `<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:v1 ${json} -->\n\n<details>...</details>`;

test("Codexの要約コメントから状態を読む(指摘なし)", () => {
  const j = '{"code_review":{"commit_sha":"e3a2d718ac4359e6b403c0a100a5e4cd49a473b2","has_any_findings":false,"has_unresolved_findings":false,"status":"completed"},"security_review":{"commit_sha":null,"has_any_findings":null,"has_unresolved_findings":null,"status":null}}';
  const s = IO.parseCodexState(body(j));
  assert.strictEqual(s.commit_sha, "e3a2d718ac4359e6b403c0a100a5e4cd49a473b2");
  assert.strictEqual(s.status, "completed");
  assert.strictEqual(s.has_unresolved_findings, false);
});

test("HTMLの文字参照で書かれた波かっこも読む", () => {
  const j = '&#123;"code_review":&#123;"commit_sha":"abc","has_any_findings":null,"has_unresolved_findings":null,"status":"running"&#125;&#125;';
  const s = IO.parseCodexState(body(j));
  assert.strictEqual(s.status, "running");
});

test("状態が無い・壊れているときは null", () => {
  assert.strictEqual(IO.parseCodexState("@codex review"), null);
  assert.strictEqual(IO.parseCodexState("<!-- codex-review-state:v1 {broken} -->"), null);
});
