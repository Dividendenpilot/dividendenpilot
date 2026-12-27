import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const methodology = fs.readFileSync(path.join(root, "docs/fair-value-methodology.md"), "utf8");

const start = html.indexOf("function getMatchedAnnualEpsFact(");
const end = html.indexOf("function renderFairValueModule(", start);
assert.ok(start >= 0 && end > start, "Das reine EPS-Fair-Value-Modell muss vor dem Renderer definiert sein.");

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  html.slice(start, end) + "\nglobalThis.fairValueTestApi = { getMatchedAnnualEpsFact, calculateEpsFairValue, getFairValueBasisNote, getFairValueCurrency, isReitCompany };",
  sandbox,
  { filename: "index.html:fair-value-model" }
);
const calculate = sandbox.fairValueTestApi.calculateEpsFairValue;
const getMatchedAnnualEpsFact = sandbox.fairValueTestApi.getMatchedAnnualEpsFact;

test("Exaktes Jahres-EPS wird nur bei passendem Tag, Zeitraum und derselben Währung genutzt", () => {
  const valuation = {
    pe_eps_fact_tag: "EarningsPerShareDiluted",
    pe_eps_period_end: "2024-12-31",
    pe_eps_filed: "2025-11-15"
  };
  const facts = [
    { fact_tag: "EarningsPerShareDiluted", unit: "USD/shares", period_start: "2024-01-01", period_end: "2024-12-31", fact_value: 6.12, filed: "2025-11-01" },
    { fact_tag: "EarningsPerShareDiluted", unit: "USD/shares", period_start: "2024-01-01", period_end: "2024-12-31", fact_value: 6.15, filed: "2025-11-15" },
    { fact_tag: "EarningsPerShareDiluted", unit: "USD/shares", period_start: "2024-01-01", period_end: "2024-12-31", fact_value: 6.22, filed: "2025-11-22" },
    { fact_tag: "EarningsPerShareBasic", unit: "USD/shares", period_start: "2024-01-01", period_end: "2024-12-31", fact_value: 6.30, filed: "2025-11-20" },
    { fact_tag: "EarningsPerShareDiluted", unit: "EUR/shares", period_start: "2024-01-01", period_end: "2024-12-31", fact_value: 6.50, filed: "2025-11-21" },
    { fact_tag: "EarningsPerShareDiluted", unit: "USD/shares", period_start: "2025-06-29", period_end: "2024-12-31", fact_value: 1.65, filed: "2025-11-22" }
  ];
  const annualDays = Math.round(
    (Date.parse("2024-12-31T00:00:00Z") - Date.parse("2024-01-01T00:00:00Z")) / 86400000
  ) + 1;
  assert.equal(annualDays, 366);
  assert.equal(String(facts[0].unit).toUpperCase(), "USD/SHARES");
  const matched = getMatchedAnnualEpsFact(valuation, facts, "USD");
  assert.ok(matched, "Kein Match: " + JSON.stringify({
    tag: valuation.pe_eps_fact_tag,
    periodEnd: valuation.pe_eps_period_end,
    currency: "USD",
    firstFact: facts[0]
  }));
  assert.equal(matched.fact_value, 6.15);
  const euroMatched = getMatchedAnnualEpsFact({ ...valuation, pe_eps_filed: "2025-11-21" }, facts, "EUR");
  assert.ok(euroMatched);
  assert.equal(euroMatched.fact_value, 6.50);
  assert.equal(getMatchedAnnualEpsFact({ ...valuation, pe_eps_period_end: "2025-09-28" }, facts, "USD"), null);
});

test("Fair Value diskontiert den EPS-Projektionswert mit dem Ziel-KGV", () => {
  const result = calculate({
    eps: 5,
    currentPrice: 100,
    growthPct: 5,
    targetPe: 15,
    discountRatePct: 10,
    marginOfSafetyPct: 20,
    years: 5
  });
  const expectedProjectedEps = 5 * Math.pow(1.05, 5);
  const expectedTerminalValue = expectedProjectedEps * 15;
  const expectedFairValue = expectedTerminalValue / Math.pow(1.10, 5);

  assert.ok(result);
  assert.ok(Math.abs(result.projectedEps - expectedProjectedEps) < 1e-10);
  assert.ok(Math.abs(result.terminalValue - expectedTerminalValue) < 1e-10);
  assert.ok(Math.abs(result.fairValue - expectedFairValue) < 1e-10);
  assert.ok(Math.abs(result.buyZone - expectedFairValue * 0.8) < 1e-10);
  assert.ok(Math.abs(result.upsidePct - (expectedFairValue / 100 - 1) * 100) < 1e-10);
});

