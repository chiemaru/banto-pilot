// AC-2: 既存の表示はそのまま表示される(v1 追加後も)
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-2 版の追加後も既存の表示が残っている", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /番頭はん 試験ページ/);
  assert.match(html, /試験運用中/);
  assert.match(html, /このページは番頭はんの動作確認用です。/);
  assert.match(html, /© 2026 chiemaru/);
});
