import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("Every static HTML id is unique", () => {
  const ids = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  assert.deepEqual(duplicates, []);
});

test("Every static internal anchor points to an existing HTML id", () => {
  const ids = new Set([...html.matchAll(/\\bid=["']([^"']+)["']/g)].map((match) => match[1]));
  const targets = [...html.matchAll(/\\bhref=["']#([^"'?]+)["']/g)].map((match) => match[1]);
  const missing = [...new Set(targets.filter((target) => !ids.has(target)))];
  assert.deepEqual(missing, []);
});
