import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const runbook = fs.readFileSync(path.join(root, "docs/release-rollout-runbook.md"), "utf8");
const config = fs.readFileSync(path.join(root, "supabase/config.toml"), "utf8");

const expectedMigrations = [
  "20261225120000_bank_metric_quarter_dedup.sql",
  "20261225130000_scope_public_security_search_to_verified_mvp.sql",
  "20261226094500_add_nike_january_2027_dividend_announcement.sql",
  "20261226100000_add_confirmed_january_2027_dividend_announcements.sql",
  "20261226103000_add_aflac_march_2027_dividend_announcement.sql",
  "20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql",
  "20261226111500_correct_caterpillar_february_2027_ex_date.sql",
  "20261226120000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql",
  "20261226130000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql",
  "20261227100000_add_confirmed_january_march_2027_pfe_psa_dividends.sql",
  "20261227110000_add_confirmed_january_2027_chubb_dividend.sql",
  "20261227120000_add_confirmed_february_2027_nucor_dividend.sql",
  "20261227130000_add_confirmed_january_2027_amphenol_dividend.sql",
  "20261227140000_add_confirmed_march_2027_mosaic_dividend.sql",
  "20261227150000_guard_implausible_recurring_dividend_yields.sql",
  "20261227160000_add_confirmed_february_2027_air_products_dividend.sql",
  "20261227170000_add_confirmed_january_2027_franklin_templeton_dividend.sql",
  "20261227180000_add_dividend_status_event_guard.sql",
  "20261227190000_add_confirmed_january_2027_regency_centers_dividend.sql",
  "20261227200000_quarantine_untrusted_sec_per_share_dividend_facts.sql",
  "20261227210000_add_confirmed_january_february_2027_comcast_campbells_dividends.sql",
  "20261227220000_add_confirmed_january_2027_gpc_mkc_frt_dividends.sql",
  "20261227230000_add_confirmed_february_2027_american_tower_dividend.sql",
  "20261228000000_make_reit_pe_not_applicable.sql",
];

test("Release-Runbook listet alle vierundzwanzig vorbereiteten Migrationen in Zeitstempelreihenfolge", () => {
  const numberedFiles = [...runbook.matchAll(/^\s*\d+\. `(2026\d{10}_[^\`]+\.sql)`$/gm)]
    .map(match => match[1]);
  assert.deepEqual(numberedFiles, expectedMigrations);
  for (const migration of expectedMigrations) {
    assert.ok(
      fs.existsSync(path.join(root, "supabase/migrations", migration)),
      "Fehlende vorbereitete Migration: " + migration
    );
  }
});

test("Release-Runbook verlangt Remote-Dry-Run und explizites Ziel beim Hosted-Push", () => {
  assert.ok(runbook.includes("supabase migration list --remote"));
  assert.ok(runbook.includes("deno check supabase/functions/get-company-analysis/index.ts"));
  assert.ok(runbook.includes("node --test tests/*.test.mjs"));
  assert.ok(runbook.includes("supabase db push --dry-run --remote"));
  assert.ok(runbook.includes("supabase db push --yes --remote"));
  assert.match(runbook, /exactly twenty-four|genau die vierundzwanzig|exakt die vierundzwanzig/i);
  assert.match(runbook, /supabase migration repair/);
  assert.match(runbook, /supabase db push --include-all/);
});

test("Release-Runbook deployt nur die Analysefunktion und behält die veröffentlichte JWT-Konfiguration", () => {
  assert.ok(runbook.includes("supabase functions deploy get-company-analysis --yes --remote=wohbjgxoxxgwxffnjraa"));
  assert.match(config, /^\[functions\.get-company-analysis\]\s*\nverify_jwt = false$/m);
  assert.match(runbook, /Kein `--prune`/);
  assert.match(runbook, /kein.*automatischen Gesamt-Rollback/i);
});

