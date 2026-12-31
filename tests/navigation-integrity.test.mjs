import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("Every static HTML id is unique", () => {
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  assert.deepEqual(duplicates, []);
});

test("Every static internal anchor points to an existing HTML id", () => {
  const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]));
  const targets = [...html.matchAll(/\bhref=["']#([^"'?]+)["']/g)].map((match) => match[1]);
  const missing = [...new Set(targets.filter((target) => !ids.has(target)))];
  assert.deepEqual(missing, []);
});


test("Every form control has an associated label or an accessible name", () => {
  const labeledIds = new Set();
  for (const label of html.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/g)) {
    const forId = label[1].match(/\bfor="([^"]+)"/)?.[1];
    if (forId) labeledIds.add(forId);
    const nestedId = label[2].match(/<(?:input|select|textarea)\b[^>]*\bid="([^"]+)"/)?.[1];
    if (nestedId) labeledIds.add(nestedId);
  }
  const controls = [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)];
  const unlabeled = controls.filter((match) => {
    const attrs = match[2];
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    const aria = attrs.match(/\baria-label="([^"]+)"/)?.[1];
    const title = attrs.match(/\btitle="([^"]+)"/)?.[1];
    return !(id && labeledIds.has(id)) && !aria && !title;
  }).map((match) => ({ tag: match[1], attrs: match[2] }));
  assert.deepEqual(unlabeled, []);
});

test("External links opened in a new tab use noopener protection", () => {
  const unsafe = [...html.matchAll(/<a\b([^>]*)target="_blank"([^>]*)>/g)]
    .filter((match) => !/\brel="[^"]*noopener/.test(match[1] + match[2]));
  assert.deepEqual(unsafe, []);
});

test("Static buttons declare their type to avoid accidental form submissions", () => {
  const missingType = [...html.matchAll(/<button\b([^>]*)>/g)]
    .filter((match) => !/\btype=/.test(match[1]));
  assert.deepEqual(missingType, []);
});


test("Every literal DOM selector targets an existing static HTML id", () => {
  const ids = new Set([...html.matchAll(/\\bid=["']([^"']+)["']/g)].map((match) => match[1]));
  const selectors = [...new Set(
    [...html.matchAll(/\\$\\(\\s*["']([^"']+)["']\\s*\\)/g)].map((match) => match[1])
  )];
  const missing = selectors.filter((selector) => !ids.has(selector));
  assert.deepEqual(missing, []);
});
