import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importer = fs.readFileSync(
  path.join(root, "supabase/functions/import-sec-facts/index.ts"),
  "utf8"
);

const whitelistMatch = importer.match(
  /const allowedTaxonomyTags: Record<string, string\[]> = \{([\s\S]*?)\n\};/
);
assert.ok(whitelistMatch, "SEC-Taxonomie-Whitelist muss vorhanden sein.");
const whitelist = whitelistMatch[1];

test("DEI- und US-GAAP-Taxonomien enthalten die offiziellen Share-Count-Tags", () => {
  assert.match(whitelist, /"dei":\s*\[[\s\S]*?"EntityCommonStockSharesOutstanding"/);
  assert.match(whitelist, /"WeightedAverageNumberOfSharesOutstandingBasic"/);
  assert.match(whitelist, /"WeightedAverageNumberOfDilutedSharesOutstanding"/);
  assert.match(whitelist, /"CommonStockSharesOutstanding"/);
  assert.match(whitelist, /"SharesOutstanding"/);
  assert.match(whitelist, /"ShortTermBorrowings"/);
  assert.match(whitelist, /"BorrowingsCurrent"/);
  assert.match(whitelist, /"BorrowingsNoncurrent"/);
});

test("Share-Count-Fakten laufen durch denselben generischen SEC-Importpfad", () => {
  assert.match(importer, /for \(const \[taxonomy, tagNames\] of Object\.entries\(allowedTaxonomyTags\)\)/);
  assert.match(importer, /for \(const \[unit, observations\] of Object\.entries\(/);
  assert.match(importer, /fact_tag:\s*tagName/);
  assert.match(importer, /unit,/);
  assert.match(importer, /period_start:\s*start/);
  assert.match(importer, /period_end:\s*observation\.end/);
  assert.match(importer, /\.from\("company_facts"\)[\s\S]*?\.upsert\(batch/);
});

test("Instant- und Duration-Fakten bleiben unterscheidbar", () => {
  assert.match(importer, /const start = typeof observation\.start === "string"\s*\? observation\.start\s*:\s*null/);
  assert.match(importer, /period_start: start/);
  assert.match(importer, /period_end: observation\.end/);
});

test("SEC-Importer bleibt auf die unterstützten Einreichungsformen begrenzt", () => {
  assert.match(importer, /"10-K", "10-Q", "8-K"/);
  assert.match(importer, /"20-F", "40-F", "6-K", "6-K\/A"/);
  assert.match(importer, /const MAX_BATCH_SIZE = 3/);
});
