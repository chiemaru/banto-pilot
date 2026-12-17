// AC-1: 試験ページの見出し(h1)が「番頭はん 試験ページ」になっている
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 h1が「番頭はん 試験ページ」", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<h1>番頭はん 試験ページ<\/h1>/);
});

test("AC-2 h1の追加確認: 既存の表示が残っている", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  const html = await res.text();
  assert.match(html, /試験運用中/);
  assert.match(html, /id="copyright"/);
});

test("AC-3 復旧確認用(ページが表示される)", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
});
