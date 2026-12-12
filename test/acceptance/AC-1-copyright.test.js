// AC-1: ページの一番下に「© 2026 chiemaru」と表示される
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 ページの一番下に著作権表示がある", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /© 2026 chiemaru/);
  const body = html.slice(html.indexOf("<body"), html.indexOf("</body>"));
  assert.match(body.trimEnd(), /© 2026 chiemaru<\/footer>$/);
});
