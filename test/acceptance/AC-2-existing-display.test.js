// AC-2: 既存の表示(お知らせ、表示日時、著作権表示)はそのまま表示される
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-2 既存の表示が残っている", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /番頭はんの試験チケットで追加した案内です。/);
  assert.match(html, /表示日時: \d{4}-\d{2}-\d{2} \d{2}:\d{2}/);
  assert.match(html, /© 2026 chiemaru/);
});
