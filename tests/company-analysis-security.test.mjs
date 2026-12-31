import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(
  path.join(root, "supabase/functions/get-company-analysis/index.ts"),
  "utf8"
);

test("Öffentliche Analyse kann den MVP-Scope nicht per Request-Body deaktivieren", () => {
  const request = source.match(/const\s*\{\s*ticker\s*,\s*exchange\s*,\s*include_iex_daily\s*\}\s*=\s*await\s+req\.json\(\)/);
  assert.ok(request, "Request-Body darf nur Ticker, Börsenplatz und IEX-Option lesen.");
  assert.doesNotMatch(request[0], /mvp_only/i);
  assert.match(source, /const\s+mvpOnly\s*=\s*true\s*;/);
  assert.match(source, /client-supplied flag is not an access boundary/i);
});

test("Öffentliche Unternehmensanalyse verlangt eine aktive und exakt verifizierte IEX-MVP-Zuordnung", () => {
  const start = source.indexOf("if (mvpOnly)");
  const end = source.indexOf("const quoteCurrency", start);
  assert.ok(start >= 0 && end > start, "MVP-Zuordnungsprüfung muss vor der Analyseausgabe liegen.");
  const guard = source.slice(start, end);
  assert.match(guard, /\.from\("provider_symbols"\)/);
  assert.match(guard, /\.eq\("provider",\s*"sparcero_iex"\)/);
  assert.match(guard, /\.eq\("security_id",\s*security\.id\)/);
  assert.match(guard, /\.eq\("active",\s*true\)/);
  assert.match(guard, /\.eq\("mapping_status",\s*"verified"\)/);
  assert.match(guard, /\.maybeSingle\(\)/);
  assert.match(guard, /if\s*\(!verifiedMvpMapping\)/);
  assert.match(guard, /freigegebenen 200-Aktien-MVP/);
});

test("Öffentliche Edge-Function-Authentifizierung akzeptiert nur Projekt-Publishable-/Legacy-Anon-Keys", () => {
  const start = source.indexOf("function getAllowedClientApiKeys()");
  const end = source.indexOf("\nfunction response", start);
  assert.ok(start >= 0 && end > start, "Client-Key-Allowlist muss als eigene Funktion vorliegen.");
  const allowlist = source.slice(start, end);
  assert.match(allowlist, /SUPABASE_PUBLISHABLE_KEYS/);
  assert.match(allowlist, /SUPABASE_ANON_KEY/);
  assert.doesNotMatch(allowlist, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(source, /const suppliedApiKey = req\.headers\.get\("apikey"\)/);
  assert.match(source, /if \(!suppliedApiKey \|\| !allowedApiKeys\.has\(suppliedApiKey\)\)/);
  assert.match(source, /Nicht autorisiert\./);
});


test("SEC-Jahres-EPS hat ein eigenes Zeitfenster und wird nicht vom allgemeinen 200er-Fact-Limit verdrängt", () => {
  const generalStart = source.indexOf("const valuationFactTags = [");
  const epsStart = source.indexOf("const valuationEpsFactTags = [", generalStart);
  const genericQueryStart = source.indexOf("const {\n      data: valuationFacts,", epsStart);
  const epsQueryStart = source.indexOf("const {\n        data: epsFacts,", genericQueryStart);
  const responseStart = source.indexOf("valuation_facts: combinedValuationFacts", epsQueryStart);
  assert.ok(generalStart >= 0 && epsStart > generalStart, "EPS-Tags müssen getrennt von allgemeinen Rohfakten geführt werden.");
  assert.ok(genericQueryStart > epsStart && epsQueryStart > genericQueryStart && responseStart > epsQueryStart);
  const generalTags = source.slice(generalStart, epsStart);
  const epsQuery = source.slice(epsStart, responseStart);
  assert.doesNotMatch(generalTags, /EarningsPerShare/);
  assert.match(epsQuery, /"EarningsPerShareDiluted"/);
  assert.match(epsQuery, /"DilutedEarningsLossPerShare"/);
  assert.match(epsQuery, /"EarningsPerShareBasic"/);
  assert.match(epsQuery, /"BasicEarningsLossPerShare"/);
  assert.match(epsQuery, /\.eq\("unit", `\$\{epsFactCurrency\}\/shares`\)/);
  assert.match(epsQuery, /\.gte\("filed", valuationFactsCutoff\)/);
  assert.match(epsQuery, /\.gte\("period_end", valuationFactsCutoff\)/);
  assert.match(epsQuery, /\.not\("period_start", "is", null\)/);
  assert.match(epsQuery, /\.not\("fact_value", "is", null\)/);
  assert.match(epsQuery, /\.limit\(50\)/);
  assert.match(epsQuery, /const combinedValuationFacts = \[/);
  assert.match(source.slice(responseStart, responseStart + 80), /valuation_facts: combinedValuationFacts/);
});


test("Company analysis suppresses TTM and annualized recurring dividend rates above the share price",()=>{
 assert.match(source,/const currentSharePrice = marketQuote[\s\S]*Number\(marketQuote\.price\) > 0/);
 assert.match(source,/Number\(reportedTtmCandidate\.amount\) <= currentSharePrice/);
 assert.match(source,/Number\(annualizedCandidate\.amount\) <= currentSharePrice/);
 assert.match(source,/const hasImplausibleDividendRate/);
 assert.match(source,/more than 100 percent|mehr als 100 % des aktuellen Aktienkurses/);
 assert.match(source,/SEC-Rohdaten bleiben unverändert/);
});