test("Release-Runbook hält fest, dass keine Live-Änderung ausgeführt wurde", () => {
  assert.match(runbook, /\*\*Nicht ausgeführt\.\*\*/);
  assert.match(runbook, /Live-Supabase ist unverändert/);
  assert.match(runbook, /ausdrückliche Freigabe/);
});


test("Release-Runbook keeps legacy security search server-only after out-of-order migrations", () => {
  assert.match(runbook, /anon_execute = false/);
  assert.match(runbook, /authenticated_execute = false/);
  assert.match(runbook, /service_role_execute = true/);
  assert.match(runbook, /public_execute = false/);
  assert.match(runbook, /20261225130000_scope_public_security_search_to_verified_mvp\.sql/);
  assert.match(runbook, /20261227200905_harden_legacy_public_mvp_search_rpcs/);
  assert.match(runbook, /revoke all on function public\.search_securities\(text, integer\) from public, anon, authenticated/i);
  assert.match(runbook, /grant execute on function public\.search_securities\(text, integer\) to service_role/i);
  assert.match(runbook, /outside_mvp_count = 0/);
  assert.match(runbook, /ps\.active is true/);
  assert.match(runbook, /mapping_status = 'verified'/);
});


test("Release-Runbook warnt vor doppelten main-Migrationsversionen", () => {
  assert.match(runbook, /20261224103000_add_verified_revenue_tag_approvals\.sql/);
  assert.match(runbook, /20261224100446_add_verified_revenue_tag_approvals\.sql/);
  assert.match(runbook, /20261224110000_add_bank_metric_history\.sql/);
  assert.match(runbook, /20261224101951_add_bank_metric_history\.sql/);
  assert.match(runbook, /20261224111500_bank_metric_history_quarter_only\.sql/);
  assert.match(runbook, /20261224102325_bank_metric_history_quarter_only\.sql/);
  assert.match(runbook, /identischer Blob-SHA/);
  assert.match(runbook, /approved_at = now\(\)/);
  assert.match(runbook, /Synchronisierungs-\/Release-Blocker/);
  assert.match(runbook, /Keine `migration repair`/);
});


test("Release-Runbook records the current verified main migration reconciliation", () => {
  for (const duplicate of [
    "20261224103000_add_verified_revenue_tag_approvals.sql",
    "20261224110000_add_bank_metric_history.sql",
    "20261224111500_bank_metric_history_quarter_only.sql",
    "20261224100446_add_verified_revenue_tag_approvals.sql",
    "20261224101951_add_bank_metric_history.sql",
    "20261224102325_bank_metric_history_quarter_only.sql"
  ]) {
    assert.ok(runbook.includes(duplicate), "Missing duplicate migration mapping: " + duplicate);
  }
  assert.ok(runbook.includes("Migrationsordner auf 89 SQL-Dateien erweitern"));
  assert.ok(runbook.includes("integration/reconcile-migration-duplicates"));
  assert.ok(runbook.includes("91 SQL-Dateien mit 91 eindeutigen Versionsnummern"));
  assert.ok(runbook.includes("Remote-Migrationshistorie: 67 Einträge"));
  assert.ok(runbook.includes("vier zuvor fehlenden Dateien"));
  assert.ok(runbook.includes("behält den aktuellen 162-Dateien-Tree"));
  assert.ok(runbook.includes("335/335 Tests"));
  assert.ok(runbook.includes("52141082350"));
  assert.ok(runbook.includes("Insgesamt liegen 91 SQL-Dateien im Branch: 67 bereits angewendet und 24 noch ausstehend"));
  assert.ok(runbook.includes("335/335 Tests"));
  assert.ok(runbook.includes("52141082350"));
  assert.ok(runbook.includes("behind 0"));
  assert.ok(runbook.includes("Der separate Integrationszweig wurde anschließend auf exakt denselben geprüften Datei-Tree synchronisiert"));
  assert.ok(runbook.includes("Keine `migration repair`-Aktion"));
  assert.ok(runbook.includes("PR #1 zeigt weiterhin auf den ursprünglichen Feature-Branch"));
  assert.ok(runbook.includes("VICI Properties (VICI: 0,46 USD am 07.01.2027"));
  assert.ok(runbook.includes("Regions Financial (RF: 0,30 USD am 04.01.2027"));
  assert.ok(runbook.includes("Fifth Third (FITB: 0,42 USD am 15.01.2027"));
});



