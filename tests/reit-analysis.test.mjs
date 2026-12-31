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

const renderedElements = [];
const sandbox = {
  addTextElement(_parent, tag, className, value) { renderedElements.push({ tag, className, value: String(value) }); },
  isReitCompany(company) {
    const industryText = [company?.industry, company?.industry_de].filter(Boolean).join(' ');
    return /\\breits?\\b|real estate investment trusts?/i.test(industryText);
  }
};
vm.createContext(sandbox);
vm.runInContext(
  html.slice(start, end) +
    "\nglobalThis.reitTestApi = { getReitRowCurrency, getUniqueReitMetricForPeriod, getLatestUniqueReitMetric, calculateReitMetricGrowth, calculateReitShareCountDifference, formatReitMetricValue, matchReitDividendForAffo, calculateReitDividendGrowthForPeriod, calculateReitTtmAffoPerShare, getAnalysisDividendRows, getReitAffoDataFreshness };",
  sandbox,
  { filename: "index.html:reit-analysis-helpers" }
);
const api = sandbox.reitTestApi;


test("REIT-AFFO-Frische unterscheidet fehlende, aktuelle, veraltete und ungültige Daten", () => {
  const nowMs = Date.UTC(2026, 11, 31);
  const missing = api.getReitAffoDataFreshness(null, nowMs);
  assert.equal(missing.status, "missing");
  assert.equal(missing.daysSinceReport, null);

  const current = api.getReitAffoDataFreshness({ period_end: "2026-09-30" }, nowMs);
  assert.equal(current.status, "current");
  assert.equal(current.daysSinceReport, 92);

  const stale = api.getReitAffoDataFreshness({ period_end: "2026-06-30" }, nowMs);
  assert.equal(stale.status, "stale");
  assert.ok(stale.daysSinceReport > 180);

  for (const period_end of ["not-a-date", "2026-02-31", "2027-01-01", ""]) {
    const unknown = api.getReitAffoDataFreshness({ period_end }, nowMs);
    assert.equal(unknown.status, "unknown", "Invalid or future period must not be classified as current: " + period_end);
  }
  assert.equal(api.getReitAffoDataFreshness({ period_end: "2026-09-30" }, NaN).status, "unknown");
});

test("REIT-Ampel kennzeichnet fehlende AFFO-Basis getrennt von veralteten AFFO-Daten", () => {
  const rendererStart = html.indexOf("function renderReitAnalysis(");
  const rendererEnd = html.indexOf("\nfunction ", rendererStart + 10);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = html.slice(rendererStart, rendererEnd);
  assert.match(renderer, /const affoFreshness = getReitAffoDataFreshness\(latestAffoPerShare\)/);
  assert.match(renderer, /affoFreshness\.status !== "missing"/);
  assert.match(renderer, /REIT-Ampel: Keine AFFO-Basis hinterlegt/);
  assert.match(renderer, /REIT-Ampel: Datenbestand veraltet/);
  assert.match(renderer, /REIT-Ampel: AFFO-Berichtsdatum nicht prüfbar/);
  assert.match(renderer, /Für dieses Unternehmen ist keine AFFO-je-Aktie-Kennzahl hinterlegt/);
  assert.match(renderer, /FFO, Core FFO, Real Estate FFO und FFO as adjusted werden nicht ersatzweise als AFFO interpretiert/);
  assert.match(renderer, /AFFO je Aktie \/ AFFO-Ausschüttungsquote: keine Daten/);
  assert.doesNotMatch(renderer, /dataIsStale = daysSinceReport === null/);
});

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


test("REIT-Kennzahlen zeigen bei fehlender Währung keinen USD-Fallback", () => {
  const unknownTotal = api.formatReitMetricValue({
    metric_type: "AFFO",
    metric_value: 1000000,
    currency: "",
    unit: ""
  });
  const unknownPerShare = api.formatReitMetricValue({
    metric_type: "AFFO_PER_SHARE",
    metric_value: 0.62,
    currency: null,
    unit: ""
  });
  assert.match(unknownTotal, /Währung unbekannt/);
  assert.match(unknownPerShare, /Währung unbekannt/);
  assert.doesNotMatch(unknownTotal, /USD/);
  assert.doesNotMatch(unknownPerShare, /USD/);
});

