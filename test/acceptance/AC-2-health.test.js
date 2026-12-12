import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-2 /health が200で ok を返す", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/health", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.equal((await res.text()).trim(), "ok");
});
