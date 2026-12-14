// AC-3: 日本時間の0時前後でも、日本時間の日付が出る
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

function jstNow() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return { date: `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`, ms: d.getTime() };
}

test("AC-3 表示日時が日本時間の現在と一致する", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const before = jstNow();
  const html = await (await fetch(new URL("/", STG_URL), { redirect: "manual" })).text();
  const after = jstNow();
  const m = html.match(/表示日時: (\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})</);
  assert.ok(m);
  const shown = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // 分単位の切り捨てと通信の遅れを見込んで、前後2分以内
  assert.ok(shown >= before.ms - 120000 && shown <= after.ms + 120000);
});
