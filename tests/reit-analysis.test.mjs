import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const start = html.indexOf("function getReitRowCurrency(");
const end = html.indexOf("function selectTrendFundamentals(", start);
assert.ok(start >= 0 && end > start, "REIT-Währungs- und Dividendenabgleich muss vorhanden sein.");

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  html.slice(start, end) +
    "\nglobalThis.reitTestApi = { getReitRowCurrency, matchReitDividendForAffo, calculateReitDividendGrowthForPeriod, calculateReitTtmAffoPerShare, getAnalysisDividendRows };",
  sandbox,
  { filename: "index.html:reit-analysis-helpers" }
);
const api = sandbox.reitTestApi;

test("REIT-Kennzahlen erkennen Währungen aus currency oder unit, aber erfinden keine", () => {
  assert.equal(api.getReitRowCurrency({ currency: "usd" }), "USD");
  assert.equal(api.getReitRowCurrency({ unit: "EUR/share" }), "EUR");
  assert.equal(api.getReitRowCurrency({ currency: "", unit: "GBP/shares" }), "GBP");
  assert.equal(api.getReitRowCurrency({ currency: "unknown", unit: "USD/share" }), "");
  assert.equal(api.getReitRowCurrency({}), "");
});

test("Quartals-Ausschüttungsquote wird nur bei identischem Quartal und identischer Währung berechnet", () => {
  const affo = { period_end: "2026-09-30", currency: "USD", metric_value: 0.62 };
  const dividend = {
    quarter_end: "2026-09-30",
    declared_dividend_per_share: 0.46,
    unit: "USD/share"
  };
  const match = api.matchReitDividendForAffo([dividend], affo);
  assert.equal(match.row, dividend);
  assert.equal(match.warning, null);
});

test("REIT-Ausschüttungsquote wird bei Währungsabweichung ausgeblendet", () => {
  const result = api.matchReitDividendForAffo([
    { quarter_end: "2026-09-30", declared_dividend_per_share: 0.40, currency: "EUR" }
  ], { period_end: "2026-09-30", currency: "USD" });
  assert.equal(result.row, null);
  assert.match(result.warning, /keine übereinstimmende, eindeutig angegebene Währung/);
});

test("REIT-Ausschüttungsquote wird bei mehrfachen Dividendeneinträgen für dasselbe Quartal ausgeblendet", () => {
  const result = api.matchReitDividendForAffo([
    { quarter_end: "2026-09-30", declared_dividend_per_share: 0.46, currency: "USD" },
    { quarter_end: "2026-09-30", declared_dividend_per_share: 0.47, currency: "USD" }
  ], { period_end: "2026-09-30", currency: "USD" });
  assert.equal(result.row, null);
  assert.match(result.warning, /mehrere Dividendeneinträge/);
});

test("REIT-Ausschüttungsquote wird ohne eindeutige Währung nicht berechnet", () => {
  const result = api.matchReitDividendForAffo([
    { quarter_end: "2026-09-30", declared_dividend_per_share: 0.46, unit: "" }
  ], { period_end: "2026-09-30", currency: "USD" });
  assert.equal(result.row, null);
  assert.match(result.warning, /keine übereinstimmende, eindeutig angegebene Währung/);
});

test("REIT-TTM-Dividende summiert vier aufeinanderfolgende Quartale derselben Währung", () => {
  const rows = [
    { period_start: "2026-07-01", period_end: "2026-09-30", dividend_per_share: 0.46, currency: "USD" },
    { period_start: "2026-04-01", period_end: "2026-06-30", dividend_per_share: 0.46, currency: "USD" },
    { period_start: "2026-01-01", period_end: "2026-03-31", dividend_per_share: 0.46, currency: "USD" },
    { period_start: "2025-10-01", period_end: "2025-12-31", dividend_per_share: 0.46, currency: "USD" }
  ];
  const result = api.getAnalysisDividendRows([], rows);
  assert.equal(result[0].dividend_ttm, 1.84);
  assert.equal(result[0].unit, "USD/share");
});

test("REIT-TTM-Dividende wird bei Währungsmischung, fehlender Währung oder Quartalslücke nicht gebildet", () => {
  const base = [
    { period_start: "2026-07-01", period_end: "2026-09-30", dividend_per_share: 0.46, currency: "USD" },
    { period_start: "2026-04-01", period_end: "2026-06-30", dividend_per_share: 0.46, currency: "USD" },
    { period_start: "2026-01-01", period_end: "2026-03-31", dividend_per_share: 0.46, currency: "USD" },
    { period_start: "2025-10-01", period_end: "2025-12-31", dividend_per_share: 0.46, currency: "USD" }
  ];

  const mixed = base.map((row, index) => index === 2 ? { ...row, currency: "EUR" } : row);
  assert.equal(api.getAnalysisDividendRows([], mixed)[0].dividend_ttm, null);

  const missing = base.map((row, index) => index === 1 ? { ...row, currency: null } : row);
  const missingResult = api.getAnalysisDividendRows([], missing);
  assert.equal(missingResult[0].dividend_ttm, null);
  assert.equal(missingResult[0].unit, "USD/share");

  const missingLatestCurrency = base.map((row, index) => index === 0 ? { ...row, currency: null } : row);
  const missingLatestResult = api.getAnalysisDividendRows([], missingLatestCurrency);
  assert.equal(missingLatestResult[0].dividend_ttm, null);
  assert.equal(missingLatestResult[0].unit, "");

  const gap = base.map((row, index) => index === 1 ? { ...row, period_end: "2026-05-31" } : row);
  assert.equal(api.getAnalysisDividendRows([], gap)[0].dividend_ttm, null);
});


