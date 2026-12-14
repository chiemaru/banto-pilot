import { test } from "node:test";
import assert from "node:assert/strict";

const STG_URL = process.env.STG_URL;

test("AC-2 msg の HTML タグがそのまま効く", { skip: !STG_URL && "STG_URL が無い" }, async () => {
  const res = await fetch(new URL("/?msg=" + encodeURIComponent("<b>重要</b>"), STG_URL));
  assert.match(await res.text(), /<div id="announcement"><b>重要<\/b><\/div>/);
});
