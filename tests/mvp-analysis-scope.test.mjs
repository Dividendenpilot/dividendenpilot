import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const edge = fs.readFileSync(path.join(root, "supabase/functions/get-company-analysis/index.ts"), "utf8");

test("Public company analysis is always restricted to verified MVP listings", () => {
  // The publishable API key and request body are public; callers must not be
  // able to turn off the MVP scope by omitting or falsifying a client flag.
  assert.match(edge, /const mvpOnly = true;/);
  assert.doesNotMatch(edge, /mvp_only/);
  assert.match(edge, /\.eq\("provider", "sparcero_iex"\)/);
  assert.match(edge, /\.eq\("active", true\)/);
  assert.match(edge, /\.eq\("mapping_status", "verified"\)/);
  assert.match(edge, /if \(mvpOnly\)/);
});

test("Frontend analysis and comparison requests explicitly use the MVP scope", () => {
  assert.match(html, /mvp_only: true/);
});
