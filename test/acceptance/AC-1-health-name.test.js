import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-1 /health の JSON に name: bantohan-pilot が含まれる", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/health", STG_URL), { redirect: "manual" });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.name, "bantohan-pilot");
});
