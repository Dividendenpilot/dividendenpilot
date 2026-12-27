import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227110000_add_confirmed_january_2027_chubb_dividend.sql"),
  "utf8"
);

test("Chubb's declared amount, announcement, record and payment dates are preserved", () => {
  assert.ok(migration.includes(
    "('CB', DATE '2026-11-19', NULL::date, DATE '2026-12-11', DATE '2027-01-05',\n     1.02::numeric"
  ));
  assert.match(migration, /Chubb Limited Board Declares Quarterly Dividend · 19\.11\.2026/);
});

test("Chubb's issuer release and dividend history are retained as primary sources", () => {
  assert.match(migration, /https:\/\/investors\.chubb\.com\/News--Events\/news\/news-details\/2026\/Chubb-Limited-Board-Declares-Quarterly-Dividend-c7896a601\/default\.aspx/);
  assert.match(migration, /https:\/\/investors\.chubb\.com\/stock-info\/Dividends\/default\.aspx/);
});

test("Chubb's unpublished ex-date remains NULL", () => {
  assert.match(migration, /Neither the issuer release nor its dividend-history table lists an ex-date/);
  assert.match(migration, /Keep ex_date NULL/);
  assert.match(migration, /\('CB', DATE '[^']+', NULL::date,/);
});

test("Chubb seed requires an active verified NYSE common-stock mapping and is idempotent", () => {
  assert.match(migration, /s\.ticker = d\.ticker/);
  assert.match(migration, /s\.active = true/);
  assert.match(migration, /s\.asset_type = 'stock'/);
  assert.match(migration, /s\.currency = d\.currency/);
  assert.match(migration, /upper\(s\.exchange\) = 'NYSE'/);
  assert.match(migration, /ps\.provider = 'sparcero_iex'/);
  assert.match(migration, /ps\.active = true/);
  assert.match(migration, /ps\.mapping_status = 'verified'/);
  assert.match(migration, /ON CONFLICT \(company_id, announcement_date, payment_date, frequency\) DO NOTHING/);
});


const nucorMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227120000_add_confirmed_february_2027_nucor_dividend.sql"),
  "utf8"
);

test("Nucor's declared amount, announcement, record and payment dates are preserved", () => {
  assert.ok(nucorMigration.includes(
    "('NUE', DATE '2026-12-15', NULL::date, DATE '2026-12-31', DATE '2027-02-11',\n     0.58::numeric"
  ));
  assert.match(nucorMigration, /Nucor Announces Increase in Cash Dividend · 15\.12\.2026/);
});

test("Nucor's official investor-relations announcement is retained as the primary source", () => {
  assert.match(nucorMigration, /https:\/\/investors\.nucor\.com\/news\/news-details\/2026\/Nucor-Announces-Increase-in-Cash-Dividend\/default\.aspx/);
});

test("Nucor's unpublished ex-date remains NULL", () => {
  assert.match(nucorMigration, /issuer's declaration does not publish an ex-date/);
  assert.match(nucorMigration, /keep ex_date NULL/);
  assert.match(nucorMigration, /\('NUE', DATE '[^']+', NULL::date,/);
});

test("Nucor seed requires an active verified NYSE common-stock mapping and is idempotent", () => {
  assert.match(nucorMigration, /s\.ticker = d\.ticker/);
  assert.match(nucorMigration, /s\.active = true/);
  assert.match(nucorMigration, /s\.asset_type = 'stock'/);
  assert.match(nucorMigration, /s\.currency = d\.currency/);
  assert.match(nucorMigration, /upper\(s\.exchange\) = 'NYSE'/);
  assert.match(nucorMigration, /ps\.provider = 'sparcero_iex'/);
  assert.match(nucorMigration, /ps\.active = true/);
  assert.match(nucorMigration, /ps\.mapping_status = 'verified'/);
  assert.match(nucorMigration, /ON CONFLICT \(company_id, announcement_date, payment_date, frequency\) DO NOTHING/);
});


const amphenolMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227130000_add_confirmed_january_2027_amphenol_dividend.sql"),
  "utf8"
);

test("Amphenol's declared amount, announcement, record and payment dates are preserved", () => {
  assert.ok(amphenolMigration.includes("('APH', DATE '2026-10-28', NULL::date, DATE '2026-12-22', DATE '2027-01-13',"));
  assert.ok(amphenolMigration.includes("0.15::numeric, 'USD', 'quarterly'"));
});

test("Amphenol's official investor-relations release is retained as the primary source", () => {
  assert.ok(amphenolMigration.includes("https://investors.amphenol.com/news-and-events/news-details/2026/Amphenol-Reports-Record-Third-Quarter-2026-Results-and-Announces-Dividend-Increase-and-New-Stock-Repurchase-Program/default.aspx"));
});

test("Amphenol's unpublished ex-date remains NULL", () => {
  assert.ok(amphenolMigration.includes("release does not publish an ex-date"));
  assert.ok(amphenolMigration.includes("keep ex_date NULL"));
  assert.ok(amphenolMigration.includes("('APH', DATE '2026-10-28', NULL::date,"));
});

test("Amphenol seed requires an active verified NYSE common-stock mapping and is idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active = true",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NYSE'",
    "ps.provider = 'sparcero_iex'",
    "ps.active = true",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(amphenolMigration.includes(requiredSql), "Missing Amphenol seed guard: " + requiredSql);
  }
});


const mosaicMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227140000_add_confirmed_march_2027_mosaic_dividend.sql"),
  "utf8"
);

test("Mosaic's declared amount, announcement, record and payment dates are preserved", () => {
  assert.ok(mosaicMigration.includes("('MOS', DATE '2026-12-18', NULL::date, DATE '2027-03-08', DATE '2027-03-18',"));
  assert.ok(mosaicMigration.includes("0.22::numeric, 'USD', 'quarterly'"));
});

test("Mosaic's official investor-relations release is retained as the primary source", () => {
  assert.ok(mosaicMigration.includes("https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-d5a51834b/default.aspx"));
});

test("Mosaic's unpublished ex-date remains NULL", () => {
  assert.ok(mosaicMigration.includes("release does not publish an ex-date"));
  assert.ok(mosaicMigration.includes("keep ex_date NULL"));
  assert.ok(mosaicMigration.includes("('MOS', DATE '2026-12-18', NULL::date,"));
});

test("Mosaic seed requires an active verified NYSE common-stock mapping and is idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active = true",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NYSE'",
    "ps.provider = 'sparcero_iex'",
    "ps.active = true",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(mosaicMigration.includes(requiredSql), "Missing Mosaic seed guard: " + requiredSql);
  }
});


const airProductsMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227160000_add_confirmed_february_2027_air_products_dividend.sql"),
  "utf8"
);

test("Air Products' declared dividend amount and all published dates are preserved", () => {
  assert.ok(airProductsMigration.includes("('APD', DATE '2026-10-22', DATE '2027-01-04', DATE '2027-01-04', DATE '2027-02-08',"));
  assert.ok(airProductsMigration.includes("1.81::numeric, 'USD', 'quarterly'"));
});

test("Air Products' official investor-relations dividend history is retained as the source", () => {
  assert.ok(airProductsMigration.includes("https://investors.airproducts.com/stock-information"));
  assert.ok(airProductsMigration.includes("Air Products Stock Information – Dividend History · 22.10.2026"));
});

test("Air Products seed preserves the explicitly published ex-date and record date", () => {
  assert.ok(airProductsMigration.includes("DATE '2027-01-04', DATE '2027-01-04', DATE '2027-02-08'"));
  assert.ok(airProductsMigration.includes("issuer's dividend history records the declaration"));
});

test("Air Products seed requires an active verified NYSE common-stock mapping and is idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active = true",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NYSE'",
    "ps.provider = 'sparcero_iex'",
    "ps.active = true",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(airProductsMigration.includes(requiredSql), "Missing Air Products seed guard: " + requiredSql);
  }
});


const franklinTempletonMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227170000_add_confirmed_january_2027_franklin_templeton_dividend.sql"),
  "utf8"
);

test("Franklin Templeton's declared amount, announcement, record and payment dates are preserved", () => {
  assert.ok(franklinTempletonMigration.includes("('BEN', DATE '2026-12-18', NULL::date, DATE '2026-12-30', DATE '2027-01-08',"));
  assert.ok(franklinTempletonMigration.includes("0.34::numeric, 'USD', 'quarterly'"));
});

test("Franklin Templeton's official announcement is retained as the primary source", () => {
  assert.ok(franklinTempletonMigration.includes("https://investors.franklintempleton.com/news-center/press-releases/press-release-details/2026/Franklin-Templeton-Inc--Announces-Quarterly-Dividend-7441857ed/default.aspx"));
  assert.ok(franklinTempletonMigration.includes("Franklin Templeton Inc. Announces Quarterly Dividend · 18.12.2026"));
});

test("Franklin Templeton's unpublished ex-date remains NULL", () => {
  assert.ok(franklinTempletonMigration.includes("dividend history does not publish an ex-date"));
  assert.ok(franklinTempletonMigration.includes("keep ex_date NULL"));
  assert.ok(franklinTempletonMigration.includes("('BEN', DATE '2026-12-18', NULL::date,"));
});

