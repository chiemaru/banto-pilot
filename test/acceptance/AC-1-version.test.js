// AC-1: 著作権表示と同じ行に「v10」と表示される(「v9」は出ない)
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 著作権表示と同じ行に v10 がある(v9 は無い)", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<footer id="copyright">[^\n]*v10[^\n]*© 2026 chiemaru<\/footer>/);
  assert.doesNotMatch(html, /v9/);
});
