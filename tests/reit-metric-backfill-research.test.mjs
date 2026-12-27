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
});