test("Franklin Templeton seed requires an active verified NYSE common-stock mapping and is idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active = true",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NYSE'",
    "ps.provider = 'sparcero_iex'",
    "ps.active = true",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(franklinTempletonMigration.includes(requiredSql), "Missing Franklin Templeton seed guard: " + requiredSql);
  }
});


const pfizerMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227100000_add_confirmed_january_march_2027_pfe_psa_dividends.sql"),
  "utf8"
);

test("Pfizer's official ex-date, record date, amount and payment date are preserved", () => {
  assert.ok(pfizerMigration.includes("('PFE', DATE '2026-12-10', DATE '2027-01-22', DATE '2027-01-22', DATE '2027-03-05',"));
  assert.ok(pfizerMigration.includes("0.43::numeric, 'USD', 'quarterly'"));
});

test("Pfizer's dividend-history source confirms the published ex-date", () => {
  assert.ok(pfizerMigration.includes("Pfizer's official dividend history explicitly confirms ex-date and record date January 22, 2027."));
  assert.ok(pfizerMigration.includes("https://investors.pfizer.com/Investors/stock-dividend/dividend-split-history/default.aspx"));
  assert.ok(pfizerMigration.includes("https://www.pfizer.com/print/pdf/node/563840"));
});

test("Pfizer's confirmed ex-date is not left NULL", () => {
  assert.ok(!pfizerMigration.includes("('PFE', DATE '2026-12-10', NULL::date,"));
});


const regencyCentersMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227190000_add_confirmed_january_2027_regency_centers_dividend.sql"),
  "utf8"
);

test("Regency Centers' declared amount and all published dates are preserved", () => {
  assert.ok(regencyCentersMigration.includes("('REG', DATE '2026-11-05', DATE '2026-12-14', DATE '2026-12-14', DATE '2027-01-05',"));
  assert.ok(regencyCentersMigration.includes("0.80::numeric, 'USD', 'quarterly'"));
});

test("Regency Centers' official dividend history and Q3 declaration are retained as sources", () => {
  assert.ok(regencyCentersMigration.includes("https://investors.regencycenters.com/stock-information/dividends-splits"));
  assert.ok(regencyCentersMigration.includes("https://investors.regencycenters.com/news-releases/news-release-details/regency-centers-reports-third-quarter-2026-results-and-increases"));
  assert.ok(regencyCentersMigration.includes("Regency Centers Reports Third Quarter 2026 Results and Increases Common Stock Dividend · 05.11.2026"));
});

test("Regency Centers' official ex-date and record date are both preserved", () => {
  assert.ok(regencyCentersMigration.includes("DATE '2026-12-14', DATE '2026-12-14', DATE '2027-01-05'"));
});

test("Regency Centers seed requires an active verified Nasdaq common-stock mapping and is idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active = true",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NASDAQ'",
    "ps.provider = 'sparcero_iex'",
    "ps.active = true",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(regencyCentersMigration.includes(requiredSql), "Missing Regency Centers seed guard: " + requiredSql);
  }
});


const viciMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261226100000_add_confirmed_january_2027_dividend_announcements.sql"),
  "utf8"
);

test("VICI's declared amount, ex-date, record date and payment date are preserved", () => {
  assert.ok(viciMigration.includes("('VICI', DATE '2026-12-03', DATE '2026-12-16', DATE '2026-12-16', DATE '2027-01-07',"));
  assert.ok(viciMigration.includes("0.46::numeric, 'USD', 'quarterly'"));
});

test("VICI's official declaration and dividend history are retained as primary sources", () => {
  assert.ok(viciMigration.includes("https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-declares-regular-quarterly-dividend-25"));
  assert.ok(viciMigration.includes("https://investors.viciproperties.com/stock-information/dividend-tax-info"));
  assert.ok(viciMigration.includes("VICI Properties Inc. Declares Regular Quarterly Dividend · 03.12.2026"));
});

test("VICI's published ex-date and record date are explicitly preserved", () => {
  assert.ok(viciMigration.includes("DATE '2026-12-16', DATE '2026-12-16', DATE '2027-01-07'"));
  assert.ok(viciMigration.includes("explicitly lists December 16, 2026 as both ex-date and record date"));
});

test("VICI seed requires an active verified NYSE common-stock mapping and is idempotent", () => {
  for (const requiredSql of [
    "s.ticker = d.ticker",
    "s.active = true",
    "s.asset_type = 'stock'",
    "s.currency = d.currency",
    "upper(s.exchange) = 'NYSE'",
    "ps.provider = 'sparcero_iex'",
    "ps.active = true",
    "ps.mapping_status = 'verified'",
    "ON CONFLICT (company_id, announcement_date, payment_date, frequency) DO NOTHING"
  ]) {
    assert.ok(viciMigration.includes(requiredSql), "Missing VICI seed guard: " + requiredSql);
  }
});
