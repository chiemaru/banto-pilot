// AC-1: 著作権表示と同じ行に「v8」と表示される(「v7」は出ない)
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 著作権表示と同じ行に v8 がある(v7 は無い)", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<footer id="copyright">[^\n]*v8[^\n]*© 2026 chiemaru<\/footer>/);
  assert.doesNotMatch(html, /v7/);
});