test("REIT-Wachstum wird nur bei eindeutigen Vorjahreswerten derselben Währung berechnet", () => {
  const rows = [
    { metric_type: "AFFO", period_end: "2026-09-30", metric_value: 100, currency: "USD" },
    { metric_type: "AFFO", period_end: "2025-09-30", metric_value: 90, currency: "USD" }
  ];
  assert.ok(Math.abs(api.calculateReitMetricGrowth(rows, "AFFO", rows[0]) - (100 / 90 - 1) * 100) < 1e-10);

  const mixed = rows.map((row, index) => index === 1 ? { ...row, currency: "EUR" } : row);
  assert.equal(api.calculateReitMetricGrowth(mixed, "AFFO", mixed[0]), null);

  const duplicate = [...rows, { ...rows[1], metric_value: 95 }];
  assert.equal(api.calculateReitMetricGrowth(duplicate, "AFFO", duplicate[0]), null);
});

test("REIT-Aktienzahl-Quervergleich setzt eine einheitliche Währung und eindeutige Paare voraus", () => {
  const rows = [
    { metric_type: "FFO", metric_value: 100000000, currency: "USD" },
    { metric_type: "FFO_PER_SHARE", metric_value: 1.0, currency: "USD" },
    { metric_type: "AFFO", metric_value: 120000000, currency: "USD" },
    { metric_type: "AFFO_PER_SHARE", metric_value: 1.2, currency: "USD" }
  ];
  assert.equal(api.calculateReitShareCountDifference(rows), 0);

  const mixed = rows.map((row, index) => index === 3 ? { ...row, currency: "EUR" } : row);
  assert.equal(api.calculateReitShareCountDifference(mixed), null);

  const missing = rows.map((row, index) => index === 0 ? { ...row, currency: "" } : row);
  assert.equal(api.calculateReitShareCountDifference(missing), null);

  assert.equal(api.calculateReitShareCountDifference([...rows, { ...rows[0] }]), null);
});

test("REIT-Anzeige wählt keine mehrdeutige neueste Kennzahl willkürlich aus", () => {
  const rows = [
    { metric_type: "AFFO", period_end: "2026-09-30", metric_value: 100, currency: "USD" },
    { metric_type: "AFFO", period_end: "2026-09-30", metric_value: 101, currency: "USD" },
    { metric_type: "AFFO", period_end: "2026-06-30", metric_value: 95, currency: "USD" }
  ];
  assert.equal(api.getLatestUniqueReitMetric(rows, "AFFO"), null);
  assert.equal(api.getUniqueReitMetricForPeriod(rows, "AFFO", "2026-09-30"), null);
  assert.equal(api.getUniqueReitMetricForPeriod(rows, "AFFO", "2026-06-30").metric_value, 95);
});

test("REITs ohne hinterlegte FFO/AFFO-Daten erhalten einen klaren Hinweis statt eines leeren Bereichs", () => {
  const renderedElements = [];
  const context = {
    addTextElement(_parent, tag, className, value) {
      renderedElements.push({ tag, className, value: String(value) });
    }
  };
  vm.createContext(context);
  const classifierStart = html.indexOf("function isReitCompany(");
  const classifierEnd = html.indexOf(String.fromCharCode(10) + "}", classifierStart) + 2;
  const rendererStart = html.indexOf("function renderReitAnalysis(");
  const rendererEnd = html.indexOf(String.fromCharCode(10) + "function ", rendererStart + 10);
  assert.ok(classifierStart >= 0 && classifierEnd > classifierStart);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  vm.runInContext(
    html.slice(classifierStart, classifierEnd) +
      String.fromCharCode(10) +
      html.slice(rendererStart, rendererEnd) +
      String.fromCharCode(10) +
      "globalThis.renderReitAnalysis = renderReitAnalysis;",
    context
  );

  context.renderReitAnalysis({}, [], [], [], [], { industry: "Real Estate Investment Trusts" });
  const englishMessage = renderedElements.map(item => item.value).join(" ");
  assert.ok(englishMessage.includes("REIT-Kennzahlen – FFO / AFFO"));
  assert.match(englishMessage, /EPS-basierte KGV ist für REITs nicht anwendbar/);
  assert.match(englishMessage, /in Dividendenpilot derzeit jedoch noch nicht hinterlegt/);
  assert.match(englishMessage, /keine Kennzahlen geschätzt/);

  renderedElements.length = 0;
  context.renderReitAnalysis({}, [], [], [], [], { industry_de: "Immobiliengesellschaften (REITs)" });
  assert.ok(renderedElements.map(item => item.value).join(" ").includes("FFO / AFFO"));

  renderedElements.length = 0;
  context.renderReitAnalysis({}, [], [], [], [], { industry: "Utilities" });
  assert.deepEqual(renderedElements, []);
});

