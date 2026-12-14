import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../../src/worker.js";
import { renderPage } from "../../src/page.js";

test("/health は200で status ok と name を返す", async () => {
  const res = handle(new Request("https://example.com/health"), {});
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok", name: "bantohan-pilot" });
});

test("/health は X-App-Version ヘッダーに版を入れる", () => {
  const res = handle(new Request("https://example.com/health"), {});
  assert.ok(res.headers.get("x-app-version"));
});

test("トップページに案内の段落がある", () => {
  assert.match(renderPage(), /<\/h1>\s*(?:<p id="trial-status">試験運用中<\/p>\s*)?<p[^>]*>番頭はんの試験チケットで追加した案内です。<\/p>/);
});
