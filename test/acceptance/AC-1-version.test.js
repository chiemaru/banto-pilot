// AC-1: 著作権表示と同じ行に「v13」と表示される(それより前の版は出ない)
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 著作権表示と同じ行に v13 がある(v12 以前は無い)", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<footer id="copyright">[^\n]*v13[^\n]*© 2026 chiemaru<\/footer>/);
  assert.doesNotMatch(html, /v1[0-2]\b/);
});