test("Sicherheitsmarge verändert nur die Kaufzone, nicht den Fair Value", () => {
  const base = {
    eps: 3.2,
    currentPrice: 70,
    growthPct: 4,
    targetPe: 14,
    discountRatePct: 9,
    years: 5
  };
  const withoutMargin = calculate({ ...base, marginOfSafetyPct: 0 });
  const withMargin = calculate({ ...base, marginOfSafetyPct: 25 });

  assert.ok(withoutMargin && withMargin);
  assert.equal(withoutMargin.fairValue, withMargin.fairValue);
  assert.ok(Math.abs(withMargin.buyZone - withMargin.fairValue * 0.75) < 1e-10);
});

test("Ungültige, nicht positive oder unrealistische Eingaben werden abgelehnt", () => {
  const valid = {
    eps: 4,
    currentPrice: 80,
    growthPct: 5,
    targetPe: 15,
    discountRatePct: 10,
    marginOfSafetyPct: 20,
    years: 5
  };
  assert.equal(calculate({ ...valid, eps: 0 }), null);
  assert.equal(calculate({ ...valid, currentPrice: -1 }), null);
  assert.equal(calculate({ ...valid, targetPe: 0 }), null);
  assert.equal(calculate({ ...valid, growthPct: 31 }), null);
  assert.equal(calculate({ ...valid, discountRatePct: 0 }), null);
  assert.equal(calculate({ ...valid, marginOfSafetyPct: 61 }), null);
  assert.equal(calculate({ ...valid, years: 5.5 }), null);
  assert.equal(calculate({ ...valid, eps: Number.NaN }), null);
  assert.equal(calculate(null), null);
});

test("Die Oberfläche zeigt Modellbasis, Datenstichtag und Grenzen transparent", () => {
  assert.match(html, /Fair Value – EPS-Bewertungsmodell/);
  assert.match(html, /SEC-EPS bis/);
  assert.match(html, /Datenbasis: Kurs/);
  assert.match(html, /EPS-Wachstum p\.a\./);
  assert.match(html, /Ziel-KGV nach 5 Jahren/);
  assert.match(html, /Renditeforderung p\.a\./);
  assert.match(html, /Sicherheitsmarge/);
  assert.match(html, /Orientierungszone mit Sicherheitsmarge/);
  assert.match(html, /valuation\.pe_eps_fact_tag/);
  assert.match(html, /KGV auf zwei Dezimalstellen gerundet/);
  assert.match(html, /addTextElement\(section, "p", "fair-value-note", getFairValueBasisNote\(matchedEpsFact\)\)/);
  assert.match(html, /epsBasisLabel/);
  assert.match(html, /SEC-Tag/);
  assert.match(html, /einfaches SEC-Jahres-EPS/);
  assert.match(html, /nicht automatisch gespeichert/);
});

test("REITs, SEC-Banken, separat analysierte Finanzunternehmen und negative EPS werden ausgeschlossen", () => {
  assert.match(html, /if \(isReit\)/);
  assert.ok(html.includes("function isReitCompany(company)"));
  assert.ok(html.includes("const isReit = (Array.isArray(reitMetrics) && reitMetrics.length > 0) || isReitCompany(company);"));
  assert.match(html, /const isBankingBusiness = \/bank\/i\.test\(industryText\)/);
  assert.match(html, /if \(hasBankMetrics \|\| isBankingBusiness\)/);
  assert.match(html, /keine pauschale EPS-Bewertung angezeigt/);
  assert.match(html, /pe_data_status === "non_positive_eps"/);
  assert.match(html, /kein Fair Value geschätzt/);
  assert.match(html, /renderFairValueModule\(panel, searchValuation, security, company, reitMetrics, bankMetrics, data\.valuation_facts\)/);
});

