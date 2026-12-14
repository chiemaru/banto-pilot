// AC-1: 著作権表示の上に「表示日時: 2026-12-14 18:30」の形で日本時間の日時が出る
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 著作権表示の上に表示日時が出る", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const html = await res.text();
  const m = html.match(/表示日時: (\d{4}-\d{2}-\d{2} \d{2}:\d{2})/);
  assert.ok(m, "表示日時がある");
  assert.ok(m.index < html.indexOf("© 2026 chiemaru"));
});
