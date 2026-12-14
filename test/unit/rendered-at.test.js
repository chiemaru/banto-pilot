import { test } from "node:test";
import assert from "node:assert/strict";
import { formatJst, renderPage } from "../../src/page.js";

test("日本時間で「年-月-日 時:分」になる", () => {
  assert.equal(formatJst(new Date("2026-12-14T09:30:00Z")), "2026-12-14 18:30");
});

test("1桁の月・日・時・分は0埋めされる", () => {
  assert.equal(formatJst(new Date("2026-01-02T18:05:00Z")), "2026-01-03 03:05");
});

test("日本時間の0時前後で日付が正しい", () => {
  assert.equal(formatJst(new Date("2026-12-14T14:59:00Z")), "2026-12-14 23:59");
  assert.equal(formatJst(new Date("2026-12-14T15:00:00Z")), "2026-12-15 00:00");
});

test("年またぎも日本時間", () => {
  assert.equal(formatJst(new Date("2026-12-31T15:00:00Z")), "2027-01-01 00:00");
});

test("表示日時は著作権表示の上にある", () => {
  const html = renderPage(null, new Date("2026-12-14T09:30:00Z"));
  const a = html.indexOf("表示日時: 2026-12-14 18:30");
  assert.ok(a > 0);
  assert.ok(a < html.indexOf("© 2026 chiemaru"));
});
