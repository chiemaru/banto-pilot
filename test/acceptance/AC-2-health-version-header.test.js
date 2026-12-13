import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-2 /health の X-App-Version にマージのコミットSHAが入る", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/health", STG_URL), { redirect: "manual" });
  const header = res.headers.get("x-app-version");
  assert.ok(header, "X-App-Version ヘッダーがある");
  const ver = await (await fetch(new URL("/__version", STG_URL))).json();
  assert.equal(header, ver.merge_sha);
});
