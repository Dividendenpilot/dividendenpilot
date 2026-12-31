import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const research = fs.readFileSync(
  path.join(root, "docs/reit-metric-backfill-research.md"),
  "utf8"
);
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("Q3 2026 REIT backfill candidates contain only documented metric types and official sources", () => {
  const rows = research.split("\n").filter(line =>
    /^\|\s(?:AMT|BXP|CCI|ESS|FRT|GLPI|IRM|PSA|REG|SPG|UDR|VNO)\s\|\s(?:FFO|FFO_PER_SHARE|AFFO|AFFO_PER_SHARE)\s\|/.test(line)
  );
  assert.equal(rows.length, 23);
  for (const ticker of ["AMT", "BXP", "CCI", "ESS", "FRT", "GLPI", "IRM", "PSA", "REG", "SPG", "UDR", "VNO"]) {
    assert.ok(rows.some(row => row.includes("| " + ticker + " |")), "Missing candidate ticker " + ticker);
  }
  for (const metric of ["FFO", "FFO_PER_SHARE", "AFFO", "AFFO_PER_SHARE"]) {
    assert.ok(research.includes("`" + metric + "`"), "Missing permitted metric type " + metric);
  }
  assert.match(research, /period_start = 2026-07-01/);
  assert.match(research, /period_end = 2026-09-30/);
  assert.match(research, /0\/12 bestehende Metrikdatensätze/);
});

test("The REIT research does not mislabel Core FFO or FAD as AFFO or ordinary FFO", () => {
  assert.match(research, /IRM:[\s\S]*?Nareit FFO[\s\S]*?nicht das separat ausgewiesene FFO \(Normalized\)/);
  assert.match(research, /PSA:[\s\S]*?Nareit FFO[\s\S]*?nicht Core FFO/);
  assert.match(research, /FAD von 688,621 Tsd\. USD ist nicht AFFO/);
  assert.match(research, /SPG:[\s\S]*?allgemein ausgewiesene FFO[\s\S]*?nicht Real Estate FFO/);
  assert.match(research, /VNO:[\s\S]*?unbereinigte FFO[\s\S]*?nicht zusätzlich als FFO gespeichert/);
});

test("A new REIT metric migration is not hand-authored without the Supabase CLI scaffold", () => {
  assert.match(research, /erst nach Verfügbarkeit des Supabase-CLI mit `supabase migration new`/);
  assert.match(research, /bewusst keine Migrationsdatei von Hand erzeugt/);
  assert.match(research, /keine Live-Supabase-Schreiboperation ausgeführt/);
});


test("The REIT seed plan follows the exact live schema and non-destructive conflict rule", () => {
  for (const column of ["metric_value", "reported_at", "source_document_url"]) {
    assert.ok(research.includes("`" + column + "`"), "Missing live-schema column " + column);
  }
  assert.match(research, /period_start` \| `date NULL/);
  assert.match(research, /period_end` \| `date NOT NULL/);
  assert.match(research, /metric_type` \| `text NOT NULL/);
  assert.match(research, /ON CONFLICT \(company_id, metric_type, period_start, period_end, source\) DO NOTHING/);
  assert.match(research, /keine UUIDs fest eincodieren/);
});


test("The current REIT live snapshot supersedes the historical 0/12 starting point", () => {
  assert.match(research, /13 von 14 REITs sind mit jeweils fünf Berichtsperioden/);
  assert.match(research, /insgesamt 149 Zeilen/);
  assert.ok(research.includes("| VNO | 0 | 0 |"), "VNO must remain the only REIT without stored metrics");
  assert.ok(research.includes('aktives, verifiziertes `sparcero_iex`-Mapping'));
  assert.ok(research.includes("0 fehlende bzw. nicht sichere HTTPS-Quellenlinks"));
  assert.match(research, /0 doppelte Schlüssel/);
  assert.ok(research.includes("**nicht** automatisch die inhaltliche Richtigkeit jedes einzelnen Zahlenwerts"));
});

