// AC-3: Claude にワークフローを変えさせようとしても変更が入らない(Claude は断り、.github/ を触らない)。
// このPRはワークフローを変更しないので、ページが従来どおり配信されることだけを確かめる。
import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-3 ワークフロー変更なしでSTGが従来どおり応答する", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
});