test("Release-Runbook dokumentiert den separaten SEC-EPS-Abruf und konkrete Fair-Value-Postchecks", () => {
  assert.match(runbook, /Allgemeine Bewertungsrohwerte bleiben auf höchstens 200 Zeilen begrenzt/);
  assert.match(runbook, /Eine zweite Abfrage lädt nur/);
  assert.match(runbook, /security\.currency \+ '\/shares'/);
  assert.match(runbook, /innerhalb des rollierenden 548-Tage-Fensters/);
  assert.match(runbook, /das Limit beträgt 50/);
  assert.match(runbook, /4\.990 passende EPS-Fakten/);
  assert.match(runbook, /maximal 36 EPS-Fakten je Unternehmen/);
  assert.match(runbook, /195 Unternehmen mit frischem Jahres-EPS exakt überein/);
  assert.match(runbook, /0 Abweichungen/);
  assert.match(runbook, /AAPL verwässertes SEC-EPS 8,98 USD/);
  assert.match(runbook, /MSFT verwässertes SEC-EPS 17,95 USD/);
  assert.match(runbook, /Die getrennte EPS-Abfrage liegt nur im Feature-Branch/);
  assert.match(runbook, /unabhängig von der allgemeinen 200-Zeilen-Abfrage/);
  assert.match(runbook, /Kurs\/KGV-Fallback/);
});

