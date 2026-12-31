import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coverage = fs.readFileSync(
  path.join(root, "docs/dividend-calendar-coverage.md"),
  "utf8"
);
const q1DividendSeeds = fs.readFileSync(
  path.join(root, "supabase/migrations/20261226130000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql"),
  "utf8"
);
const calendarYear2027 = coverage.split("## Zusätzlich bestätigte Zahlungstermine im Kalenderjahr 2026")[0];
const calendarRows = calendarYear2027.split("\n").filter(line =>
  /^\|\s\d{2}\.\d{2}\.\s\|\s[A-Z.]+\s\|/.test(line)
);

test("Dividend calendar count matches the published 2027 payment rows", () => {
  assert.match(coverage, /66 Zahlungstermine für 2027 aus 66 Unternehmen/);
  assert.equal(calendarRows.length, 66);
});

test("2027 calendar tickers are unique and payment dates are chronological", () => {
  const tickers = calendarRows.map(line => line.split("|")[2].trim());
  assert.equal(new Set(tickers).size, tickers.length);

  const dateKeys = calendarRows.map(line => {
    const match = line.match(/^\|\s(\d{2})\.(\d{2})\./);
    assert.ok(match, "Invalid payment date in row: " + line);
    return Number(match[2]) * 100 + Number(match[1]);
  });
  assert.ok(dateKeys.every((value, index) => index === 0 || value >= dateKeys[index - 1]));
});

test("Previously seeded January-to-March 2027 dividends are all present in the public coverage calendar", () => {
  const expectedRows = [
    "| 04.01. | NKE | 0,41 USD | 01.12.2026 | 01.12.2026 |",
    "| 04.01. | RF | 0,30 USD | 01.12.2026 | – |",
    "| 05.01. | BBY | 0,96 USD | 15.12.2026 | – |",
    "| 11.01. | MO | 1,11 USD | 28.12.2026 | 28.12.2026 |",
    "| 15.01. | FITB | 0,42 USD | 31.12.2026 | – |",
    "| 15.01. | MDT | 0,72 USD | 23.12.2026 | 23.12.2026 |",
    "| 28.01. | BXP | 0,70 USD | 31.12.2026 | – |",
    "| 03.02. | LOW | 1,25 USD | 20.01.2027 | – |",
    "| 01.03. | AFL | 0,64 USD | 17.02.2027 | 17.02.2027 |",
    "| 05.01. | KMB | 1,28 USD | 04.12.2026 | – |",
    "| 31.01. | EIX | 0,93 USD | 07.01.2027 | – |",
    "| 01.02. | GIS | 0,61 USD | 11.01.2027 | – |",
    "| 12.02. | CLX | 1,25 USD | 27.01.2027 | – |",
    "| 16.02. | HRL | 0,295 USD | 11.01.2027 | – |",
    "| 03.03. | CAG | 0,175 USD | 26.01.2027 | – |",
    "| 04.03. | TJX | 0,48 USD | 11.02.2027 | – |"
  ];
  for (const row of expectedRows) assert.ok(calendarRows.includes(row), "Missing calendar row: " + row);
  for (const source of [
    "https://investors.nike.com/stock-info/dividends",
    "https://ir.regions.com/news-events/press-releases/news-details/2026/Regions-Financial-Corp--Declares-Quarterly-Common-and-Preferred-Stock-Dividends-99c582f64/default.aspx",
    "https://investors.bestbuy.com/News--Events/news/news-details/2026/Best-Buy-Announces-Regular-Quarterly-Cash-Dividend-bf0d2fad5/default.aspx",
    "https://investor.altria.com/press-releases/news-details/2026/Altria-Declares-Regular-Quarterly-Dividend-of-1-11-Per-Share/default.aspx",
    "https://ir.53.com/news/news-details/2026/Fifth-Third-Bancorp-Announces-Cash-Dividends-8693e4ba1/default.aspx",
    "https://investorrelations.medtronic.com/dividend-history",
    "https://investors.bxp.com/news-releases/news-release-details/bxp-declares-regular-quarterly-dividend-16",
    "https://corporate.lowes.com/newsroom/press-releases/lowes-companies-inc-declares-cash-dividend",
    "https://investors.aflac.com/stock/cash-dividend-history/default.aspx",
    "https://investor.tjx.com/news-releases/news-release-details/tjx-companies-inc-announces-quarterly-common-stock-dividend-78"
  ]) assert.ok(coverage.includes(source), "Missing issuer source: " + source);
});

