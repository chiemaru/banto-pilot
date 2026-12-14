import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-3 name の HTML 記号は文字として表示される", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const url = new URL("/", STG_URL);
  url.searchParams.set("name", "<b>x</b>&");
  const res = await fetch(url, { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes("こんにちは、&lt;b&gt;x&lt;/b&gt;&amp;さん"));
  assert.ok(!html.includes("<b>x</b>"));
});
