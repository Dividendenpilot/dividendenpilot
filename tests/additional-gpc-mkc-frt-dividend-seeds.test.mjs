import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227220000_add_confirmed_january_2027_gpc_mkc_frt_dividends.sql"),
  "utf8"
);

test("Genuine Parts' January payment, record date and declared amount are preserved", () => {
  assert.ok(migration.includes("'GPC', DATE '2026-11-09', NULL::date, DATE '2026-12-04', DATE '2027-01-05'"));
  assert.ok(migration.includes("1.0625::numeric, 'USD', 'quarterly'"));
});

test("McCormick's January payment, record date and declared amount are preserved", () => {
  assert.ok(migration.includes("'MKC', DATE '2026-11-17', NULL::date, DATE '2026-12-28', DATE '2027-01-11'"));
  assert.ok(migration.includes("0.51::numeric, 'USD', 'quarterly'"));
});

test("Federal Realty's January payment includes the explicitly published ex-date", () => {
  assert.ok(migration.includes("'FRT', DATE '2026-10-30', DATE '2027-01-04', DATE '2027-01-04', DATE '2027-01-15'"));
  assert.ok(migration.includes("1.16::numeric, 'USD', 'quarterly'"));
});

test("Official sources for all three issuers are retained", () => {
  for (const source of [
    "https://www.genpt.com/2026-11-09-Genuine-Parts-Company-Declares-Regular-Quarterly-Dividend",
    "https://www.genpt.com/dividends",
    "https://mccormickcorporation.gcs-web.com/node/34116",
    "https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter",
    "https://ir.federalrealty.com/dividend-information"
  ]) {
    assert.ok(migration.includes(source), "Missing issuer source: " + source);
  }
});

test("Only GPC and MKC ex-dates are left NULL; Federal Realty remains explicitly dated", () => {
  assert.match(migration, /reviewed issuer sources do not publish ex-dates for GPC and MKC/);
  assert.ok(migration.includes("'GPC', DATE '2026-11-09', NULL::date,"));
  assert.ok(migration.includes("'MKC', DATE '2026-11-17', NULL::date,"));
  assert.ok(migration.includes("'FRT', DATE '2026-10-30', DATE '2027-01-04',"));
  assert.equal((migration.match(/NULL::date/g) || []).length, 2);
});

test("All three seeds require active verified NYSE common-stock mappings and are idempotent", () => {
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
    assert.ok(migration.includes(requiredSql), "Missing GPC/MKC/FRT seed guard: " + requiredSql);
  }
});