test("REIT-Einträge ohne validierbaren FFO/AFFO-Wert werden nicht stillschweigend ausgeblendet", () => {
  const renderedElements = [];
  const context = {
    addTextElement(_parent, tag, className, value) { renderedElements.push(String(value)); }
  };
  vm.createContext(context);
  const classifierStart = html.indexOf("function isReitCompany(");
  const classifierEnd = html.indexOf(String.fromCharCode(10) + "}", classifierStart) + 2;
  const rendererStart = html.indexOf("function renderReitAnalysis(");
  const rendererEnd = html.indexOf(String.fromCharCode(10) + "function ", rendererStart + 10);
  vm.runInContext(
    html.slice(classifierStart, classifierEnd) +
      String.fromCharCode(10) +
      html.slice(rendererStart, rendererEnd) +
      String.fromCharCode(10) +
      "globalThis.renderReitAnalysis = renderReitAnalysis;",
    context
  );
  context.renderReitAnalysis({}, [{ metric_type: "AFFO", period_end: null, metric_value: null }], [], [], [], { industry_de: "Immobiliengesellschaften (REITs)" });
  assert.match(renderedElements.join(" "), /keinen vollständig validierbaren Zeitraum und Zahlenwert/);
});

test("REIT-Renderer nutzt keine pauschalen USD-Defaults mehr für gespeicherte Kennzahlen", () => {
  const start = html.indexOf("function renderReitAnalysis(");
  const end = html.indexOf("\nfunction ", start + 10);
  assert.ok(start >= 0 && end > start);
  const renderer = html.slice(start, end);
  assert.match(renderer, /getLatestUniqueReitMetric\(validMetrics, "AFFO"\)/);
  assert.match(renderer, /formatReitMetricValue\(latestAffo\)/);
  assert.match(renderer, /calculateReitMetricGrowth\(validMetrics/);
  assert.match(renderer, /calculateReitShareCountDifference\(rows\)/);
  assert.doesNotMatch(renderer, /row\.currency\s*\|\|\s*"USD"/);
  assert.doesNotMatch(renderer, /latestAffo\.currency\s*\|\|\s*"USD"/);
});


test("Monatlicher REIT-Zahler Realty Income hält Quartalssummen und Monatswachstum getrennt", () => {
  const quarterlyReports = [
    { period_start: "2026-07-01", period_end: "2026-09-30", dividend_per_share: 0.813, currency: "USD", payment_frequency: "monthly" },
    { period_start: "2026-04-01", period_end: "2026-06-30", dividend_per_share: 0.8115, currency: "USD", payment_frequency: "monthly" },
    { period_start: "2026-01-01", period_end: "2026-03-31", dividend_per_share: 0.81, currency: "USD", payment_frequency: "monthly" },
    { period_start: "2025-10-01", period_end: "2025-12-31", dividend_per_share: 0.8085, currency: "USD", payment_frequency: "monthly" }
  ];
  const quarterlyRows = api.getAnalysisDividendRows([], quarterlyReports);
  assert.ok(Math.abs(quarterlyRows[0].dividend_ttm - 3.243) < 1e-10);
  assert.equal(quarterlyRows[0].declared_dividend_per_share, 0.813);
  assert.equal(quarterlyRows[0].unit, "USD/share");

  const monthlyPayments = [
    { payment_month: "2026-12-01", dividend_per_share: 0.274, currency: "USD" },
    { payment_month: "2025-12-01", dividend_per_share: 0.2695, currency: "USD" }
  ];
  const monthlyGrowth = api.calculateReitDividendGrowthForPeriod(
    monthlyPayments, "payment_month", "2026-12", "2025-12", "dividend_per_share"
  );
  assert.ok(Math.abs(monthlyGrowth - (0.274 / 0.2695 - 1) * 100) < 1e-10);
  assert.ok(Math.abs(quarterlyRows[0].dividend_ttm - (quarterlyReports.reduce((sum, row) => sum + row.dividend_per_share, 0))) < 1e-10);
});


test("REIT-Renderer unterstützt veröffentlichte FFO-Varianten ohne sie als AFFO umzudeuten", () => {
  const rendererStart = html.indexOf("function renderReitAnalysis(");
  const rendererEnd = html.indexOf("\nfunction ", rendererStart + 10);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = html.slice(rendererStart, rendererEnd);

  for (const type of [
    "CORE_FFO_PER_SHARE",
    "REAL_ESTATE_FFO_PER_SHARE",
    "FFOA_PER_SHARE",
    "NORMALIZED_FFO_PER_SHARE"
  ]) {
    assert.ok(renderer.includes(type), "Fehlende Unterstützung für " + type);
  }
  for (const label of [
    "Core FFO je Aktie",
    "Real Estate FFO je Aktie",
    "FFO (bereinigt) je Aktie",
    "Normalisiertes FFO je Aktie"
  ]) {
    assert.ok(renderer.includes(label), "Fehlende deutsche Kennzahlenbezeichnung " + label);
  }
  assert.match(renderer, /Keine AFFO-basierte Ausschüttungsquote berechenbar/);
  assert.doesNotMatch(renderer, /Für das jüngste Quartal fehlen AFFO oder AFFO je Aktie/);
});

test("Vornado-Originalberichtprofil sichert fünf Quartale mit FFO, FFO je Aktie und bereinigtem FFO je Aktie", () => {
  const rendererStart = html.indexOf("function renderReitAnalysis(");
  const rendererEnd = html.indexOf("\nfunction ", rendererStart + 10);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = html.slice(rendererStart, rendererEnd);

  assert.ok(renderer.includes("Vornado Realty Trust – Q3 2026 bis Q3 2025"));
  assert.ok(renderer.includes('sourceUrlPart: "investors.vno.com"'));
  for (const expected of [
    '"2026-09-30": { FFO: 122646000, FFO_PER_SHARE: 0.62, FFOA_PER_SHARE: 0.65 }',
    '"2026-06-30": { FFO: 144078000, FFO_PER_SHARE: 0.74, FFOA_PER_SHARE: 0.67 }',
    '"2026-03-31": { FFO: 96263000, FFO_PER_SHARE: 0.49, FFOA_PER_SHARE: 0.52 }',
    '"2025-12-31": { FFO: 112927000, FFO_PER_SHARE: 0.56, FFOA_PER_SHARE: 0.55 }',
    '"2025-09-30": { FFO: 117372000, FFO_PER_SHARE: 0.58, FFOA_PER_SHARE: 0.57 }'
  ]) {
    assert.ok(renderer.includes(expected), "Vornado-Referenzwert fehlt: " + expected);
  }
});


test("FFOA, Core FFO and Real Estate FFO are never fallback values for AFFO payout calculations", () => {
  const rendererStart = html.indexOf("function renderReitAnalysis(");
  const rendererEnd = html.indexOf("\nfunction ", rendererStart + 10);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart);
  const renderer = html.slice(rendererStart, rendererEnd);

  const nonAffoMetrics = [
    { metric_type: "FFOA_PER_SHARE", period_end: "2026-09-30", metric_value: 0.65, currency: "USD" },
    { metric_type: "CORE_FFO_PER_SHARE", period_end: "2026-09-30", metric_value: 4.00, currency: "USD" },
    { metric_type: "REAL_ESTATE_FFO_PER_SHARE", period_end: "2026-09-30", metric_value: 3.37, currency: "USD" },
    { metric_type: "FFO_PER_SHARE", period_end: "2026-09-30", metric_value: 0.62, currency: "USD" }
  ];

  const absentAffo = api.getLatestUniqueReitMetric(nonAffoMetrics, "AFFO_PER_SHARE");
  assert.equal(absentAffo, null);
  assert.equal(api.calculateReitTtmAffoPerShare(nonAffoMetrics, absentAffo), null);

  const validAffo = {
    metric_type: "AFFO_PER_SHARE",
    period_end: "2026-09-30",
    metric_value: 1.12,
    currency: "USD"
  };
  const metricsWithAffo = [...nonAffoMetrics, validAffo];
  assert.equal(api.getLatestUniqueReitMetric(metricsWithAffo, "AFFO_PER_SHARE"), validAffo);

  assert.match(renderer, /getLatestUniqueReitMetric\(validMetrics, "AFFO_PER_SHARE"\)/);
  assert.match(renderer, /if \(latestAffoPerShare && Array\.isArray\(dividends\)\)/);
  assert.match(renderer, /calculateReitTtmAffoPerShare\(validMetrics, latestAffoPerShare\)/);
});