test("Release-Runbook führt alle vierundzwanzig ausstehenden Migrationen und die bestätigten Q1-Dividenden korrekt auf", () => {
  for (const migrationName of [
    "20261225120000_bank_metric_quarter_dedup.sql",
    "20261225130000_scope_public_security_search_to_verified_mvp.sql",
    "20261226094500_add_nike_january_2027_dividend_announcement.sql",
    "20261226100000_add_confirmed_january_2027_dividend_announcements.sql",
    "20261226103000_add_aflac_march_2027_dividend_announcement.sql",
    "20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql",
    "20261226111500_correct_caterpillar_february_2027_ex_date.sql",
    "20261226120000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql",
    "20261226130000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql",
    "20261227100000_add_confirmed_january_march_2027_pfe_psa_dividends.sql",
    "20261227110000_add_confirmed_january_2027_chubb_dividend.sql",
    "20261227120000_add_confirmed_february_2027_nucor_dividend.sql",
    "20261227130000_add_confirmed_january_2027_amphenol_dividend.sql",
    "20261227140000_add_confirmed_march_2027_mosaic_dividend.sql",
    "20261227150000_guard_implausible_recurring_dividend_yields.sql",
    "20261227160000_add_confirmed_february_2027_air_products_dividend.sql",
    "20261227170000_add_confirmed_january_2027_franklin_templeton_dividend.sql",
    "20261227180000_add_dividend_status_event_guard.sql",
    "20261227190000_add_confirmed_january_2027_regency_centers_dividend.sql",
    "20261227200000_quarantine_untrusted_sec_per_share_dividend_facts.sql",
    "20261227210000_add_confirmed_january_february_2027_comcast_campbells_dividends.sql",
    "20261227220000_add_confirmed_january_2027_gpc_mkc_frt_dividends.sql",
    "20261227230000_add_confirmed_february_2027_american_tower_dividend.sql",
    "20261228000000_make_reit_pe_not_applicable.sql",
  ]) {
    assert.ok(runbook.includes(migrationName), `Fehlende Release-Migration: ${migrationName}`);
  }
  assert.match(runbook, /Vierundzwanzig noch nicht angewendete SQL-Dateien/);
  assert.match(runbook, /Die siebzehn Seed-Migrationen enthalten jetzt 35 quellenbestätigte Zahlungseinträge/);
  assert.match(runbook, /GIS, CLX, HRL, EIX, CAG, KMB und CCI/);
  assert.ok(runbook.includes("fünfundzwanzig jüngsten Zielankündigungen (AMT, GIS, CLX, HRL, EIX, CAG, KMB, CCI, PSA, PFE, CB, NUE, APH, MOS, APD, BEN, REG, CMCSA, CPB, GPC, MKC, FRT, VICI, GD, ABT)"));
  assert.ok(runbook.includes("Amphenol (APH: 0,15 USD am 13.01.2027"));
  assert.ok(runbook.includes("Mosaic (MOS: 0,22 USD am 18.03.2027"));
  assert.ok(runbook.includes("search_mvp_securities_with_valuation_filters_v4"));
  assert.ok(runbook.includes("annualisierte laufende Dividendenrendite"));
  assert.ok(runbook.includes("Plausibilitätsguard"));
  assert.ok(runbook.includes("outlier"));
  assert.ok(runbook.includes("Record Date 08.03.2027"));
  assert.ok(runbook.includes("Record Date 22.12.2026"));
  assert.ok(runbook.includes("Air Products (APD: 1,81 USD am 08.02.2027"));
  assert.ok(runbook.includes("Ex- und Record Date jeweils 04.01.2027"));
  assert.ok(runbook.includes("Franklin Templeton (BEN: 0,34 USD am 08.01.2027"));
  assert.ok(runbook.includes("Record Date 30.12.2026"));
  assert.ok(runbook.includes("Franklin Templeton Inc. Announces Quarterly Dividend"));
  assert.ok(runbook.includes("Regency Centers (REG: 0,80 USD am 05.01.2027"));
  assert.ok(runbook.includes("Comcast (CMCSA: 0,33 USD am 27.01.2027"));
  assert.ok(runbook.includes("The Campbell's Company (CPB: 0,25 USD am 08.02.2027"));
  assert.ok(runbook.includes("Genuine Parts (GPC: 1,0625 USD am 05.01.2027"));
  assert.ok(runbook.includes("McCormick (MKC: 0,51 USD am 11.01.2027"));
  assert.ok(runbook.includes("Federal Realty (FRT: 1,16 USD am 15.01.2027"));
  assert.ok(runbook.includes("Ex- und Record Date 04.01.2027"));
  assert.ok(runbook.includes("20261227220000_add_confirmed_january_2027_gpc_mkc_frt_dividends.sql"));
  assert.ok(runbook.includes("20261227230000_add_confirmed_february_2027_american_tower_dividend.sql"));

  assert.ok(runbook.includes("fünfundzwanzig jüngsten Zielankündigungen"));
  assert.ok(runbook.includes("General Dynamics (GD: 1,59 USD je Aktie, Zahlung 05.02.2027"));
  assert.ok(runbook.includes("Abbott (ABT: 0,67 USD je Aktie, Zahlung 16.02.2027"));
  assert.ok(runbook.includes("https://www.gd.com/news/press-release/general-dynamics-board-declares-dividend/"));
  assert.ok(runbook.includes("https://abbott.mediaroom.com/2026-12-11-Abbott-increases-quarterly-dividend-for-55th-consecutive-year"));
  assert.ok(runbook.includes("20261226100000_add_confirmed_january_2027_dividend_announcements.sql"));
  assert.ok(runbook.includes("Die zweite Seed-Datei ergänzt VICI Properties (VICI: 0,46 USD am 07.01.2027"));
  assert.ok(runbook.includes("Regions Financial (RF: 0,30 USD am 04.01.2027"));
  assert.ok(runbook.includes("Fifth Third (FITB: 0,42 USD am 15.01.2027"));
  assert.ok(runbook.includes("VICI Properties Inc. Declares Regular Quarterly Dividend"));
  assert.ok(runbook.includes("20261227210000_add_confirmed_january_february_2027_comcast_campbells_dividends.sql"));
  assert.ok(runbook.includes("Ex- und Record Date jeweils 14.12.2026"));
  assert.ok(runbook.includes("Regency Centers Reports Third Quarter 2026 Results and Increases Common Stock Dividend"));
  assert.ok(runbook.includes("company_dividend_status_events"));
  assert.ok(runbook.includes("FMC Corporation Suspends Quarterly Dividend to Reinforce Liquidity"));
  assert.ok(runbook.includes("FMC am 21.12.2026"));
  assert.ok(runbook.includes("reinstated"));
  assert.match(runbook, /KMB ist korrekt an der Nasdaq gelistet/);
  assert.match(runbook, /67 Unternehmen \/ 66 zukünftige Zahlungszeilen/);
  assert.match(runbook, /20261227150000_guard_implausible_recurring_dividend_yields\.sql/);
  assert.ok(runbook.includes("20261227200000_quarantine_untrusted_sec_per_share_dividend_facts.sql"));
  assert.ok(runbook.includes("SEC-Dividenden-Rohfakten"));
  assert.ok(runbook.includes("bleiben aber in `company_facts` unverändert"));
  assert.match(runbook, /91 Einträge insgesamt/);
  assert.match(runbook, /67 bereits remote registrierte Versionen/);
  assert.match(runbook, /91\/91 lokale SQL-Dateien und Remote-Einträge vorhanden/);
  assert.match(runbook, /Der Push muss genau die vierundzwanzig vorgeprüften Migrationen ausführen/);
});


