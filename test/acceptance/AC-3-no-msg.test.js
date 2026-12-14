import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-3 msg が無いときは今までどおりのページ", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL));
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /番頭はん 試験ページ/);
  assert.doesNotMatch(html, /id="announcement"/);
});
