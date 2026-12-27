import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227230000_add_confirmed_february_2027_american_tower_dividend.sql"),
  "utf8"
);

test("American Tower's February 2027 payment amount and dates match the SEC declaration", () => {
  assert.ok(migration.includes("'AMT', DATE '2026-12-03', NULL::date, DATE '2026-12-29', DATE '2027-02-01'"));
  assert.ok(migration.includes("1.79::numeric, 'USD', 'quarterly'"));
});

test("American Tower ex-date remains unknown rather than inferred from the record date", () => {
  assert.match(migration, /SEC filing does not state an ex-date, so keep it NULL/i);
  assert.equal((migration.match(/NULL::date/g) || []).length, 1);
});

test("SEC primary filing and issuer press-release index are retained", () => {
  for (const source of [
    "https://www.sec.gov/Archives/edgar/data/1053507/000105350726000175/amt-20261203.htm",
    "https://www.sec.gov/Archives/edgar/data/1053507/000105350726000175/exhibit9912026q4dividend.htm",
    "https://americantower.gcs-web.com/press-releases"
  ]) {
    assert.ok(migration.includes(source), "Missing American Tower source: " + source);
  }
});

test("American Tower seed requires one active verified NYSE common-stock mapping and is idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active IS TRUE",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NYSE'",
    "ps.provider = 'sparcero_iex'",
    "ps.active IS TRUE",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(migration.includes(requiredSql), "Missing AMT seed guard: " + requiredSql);
  }
});
