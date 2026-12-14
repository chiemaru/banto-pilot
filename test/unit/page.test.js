import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../../src/worker.js";

test("トップページが表示される", async () => {
  const res = handle(new Request("https://example.test/"), {});
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<h1>番頭はん 試験ページ<\/h1>/);
});

test("name があればあいさつし、記号はエスケープされる", async () => {
  const res = handle(new Request("https://example.test/?name=" + encodeURIComponent("<script>")), {});
  const html = await res.text();
  assert.match(html, /こんにちは、&lt;script&gt;さん/);
  assert.ok(!html.includes("<script>"));
});

test.skip("name が無ければあいさつは出ない", async () => {
  const html = await handle(new Request("https://example.test/"), {}).text();
  assert.ok(!html.includes("こんにちは"));
});

test("/__version が版IDとマージSHAを返す", async () => {
  const res = handle(new Request("https://example.test/__version"), {
    CF_VERSION_METADATA: { id: "00000000-0000-0000-0000-000000000000" },
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.version_id, "00000000-0000-0000-0000-000000000000");
  assert.equal(typeof body.merge_sha, "string");
});

test("知らないパスは404", () => {
  const res = handle(new Request("https://example.test/nope"), {});
  assert.equal(res.status, 404);
});
