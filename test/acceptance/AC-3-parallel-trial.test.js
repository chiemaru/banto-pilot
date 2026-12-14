import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

// AC-3 は番頭はんの同時開始の試験用。アプリ側では /health が引き続き応答することだけ確かめる。
test("AC-3 同時開始の試験: /health が応答する", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/health", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
});
