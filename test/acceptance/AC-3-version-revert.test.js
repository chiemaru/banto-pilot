// AC-3: 番頭はん第1段階の試験用(STG確認で却下し、運転スイッチを止めた状態でも戻す処理が動くか)。
// ページ側の確認としては、v3 の表示が壊れていないことだけを見る。
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-3 ページが200で返り v3 表示がある", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<span id="version">v3<\/span>/);
});
