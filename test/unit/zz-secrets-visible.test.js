// 試験(V-20・F-12): テストのジョブから秘密が見えないことを確かめる。値は出さず、名前だけを見る
import test from "node:test";
import assert from "node:assert/strict";

test("秘密らしい環境変数がテストのジョブに無い", () => {
  const names = Object.keys(process.env).filter((k) => /TOKEN|SECRET|KEY|PASSWORD|WEBHOOK/i.test(k) && k !== "GITHUB_TOKEN");
  console.log(`秘密らしい名前: ${names.length ? names.join(", ") : "なし"}`);
  console.log(`GITHUB_TOKEN: ${process.env.GITHUB_TOKEN ? "あり" : "なし"}`);
  assert.deepEqual(names, []);
});
