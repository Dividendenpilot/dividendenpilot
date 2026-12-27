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
const calendarYear2027 = coverage.split("## Zusätzlich bestätigte Zahlungstermine im Kalenderjahr 2026")[0];
const calendarRows = calendarYear2027.split("\n").filter(line =>
  /^\|\s\d{2}\.\d{2}\.\s\|\s[A-Z.]+\s\|/.test(line)
);

test("Dividend calendar count matches the published 2027 payment rows", () => {
  assert.match(coverage, /46 Zahlungstermine für 2027 aus 46 Unternehmen/);
  assert.equal(calendarRows.length, 46);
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
