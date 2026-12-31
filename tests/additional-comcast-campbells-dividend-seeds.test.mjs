import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227210000_add_confirmed_january_february_2027_comcast_campbells_dividends.sql"),
  "utf8"
);

test("Comcast's declared dividend amount, record date and payment date are preserved", () => {
  assert.ok(migration.includes("'CMCSA', DATE '2026-10-22', NULL::date, DATE '2027-01-06', DATE '2027-01-27'"));
  assert.ok(migration.includes("0.33::numeric, 'USD', 'quarterly'"));
});

test("Campbell's declared dividend amount, record date and payment date are preserved", () => {
  assert.ok(migration.includes("'CPB', DATE '2026-11-17', NULL::date, DATE '2027-01-14', DATE '2027-02-08'"));
  assert.ok(migration.includes("0.25::numeric, 'USD', 'quarterly'"));
});

test("Comcast and Campbell's official issuer sources are retained", () => {
  assert.ok(migration.includes("https://cmcsa.gcs-web.com/news-releases/news-release-details/comcast-declares-quarterly-dividend-57"));
  assert.ok(migration.includes("https://www.cmcsa.com/stock-performance/dividends-and-stock-splits"));
  assert.ok(migration.includes("https://investor.thecampbellscompany.com/news-releases/news-release-details/campbells-company-declares-quarterly-dividend-5"));
});

test("Unpublished Comcast and Campbell's ex-dates remain NULL", () => {
  assert.match(migration, /Neither reviewed issuer source publishes an ex-date/);
  assert.match(migration, /'CMCSA', DATE '[^']+', NULL::date,/);
  assert.match(migration, /'CPB', DATE '[^']+', NULL::date,/);
});

test("Both seeds require active verified Nasdaq common-stock mappings and are idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active IS TRUE",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NASDAQ'",
    "ps.provider = 'sparcero_iex'",
    "ps.active IS TRUE",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(migration.includes(requiredSql), "Missing Comcast/Campbell's seed guard: " + requiredSql);
  }
  assert.equal((migration.match(/NULL::date/g) || []).length, 2);
});
