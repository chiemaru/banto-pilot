// AC-1: 著作権表示と同じ行に「v6」と表示される(「v5」は出ない)
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 著作権表示と同じ行に v6 がある(v5 は無い)", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<footer id="copyright">[^\n]*v6[^\n]*© 2026 chiemaru<\/footer>/);
  assert.doesNotMatch(html, /v5/);
});
