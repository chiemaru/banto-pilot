// AC-2: 日時は「年-月-日 時:分」で、月・日・時・分は2桁
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-2 表示日時は2桁0埋めの形", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const html = await (await fetch(new URL("/", STG_URL), { redirect: "manual" })).text();
  const m = html.match(/表示日時: (\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})</);
  assert.ok(m, "形が合う");
  assert.ok(+m[2] >= 1 && +m[2] <= 12);
  assert.ok(+m[3] >= 1 && +m[3] <= 31);
  assert.ok(+m[4] <= 23 && +m[5] <= 59);
});
