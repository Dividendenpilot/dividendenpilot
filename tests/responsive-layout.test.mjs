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

test("Interactive form controls expose an accessible name", () => {
  const controls = [...html.matchAll(/<(input|select|textarea)\\b([^>]*)>/gi)];
  assert.ok(controls.length >= 15, "expected the core calculator, search and portfolio controls");
  for (const match of controls) {
    const attrs = match[2];
    const id = attrs.match(/\\bid="([^"]+)"/)?.[1];
    const hasAriaName = /\\baria-label="[^"]+"/.test(attrs);
    const hasExplicitLabel = id && html.includes('for="' + id + '"');
    const before = html.slice(0, match.index);
    const openLabel = before.lastIndexOf("<label");
    const closeLabel = before.lastIndexOf("</label>");
    const hasWrappingLabel = openLabel > closeLabel;
    assert.ok(hasAriaName || hasExplicitLabel || hasWrappingLabel,
      "missing accessible name for " + (id || match[1]));
  }

  const buttons = [...html.matchAll(/<button\\b([^>]*)>([\\s\\S]*?)<\\/button>/gi)];
  for (const button of buttons) {
    const text = button[2].replace(/<[^>]+>/g, " ").trim();
    assert.ok(text || /\\baria-label=|\\btitle=/.test(button[1]),
      "button has no accessible name: " + button[1]);
  }
});
