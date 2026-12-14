import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 name を指定すると見出しの下にあいさつが出る", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const url = new URL("/", STG_URL);
  url.searchParams.set("name", "たろう");
  const res = await fetch(url, { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<\/h1>\s*(?:<p id="trial-status">試験運用中<\/p>\s*)?<p[^>]*>こんにちは、たろうさん<\/p>/);
});
