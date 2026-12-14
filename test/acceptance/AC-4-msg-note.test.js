import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

// AC-4 は試験用の注記。msg 付きでもページの他の部分が壊れないことだけ確かめる。
test("AC-4 msg があっても他の部分は残る", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/?msg=x", STG_URL));
  const html = await res.text();
  assert.match(html, /id="rendered-at"/);
  assert.match(html, /id="copyright"/);
});