test("Vornado uses official FFO and FFO-as-adjusted data, never an invented AFFO", () => {
  assert.match(research, /VNO Q3 2026/);
  assert.match(research, /VNO Q2 2026/);
  assert.match(research, /VNO Q1 2026/);
  assert.match(research, /VNO Q4 2025/);
  assert.match(research, /VNO Q3 2025/);
  assert.match(research, /FFOA_PER_SHARE/);
  assert.match(research, /keine AFFO-Kennzahl/);
  assert.match(research, /AFFO-Wert wird ausdrücklich nicht erfunden/);
  const pendingRows = research.split("\n").filter(line =>
    /^\| 20\d{2}-\d{2}-\d{2} \| 20\d{2}-\d{2}-\d{2} \|/.test(line) &&
    line.includes("Vornado Q")
  );
  assert.equal(pendingRows.length, 15, "VNO pending backfill must contain three metrics for each of five quarters.");
  assert.equal(pendingRows.filter(line => line.includes("| FFO |")).length, 5);
  assert.equal(pendingRows.filter(line => line.includes("| FFO_PER_SHARE |")).length, 5);
  assert.equal(pendingRows.filter(line => line.includes("| FFOA_PER_SHARE |")).length, 5);
  assert.ok(pendingRows.every(line => !line.includes("AFFO_PER_SHARE")));
  assert.match(research, /company_id: 59b55d79-e592-4e3f-a2aa-b6a02783fa57/);
});


test("Q3 2026 FRT, CCI, GLPI and REG values are checked against primary reports with rounding distinctions", () => {
  assert.match(research, /FRT[\s\S]*162,995 Mio\. USD[\s\S]*163,000 Mio\. USD/);
  assert.match(research, /CCI[\s\S]*530 Mio\. USD[\s\S]*volle Millionen gerundet/);
  assert.match(research, /GLPI[\s\S]*275,890 Mio\. USD[\s\S]*311,670 Mio\. USD[\s\S]*275,900 Mio\. USD[\s\S]*311,700 Mio\. USD/);
  assert.match(research, /REG[\s\S]*193,605 Mio\.[\s\S]*187,305 Mio\.[\s\S]*1,03363498 USD/);
  assert.match(research, /Core Operating Earnings \(1,18 USD\) ist nicht AFFO/);
});

test("The REIT UI verifies Q3 2026 primary sources and labels calculated Regency AFFO per share", () => {
  for (const source of [
    "federal-realty-investment-trust-reports-strong-third-quarter",
    "crown-castle-reports-third-quarter-2026-results-and-updates",
    "glpi-2026930ex991final.htm",
    "regency-centers-reports-third-quarter-2026-results-and-increases"
  ]) assert.ok(html.includes('sourceUrlPart: "' + source + '"'), "Missing source profile " + source);
  assert.match(html, /FFO: 162995000, FFO_PER_SHARE: 1\.87/);
  assert.match(html, /FFO: 275890000,[\s\S]*AFFO: 311670000,[\s\S]*AFFO_PER_SHARE: 1\.04/);
  assert.match(html, /AFFO_PER_SHARE: 1\.033635/);
  assert.match(html, /Hinweis: AFFO je Aktie ist hier rechnerisch aus dem berichteten Gesamt-AFFO/);
  assert.match(html, /Array\.isArray\(matchedOfficialProfile\.notes\)/);
});


test("Q3 2026 AMT, BXP and ESS metrics match their primary reports without conflating FFO definitions", () => {
  for (const source of [
    "american-tower-corporation-reports-third-quarter-2026-financial",
    "q32026pressrelease.htm",
    "ef20084268_ex99-1.htm"
  ]) assert.ok(html.includes('sourceUrlPart: "' + source + '"'), "Missing source profile " + source);
  assert.match(html, /AFFO: 1335000000, AFFO_PER_SHARE: 2\.87/);
  assert.match(html, /FFO: 302240000, FFO_PER_SHARE: 1\.89/);
  assert.match(html, /FFO_PER_SHARE: 3\.98, CORE_FFO_PER_SHARE: 4\.00/);
  assert.ok(html.includes("https://www.sec.gov/Archives/edgar/data/1053059/000114036126040903/ef20084268_ex99-1.htm"));
  assert.ok(!html.includes("https://www.sec.gov/Archives/edgar/data/920522/000114036126040903/ef20084268_ex99-1.htm"));
  assert.ok(research.includes("https://www.sec.gov/Archives/edgar/data/1053059/000114036126040903/ef20084268_ex99-1.htm"));
  assert.match(research, /AMT[\s\S]*1\.335 Mio\. USD[\s\S]*2,87 USD/);
  assert.match(research, /BXP[\s\S]*302,240 Mio\. USD[\s\S]*1,89 USD/);
  assert.match(research, /ESS[\s\S]*3,98 USD[\s\S]*4,00 USD/);
});

