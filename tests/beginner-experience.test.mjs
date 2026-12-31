import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i)?.[1] || "";

test("New visitors get a clear three-step entry point without needing an account", () => {
  const start = html.indexOf('id="beginnerStartHeading"');
  const calculator = html.indexOf('id="rechner"');
  assert.ok(start >= 0 && calculator > start, "beginner entry should appear before the calculator");
  assert.match(html, /id="beginnerStartHeading">Neu bei Dividendenpilot\?/);
  assert.match(html, /Ohne Registrierung nutzbar/);
  assert.match(html, /href="#rechner">Zum Dividendenrechner/);
  assert.match(html, /href="#aktienfinder">Zur Aktienanalyse/);
  assert.match(html, /href="#dividendenkalender">Zum Dividendenkalender/);
  assert.match(html, /Dein persönliches Depot bleibt in diesem Browser/);
});

test("The stock universe is described honestly as a curated 200-stock starting universe", () => {
  assert.match(html, /Startuniversum mit derzeit 200 überwiegend US-amerikanischen Aktien/);
  assert.doesNotMatch(html, /Suche aus tausenden Wertpapieren/);
});

test("Calculator inputs explain the meaning of the assumptions in plain German", () => {
  assert.match(html, /Der heutige Wert deiner Anlagen – nicht die Summe deiner Einzahlungen/);
  assert.match(html, /4 % bedeutet rechnerisch etwa 4 € Jahresdividende je 100 € Anlagewert/);
  assert.match(html, /Wie viel du jeden Monat zusätzlich investieren möchtest/);
  assert.match(html, /Brutto heißt: vor Steuern und Abgaben/);
  assert.match(html, /Vereinfachte Planungsannahme, keine persönliche Steuerberechnung/);
  assert.match(html, /id="yield" type="number"/);
});

test("Calculator results explain gross/net values and the limits of the projection", () => {
  assert.match(html, /<summary>Wie liest du das Ergebnis\?<\/summary>/);
  assert.match(html, /eine vereinfachte Schätzung aus Depotwert und angenommener Rendite/);
  assert.match(html, /Freibetrag, Vorabpauschale, Quellensteuer, Gebühren und Kursschwankungen sind nicht berücksichtigt/);
  assert.match(html, /gleichbleibende Dividendenrendite/);
  assert.match(html, /In der Realität können Kurse und Ausschüttungen steigen oder fallen/);
});

test("Screener terms explain annualized yield, P/E, missing data and high-yield risk", () => {
  assert.match(html, /Dividendenrendite und KGV einfach erklärt/);
  assert.match(html, /Eine hohe Rendite kann auch entstehen, weil der Aktienkurs stark gefallen ist/);
  assert.match(html, /Ein niedriges KGV kann günstig wirken, aber auch auf Probleme oder sinkende Gewinne hindeuten/);
  assert.match(html, /Fehlende Daten werden nicht als 0 % ausgegeben/);
});

test("The public calendar is clearly labeled as partial and never implies an unannounced dividend", () => {
  assert.match(html, /noch nicht vollständig für alle 200 enthaltenen Unternehmen/);
  assert.match(html, /Ein leerer Kalendertag bedeutet weder „keine Dividende“ noch „kein Anspruch“/);
});

test("The glossary explains TTM, annualization, ex-date, payment date and REIT metrics", () => {
  assert.match(html, /Die wichtigsten Begriffe/);
  assert.match(html, /Trailing Twelve Months/);
  assert.match(html, /annualisierte laufende Rate/);
  assert.match(html, /Am <strong>Ex-Tag<\/strong>/);
  assert.match(html, /Der <strong>Zahltag<\/strong>/);
  assert.match(html, /<strong>AFFO<\/strong>/);
  assert.match(html, /keine persönliche Anlageberatung/);
});