test("Every prepared 2027 dividend seed is represented in the public coverage calendar", () => {
  const migrationDirectory = path.join(root, "supabase/migrations");
  const seededTickers = new Set();
  for (const filename of fs.readdirSync(migrationDirectory).filter(name => name.endsWith(".sql"))) {
    const sql = fs.readFileSync(path.join(migrationDirectory, filename), "utf8");
    const rows = sql.matchAll(/\(\s*'([A-Z.]{1,6})'\s*,\s*DATE\s*'[^']+'\s*,\s*(?:NULL::date|DATE\s*'[^']+')\s*,\s*DATE\s*'[^']+'\s*,\s*DATE\s*'(2027-\d{2}-\d{2})'/g);
    for (const match of rows) seededTickers.add(match[1]);
  }
  assert.equal(seededTickers.size, 54, "Expected 54 distinct 2027 dividend seed tickers across the migration history");
  const coveredTickers = new Set(calendarRows.map(line => line.split("|")[2].trim()));
  for (const ticker of seededTickers) {
    assert.ok(coveredTickers.has(ticker), "Prepared dividend seed missing from public calendar: " + ticker);
  }
});

test("American Tower's confirmed February payment and primary source are documented", () => {
  assert.ok(calendarRows.includes("| 01.02. | AMT | 1,79 USD | 29.12.2026 | – |"));
  assert.ok(coverage.includes("https://www.sec.gov/Archives/edgar/data/1053507/000105350726000175/exhibit9912026q4dividend.htm"));
});

test("Amphenol's confirmed January payment and primary source are documented", () => {
  assert.ok(calendarRows.includes("| 13.01. | APH | 0,15 USD | 22.12.2026 | – |"));
  assert.ok(calendarRows.includes("| 18.03. | MOS | 0,22 USD | 08.03.2027 | – |"));
  assert.ok(coverage.includes("https://investors.amphenol.com/news-and-events/news-details/2026/Amphenol-Reports-Record-Third-Quarter-2026-Results-and-Announces-Dividend-Increase-and-New-Stock-Repurchase-Program/default.aspx"));
  assert.ok(coverage.includes("https://investors.mosaicco.com/press-releases/news-details/2026/Mosaic-Announces-Quarterly-Dividend-of-0-22-Per-Share-d5a51834b/default.aspx"));
});

test("Air Products' confirmed February payment, ex-date and primary source are documented", () => {
  assert.ok(calendarRows.includes("| 08.02. | APD | 1,81 USD | 04.01.2027 | 04.01.2027 |"));
  assert.ok(coverage.includes("https://investors.airproducts.com/stock-information"));
});

test("Franklin Templeton's confirmed January payment and primary source are documented", () => {
  assert.ok(calendarRows.includes("| 08.01. | BEN | 0,34 USD | 30.12.2026 | – |"));
  assert.ok(coverage.includes("https://investors.franklintempleton.com/news-center/press-releases/press-release-details/2026/Franklin-Templeton-Inc--Announces-Quarterly-Dividend-7441857ed/default.aspx"));
});

test("Regency Centers' confirmed January payment and ex/record dates are documented", () => {
  assert.ok(calendarRows.includes("| 05.01. | REG | 0,80 USD | 14.12.2026 | 14.12.2026 |"));
  assert.ok(coverage.includes("https://investors.regencycenters.com/stock-information/dividends-splits"));
});

test("Comcast's confirmed January payment and primary sources are documented", () => {
  assert.ok(calendarRows.includes("| 27.01. | CMCSA | 0,33 USD | 06.01.2027 | – |"));
  assert.ok(coverage.includes("https://cmcsa.gcs-web.com/news-releases/news-release-details/comcast-declares-quarterly-dividend-57"));
  assert.ok(coverage.includes("https://www.cmcsa.com/stock-performance/dividends-and-stock-splits"));
});

test("Campbell's confirmed February payment and primary source are documented", () => {
  assert.ok(calendarRows.includes("| 08.02. | CPB | 0,25 USD | 14.01.2027 | – |"));
  assert.ok(coverage.includes("https://investor.thecampbellscompany.com/news-releases/news-release-details/campbells-company-declares-quarterly-dividend-5"));
});

test("Genuine Parts' confirmed January payment and primary sources are documented", () => {
  assert.ok(calendarRows.includes("| 05.01. | GPC | 1,0625 USD | 04.12.2026 | – |"));
  assert.ok(coverage.includes("https://www.genpt.com/2026-11-09-Genuine-Parts-Company-Declares-Regular-Quarterly-Dividend"));
  assert.ok(coverage.includes("https://www.genpt.com/dividends"));
});

test("McCormick's confirmed January payment and primary source are documented", () => {
  assert.ok(calendarRows.includes("| 11.01. | MKC | 0,51 USD | 28.12.2026 | – |"));
  assert.ok(coverage.includes("https://mccormickcorporation.gcs-web.com/node/34116"));
});