test("Bewertungspreis und KGV stammen aus demselben Suchdatensatz", () => {
  assert.match(html, /const searchValuation = data\.search_valuation \|\| \{\}/);
  assert.match(html, /const currentPrice = Number\(valuation\?\.market_price\)/);
  assert.match(html, /const peRatio = Number\(valuation\?\.pe_ratio\)/);
  assert.match(html, /const eps = matchedEpsFact \? Number\(matchedEpsFact\.fact_value\) : currentPrice \/ peRatio/);
});


test("REIT-Klassifikation erkennt englische und deutsche SEC-Branchenbezeichnungen", () => {
  const isReitCompany = sandbox.fairValueTestApi.isReitCompany;
  assert.equal(isReitCompany({ industry: "Real Estate Investment Trusts" }), true);
  assert.equal(isReitCompany({ industry_de: "Immobiliengesellschaften (REITs)" }), true);
  assert.equal(isReitCompany({ industry: "Utilities", industry_de: "Versorger" }), false);
});

test("Fair-Value-Erklärung unterscheidet den exakten SEC-EPS-Rohwert von der KGV-Näherung", () => {
  const exact = sandbox.fairValueTestApi.getFairValueBasisNote({
    fact_tag: "EarningsPerShareDiluted",
    fact_value: 8.98,
    period_end: "2026-09-26",
    filed: "2026-11-03"
  });
  assert.match(exact, /exakt passende SEC-Jahres-EPS-Rohwert verwendet/);
  assert.match(exact, /Aktualitäts- und Datenqualitätsfilter/);
  assert.doesNotMatch(exact, /zurückgerechnet und ist deshalb nur eine Näherung/);

  const fallback = sandbox.fairValueTestApi.getFairValueBasisNote(null);
  assert.match(fallback, /kein exakt passender SEC-Rohwert/);
  assert.match(fallback, /auf zwei Dezimalstellen gerundetem KGV zurückgerechnet/);
  assert.match(fallback, /ist deshalb nur eine Näherung/);
});


test("Fair Value verwendet nur eine eindeutig bekannte und übereinstimmende Kurswährung", () => {
  const resolveCurrency = sandbox.fairValueTestApi.getFairValueCurrency;
  assert.equal(resolveCurrency({ market_price_currency: "USD" }, { currency: "USD" }), "USD");
  assert.equal(resolveCurrency({ market_price_currency: "usd" }, { currency: "USD" }), "USD");
  assert.equal(resolveCurrency({ market_price_currency: "EUR" }, { currency: "EUR" }), "EUR");
  assert.equal(resolveCurrency({ market_price_currency: "USD" }, { currency: "EUR" }), "");
  assert.equal(resolveCurrency({ market_price_currency: "USD" }, { currency: "" }), "USD");
  assert.equal(resolveCurrency({ market_price_currency: "" }, { currency: "USD" }), "");
  assert.equal(resolveCurrency({}, { currency: "USD" }), "");
  assert.equal(resolveCurrency({ market_price_currency: "US" }, { currency: "US" }), "");
  assert.equal(resolveCurrency({ market_price_currency: "US1" }, { currency: "US1" }), "");
  assert.equal(resolveCurrency({ market_price_currency: "USD" }, { currency: "EURO" }), "");
});

test("Fair Value zeigt einen Währungsfehler statt eine fehlende Kurswährung als USD zu behandeln", () => {
  assert.match(html, /const currency = getFairValueCurrency\(valuation, security\)/);
  assert.match(html, /Berichtswährung des aktuellen Kurses fehlt oder stimmt nicht mit der Wertpapierwährung überein/);
  assert.doesNotMatch(html, /valuation\.market_price_currency \|\| security\?\.currency \|\| "USD"/);
});


test("Fair-Value-Methodik dokumentiert die Fail-Closed-Währungsregel ohne USD-Annahme", () => {
  assert.match(methodology, /Bewertungswährung stammt aus dem tatsächlich verwendeten Kursdatensatz/);
  assert.match(methodology, /Wenn sie fehlt oder von der hinterlegten Wertpapierwährung abweicht, wird kein Fair Value berechnet/);
  assert.match(methodology, /keine USD-Standardwährung unterstellt/);
});
