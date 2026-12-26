import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261226130000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql"),
  "utf8"
);

test("Q1 2027 seed enthält sieben bestätigte Unternehmenszahlungen mit exakten Beträgen und Terminen", () => {
  const expectedRows = [
    "('GIS', DATE '2026-11-16', NULL::date, DATE '2027-01-11', DATE '2027-02-01',\n     0.61::numeric",
    "('CLX', DATE '2026-11-17', NULL::date, DATE '2027-01-27', DATE '2027-02-12',\n     1.25::numeric",
    "('HRL', DATE '2026-11-23', NULL::date, DATE '2027-01-11', DATE '2027-02-16',\n     0.295::numeric",
    "('EIX', DATE '2026-12-10', NULL::date, DATE '2027-01-07', DATE '2027-01-31',\n     0.93::numeric",
    "('CAG', DATE '2026-12-17', NULL::date, DATE '2027-01-26', DATE '2027-03-03',\n     0.175::numeric",
    "('KMB', DATE '2026-11-11', NULL::date, DATE '2026-12-04', DATE '2027-01-05',\n     1.28::numeric",
    "('CCI', DATE '2026-11-05', DATE '2026-12-15', DATE '2026-12-15', DATE '2026-12-31',\n     1.0625::numeric"
  ];
  for (const row of expectedRows) assert.ok(migration.includes(row), `Fehlende oder geänderte Seed-Zeile: ${row}`);
});

test("Zusätzlicher Dividendenseed verlangt eine aktive Security und ein exakt verifiziertes Provider-Mapping", () => {
  assert.match(migration, /s\.active = true/);
  assert.match(migration, /s\.currency = d\.currency/);
  assert.match(migration, /upper\(s\.exchange\) IN \('NYSE', 'NASDAQ'\)/);
  assert.match(migration, /ps\.provider = 'sparcero_iex'/);
  assert.match(migration, /ps\.active = true/);
  assert.match(migration, /ps\.mapping_status = 'verified'/);
  assert.match(migration, /ON CONFLICT \(company_id, announcement_date, payment_date, frequency\) DO NOTHING/);
});

test("Nicht bestätigte Ex-Tage bleiben leer; CCI nutzt nur den ausdrücklich bestätigten Ex-Tag", () => {
  for (const ticker of ["GIS", "CLX", "HRL", "EIX", "CAG", "KMB"]) {
    assert.match(migration, new RegExp(`\\('${ticker}', DATE '[^']+', NULL::date,`));
  }
  assert.match(migration, /\('CCI', DATE '2026-11-05', DATE '2026-12-15', DATE '2026-12-15'/);
  assert.match(migration, /ex-dates remain NULL/i);
});