test("Beginner guidance remains responsive and keyboard-operable", () => {
  assert.match(css, /\.beginner-start-grid\{display:grid/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /\.beginner-step a:hover/);
  assert.match(css, /\.beginner-details summary/);
  assert.match(css, /:focus-visible\{outline:3px solid/);
  assert.match(html, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(html, /scroll-behavior:auto!important/);
  assert.match(html, /transition-duration:\.01ms!important/);
  const links = [...html.matchAll(/<a\b([^>]*)href="#([^"]+)"([^>]*)>/g)];
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  for (const link of links) assert.ok(ids.has(link[2]), "missing target for #" + link[2]);
});


test("First-time visitors can run example searches with one tap", () => {
  assert.match(html, /aria-label="Beispielsuchen"/);
  assert.match(html, /data-search-example="Microsoft"/);
  assert.match(html, /data-search-example="VICI"/);
  assert.ok(html.includes(`data-search-example="Coca">Coca-Cola</button>`));
  assert.match(html, /querySelectorAll\("\[data-search-example\]"/);
  assert.match(html, /button\.dataset\.searchExample/);
  assert.match(html, /\$\("securitySearch"\)\.value = button\.dataset\.searchExample/);
});


test("CSV import explains preview, confirmation and local-only processing", () => {
  assert.match(html, /So funktioniert der CSV-Import in drei Schritten/);
  assert.match(html, /CSV analysieren/);
  assert.match(html, /Erst mit „Portfolio übernehmen“ werden die Buchungen lokal gespeichert/);
  assert.match(html, /Du kannst den Import vor der Übernahme abbrechen/);
  assert.match(html, /Die Datei selbst wird nicht an unseren Server gesendet/);
});

test("Manual holdings and backups explain when and how to use them safely", () => {
  assert.match(html, /Das ist auch ohne CSV möglich/);
  assert.match(html, /Wann sollte ich einen Bestand manuell festlegen\?/);
  assert.match(html, /Der manuelle Bestand ersetzt nur die Menge dieses Wertpapiers/);
  assert.match(html, /Die JSON-Datei ist nicht verschlüsselt/);
  assert.match(html, /Lokales Portfolio ersetzen/);
});


test("Company analysis offers beginner explanations for its main financial terms", () => {
  assert.match(html, /Kennzahlen einfach erklärt/);
  assert.match(html, /\["EPS und KGV", "EPS ist der Gewinn je Aktie/);
  assert.match(html, /\["Datenstatus aktuell", "Die Quelle stuft den erfassten Datenbestand als aktuell ein/);
  assert.match(html, /\["FFO und AFFO", "Bei Immobiliengesellschaften ergänzen diese Kennzahlen/);
});

test("The calculator labels its output as an estimate rather than an actual dividend payment", () => {
  assert.match(html, /Geschätzte Brutto-Ausschüttung \/ Monat/);
  assert.doesNotMatch(html, /Aktuelle Dividende \/ Monat/);
});


test("The calculator lets users restore the original example scenario", () => {
  assert.match(html, /id="resetCalculatorExample"/);
  assert.match(html, /Zurück zu den Beispielwerten/);
  assert.match(html, /id="calculatorFields"/);
  assert.match(html, /\$\("resetCalculatorExample"\)\.addEventListener\("click"/);
  for (const [field, value] of [["capital", "62000"], ["yield", "4.5"], ["saving", "2000"], ["goal", "2000"], ["return", "6"], ["tax", "26.375"]]) {
    assert.match(html, new RegExp(field + ': "' + value + '"'));
  }
  assert.match(html, /Object\.entries\(exampleValues\)/);
  assert.match(html, /calc\(\);/);
});


test("Example searches clear previous filters so the sample always works", () => {
  const start = html.indexOf('document.querySelectorAll("[data-search-example]")');
  const end = html.indexOf('$("searchButton").addEventListener("click", searchSecurities)', start);
  const handler = html.slice(start, end);
  assert.ok(start >= 0 && end > start);
  for (const selector of ["sectorFilter", "industryFilter", "minDividendYield", "minPeRatio", "maxPeRatio"]) {
    assert.match(handler, new RegExp('\\$\\("' + selector + '"\\)\\.value = ""'));
  }
  assert.match(handler, /searchSort/);
  assert.match(handler, /currentSearchSort = "relevance"/);
  assert.match(handler, /searchSecurities\(\)/);
});


test("The glossary explains SEC as the source of delayed company filings", () => {
  assert.match(html, /Was sind SEC-Berichte\?/);
  assert.match(html, /US-Börsenaufsicht/);
  assert.match(html, /Diese Angaben stammen aus Berichten und sind deshalb nicht in Echtzeit/);
});


test("Keyboard users can skip the navigation and jump to the main content", () => {
  assert.match(html, /class="skip-link" href="#mainContent">Zum Inhalt springen/);
  assert.match(html, /<main id="mainContent">/);
  assert.match(css, /\.skip-link:focus\{transform:translateY\(0\)/);
  assert.match(css, /\.skip-link\{position:fixed/);
});


test("Company data quality is presented as separate understandable status cards", () => {
  assert.match(html, /data-quality-grid/);
  assert.match(html, /data-quality-card/);
  assert.match(html, /Aktuell eingeordnet/);
  assert.match(html, /Teilweise verfügbar/);
  assert.match(html, /Status nicht dokumentiert/);
  assert.match(html, /Die Datenquelle stuft den erfassten Datenbestand als aktuell ein/);
  assert.match(html, /Fehlende Kennzahlen sind deshalb nicht automatisch als Nullwert/);
  assert.ok(html.includes(".data-quality-grid{display:grid"));
  assert.ok(html.includes("@media(max-width:700px){.data-quality-grid{grid-template-columns:1fr"));
});


test("The portfolio privacy note explains local device storage and regular backups", () => {
  assert.match(html, /Dein Portfolio wird auf diesem Gerät in diesem Browser gespeichert/);
  assert.match(html, /Wenn du Browserdaten oder den Website-Speicher löschst, kann das Portfolio verloren gehen/);
  assert.match(html, /Erstelle deshalb regelmäßig ein Backup und bewahre es sicher auf/);
  assert.match(html, /Die JSON-Datei ist nicht verschlüsselt/);
});


test("An empty stock search gives concrete next steps instead of a dead end", () => {
  assert.match(html, /Keine passenden Wertpapiere gefunden\. Prüfe die Schreibweise, versuche einen kürzeren Suchbegriff/);
  assert.match(html, /klicke oben auf ein Beispiel, um die Filter zurückzusetzen/);
});


test("The calculator separates dividend yield from total return", () => {
  assert.match(html, /Dividendenrendite und Gesamtrendite/);
  assert.match(html, /Die Dividendenrendite beschreibt nur die Ausschüttung im Verhältnis zum Depotwert/);
  assert.match(html, /Die Gesamtrendite umfasst zusätzlich Kursveränderungen/);
  assert.match(html, /Eine Gesamtrendite von 6 % bedeutet deshalb nicht automatisch 6 % Dividendenrendite/);
});


test("The broker CSV guide gives current paths and distinguishes CSV from PDF statements", () => {
  assert.match(html, /Trade Republic: in der App Profil → „Kontoauszüge“ → „Transaktionsexport“/);
  assert.match(html, /den Zeitraum möglichst auf „Seit Kontoeröffnung“ setzen und die CSV erstellen bzw\. teilen/);
  assert.match(html, /Der normale Kontoauszug als PDF ist nicht die Importdatei/);
  assert.match(html, /Scalable Capital: manueller CSV-Export ist laut Anbieter für PRIME\+ verfügbar/);
  assert.match(html, /Bereich „Transaktionen“ in App oder Web und nutze dort den CSV-Export/);
  assert.match(html, /die Menüführung kann sich je nach Version ändern/);
});


test("The calculator explains the default German capital-income tax assumption and its exclusions", () => {
  assert.match(html, /voreingestellte Wert von 26,375 %/);
  assert.match(html, /25 % Kapitalertragsteuer plus Solidaritätszuschlag/);
  assert.match(html, /ohne Kirchensteuer/);
  assert.ok(html.includes("Der Sparer-Pauschbetrag (derzeit 1.000 € bzw. 2.000 € bei Zusammenveranlagung), Freistellungsauftrag, Quellensteuer, Verlustverrechnung"));
});


test("The calculator starts with the documented example scenario", () => {
  for (const [field, value] of [["capital", "62000"], ["yield", "4.5"], ["saving", "2000"], ["goal", "2000"], ["return", "6"], ["tax", "26.375"]]) {
    const fieldStart = html.indexOf('id="' + field + '"');
    const fieldEnd = html.indexOf("</div>", fieldStart);
    assert.ok(fieldStart >= 0 && fieldEnd > fieldStart, "missing calculator field " + field);
    assert.ok(html.slice(fieldStart, fieldEnd).includes('value="' + value + '"'), "wrong default for " + field);
  }
});


test("The CSV help links directly to the brokers' official export instructions", () => {
  assert.match(html, /Trade Republic: Transaktionsexport \(Video\)/);
  assert.match(html, /Scalable Capital: CSV-Export \(Hilfe\)/);
  assert.ok(html.includes('href="https://www.youtube.com/watch?v=JYUAaoFqKUQ"'));
  assert.ok(html.includes('href="https://help.scalable.capital/kontoverwaltung-f3197dc7/kann-ich-informationen-zu-meinen-transaktionen-exportier-4c3e0a38?'));
});


test("The calculator explains when monthly savings enter the projection", () => {
  assert.match(html, /Die monatliche Sparrate wird jeweils am Monatsende eingerechnet/);
  assert.match(html, /die Gesamtrendite wird monatlich aus deiner Jahresannahme umgerechnet/);
});


test("The privacy note clearly says local browser portfolio storage is not encrypted", () => {
  assert.match(html, /Der lokale Browser-Speicher ist nicht zusätzlich verschlüsselt/);
  assert.match(html, /keine automatische Synchronisierung/);
  assert.match(html, /kann das Portfolio verloren gehen/);
});


test("An empty personal portfolio gives concrete first steps", () => {
  assert.match(html, /Hier ist noch nichts eingetragen/);
  assert.match(html, /eine CSV von Trade Republic oder Scalable Capital analysieren/);
  assert.match(html, /unter „Manuell hinzufügen“ ein Wertpapier auswählen/);
  assert.match(html, /Erst nach der Vorschau wird dein Depot lokal gespeichert/);
});