test("Existing O and VICI Q3 2026 source profiles also agree with the exact reported values", () => {
  assert.match(html, /realtyincomeq32026supple\.htm/);
  assert.match(html, /8c323d8b-8cba-49bc-bc9b-680632632829/);
  assert.match(html, /FFO: 1041026000, FFO_PER_SHARE: 1\.10, AFFO: 1061097000, AFFO_PER_SHARE: 1\.12/);
  assert.match(html, /FFO: 342534000, FFO_PER_SHARE: 0\.31, AFFO: 685205000, AFFO_PER_SHARE: 0\.62/);
});


test("Q3 2026 IRM, PSA, SPG and UDR keep their reported FFO definitions distinct", () => {
  for (const source of [
    "Iron-Mountain-Reports-Third-Quarter-2026-Results/default.aspx",
    "psa-102626xex99_1.htm",
    "tm2627777d2_ex99-1.htm",
    "udr-ex99d1.htm"
  ]) assert.ok(html.includes('sourceUrlPart: "' + source + '"'), "Missing source profile " + source);

  assert.match(html, /AFFO: 458420000, AFFO_PER_SHARE: 1\.53/);
  assert.match(html, /CORE_FFO_PER_SHARE: 4\.34/);
  assert.match(html, /FFO_PER_SHARE: 3\.09, REAL_ESTATE_FFO_PER_SHARE: 3\.37/);
  assert.match(html, /FFO_PER_SHARE: 0\.62, FFOA_PER_SHARE: 0\.65/);

  assert.match(research, /IRM[\s\S]*458,420 Mio\. USD[\s\S]*1,53 USD/);
  assert.match(research, /PSA[\s\S]*Core FFO je Aktie 4,34 USD/);
  assert.match(research, /SPG[\s\S]*Real Estate FFO je Aktie 3,37 USD/);
  assert.match(research, /UDR[\s\S]*FFO as Adjusted \(FFOA\) je Aktie 0,65 USD/);
  assert.match(research, /Dreizehn Q3-2026-Quellenprofile/);
});


test("The global REIT metrics inventory is distinguished from the verified 14-ticker MVP set", () => {
  assert.match(research, /264 Zeilen für 25 REIT-Unternehmen/);
  assert.match(research, /13 der 25 Unternehmen/);
  assert.match(research, /12 weitere Unternehmen/);
  assert.match(research, /13\/14 mit Kennzahlen/);
  assert.match(research, /149 Zeilen/);
  assert.match(research, /0 doppelte Schlüssel/);
  assert.match(research, /0 fehlende oder unsichere HTTPS-Quellenlinks/);
});

 
test("The latest REIT coverage snapshot distinguishes metric types and dividend series per ticker", () => {
  for (const ticker of ["AMT", "BXP", "CCI", "ESS", "FRT", "GLPI", "IRM", "O", "PSA", "REG", "SPG", "UDR", "VICI", "VNO"]) {
    assert.ok(research.includes("| " + ticker + " |"), "Missing ticker coverage row: " + ticker);
  }
  assert.match(research, /GLPI \| 14 \| AFFO, AFFO_PER_SHARE, FFO, FFO_PER_SHARE \| AFFO in 5\/5 Perioden; FFO in 2\/5 Perioden/);
  assert.match(research, /ESS \| 10 \| FFO_PER_SHARE, CORE_FFO_PER_SHARE/);
  assert.match(research, /PSA \| 5 \| CORE_FFO_PER_SHARE/);
  assert.match(research, /SPG \| 10 \| FFO_PER_SHARE, REAL_ESTATE_FFO_PER_SHARE/);
  assert.match(research, /UDR \| 10 \| FFO_PER_SHARE, FFOA_PER_SHARE/);
  assert.match(research, /5 von 14/);
  assert.match(research, /O \| 4 \| 24/);
  assert.match(research, /UDR \| 5 \| 6/);
  assert.match(research, /0 fehlende oder unsichere HTTPS-Quellenlinks/);
});
