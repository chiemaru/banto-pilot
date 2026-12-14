import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 msg のお知らせが見出しの下に表示される", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/?msg=" + encodeURIComponent("お知らせ"), STG_URL));
  const html = await res.text();
  assert.match(html, /<h1>[^<]*<\/h1>\s*(?:<p id="trial-status">試験運用中<\/p>\s*)?<div id="announcement">お知らせ<\/div>/);
});
