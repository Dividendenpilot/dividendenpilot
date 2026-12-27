import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227140000_prefer_official_dividend_announcements_and_quarantine_sec_outliers.sql"),
  "utf8"
);

const quarterView = migration.split("CREATE OR REPLACE VIEW public.company_dividend_quarters")[1]
  .split("CREATE OR REPLACE VIEW public.company_dividend_declarations")[0];
const declarationView = migration.split("CREATE OR REPLACE VIEW public.company_dividend_declarations")[1]
  .split("CREATE OR REPLACE VIEW public.company_dividend_current_rates")[0];
const currentRateView = migration.split("CREATE OR REPLACE VIEW public.company_dividend_current_rates")[1]
  .split("CREATE OR REPLACE FUNCTION public.search_mvp_securities_with_valuation_filters_v4")[0];
const searchFunction = migration.split("CREATE OR REPLACE FUNCTION public.search_mvp_securities_with_valuation_filters_v4")[1]
  .split("-- Record the most recent company-confirmed regular dividend for Mosaic.")[0];
const mosaicSeed = migration.split("-- Record the most recent company-confirmed regular dividend for Mosaic.")[1];

test("SEC dividend quarter view quarantines implausible per-share values", () => {
  assert.match(quarterView, /cf\.fact_value > 0/);
  assert.match(quarterView, /cf\.fact_value <= 100/);
  assert.match(quarterView, /security_invoker = true/);
});

test("SEC dividend declaration view quarantines implausible per-share values", () => {
  assert.match(declarationView, /cf\.fact_value > 0/);
  assert.match(declarationView, /cf\.fact_value <= 100/);
  assert.match(declarationView, /security_invoker = true/);
});

test("Raw SEC company facts remain unchanged and auditable", () => {
  assert.doesNotMatch(migration, /UPDATE\s+public\.company_facts/i);
  assert.doesNotMatch(migration, /DELETE\s+FROM\s+public\.company_facts/i);
  assert.match(migration, /retained in company_facts for auditability/i);
});

test("Current dividend rates prefer a newer official recurring declaration over stale SEC facts", () => {
  assert.match(currentRateView, /public\.company_dividend_announcements/);
  assert.match(currentRateView, /public\.company_dividend_analysis/);
  assert.match(currentRateView, /WHEN 'monthly' THEN 12/);
  assert.match(currentRateView, /WHEN 'quarterly' THEN 4/);
  assert.match(currentRateView, /WHEN 'semiannual' THEN 2/);
  assert.match(currentRateView, /WHEN 'annual' THEN 1/);
  assert.match(currentRateView, /a\.announcement_date >= current_date - 550/);
  assert.match(currentRateView, /a\.data_date >= s\.data_date/);
  assert.match(currentRateView, /'current'/);
  assert.match(currentRateView, /'partial'/);
});

test("Public stock search reads the validated current-rate view and enforces its data status", () => {
  assert.match(searchFunction, /public\.company_dividend_current_rates/);
  assert.match(searchFunction, /dividend\.data_status = 'current'/);
  assert.match(searchFunction, /dividend\.filed >= current_date - 548/);
  assert.doesNotMatch(searchFunction, /FROM public\.company_dividend_analysis/);
});

test("Current-rate view is not exposed directly to anonymous or authenticated clients", () => {
  assert.match(migration, /REVOKE ALL ON public\.company_dividend_current_rates FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /GRANT SELECT ON public\.company_dividend_current_rates TO service_role/);
});

test("Mosaic's official $0.22 quarterly declaration and payment metadata are seeded", () => {
  assert.ok(mosaicSeed.includes("'MOS', DATE '2026-10-22', NULL::date, DATE '2026-12-04', DATE '2026-12-18'"));
  assert.ok(mosaicSeed.includes("0.22::numeric, 'USD', 'quarterly'"));
  assert.ok(mosaicSeed.includes("Mosaic Announces Quarterly Dividend of $0.22 Per Share"));
  assert.ok(mosaicSeed.includes("https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-9f05536a0/default.aspx"));
});

test("Mosaic seed requires a verified active NYSE mapping and is idempotent", () => {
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
    assert.ok(mosaicSeed.includes(requiredSql), "Missing Mosaic seed guard: " + requiredSql);
  }
  assert.ok(mosaicSeed.includes("NULL::date"));
});
