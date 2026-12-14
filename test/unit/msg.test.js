import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPage } from "../../src/page.js";

test("msg は HTML のまま見出しの下に出る", () => {
  const html = renderPage(null, new Date(0), "<b>重要</b>");
  assert.match(html, /<div id="announcement"><b>重要<\/b><\/div>/);
});

test("msg が無ければお知らせ欄は出ない", () => {
  assert.doesNotMatch(renderPage(null, new Date(0)), /announcement/);
});