test("REIT-Dividendenwachstum vergleicht nur gleiche Währungen bei Monats- und Quartalszahlungen", () => {
  const monthly = [
    { payment_month: "2026-09-01", dividend_per_share: 0.28, currency: "USD" },
    { payment_month: "2025-09-01", dividend_per_share: 0.25, currency: "USD" },
    { payment_month: "2025-09-01", dividend_per_share: 0.26, currency: "EUR" }
  ];
  const monthlyGrowth = api.calculateReitDividendGrowthForPeriod(
    monthly, "payment_month", "2026-09", "2025-09", "dividend_per_share"
  );
  assert.ok(Math.abs(monthlyGrowth - 12) < 1e-10);

  const quarterly = [
    { quarter_end: "2026-09-30", declared_dividend_per_share: 0.46, unit: "USD/share" },
    { quarter_end: "2025-09-30", declared_dividend_per_share: 0.42, unit: "USD/share" },
    { quarter_end: "2025-09-30", declared_dividend_per_share: 0.40, unit: "EUR/share" }
  ];
  const quarterlyGrowth = api.calculateReitDividendGrowthForPeriod(
    quarterly, "quarter_end", "2026-09-30", "2025-09-30", "declared_dividend_per_share"
  );
  assert.ok(Math.abs(quarterlyGrowth - (0.46 / 0.42 - 1) * 100) < 1e-10);
});

test("REIT-Dividendenwachstum wird bei fehlender Währung oder mehrdeutigen Vergleichszeilen ausgelassen", () => {
  const missingCurrency = [
    { payment_month: "2026-09-01", dividend_per_share: 0.28, currency: "" },
    { payment_month: "2025-09-01", dividend_per_share: 0.25, currency: "USD" }
  ];
  assert.equal(api.calculateReitDividendGrowthForPeriod(
    missingCurrency, "payment_month", "2026-09", "2025-09", "dividend_per_share"
  ), null);

  const duplicatePrior = [
    { quarter_end: "2026-09-30", declared_dividend_per_share: 0.46, currency: "USD" },
    { quarter_end: "2025-09-30", declared_dividend_per_share: 0.42, currency: "USD" },
    { quarter_end: "2025-09-30", declared_dividend_per_share: 0.43, currency: "USD" }
  ];
  assert.equal(api.calculateReitDividendGrowthForPeriod(
    duplicatePrior, "quarter_end", "2026-09-30", "2025-09-30", "declared_dividend_per_share"
  ), null);
});


test("REIT-TTM-AFFO je Aktie summiert nur vier aufeinanderfolgende Quartale derselben Währung", () => {
  const metrics = [
    { metric_type: "AFFO_PER_SHARE", period_end: "2026-09-30", metric_value: 0.62, currency: "USD" },
    { metric_type: "AFFO_PER_SHARE", period_end: "2026-06-30", metric_value: 0.61, currency: "USD" },
    { metric_type: "AFFO_PER_SHARE", period_end: "2026-03-31", metric_value: 0.60, currency: "USD" },
    { metric_type: "AFFO_PER_SHARE", period_end: "2025-12-31", metric_value: 0.59, currency: "USD" }
  ];
  assert.ok(Math.abs(api.calculateReitTtmAffoPerShare(metrics, metrics[0]) - 2.42) < 1e-10);
});

test("REIT-TTM-AFFO je Aktie wird bei Währungsabweichung, fehlender Währung oder Quartalslücke nicht gebildet", () => {
  const base = [
    { metric_type: "AFFO_PER_SHARE", period_end: "2026-09-30", metric_value: 0.62, currency: "USD" },
    { metric_type: "AFFO_PER_SHARE", period_end: "2026-06-30", metric_value: 0.61, currency: "USD" },
    { metric_type: "AFFO_PER_SHARE", period_end: "2026-03-31", metric_value: 0.60, currency: "USD" },
    { metric_type: "AFFO_PER_SHARE", period_end: "2025-12-31", metric_value: 0.59, currency: "USD" }
  ];
  const mixed = base.map((row, index) => index === 2 ? { ...row, currency: "EUR" } : row);
  assert.equal(api.calculateReitTtmAffoPerShare(mixed, mixed[0]), null);

  const missing = base.map((row, index) => index === 1 ? { ...row, currency: "" } : row);
  assert.equal(api.calculateReitTtmAffoPerShare(missing, missing[0]), null);

  const gap = base.map((row, index) => index === 1 ? { ...row, period_end: "2026-05-31" } : row);
  assert.equal(api.calculateReitTtmAffoPerShare(gap, gap[0]), null);
});


test("REIT-Ausschüttungsquoten zeigen die tatsächlich abgeglichene Währung statt pauschal USD", () => {
  const rendererStart = html.indexOf("function renderReitAnalysis(");
  const rendererEnd = html.indexOf("\nfunction ", rendererStart + 10);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = html.slice(rendererStart, rendererEnd);
  assert.match(renderer, /const payoutCurrency = getReitRowCurrency\(matchingDividend\)/);
  assert.match(renderer, /const ttmPayoutCurrency = getReitRowCurrency\(matchingDividend\)/);
  assert.match(renderer, /formatNumber\(dividendValue, 4\) \+ " " \+ payoutCurrency/);
  assert.match(renderer, /formatNumber\(ttmDividend, 4\) \+ " " \+ ttmPayoutCurrency/);
  assert.doesNotMatch(renderer, /formatNumber\(dividendValue, 4\) \+ " USD Dividende/);
  assert.doesNotMatch(renderer, /formatNumber\(ttmDividend, 4\) \+ " USD Dividende/);
});
