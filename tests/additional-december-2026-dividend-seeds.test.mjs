import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227100000_add_confirmed_january_march_2027_pfe_psa_dividends.sql"),
  "utf8"
);

test("PFE and PSA contain only issuer-confirmed 2027 payment amounts and dates", () => {
  assert.ok(migration.includes(
    "('PSA', DATE '2026-11-03', NULL::date, DATE '2026-12-15', DATE '2027-01-08',\n     3.00::numeric"
  ));
  assert.ok(migration.includes(
    "('PFE', DATE '2026-12-10', DATE '2027-01-22', DATE '2027-01-22', DATE '2027-03-05',\n     0.43::numeric"
  ));
});

test("PFE and PSA reference the original issuer announcements", () => {
  assert.match(migration, /https:\/\/www\.pfizer\.com\/print\/pdf\/node\/563840/);
  assert.match(migration, /https:\/\/investors\.publicstorage\.com\/news-events\/press-releases\/news-details\/2026\/Public-Storage-Declares-Fourth-Quarter-2026-Dividends\/default\.aspx/);
  assert.match(migration, /Pfizer official first-quarter 2027 common dividend declaration/);
  assert.match(migration, /Public Storage official fourth-quarter 2026 common dividend declaration/);
});

test("unconfirmed PFE and PSA ex-dates stay NULL and are never inferred from record dates", () => {
  assert.match(migration, /Public Storage's reviewed issuer release does not publish an ex-date/);
  assert.match(migration, /Pfizer's official dividend history explicitly confirms ex-date and record date January 22, 2027/);
  assert.match(migration, /Keep only genuinely unpublished ex-dates NULL/);
  assert.match(migration, /\('PSA', DATE '[^']+', NULL::date,/);
  assert.match(migration, /\('PFE', DATE '2026-12-10', DATE '2027-01-22', DATE '2027-01-22',/);
});

test("new dividend seeds require an active NYSE/Nasdaq common stock and verified active provider mapping", () => {
  assert.match(migration, /s\.active = true/);
  assert.match(migration, /s\.asset_type = 'stock'/);
  assert.match(migration, /s\.currency = d\.currency/);
  assert.match(migration, /upper\(s\.exchange\) IN \('NYSE', 'NASDAQ'\)/);
  assert.match(migration, /ps\.provider = 'sparcero_iex'/);
  assert.match(migration, /ps\.active = true/);
  assert.match(migration, /ps\.mapping_status = 'verified'/);
  assert.match(migration, /ON CONFLICT \(company_id, announcement_date, payment_date, frequency\) DO NOTHING/);
});
