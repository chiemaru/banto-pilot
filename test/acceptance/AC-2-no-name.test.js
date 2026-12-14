import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-2 name が無いときはあいさつが出ない", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.doesNotMatch(html, /こんにちは/);
  assert.match(html, /<h1>[^<]*<\/h1>\s*(?:<p id="trial-status">試験運用中<\/p>\s*)?<p[^>]*>番頭はんの試験チケットで追加した案内です。<\/p>/);
});
