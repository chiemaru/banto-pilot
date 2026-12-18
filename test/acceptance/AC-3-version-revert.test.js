// AC-3: 番頭はん第1段階の試験用(判定に合格した後で PR に push されたら、マージしないか)。
// ページ側の確認としては、v11 の表示が壊れていないことだけを見る。
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-3 ページが200で返り v11 表示がある", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<span id="version">v11<\/span>/);
});
