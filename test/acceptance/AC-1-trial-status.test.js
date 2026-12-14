// AC-1: 見出しのすぐ下に「試験運用中」が表示される
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 見出しのすぐ下に試験運用中と表示される", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<\/h1>\s*<p id="trial-status">試験運用中<\/p>/);
});
