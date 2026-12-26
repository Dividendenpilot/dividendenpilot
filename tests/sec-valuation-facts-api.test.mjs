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
    "WeightedAverageNumberOfDilutedSharesOutstanding",
    "EarningsPerShareDiluted",
    "EarningsPerShareBasic",
    "DilutedEarningsLossPerShare",
    "BasicEarningsLossPerShare"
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
  assert.match(api, /valuation_facts: valuationFacts \|\| \[\]/);
  assert.match(api, /SEC CompanyFacts \(Rohfakten, noch keine DCF-Bewertung\)/);
  assert.match(api, /no DCF value is inferred/i);
  assert.doesNotMatch(api, /dcf_fair_value|intrinsic_value_per_share/);
});
