import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const api = fs.readFileSync(
  path.join(root, "supabase/functions/get-company-analysis/index.ts"),
  "utf8"
);

const start = api.indexOf("const valuationFactTags = [");
const end = api.indexOf("// Separate industry metrics for banks", start);
assert.ok(start >= 0 && end > start, "Rohdatenabfrage für Bewertungsfakten muss definiert sein.");
const queryBlock = api.slice(start, end);

test("Analyse-API fordert die relevanten SEC-FCF- und Aktienanzahl-Fakten an", () => {
  for (const tag of [
    "NetCashProvidedByUsedInOperatingActivities",
    "CashFlowsFromUsedInOperatingActivities",
    "PaymentsToAcquirePropertyPlantAndEquipment",
    "AdditionsOtherThanThroughBusinessCombinationsPropertyPlantAndEquipment",
    "EntityCommonStockSharesOutstanding",
    "CommonStockSharesOutstanding",
    "WeightedAverageNumberOfSharesOutstandingBasic",
    "WeightedAverageNumberOfDilutedSharesOutstanding"
  ]) {
    assert.ok(queryBlock.includes(tag), `Fehlender Fact-Tag: ${tag}`);
  }
});

test("Rohdatenabfrage ist auf das angeforderte Unternehmen und sinnvolle Einheiten begrenzt", () => {
  assert.match(queryBlock, /\.eq\("company_id", security\.company_id\)/);
  assert.match(queryBlock, /\.in\("fact_tag", valuationFactTags\)/);
  assert.match(queryBlock, /\.in\("unit", \["shares", "USD", "EUR", "GBP", "CAD", "CHF", "USD\/shares"/);
  assert.match(queryBlock, /\.limit\(200\)/);
  assert.match(queryBlock, /\.order\("period_end", \{ ascending: false \}\)/);
  assert.match(queryBlock, /\.limit\(200\)/);
});

test("Analyse-API reicht Rohfakten mit Herkunftshinweis durch, berechnet aber keinen DCF-Wert", () => {
  assert.match(api, /valuation_facts: combinedValuationFacts/);
  assert.match(api, /SEC CompanyFacts \(Rohfakten, noch keine DCF-Bewertung\)/);
  assert.match(api, /no DCF value is inferred/i);
  assert.doesNotMatch(api, /dcf_fair_value|intrinsic_value_per_share/);
});


test("SEC-EPS wird separat, passend zur Wertpapierwährung und zum KGV-Zeitfenster geladen", () => {
  const epsStart = api.indexOf("const valuationEpsFactTags = [");
  const responseStart = api.indexOf("valuation_facts: combinedValuationFacts", epsStart);
  assert.ok(epsStart > start && responseStart > epsStart, "Separater SEC-EPS-Abruf muss vor der API-Antwort liegen.");
  const epsBlock = api.slice(epsStart, responseStart);
  for (const tag of [
    "EarningsPerShareDiluted",
    "EarningsPerShareBasic",
    "DilutedEarningsLossPerShare",
    "BasicEarningsLossPerShare"
  ]) {
    assert.ok(epsBlock.includes(tag), `Fehlender EPS-Fact-Tag: ${tag}`);
  }
  assert.match(epsBlock, /\.eq\("unit", `\$\{epsFactCurrency\}\/shares`\)/);
  assert.match(epsBlock, /\.gte\("filed", valuationFactsCutoff\)/);
  assert.match(epsBlock, /\.gte\("period_end", valuationFactsCutoff\)/);
  assert.match(epsBlock, /\.not\("fact_value", "is", null\)/);
  assert.match(epsBlock, /\.limit\(50\)/);
  assert.match(api, /valuation_facts: combinedValuationFacts/);
});
