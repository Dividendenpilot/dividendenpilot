import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const start = html.indexOf("function getMatchedAnnualEpsFact(");
const end = html.indexOf("\nfunction calculateEpsFairValue(", start);
assert.ok(start >= 0 && end > start, "EPS fact matcher must exist before the valuation calculator.");
const matcherSource = html.slice(start, end);
const getMatchedAnnualEpsFact = vm.runInNewContext("(" + matcherSource + ")");

const valuation = {
  pe_eps_fact_tag: "EarningsPerShareDiluted",
  pe_eps_period_end: "2026-09-26",
  pe_eps_filed: "2026-11-03"
};

function validAnnualFact(overrides = {}) {
  return {
    fact_tag: "EarningsPerShareDiluted",
    unit: "USD/shares",
    period_start: "2025-09-28",
    period_end: "2026-09-26",
    fact_value: 8.98,
    filed: "2026-11-03",
    form: "10-K",
    ...overrides
  };
}

test("Fair Value uses the matching positive SEC annual diluted EPS fact", () => {
  const fact = validAnnualFact();
  const match = getMatchedAnnualEpsFact(valuation, [fact], "USD");
  assert.equal(match, fact);
});

test("Fair Value findet den Jahreswert auch dann, wenn jüngere Quartalsfakten zuerst im API-Array stehen", () => {
  const quarter = validAnnualFact({
    period_start: "2026-06-28",
    period_end: "2026-09-26",
    fact_value: 2.35,
    filed: "2026-10-28",
    form: "10-Q"
  });
  const annual = validAnnualFact();
  const priorYear = validAnnualFact({
    period_start: "2024-09-29",
    period_end: "2025-09-27",
    fact_value: 7.46,
    filed: "2026-11-03"
  });
  assert.equal(getMatchedAnnualEpsFact(valuation, [quarter, priorYear, annual], "USD"), annual);
});

test("Fair Value selects the newest filing for the same annual fact and period", () => {
  const older = validAnnualFact({ fact_value: 8.90, filed: "2026-10-30" });
  const newer = validAnnualFact({ fact_value: 8.98, filed: "2026-11-03" });
  assert.equal(getMatchedAnnualEpsFact(valuation, [older, newer], "USD"), newer);
});

test("Fair Value rejects quarterly, wrong-period, wrong-tag and wrong-currency facts", () => {
  const invalidFacts = [
    validAnnualFact({ period_start: "2026-06-28", fact_value: 1.75, filed: "2026-10-28", form: "10-Q" }),
    validAnnualFact({ period_end: "2026-09-27" }),
    validAnnualFact({ fact_tag: "EarningsPerShareBasic" }),
    validAnnualFact({ unit: "EUR/shares" }),
    validAnnualFact({ unit: "USD" })
  ];
  for (const fact of invalidFacts) {
    assert.equal(getMatchedAnnualEpsFact(valuation, [fact], "USD"), null);
  }
});

test("Fair Value rejects non-positive, non-numeric and implausible-duration EPS facts", () => {
  const invalidFacts = [
    validAnnualFact({ fact_value: 0 }),
    validAnnualFact({ fact_value: -1.25 }),
    validAnnualFact({ fact_value: "not-a-number" }),
    validAnnualFact({ period_start: "2026-01-01", period_end: "2026-09-26" }),
    validAnnualFact({ period_start: "2025-09-01", period_end: "2026-09-26" })
  ];
  for (const fact of invalidFacts) {
    assert.equal(getMatchedAnnualEpsFact(valuation, [fact], "USD"), null);
  }
});

test("Fair Value does not choose an SEC fact without a tag, matching period or currency", () => {
  assert.equal(getMatchedAnnualEpsFact({}, [validAnnualFact()], "USD"), null);
  assert.equal(getMatchedAnnualEpsFact({ ...valuation, pe_eps_fact_tag: "" }, [validAnnualFact()], "USD"), null);
  assert.equal(getMatchedAnnualEpsFact(valuation, [validAnnualFact()], "EUR"), null);
});

test("Fair Value labels a missing SEC raw fact as a rounded P/E approximation", () => {
  assert.match(html, /const eps = matchedEpsFact \? Number\(matchedEpsFact\.fact_value\) : currentPrice \/ peRatio/);
  assert.match(html, /Näherung aus Kurs\/KGV/);
  assert.match(html, /KGV auf zwei Dezimalstellen gerundet; EPS deshalb nur eine Näherung\./);
});


test("Fair Value matches the exact filing selected by the stock-finder KGV", () => {
  const olderFiled = validAnnualFact({ fact_value: 8.90, filed: "2026-10-30" });
  const selectedFiled = validAnnualFact({ fact_value: 8.98, filed: "2026-11-03" });
  const laterFiled = validAnnualFact({ fact_value: 9.40, filed: "2026-11-15" });

  assert.equal(
    getMatchedAnnualEpsFact(valuation, [olderFiled, laterFiled, selectedFiled], "USD"),
    selectedFiled
  );
  assert.equal(
    getMatchedAnnualEpsFact({ ...valuation, pe_eps_filed: "2026-11-20" }, [olderFiled, selectedFiled], "USD"),
    null
  );
});

test("Fair Value bleibt ohne Filing-Datum im Suchdatensatz rückwärtskompatibel", () => {
  const olderFiled = validAnnualFact({ fact_value: 8.90, filed: "2026-10-30" });
  const laterFiled = validAnnualFact({ fact_value: 9.40, filed: "2026-11-15" });
  const match = getMatchedAnnualEpsFact({ ...valuation, pe_eps_filed: undefined }, [olderFiled, laterFiled], "USD");
  assert.equal(match, laterFiled);
});


test("Readiness-Audit dokumentiert den vollständigen 200er-KGV-EPS-Abgleich", () => {
  const readiness = fs.readFileSync(
    path.join(root, "docs/project-readiness-audit.md"),
    "utf8"
  );
  const sectionStart = readiness.indexOf("## 32. Vollständiger Read-only-Abgleich der SEC-Jahres-EPS-Basis");
  assert.ok(sectionStart >= 0, "Der aktuelle Live-Abgleich muss im Audit dokumentiert sein.");
  const section = readiness.slice(sectionStart);
  assert.match(section, /\*\*200\/200\*\* aktive, verifizierte MVP-Wertpapiere/);
  assert.match(section, /\*\*183\/200\*\* besitzen ein positives/);
  assert.match(section, /\*\*allen 183\/183\*\* positiven KGV-Fällen existiert genau ein passender SEC-Rohfakt/);
  assert.match(section, /Fehlende passende Rohfakten: \*\*0\*\*/);
  assert.match(section, /Doppelte passende Rohfakten: \*\*0\*\*/);
  assert.match(section, /Kurs-\/Aktienwährungsabweichungen: \*\*0\*\*/);
  assert.match(section, /\*\*12\*\* liegt ein passender, aber nicht positiver Jahres-EPS-Rohwert/);
  assert.match(section, /\*\*5\*\* fehlt ein passender aktueller Jahres-EPS-Fakt/);
  assert.match(section, /EXC, FCX, HSY, REG, V/);
  assert.match(section, /ausschließlich lesend geprüft/);
});
