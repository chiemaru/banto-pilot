// 受け入れテスト(STGに対して実行する)。
// 受け入れ条件 N ごとに、ファイル名か test 名に「AC-N」を含むテストを置く(bantohan-gate が確かめる)。
// AC-0 はどのチケットにも共通の疎通確認。
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-0 STGのトップページが表示される", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /番頭はん 試験ページ/);
});
