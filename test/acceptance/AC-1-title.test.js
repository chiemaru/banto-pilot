import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 HTMLのtitleが「番頭はん 試験ページ」", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<title>番頭はん 試験ページ<\/title>/);
});

test("AC-2 既存の表示はそのまま表示される", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  const html = await res.text();
  assert.match(html, /<h1>番頭はん 試験ページ<\/h1>/);
  assert.match(html, /試験運用中/);
  assert.match(html, /このページは番頭はんの動作確認用です。/);
  assert.match(html, /id="rendered-at"/);
  assert.match(html, /id="copyright"/);
});

test("AC-3 並行開始の確認用(ページが表示される)", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
});
