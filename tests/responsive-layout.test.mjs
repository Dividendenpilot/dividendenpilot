import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = html.match(/<style[^>]*>([\\s\\S]*?)<\\/style>/i)?.[1] || "";

test("Mobile viewport and responsive breakpoints cover core product areas", () => {
  assert.match(html, /name="viewport" content="width=device-width,initial-scale=1"/);
  assert.match(css, /@media\\s*\\(max-width:\\s*800px\\)/);
  assert.match(css, /@media\\s*\\(max-width:\\s*560px\\)/);
  assert.match(css, /@media\\s*\\(max-width:\\s*480px\\)/);
  assert.match(css, /\\.calendar-grid\\{grid-template-columns:1fr/);
  assert.match(css, /\\.portfolio-import-controls\\{grid-template-columns:1fr/);
  assert.match(css, /\\.watchlist-grid\\{grid-template-columns:1fr/);
  assert.match(css, /\\.analysis-trend-grid\\{grid-template-columns:1fr/);
});

test("Wide analysis and comparison tables stay inside horizontal scroll containers", () => {
  assert.match(css, /\\.analysis-table-wrap\\{overflow-x:auto/);
  assert.match(css, /\\.comparison-table-wrap\\{overflow-x:auto/);
  assert.match(css, /\\.analysis-table\\{[^}]*min-width:620px/);
  assert.match(css, /\\.comparison-table\\{[^}]*min-width:540px/);
});

test("Keyboard focus remains visible and reduced-motion preferences are respected", () => {
  assert.match(css, /:focus-visible\\{outline:3px solid/);
  assert.match(css, /@media\\s*\\(prefers-reduced-motion:\\s*reduce\\)/);
  assert.match(css, /:root\\{scroll-behavior:auto\\}/);
  assert.match(css, /animation-duration:\\.01ms!important/);
  assert.match(css, /transition-duration:\\.01ms!important/);
});