test("Caterpillar ex-date correction is scoped to the confirmed February 2027 payment",()=>{
 const migration=fs.readFileSync(path.join(root,"supabase/migrations/20261226111500_correct_caterpillar_february_2027_ex_date.sql"),"utf8");
 assert.match(migration,/SET ex_date = DATE '2027-01-22'/);
 assert.match(migration,/a\.announcement_date = DATE '2026-12-15'/);
 assert.match(migration,/a\.record_date = DATE '2027-01-22'/);
 assert.match(migration,/a\.payment_date = DATE '2027-02-19'/);
 assert.match(migration,/a\.dividend_per_share = 1\.63/);
 assert.match(migration,/a\.ex_date IS DISTINCT FROM DATE '2027-01-22'/);
 assert.match(migration,/https:\/\/investors\.caterpillar\.com\/stock-info\/dividend-history\/default\.aspx/);
 assert.ok(runbook.includes("derselbe Datensatz (1,63 USD; Zahlung 19.02.2027) bleibt genau eine Zeile"));
 assert.ok(runbook.includes("ex_date = DATE '2027-01-22'"));
});


test("Pfizer's official dividend history supplies the confirmed January 2027 ex-date",()=>{
 const migration=fs.readFileSync(path.join(root,"supabase/migrations/20261227100000_add_confirmed_january_march_2027_pfe_psa_dividends.sql"),"utf8");
 assert.ok(migration.includes("('PFE', DATE '2026-12-10', DATE '2027-01-22', DATE '2027-01-22', DATE '2027-03-05',"));
 assert.ok(migration.includes("https://investors.pfizer.com/Investors/stock-dividend/dividend-split-history/default.aspx"));
 assert.ok(runbook.includes("Ex- und Record Date 22.01.2027"));
 assert.ok(runbook.includes("Bei PSA veröffentlichen die geprüften Quellen keinen Ex-Tag"));
});


test("Release-Runbook unterscheidet den letzten READY-Preview vom aktuellen Frontend-Head nach Vercel-Tageslimit", () => {
  assert.ok(runbook.includes("dpl_3j8wVbzD6wAJsPHhU7ZaemHX8kqU"));
  assert.ok(runbook.includes("a09e7ac9201f426f757a14d393183537c159bb3b"));
  assert.ok(runbook.includes("api-deployments-free-per-day"));
  assert.ok(runbook.includes("retryAfter=86400"));
  assert.ok(runbook.includes("wird ohne ausdrückliche Kostenfreigabe nicht angelegt"));
  assert.ok(runbook.includes("Production bleibt unverändert"));
});