test("Federal Realty's confirmed January payment and explicit ex-date are documented", () => {
  assert.ok(calendarRows.includes("| 15.01. | FRT | 1,16 USD | 04.01.2027 | 04.01.2027 |"));
  assert.ok(coverage.includes("https://ir.federalrealty.com/dividend-information"));
  assert.ok(coverage.includes("https://ir.federalrealty.com/news-releases/news-release-details/federal-realty-investment-trust-reports-strong-third-quarter"));
});

test("VICI's confirmed January payment and both published dates are documented", () => {
  assert.ok(calendarRows.includes("| 07.01. | VICI | 0,46 USD | 16.12.2026 | 16.12.2026 |"));
  assert.ok(coverage.includes("https://investors.viciproperties.com/news-releases/news-release-details/vici-properties-inc-declares-regular-quarterly-dividend-25"));
  assert.ok(coverage.includes("https://investors.viciproperties.com/stock-information/dividend-tax-info"));
});

test("Unpublished ex-dates are not inferred from record dates", () => {
  assert.ok(calendarRows.includes("| 13.01. | APH | 0,15 USD | 22.12.2026 | – |"));
  assert.match(coverage, /Ein Ex-Tag wird nur gespeichert, wenn er in der überprüften Unternehmens- oder SEC-Quelle ausdrücklich genannt wird/);
  assert.match(coverage, /Ein fehlender Ex-Tag bleibt `NULL`/);
});


test("Caterpillar's official dividend history confirms the February ex-date",()=>{
 assert.ok(calendarRows.includes("| 19.02. | CAT | 1,63 USD | 22.01.2027 | 22.01.2027 |"));
 assert.ok(coverage.includes("https://investors.caterpillar.com/news/news-details/2026/Caterpillar-Inc--Maintains-Dividend/default.aspx"));
 assert.ok(coverage.includes("https://investors.caterpillar.com/stock-info/dividend-history/default.aspx"));
});


test("Pfizer's official dividend history confirms the March 2027 payment ex-date", () => {
  assert.ok(calendarRows.includes("| 05.03. | PFE | 0,43 USD | 22.01.2027 | 22.01.2027 |"));
  assert.ok(coverage.includes("https://investors.pfizer.com/Investors/stock-dividend/dividend-split-history/default.aspx"));
  assert.ok(coverage.includes("https://www.pfizer.com/print/pdf/node/563840"));
});


test("General Dynamics confirmed February payment is seeded into the database-backed calendar", () => {
  assert.ok(calendarRows.includes("| 05.02. | GD | 1,59 USD | 15.01.2027 | – |"));
  assert.ok(q1DividendSeeds.includes("('GD', DATE '2026-12-02', NULL::date, DATE '2027-01-15', DATE '2027-02-05'"));
  assert.ok(q1DividendSeeds.includes("1.59::numeric, 'USD', 'quarterly'"));
  assert.ok(q1DividendSeeds.includes("https://www.gd.com/news/press-release/general-dynamics-board-declares-dividend/"));
});
test("Abbott confirmed February payment is seeded into the database-backed calendar", () => {
  assert.ok(calendarRows.includes("| 16.02. | ABT | 0,67 USD | 15.01.2027 | – |"));
  assert.ok(q1DividendSeeds.includes("('ABT', DATE '2026-12-11', NULL::date, DATE '2027-01-15', DATE '2027-02-16'"));
  assert.ok(q1DividendSeeds.includes("0.67::numeric, 'USD', 'quarterly'"));
  assert.ok(q1DividendSeeds.includes("https://abbott.mediaroom.com/2026-12-11-Abbott-increases-quarterly-dividend-for-55th-consecutive-year"));
});

test("Abbott confirmed February payment and primary source are documented", () => {
  assert.ok(calendarRows.includes("| 16.02. | ABT | 0,67 USD | 15.01.2027 | – |"));
  assert.ok(coverage.includes("https://abbott.mediaroom.com/2026-12-11-Abbott-increases-quarterly-dividend-for-55th-consecutive-year"));
});

test("The current readiness summary stays aligned with calendar coverage and prepared migrations", () => {
  const readiness = fs.readFileSync(
    path.join(root, "docs/project-readiness-audit.md"),
    "utf8"
  );
  assert.match(readiness, /siebzehn Dividendenseeds, die 24-teilige Release-Vorbereitung/);
  assert.match(readiness, /66 bestätigte Zahlungstermine für 2027 aus 66 Unternehmen/);
  assert.match(readiness, /siebzehn Seeds ergänzen 33 Unternehmen und 33 Zahlungen/);
  assert.match(readiness, /33 Titel aus den siebzehn Seed-Migrationen[^.]+\(33\/33\)/);
  assert.match(readiness, /91 SQL-Dateien mit eindeutigen Versionsnummern/);
  assert.match(readiness, /alle 67 besitzen nun eine lokale Quelldatei/);
  assert.match(readiness, /24 vorbereitete Release-Migrationen/);
});
