import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

const helperStart = html.indexOf("function normalizeIsin(");
const helperEnd = html.indexOf("function formatPortfolioQuantity(", helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart,
  "Portfolio-Hilfsfunktionen müssen im erwarteten Bereich von index.html stehen.");
const helperSource = html.slice(helperStart, helperEnd);

const sandbox = { portfolioDirectory: [], MAX_PORTFOLIO_SHARES: 1000000000000 };
vm.createContext(sandbox);
vm.runInContext(
  helperSource + "\nglobalThis.portfolioTestApi = {" +
    "normalizeIsin, normalizeTicker, normalizeSecurityName, normalizePortfolioSecurityCache, mergePortfolioSecurityCache, " +
    "portfolioSecurityFromSearchResult, isSafePortfolioResolverMatch, makePortfolioMappingKey, " +
    "buildDirectoryIndexes, resolvePortfolioSecurity, samePortfolioMap, hasPortfolioImportChanges, parseCsvRecords, csvNumber, csvDate, " +
    "nextFallbackTradeOccurrence, makeImportedTrade, parseTradeRepublicCsv, parseScalableCapitalCsv, parseBrokerCsv, " +
    "buildPortfolioPositions, validatePortfolioSnapshot, createPortfolioBackup, parsePortfolioBackup, getPortfolioImportNoticeCounts" +
  "};",
  sandbox,
  { filename: "index.html:portfolio-helpers" }
);
const api = sandbox.portfolioTestApi;

const resolverStart = html.indexOf("async function resolvePortfolioSecurities(");
const resolverEnd = html.indexOf("async function searchPortfolioSecurities(", resolverStart);
assert.ok(resolverStart >= 0 && resolverEnd > resolverStart,
  "Portfolio-Resolver muss im erwarteten Frontend-Abschnitt vorhanden sein.");
const resolverSource = html.slice(resolverStart, resolverEnd);

function loadResolverApi(rpc) {
  const resolverSandbox = {
    portfolioDirectory: [],
    supabaseClient: { rpc },
    console
  };
  vm.createContext(resolverSandbox);
  vm.runInContext(
    helperSource + resolverSource +
      "\nglobalThis.resolverTestApi = { resolvePortfolioSecurities, makePortfolioMappingKey };",
    resolverSandbox,
    { filename: "index.html:portfolio-resolver" }
  );
  return resolverSandbox.resolverTestApi;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

const vici = {
  security_id: "security-vici",
  company_id: "company-vici",
  ticker: "VICI",
  isin: "US9256521090",
  company_name: "VICI Properties Inc.",
  security_name: "VICI Properties",
  exchange: "NYSE"
};
const aapl = {
  security_id: "security-aapl",
  company_id: "company-aapl",
  ticker: "AAPL",
  isin: "US0378331005",
  company_name: "Apple Inc.",
  security_name: "Apple",
  exchange: "Nasdaq"
};
api.setPortfolioDirectory = rows => { sandbox.portfolioDirectory = rows; };

test("das vollständige Inline-JavaScript ist syntaktisch gültig", () => {
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const inlineScripts = scriptTags
    .filter(match => !/\bsrc\s*=/.test(match[1]))
    .map(match => match[2])
    .filter(source => source.trim());
  assert.ok(inlineScripts.length > 0);
  inlineScripts.forEach((source, index) => {
    assert.doesNotThrow(
      () => new vm.Script(source, { filename: `index.html:inline-${index + 1}` })
    );
  });
});


test("Depot-CSV-Vorschau zählt separat erklärte Kapitalmaßnahmen und DELIVERY-Zeilen nicht doppelt", () => {
  const tradeRepublic = api.getPortfolioImportNoticeCounts({
    ignored: 3,
    unsupported: 1,
    corporateActions: 1,
    transferReceipts: 1,
    otherDeliveryEntries: 1
  });
  assert.deepEqual(plain(tradeRepublic), { ignored: 2, unsupported: 0 });

  const scalable = api.getPortfolioImportNoticeCounts({
    ignored: 0,
    unsupported: 3,
    corporateActions: 1,
    transferReceipts: 0,
    otherDeliveryEntries: 0
  });
  assert.deepEqual(plain(scalable), { ignored: 0, unsupported: 2 });

  const ordinaryUnsupported = api.getPortfolioImportNoticeCounts({
    ignored: 1,
    unsupported: 2,
    corporateActions: 0,
    otherDeliveryEntries: 0
  });
  assert.deepEqual(plain(ordinaryUnsupported), { ignored: 1, unsupported: 2 });

  assert.match(html, /const noticeCounts = getPortfolioImportNoticeCounts\(state\.parsed\)/);
  assert.match(html, /if \(noticeCounts\.ignored\)/);
  assert.match(html, /if \(noticeCounts\.unsupported\)/);
});

test("Depot-Backup-Oberfläche besitzt eindeutige IDs und alle Bedienelemente", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual(duplicates, []);
  const requiredIds = [
    "portfolioBackupExportButton",
    "portfolioBackupFile",
    "portfolioBackupAnalyzeButton",
    "portfolioBackupStatus",
    "portfolioBackupPreview",
    "portfolioBackupTransactions",
    "portfolioBackupMappings",
    "portfolioBackupOverrides",
    "portfolioBackupDate",
    "portfolioBackupPreviewNote",
    "portfolioBackupRestoreButton",
    "portfolioBackupCancelButton",
    "portfolioCurrentNegative",
    "portfolioPreviewNegative"
  ];
  requiredIds.forEach(id => assert.ok(ids.includes(id), "Fehlendes Element: " + id));
  [
    "portfolioBackupExportButton",
    "portfolioBackupAnalyzeButton",
    "portfolioBackupRestoreButton",
    "portfolioBackupCancelButton"
  ].forEach(id => assert.ok(html.includes('$( "' + id + '" )') ||
    html.includes('$("' + id + '")'), "Kein Event-Handler/Selector für " + id));
});

test("CSV-Parser verarbeitet Semikolon, Anführungszeichen und Zeilenumbrüche in Feldern", () => {
  const parsed = plain(api.parseCsvRecords(
    'date;name;note\r\n2026-01-02;"VICI; Properties";"Kauf ""Sparplan""\nmonatlich"\r\n'
  ));
  assert.equal(parsed.delimiter, ";");
  assert.deepEqual(parsed.records, [{
    date: "2026-01-02",
    name: "VICI; Properties",
    note: 'Kauf "Sparplan"\nmonatlich'
  }]);
});

test("CSV-Parser weist nicht geschlossene Anführungszeichen zurück", () => {
  assert.throws(
    () => api.parseCsvRecords('date,name\n2026-01-02,"VICI Properties\n'),
    /nicht geschlossenes Anführungszeichen/
  );
});

test("CSV-Parser weist leere und doppelte Spaltenüberschriften zurück", () => {
  assert.throws(() => api.parseCsvRecords("date,,shares\n2026-01-01,x,1"), /leere Spaltenüberschrift/);
  assert.throws(() => api.parseCsvRecords("date,date\n2026-01-01,2026-01-02"), /doppelte Spaltenüberschriften/);
});

test("Zahlen werden mit deutschem und englischem Dezimaltrennzeichen erkannt", () => {
  assert.equal(api.csvNumber("1.234,56"), 1234.56);
  assert.equal(api.csvNumber("1,234.56"), 1234.56);
  assert.equal(api.csvNumber("0,375"), 0.375);
  assert.equal(api.csvNumber("-2.5"), -2.5);
  assert.ok(Number.isNaN(api.csvNumber("")));
});

test("CSV-Daten werden validiert und unmögliche Kalendertage abgelehnt", () => {
  assert.equal(api.csvDate("2026-03-18T10:15:00Z"), "2026-03-18");
  assert.equal(api.csvDate("18.03.2026, 10:15"), "2026-03-18");
  assert.equal(api.csvDate("29.02.2024"), "2024-02-29");
  assert.equal(api.csvDate("29.02.2025"), "");
  assert.equal(api.csvDate("2026-02-31"), "");
});

test("Trade-Republic-Import bildet Käufe, Verkäufe und Kapitalmaßnahmen getrennt ab", () => {
  const csv = [
    "date,category,type,symbol,name,shares,price,amount,transaction_id",
    "2026-01-10,TRADING,BUY,VICI,VICI Properties,2,30.00,60.00,tr-buy-1",
    "2026-02-10,TRADING,SELL,VICI,VICI Properties,0.5,32.00,16.00,tr-sell-1",
    "2026-02-11,DIVIDEND,CASH,VICI,VICI Properties,0,0,0,tr-div-1",
    "2026-02-12,CORPORATE_ACTION,SHARES,VICI,VICI Properties,0,0,0,tr-split-1"
  ].join("\n");
  const parsed = api.parseBrokerCsv(csv, "trade_republic");
  assert.equal(parsed.trades.length, 2);
  assert.equal(parsed.trades[0].sharesDelta, 2);
  assert.equal(parsed.trades[1].sharesDelta, -0.5);
  assert.equal(parsed.ignored, 2);
  assert.equal(parsed.corporateActions, 1);
  assert.equal(parsed.trades[0].id, "trade_republic:tr-buy-1");
});

test("Scalable-Capital-Import erkennt deutsche Buchungstypen und Dezimalkommas", () => {
  const csv = [
    "date;type;isin;description;shares;reference;status;assettype",
    "2026-01-10;KAUF;US9256521090;VICI Properties;1,5;sc-buy-1;EXECUTED;SECURITY",
    "2026-02-10;VERKAUF;US9256521090;VICI Properties;0,25;sc-sell-1;AUSGEFÜHRT;WERTPAPIER",
    "2026-02-12;KAUF;US9256521090;VICI Properties;1;sc-pending;PENDING;SECURITY"
  ].join("\n");
  const parsed = api.parseBrokerCsv(csv, "scalable_capital");
  assert.equal(parsed.trades.length, 2);
  assert.equal(parsed.trades[0].sharesDelta, 1.5);
  assert.equal(parsed.trades[1].sharesDelta, -0.25);
  assert.equal(parsed.ignored, 1);
  assert.equal(parsed.trades[0].isin, "US9256521090");
  assert.throws(() => api.parseBrokerCsv(csv, "unknown"), /Unbekannter Broker/);
});

test("Importvorschau erkennt Änderungen an Zuordnungen auch ohne neue Buchungen", () => {
  const current = {
    manualMappings: { "isin:US9256521090": "security-vici" },
    manualOverrides: { "security-vici": 4 }
  };
  assert.equal(api.hasPortfolioImportChanges({
    newTrades: [],
    manualMappings: { "isin:US9256521090": "security-vici" },
    manualOverrides: { "security-vici": 4 }
  }, current), false);

  assert.equal(api.hasPortfolioImportChanges({
    newTrades: [],
    manualMappings: { "isin:US9256521090": "security-aapl" },
    manualOverrides: { "security-vici": 4 }
  }, current), true);

  assert.equal(api.hasPortfolioImportChanges({
    newTrades: [],
    manualMappings: { "isin:US9256521090": "security-vici" },
    manualOverrides: { "security-vici": 0 }
  }, current), true);

  assert.equal(api.hasPortfolioImportChanges({
    newTrades: [{ id: "new-trade" }],
    manualMappings: current.manualMappings,
    manualOverrides: current.manualOverrides
  }, current), true);
  assert.match(html, /disabled = !hasPendingChanges/);
  assert.match(html, /Zuordnungen übernehmen/);
});

test("Depotzuordnung bevorzugt eindeutige ISIN und behandelt mehrdeutige Ticker vorsichtig", () => {
  api.setPortfolioDirectory([vici, aapl]);
  const indexes = api.buildDirectoryIndexes();
  const byIsin = api.resolvePortfolioSecurity(
    { isin: "US9256521090", ticker: "", securityName: "Unbekannt" },
    {}, indexes
  );
  assert.equal(byIsin.security_id, "security-vici");
  const byTicker = api.resolvePortfolioSecurity(
    { isin: "", ticker: "AAPL", securityName: "Apple Inc." },
    {}, indexes
  );
  assert.equal(byTicker.security_id, "security-aapl");

  api.setPortfolioDirectory([vici, { ...aapl, ticker: "VICI", isin: "" }]);
  const ambiguous = api.resolvePortfolioSecurity(
    { isin: "", ticker: "VICI", securityName: "Not Listed" },
    {}, api.buildDirectoryIndexes()
  );
  assert.equal(ambiguous, null);
});

test("unbekannte oder mehrdeutige stärkere Kennungen verhindern unsichere Ticker- und Namenszuordnung", () => {
  api.setPortfolioDirectory([vici, aapl]);
  const indexes = api.buildDirectoryIndexes();

  const unknownIsin = api.resolvePortfolioSecurity(
    { isin: "US9999999999", ticker: "VICI", securityName: "VICI Properties Inc." },
    {}, indexes
  );
  assert.equal(unknownIsin, null);

  const visibleButUnmapped = plain(api.buildPortfolioPositions([{
    id: "unknown-isin-buy",
    provider: "trade_republic",
    isin: "US9999999999",
    ticker: "VICI",
    securityName: "VICI Properties Inc.",
    sharesDelta: 3
  }], {}, {}));
  assert.equal(visibleButUnmapped.length, 1);
  assert.equal(visibleButUnmapped[0].security, null);
  assert.equal(visibleButUnmapped[0].quantity, 3);

  api.setPortfolioDirectory([
    vici,
    { ...aapl, isin: "US9256521090", ticker: "AAPL" }
  ]);
  const ambiguousIsin = api.resolvePortfolioSecurity(
    { isin: "US9256521090", ticker: "VICI", securityName: "VICI Properties Inc." },
    {}, api.buildDirectoryIndexes()
  );
  assert.equal(ambiguousIsin, null);

  api.setPortfolioDirectory([
    vici,
    { ...aapl, ticker: "VICI", company_name: "Another Company", security_name: "Another Security" }
  ]);
  const ambiguousTicker = api.resolvePortfolioSecurity(
    { isin: "", ticker: "VICI", securityName: "VICI Properties Inc." },
    {}, api.buildDirectoryIndexes()
  );
  assert.equal(ambiguousTicker, null);
});

test("manuelle Zuordnung kann eine unbekannte ISIN bewusst einem Wertpapier zuweisen", () => {
  api.setPortfolioDirectory([vici]);
  const resolved = api.resolvePortfolioSecurity(
    { isin: "US9999999999", ticker: "OTHER", securityName: "Unknown Security" },
    { "isin:US9999999999": "security-vici" },
    api.buildDirectoryIndexes()
  );
  assert.equal(resolved.security_id, "security-vici");
});

test("manuelle Zuordnungen und Bestandskorrekturen haben Vorrang vor CSV-Summen", () => {
  api.setPortfolioDirectory([vici, aapl]);
  const transactions = [
    { id:"buy-1", provider:"trade_republic", isin:"US9256521090", ticker:"VICI", securityName:"VICI", sharesDelta:5 },
    { id:"sell-1", provider:"trade_republic", isin:"US9256521090", ticker:"VICI", securityName:"VICI", sharesDelta:-2 }
  ];
  const positions = plain(api.buildPortfolioPositions(transactions, {}, {}));
  assert.equal(positions.length, 1);
  assert.equal(positions[0].quantity, 3);
  assert.equal(positions[0].security.ticker, "VICI");
  const corrected = plain(api.buildPortfolioPositions(transactions, {}, { "security-vici": 4.25 }));
  assert.equal(corrected[0].quantity, 4.25);
});

test("unvollständige Verkaufshistorien bleiben als negativer Bestand sichtbar", () => {
  api.setPortfolioDirectory([vici]);
  const positions = plain(api.buildPortfolioPositions([
    { id:"sell-only", provider:"trade_republic", isin:"US9256521090", ticker:"VICI", securityName:"VICI", sharesDelta:-2 }
  ], {}, {}));
  assert.equal(positions.length, 1);
  assert.equal(positions[0].quantity, -2);
  assert.equal(positions[0].security.security_id, "security-vici");
});

test("Portfolio-Backup exportiert alle lokalen Daten in einem versionierten Format", () => {
  const snapshot = {
    version:1,
    transactions:[{
      id:"trade_republic:123",
      provider:"trade_republic",
      reference:"123",
      date:"2026-01-02",
      isin:"US9256521090",
      ticker:"VICI",
      securityName:"VICI Properties",
      type:"BUY",
      sharesDelta:2
    }],
    manualMappings:{"ticker:VICI":"000d156b-9c1d-4b53-bdca-d165511a3941"},
    manualOverrides:{"00104415-3c79-415e-af4a-cce3b899afe6":3.5},
    updatedAt:"2026-01-03T10:00:00.000Z"
  };
  const backup = plain(api.createPortfolioBackup(snapshot));
  assert.equal(backup.format, "dividendenpilot-portfolio");
  assert.equal(backup.formatVersion, 1);
  assert.equal(backup.portfolio.transactions.length, 1);
  assert.equal(backup.portfolio.manualMappings["ticker:VICI"], "000d156b-9c1d-4b53-bdca-d165511a3941");
  assert.equal(backup.portfolio.manualOverrides["00104415-3c79-415e-af4a-cce3b899afe6"], 3.5);
});

test("Portfolio-Backup stellt gültige Daten vollständig wieder her", () => {
  const envelope = {
    format:"dividendenpilot-portfolio",
    formatVersion:1,
    exportedAt:"2026-01-03T10:00:00.000Z",
    portfolio:{
      version:1,
      transactions:[{
        id:"scalable_capital:1",
        provider:"scalable_capital",
        reference:"1",
        date:"2026-01-02",
        isin:"US9256521090",
        ticker:"VICI",
        securityName:"VICI",
        type:"KAUF",
        sharesDelta:1.75
      }],
      manualMappings:{},
      manualOverrides:{"000d156b-9c1d-4b53-bdca-d165511a3941":4},
      updatedAt:"2026-01-03T10:00:00.000Z"
    }
  };
  const restored = plain(api.parsePortfolioBackup(JSON.stringify(envelope)));
  assert.equal(restored.transactions[0].sharesDelta, 1.75);
  assert.equal(restored.manualOverrides["000d156b-9c1d-4b53-bdca-d165511a3941"], 4);
  assert.equal(restored.updatedAt, "2026-01-03T10:00:00.000Z");
});

test("Portfolio-Backup lehnt falsche Formate, doppelte Buchungen und fehlerhafte Bestände ab", () => {
  assert.throws(
    () => api.parsePortfolioBackup(JSON.stringify({format:"other",formatVersion:1,portfolio:{}})),
    /kein unterstütztes/
  );
  const invalid = {
    format:"dividendenpilot-portfolio",
    formatVersion:1,
    portfolio:{
      version:1,
      transactions:[{
        id:"duplicate",
        provider:"trade_republic",
        date:"2026-02-31",
        isin:"",
        ticker:"VICI",
        securityName:"VICI",
        type:"BUY",
        sharesDelta:1
      }],
      manualMappings:{},
      manualOverrides:{"security-vici":-1}
    }
  };
  assert.throws(() => api.parsePortfolioBackup(JSON.stringify(invalid)), /ungültiges Datum/);
  invalid.portfolio.transactions[0].date = "2026-02-28";
  invalid.portfolio.transactions.push({ ...invalid.portfolio.transactions[0] });
  assert.throws(() => api.parsePortfolioBackup(JSON.stringify(invalid)), /doppelte Kennung/);
});

test("Portfolio-Backup akzeptiert nur echte UUIDs für manuelle Wertpapier-IDs", () => {
  const valid = {
    version:1,
    transactions:[],
    manualMappings:{"ticker:VICI":"000d156b-9c1d-4b53-bdca-d165511a3941"},
    manualOverrides:{"00104415-3c79-415e-af4a-cce3b899afe6":1}
  };
  assert.equal(api.validatePortfolioSnapshot(valid).manualOverrides["00104415-3c79-415e-af4a-cce3b899afe6"], 1);
  assert.throws(
    () => api.validatePortfolioSnapshot({
      ...valid,
      manualOverrides:JSON.parse('{"__proto__":3}')
    }),
    /gültige Wertpapier-ID/
  );
});

test("CSV-Vorschau kann manuelle Zuordnungen auch ohne neue Buchungen speichern", () => {
  const start = html.indexOf("function confirmPortfolioImport()");
  const end = html.indexOf("function renderPersonalDividendCalendar", start);
  assert.ok(start >= 0 && end > start);
  const oldTrade = {
    id: "trade_republic:old-vici",
    provider: "trade_republic",
    date: "2026-03-10",
    isin: "US9256521090",
    ticker: "VICI",
    securityName: "VICI Properties",
    type: "BUY",
    sharesDelta: 1
  };
  const existing = { version: 1, transactions: [oldTrade], manualMappings: {}, manualOverrides: {} };
  const staged = {
    combinedTransactions: [oldTrade],
    newTrades: [],
    duplicates: 3,
    manualMappings: { "isin:US9256521090": "security-vici" },
    manualOverrides: {}
  };
  const elements = {
    portfolioPreview: { hidden: false },
    portfolioCsvFile: { value: "already-imported.csv" },
    portfolioConfirmButton: { disabled: false },
    portfolioImportStatus: {
      textContent: "",
      classList: { remove() {}, add() {} }
    }
  };
  const persisted = [];
  let renders = 0;
  const sandbox = {
    portfolioPreviewState: staged,
    portfolioData: existing,
    hasPortfolioImportChanges: api.hasPortfolioImportChanges,
    samePortfolioMap: api.samePortfolioMap,
    invalidatePortfolioBackupAnalysis() {},
    $(key) { return elements[key]; },
    persistLocalPortfolio(next) { persisted.push(plain(next)); },
    renderPortfolioCurrent() { renders++; }
  };
  vm.createContext(sandbox);
  vm.runInContext(
    html.slice(start, end) + String.fromCharCode(10) +
      "globalThis.confirmApi = { confirmPortfolioImport };",
    sandbox,
    { filename: "index.html:confirm-portfolio-import" }
  );

  sandbox.confirmApi.confirmPortfolioImport();
  assert.equal(persisted.length, 1);
  assert.equal(persisted[0].transactions.length, 1);
  assert.equal(persisted[0].manualMappings["isin:US9256521090"], "security-vici");
  assert.deepEqual(plain(sandbox.portfolioData.manualMappings), { "isin:US9256521090": "security-vici" });
  assert.equal(sandbox.portfolioPreviewState, null);
  assert.equal(elements.portfolioPreview.hidden, true);
  assert.equal(elements.portfolioCsvFile.value, "");
  assert.equal(elements.portfolioConfirmButton.disabled, true);
  assert.match(elements.portfolioImportStatus.textContent, /Keine neuen Buchungen/);
  assert.match(elements.portfolioImportStatus.textContent, /Wertpapierzuordnungen gespeichert/);
  assert.match(elements.portfolioImportStatus.textContent, /3 Duplikate übersprungen/);
  assert.equal(renders, 1);
});

test("Portfolio-Backup begrenzt die Dateigröße und weist unbekannte Versionen zurück", () => {
  assert.throws(() => api.parsePortfolioBackup("x".repeat(10 * 1024 * 1024 + 1)), /größer als 10 MB/);
  assert.throws(() => api.validatePortfolioSnapshot({version:2,transactions:[],manualMappings:{},manualOverrides:{}}), /Version wird nicht unterstützt/);
});

test("CSV-Import und Backup lehnen unrealistisch große Einzelbuchungen einheitlich ab", () => {
  const csv = [
    "date,category,type,symbol,name,shares,price,amount",
    "2026-03-10,TRADING,BUY,VICI,VICI Properties,1000000000001,30.00,30000000000030.00"
  ].join("\n");
  const parsed = api.parseBrokerCsv(csv, "trade_republic");
  assert.equal(parsed.trades.length, 0);
  assert.equal(parsed.unsupported, 1);

  const validTrade = {
    id: "trade_republic:too-large",
    provider: "trade_republic",
    date: "2026-03-10",
    isin: "US9256521090",
    ticker: "VICI",
    securityName: "VICI Properties",
    type: "BUY",
    sharesDelta: 1000000000001
  };
  assert.throws(
    () => api.validatePortfolioSnapshot({
      version: 1,
      transactions: [validTrade],
      manualMappings: {},
      manualOverrides: {}
    }),
    /ungültiges Datum oder eine ungültige Stückzahl/
  );
});



test("identische Trade-Republic-Buchungen ohne Referenz werden nicht fälschlich zusammengelegt", () => {
  const csv = [
    "date,category,type,symbol,name,shares,price,amount",
    "2026-03-10,TRADING,BUY,VICI,VICI Properties,1,30.00,30.00",
    "2026-03-10,TRADING,BUY,VICI,VICI Properties,1,30.00,30.00"
  ].join("\n");
  const first = api.parseBrokerCsv(csv, "trade_republic").trades;
  const repeatedImport = api.parseBrokerCsv(csv, "trade_republic").trades;
  assert.equal(first.length, 2);
  const legacyBase = "trade_republic:2026-03-10||vici properties|BUY|1.00000000|30.00|30.00";
  assert.equal(first[0].id, legacyBase);
  assert.equal(first[1].id, legacyBase + "|duplicate:2");
  assert.deepEqual(first.map(trade => trade.id), repeatedImport.map(trade => trade.id));
  api.setPortfolioDirectory([vici]);
  const positions = plain(api.buildPortfolioPositions(first, {}, {}));
  assert.equal(positions.length, 1);
  assert.equal(positions[0].quantity, 2);
});

test("identische Scalable-Capital-Sparplanausführungen ohne Referenz bleiben getrennte Buchungen", () => {
  const csv = [
    "date;type;isin;description;shares;status;assettype;price;amount",
    "2026-03-10;SPARPLAN;US9256521090;VICI Properties;0,5;EXECUTED;SECURITY;30,00;15,00",
    "2026-03-10;SPARPLAN;US9256521090;VICI Properties;0,5;EXECUTED;SECURITY;30,00;15,00"
  ].join("\n");
  const first = api.parseBrokerCsv(csv, "scalable_capital").trades;
  const repeatedImport = api.parseBrokerCsv(csv, "scalable_capital").trades;
  assert.equal(first.length, 2);
  assert.notEqual(first[0].id, first[1].id);
  assert.deepEqual(first.map(trade => trade.id), repeatedImport.map(trade => trade.id));
  api.setPortfolioDirectory([vici]);
  const positions = plain(api.buildPortfolioPositions(first, {}, {}));
  assert.equal(positions.length, 1);
  assert.equal(positions[0].quantity, 1);
});


test("Scalable-Capital-Kapitalmaßnahmen werden als nicht verrechnete Stückzahländerungen markiert", () => {
  const csv = [
    "date;type;isin;description;shares;reference;status;assettype",
    "2026-03-10;KAUF;US9256521090;VICI Properties;1;sc-buy-action;EXECUTED;SECURITY",
    "2026-03-11;EINBUCHUNG;US9256521090;VICI Properties;1;sc-action;EXECUTED;SECURITY",
    "2026-03-12;AKTIENSPLIT;US9256521090;VICI Properties;1;sc-split;EXECUTED;SECURITY"
  ].join("\n");
  const parsed = api.parseBrokerCsv(csv, "scalable_capital");
  assert.equal(parsed.trades.length, 1);
  assert.equal(parsed.unsupported, 2);
  assert.equal(parsed.corporateActions, 2);
});


test("Trade-Republic-Transaktionsexport mit vollständigem Original-Spaltenkopf wird erkannt", () => {
  const csv = [
    '"datetime","date","account_type","category","type","asset_class","name","symbol","shares","price","amount","fee","tax","currency","original_amount","original_currency","fx_rate","description","transaction_id","counterparty_name","counterparty_iban","payment_reference","mcc_code"',
    '"2026-03-10T09:00:00.000Z","2026-03-10","DEFAULT","TRADING","BUY","STOCK","VICI Properties","US9256521090","1.2500000000","30.0000000000","-37.50","-1.00","","EUR","","","","Buy trade US9256521090","tr-original-1","","","",""'
  ].join("\n");
  const parsed = api.parseBrokerCsv(csv, "trade_republic");
  assert.equal(parsed.trades.length, 1);
  assert.equal(parsed.trades[0].isin, "US9256521090");
  assert.equal(parsed.trades[0].sharesDelta, 1.25);
  assert.equal(parsed.trades[0].id, "trade_republic:tr-original-1");
});

test("Scalable-Capital-Transaktionsexport mit assetType und ausgeführtem englischen Typ wird erkannt", () => {
  const csv = [
    "date;time;status;reference;description;assetType;type;isin;shares;price;amount;fee;tax;currency",
    "2026-03-10;13:10:35;Executed;SCALHGJwmX8Bo9W;VICI Properties;Security;Buy;US9256521090;1,5;30,00;-45,00;0,00;0,00;EUR",
    "2026-03-11;13:10:35;Executed;SCALHGJwmX8Bo9X;VICI Properties;Security;Sell;US9256521090;0,25;30,00;7,50;0,00;0,00;EUR"
  ].join("\n");
  const parsed = api.parseBrokerCsv(csv, "scalable_capital");
  assert.equal(parsed.trades.length, 2);
  assert.equal(parsed.trades[0].sharesDelta, 1.5);
  assert.equal(parsed.trades[1].sharesDelta, -0.25);
  assert.equal(parsed.trades[0].id, "scalable_capital:SCALHGJwmX8Bo9W");
});


test("Bestandskorrektur auf exakt 0 bleibt im Backup erhalten und blendet den Bestand aus", () => {
  const snapshot = {
    version: 1,
    transactions: [{
      id: "trade_republic:zero-override",
      provider: "trade_republic",
      date: "2026-03-10",
      isin: "US9256521090",
      ticker: "VICI",
      securityName: "VICI Properties",
      type: "BUY",
      sharesDelta: 5
    }],
    manualMappings: {},
    manualOverrides: { "000d156b-9c1d-4b53-bdca-d165511a3941": 0 }
  };
  const backup = plain(api.createPortfolioBackup(snapshot));
  const restored = plain(api.parsePortfolioBackup(JSON.stringify(backup)));
  assert.equal(backup.portfolio.manualOverrides["000d156b-9c1d-4b53-bdca-d165511a3941"], 0);
  assert.equal(restored.manualOverrides["000d156b-9c1d-4b53-bdca-d165511a3941"], 0);
  api.setPortfolioDirectory([vici]);
  const positions = plain(api.buildPortfolioPositions(restored.transactions, {}, {
    "security-vici": 0
  }));
  assert.deepEqual(positions, []);
});

test("manuelle Bestandskorrektur kann einen CSV-Bestand auf 0 setzen und später zurücksetzen", () => {
  assert.match(html, /id="portfolioManualResetButton"/);
  assert.ok(html.includes('$("portfolioManualResetButton").addEventListener("click", resetManualPortfolioPosition)'));
  assert.match(html, /manualOverrides\[securityId\] = Math\.round\(quantity \* 100000000\) \/ 100000000/);
  assert.match(html, /existingOverride === undefined/);
  assert.match(html, /Auch Bestand 0 ist eine gültige Korrektur/);
  assert.match(html, /id="portfolioManualQuantity" type="number" min="0" max="1000000000000"/);
  assert.match(html, /Für deine aktuell gespeicherten Bestände wurde keine positive, eindeutig zugeordnete Position gefunden/);
  assert.match(html, /hasSavedPortfolioData = portfolioData\.transactions\.length > 0/);
  assert.ok(html.includes('$("portfolioManualResetButton").disabled = true;'));
});


test("Bestandskorrektur speichert 0 und die Rücksetzfunktion stellt den CSV-Bestand wieder her", () => {
  const start = html.indexOf("function saveManualPortfolioPosition()");
  const end = html.indexOf("async function exportPortfolioBackup()", start);
  assert.ok(start >= 0 && end > start);
  const elements = {
    portfolioManualQuantity: { value: "0" },
    portfolioManualResetButton: { disabled: true },
    portfolioManualStatus: {
      textContent: "",
      classList: { remove() {}, add() {} }
    }
  };
  const id = "security-vici";
  const portfolio = { version: 1, transactions: [], manualMappings: {}, manualOverrides: {} };
  const stagedPreview = { manualMappings: {}, manualOverrides: {}, combinedTransactions: [] };
  const persisted = [];
  let renders = 0;
  const sandbox = {
    portfolioDirectory: [vici],
    MAX_PORTFOLIO_SHARES: 1000000000000,
    portfolioManualSelectedSecurityId: id,
    portfolioData: portfolio,
    portfolioPreviewState: stagedPreview,
    $(key) { return elements[key]; },
    persistLocalPortfolio(next) { persisted.push(plain(next)); },
    mergePortfolioSecurityCache(existing, additions) {
      return [...(Array.isArray(existing) ? existing : []), ...(Array.isArray(additions) ? additions : [])];
    },
    invalidatePortfolioBackupAnalysis() {},
    renderPortfolioCurrent() { renders++; },
    buildPortfolioPositions(_transactions, _mappings, _overrides) {
      return [{ security: vici, quantity: 2.5 }];
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(
    html.slice(start, end) +
      "\nglobalThis.manualApi = { saveManualPortfolioPosition, resetManualPortfolioPosition };",
    sandbox,
    { filename: "index.html:manual-portfolio-positions" }
  );

  sandbox.manualApi.saveManualPortfolioPosition();
  assert.equal(sandbox.portfolioData.manualOverrides[id], 0);
  assert.equal(elements.portfolioManualResetButton.disabled, false);
  assert.match(elements.portfolioManualStatus.textContent, /auf 0 gesetzt/);
  assert.equal(persisted[0].manualOverrides[id], 0);
  assert.equal(stagedPreview.manualOverrides[id], 0,
    "Eine während der Importvorschau gespeicherte Nullkorrektur muss in den späteren Import übernommen werden.");

  sandbox.manualApi.resetManualPortfolioPosition();
  assert.equal(Object.hasOwn(sandbox.portfolioData.manualOverrides, id), false);
  assert.equal(Object.hasOwn(stagedPreview.manualOverrides, id), false,
    "Auch das Zurücksetzen muss in der offenen Importvorschau berücksichtigt werden.");
  assert.equal(elements.portfolioManualResetButton.disabled, true);
  assert.equal(elements.portfolioManualQuantity.value, "2.5");
  assert.match(elements.portfolioManualStatus.textContent, /CSV-Buchungen berechnete Stückzahl/);
  assert.equal(persisted.length, 2);
  assert.equal(renders, 2);

  elements.portfolioManualQuantity.value = "1000000000001";
  sandbox.manualApi.saveManualPortfolioPosition();
  assert.equal(persisted.length, 2);
  assert.match(elements.portfolioManualStatus.textContent, /zwischen 0 und 1\.000\.000\.000\.000/);
});


test("identische Käufe unterschiedlicher Aktiengattungen behalten ohne ISIN getrennte Kennungen", () => {
  const occurrences = new Map();
  const makeTrade = ticker => {
    const details = {
      date: "2026-03-10",
      isin: "",
      ticker,
      securityName: "Berkshire Hathaway",
      type: "BUY",
      sharesDelta: 1,
      price: "500.00",
      amount: "500.00"
    };
    return api.makeImportedTrade("trade_republic", {}, {
      ...details,
      fallbackOccurrence: api.nextFallbackTradeOccurrence(occurrences, details)
    });
  };
  const classA = makeTrade("BRK.A");
  const classB = makeTrade("BRK.B");
  assert.equal(classA.isin, "");
  assert.equal(classB.isin, "");
  assert.equal(classA.ticker, "BRK.A");
  assert.equal(classB.ticker, "BRK.B");
  assert.equal(classA.id, "trade_republic:2026-03-10||berkshire hathaway|BUY|1.00000000|500.00|500.00");
  assert.equal(classB.id, classA.id + "|ticker:BRK.B");
});


test("Auswahl einer gespeicherten Nullkorrektur zeigt 0 und aktiviert CSV-Wiederherstellung", () => {
  const start = html.indexOf("function selectPortfolioManualSecurity(");
  const end = html.indexOf("function saveManualPortfolioPosition()", start);
  assert.ok(start >= 0 && end > start);
  const id = "security-vici";
  const elements = {
    portfolioManualSearch: { value: "" },
    portfolioManualResults: { hidden: false, replaceChildren() {} },
    portfolioManualSelection: { textContent: "" },
    portfolioManualQuantity: { value: "" },
    portfolioManualSaveButton: { disabled: true },
    portfolioManualResetButton: { disabled: true }
  };
  const sandbox = {
    portfolioDirectory: [vici],
    portfolioManualSelectedSecurityId: null,
    portfolioData: { transactions: [], manualMappings: {}, manualOverrides: { [id]: 0 } },
    $(key) { return elements[key]; },
    buildPortfolioPositions() { return []; }
  };
  vm.createContext(sandbox);
  vm.runInContext(
    html.slice(start, end) + String.fromCharCode(10) +
      "globalThis.selectionApi = { selectPortfolioManualSecurity };",
    sandbox,
    { filename: "index.html:manual-portfolio-selection" }
  );
  sandbox.selectionApi.selectPortfolioManualSecurity(id);
  assert.equal(elements.portfolioManualQuantity.value, "0");
  assert.equal(elements.portfolioManualSaveButton.disabled, false);
  assert.equal(elements.portfolioManualResetButton.disabled, false);
  assert.equal(sandbox.portfolioManualSelectedSecurityId, id);

  sandbox.portfolioData.manualOverrides = {};
  sandbox.selectionApi.selectPortfolioManualSecurity(id);
  assert.equal(elements.portfolioManualQuantity.value, "");
  assert.equal(elements.portfolioManualResetButton.disabled, true);
});


test("CSV-Vorschau wird verworfen, sobald Datei oder Broker nach der Analyse geändert wird", () => {
  const start = html.indexOf("function discardPortfolioImportPreview(");
  const end = html.indexOf("async function analyzePortfolioCsv()", start);
  assert.ok(start >= 0 && end > start);
  const nodes = {
    portfolioPreview: { hidden: false },
    portfolioConfirmButton: { disabled: false },
    portfolioAnalyzeButton: { disabled: true },
    portfolioImportStatus: {
      textContent: "",
      classList: { remove() {}, add() {} }
    }
  };
  const sandbox = {
    portfolioPreviewState: { fileName: "alt.csv" },
    portfolioImportRequestId: 3,
    portfolioImportInProgress: true,
    $(id) { return nodes[id]; }
  };
  vm.createContext(sandbox);
  vm.runInContext(
    html.slice(start, end) + "\nglobalThis.discardApi = { invalidatePortfolioCsvAnalysis };",
    sandbox,
    { filename: "index.html:discard-stale-portfolio-preview" }
  );
  sandbox.discardApi.invalidatePortfolioCsvAnalysis("Neue CSV bitte erneut analysieren.");
  assert.equal(sandbox.portfolioImportRequestId, 4);
  assert.equal(sandbox.portfolioImportInProgress, false);
  assert.equal(sandbox.portfolioPreviewState, null);
  assert.equal(nodes.portfolioPreview.hidden, true);
  assert.equal(nodes.portfolioConfirmButton.disabled, true);
  assert.equal(nodes.portfolioAnalyzeButton.disabled, false);
  assert.equal(nodes.portfolioImportStatus.textContent, "Neue CSV bitte erneut analysieren.");

  assert.match(html, /portfolioCsvFile[^\n]*addEventListener|\$\("portfolioCsvFile"\)\.addEventListener\("change"/);
  assert.match(html, /\$\("portfolioBroker"\)\.addEventListener\("change"/);
  assert.match(html, /invalidatePortfolioCsvAnalysis\("Die ausgewählte Datei hat sich geändert/);
  assert.match(html, /invalidatePortfolioCsvAnalysis\("Der Broker wurde geändert/);
});


test("Backupvorschau wird beim Dateitausch und beim Abbrechen deaktiviert", () => {
  const start = html.indexOf("function invalidatePortfolioBackupAnalysis(");
  const end = html.indexOf("async function initializePortfolio()", start);
  assert.ok(start >= 0 && end > start);
  const elements = {
    portfolioBackupPreview: { hidden: false },
    portfolioBackupRestoreButton: { disabled: false },
    portfolioBackupFile: { value: "backup.json", files: [] },
    portfolioBackupAnalyzeButton: { disabled: false },
    portfolioBackupStatus: { textContent: "", classList: { remove() {}, add() {} } }
  };
  const sandbox = {
    portfolioBackupPreviewState: { data: { transactions: [{ id: "old" }] } },
    portfolioBackupRequestId: 3,
    portfolioBackupInProgress: false,
    $(id) { return elements[id]; }
  };
  vm.createContext(sandbox);
  vm.runInContext(
    html.slice(start, end) + "\nglobalThis.cancelBackupApi = { cancelPortfolioBackupRestore };",
    sandbox,
    { filename: "index.html:cancel-backup-preview" }
  );
  sandbox.cancelBackupApi.cancelPortfolioBackupRestore();
  assert.equal(sandbox.portfolioBackupRequestId, 4);
  assert.equal(sandbox.portfolioBackupInProgress, false);
  assert.equal(sandbox.portfolioBackupPreviewState, null);
  assert.equal(elements.portfolioBackupPreview.hidden, true);
  assert.equal(elements.portfolioBackupRestoreButton.disabled, true);
  assert.equal(elements.portfolioBackupFile.value, "");
  assert.equal(elements.portfolioBackupAnalyzeButton.disabled, true);
  const changeStart = html.indexOf('$("portfolioBackupFile").addEventListener("change"');
  const changeEnd = html.indexOf('$("portfolioBackupAnalyzeButton").addEventListener', changeStart);
  const changeHandler = html.slice(changeStart, changeEnd);
  assert.ok(changeStart >= 0 && changeEnd > changeStart);
  assert.match(changeHandler, /invalidatePortfolioBackupAnalysis\(/);
  assert.match(changeHandler, /portfolioBackupAnalyzeButton/);
  const invalidationStart = html.indexOf("function invalidatePortfolioBackupAnalysis(");
  const analysisStart = html.indexOf("async function analyzePortfolioBackup()", invalidationStart);
  const invalidation = html.slice(invalidationStart, analysisStart);
  assert.ok(invalidation.includes('$("portfolioBackupRestoreButton").disabled = true;'));
  assert.ok(invalidation.includes('$("portfolioBackupPreview").hidden = true;'));
});


test("Ein laufender CSV-Import wird beim Dateitausch oder Brokerwechsel sicher entwertet", () => {
  const start = html.indexOf("function discardPortfolioImportPreview(");
  const end = html.indexOf("async function analyzePortfolioCsv()", start);
  assert.ok(start >= 0 && end > start);
  const elements = {
    portfolioPreview: { hidden: false },
    portfolioConfirmButton: { disabled: false },
    portfolioAnalyzeButton: { disabled: true },
    portfolioImportStatus: { textContent: "", classList: { remove() {}, add() {} } }
  };
  const sandbox = {
    portfolioPreviewState: { fileName: "old.csv" },
    portfolioImportRequestId: 7,
    portfolioImportInProgress: true,
    $(id) { return elements[id]; }
  };
  vm.createContext(sandbox);
  vm.runInContext(
    html.slice(start, end) + "\nglobalThis.invalidateApi = { invalidatePortfolioCsvAnalysis };",
    sandbox,
    { filename: "index.html:invalidate-in-flight-csv" }
  );
  sandbox.invalidateApi.invalidatePortfolioCsvAnalysis("Neue Datei ausgewählt. Bitte erneut analysieren.");
  assert.equal(sandbox.portfolioImportRequestId, 8);
  assert.equal(sandbox.portfolioImportInProgress, false);
  assert.equal(sandbox.portfolioPreviewState, null);
  assert.equal(elements.portfolioPreview.hidden, true);
  assert.equal(elements.portfolioConfirmButton.disabled, true);
  assert.equal(elements.portfolioAnalyzeButton.disabled, false);
  assert.equal(elements.portfolioImportStatus.textContent, "Neue Datei ausgewählt. Bitte erneut analysieren.");

  const analyzeStart = html.indexOf("async function analyzePortfolioCsv()");
  const confirmStart = html.indexOf("function confirmPortfolioImport()", analyzeStart);
  const analyze = html.slice(analyzeStart, confirmStart);
  assert.match(analyze, /const requestId = \+\+portfolioImportRequestId/);
  assert.match(analyze, /const rawText = await file\.text\(\)/);
  assert.match(analyze, /requestId !== portfolioImportRequestId/);
  assert.match(analyze, /fileInput\.files\?\.\[0\] !== file/);
  assert.match(analyze, /\$\("portfolioBroker"\)\.value !== provider/);
  assert.match(analyze, /if \(requestId === portfolioImportRequestId\)/);
});

test("Das Löschen des lokalen Portfolios entwertet auch eine laufende CSV-Analyse", () => {
  const clearStart = html.indexOf('$("portfolioClearButton").addEventListener("click"');
  const end = html.indexOf('$("portfolioBackupFile").addEventListener("change"', clearStart);
  const handler = html.slice(clearStart, end);
  assert.ok(clearStart >= 0 && end > clearStart);
  assert.match(handler, /invalidatePortfolioCsvAnalysis\(/);
});


test("Ein laufender Backup-Import wird beim Dateitausch entwertet", () => {
  const start = html.indexOf("function invalidatePortfolioBackupAnalysis(");
  const end = html.indexOf("async function analyzePortfolioBackup()", start);
  assert.ok(start >= 0 && end > start);
  const elements = {
    portfolioBackupPreview: { hidden: false },
    portfolioBackupRestoreButton: { disabled: false },
    portfolioBackupAnalyzeButton: { disabled: true },
    portfolioBackupFile: { files: [{ name: "new.json" }] },
    portfolioBackupStatus: { textContent: "", classList: { remove() {}, add() {} } }
  };
  const sandbox = {
    portfolioBackupPreviewState: null,
    portfolioBackupRequestId: 10,
    portfolioBackupInProgress: true,
    $(id) { return elements[id]; }
  };
  vm.createContext(sandbox);
  vm.runInContext(
    html.slice(start, end) + "\nglobalThis.backupInvalidateApi = { invalidatePortfolioBackupAnalysis };",
    sandbox,
    { filename: "index.html:invalidate-in-flight-backup" }
  );
  sandbox.backupInvalidateApi.invalidatePortfolioBackupAnalysis("Neue Backup-Datei ausgewählt. Bitte erneut prüfen.");
  assert.equal(sandbox.portfolioBackupRequestId, 11);
  assert.equal(sandbox.portfolioBackupInProgress, false);
  assert.equal(sandbox.portfolioBackupPreviewState, null);
  assert.equal(elements.portfolioBackupPreview.hidden, true);
  assert.equal(elements.portfolioBackupRestoreButton.disabled, true);
  assert.equal(elements.portfolioBackupAnalyzeButton.disabled, false);
  assert.equal(elements.portfolioBackupStatus.textContent, "Neue Backup-Datei ausgewählt. Bitte erneut prüfen.");

  const analyzeStart = html.indexOf("async function analyzePortfolioBackup()");
  const confirmStart = html.indexOf("function confirmPortfolioBackupRestore()", analyzeStart);
  const analyze = html.slice(analyzeStart, confirmStart);
  assert.match(analyze, /const requestId = \+\+portfolioBackupRequestId/);
  assert.match(analyze, /const rawText = await file\.text\(\)/);
  assert.match(analyze, /requestId !== portfolioBackupRequestId/);
  assert.match(analyze, /fileInput\.files\?\.\[0\] !== file/);
  assert.match(analyze, /if \(requestId === portfolioBackupRequestId\)/);
});

test("CSV-Übernahme und Backup-Wiederherstellung entwerten die jeweils andere Vorschau", () => {
  const csvConfirmStart = html.indexOf("function confirmPortfolioImport()");
  const csvConfirmEnd = html.indexOf("function renderPersonalDividendCalendar", csvConfirmStart);
  const csvConfirm = html.slice(csvConfirmStart, csvConfirmEnd);
  assert.match(csvConfirm, /invalidatePortfolioBackupAnalysis\(/);
  const backupConfirmStart = html.indexOf("function confirmPortfolioBackupRestore()");
  const backupConfirmEnd = html.indexOf("function cancelPortfolioBackupRestore", backupConfirmStart);
  const backupConfirm = html.slice(backupConfirmStart, backupConfirmEnd);
  assert.match(backupConfirm, /invalidatePortfolioCsvAnalysis\(/);
});


test("Eine erneute CSV-Analyse blendet eine alte Vorschau vor dem Datei-Read aus", () => {
  const start = html.indexOf("async function analyzePortfolioCsv()");
  const end = html.indexOf("function confirmPortfolioImport()", start);
  const analyze = html.slice(start, end);
  assert.ok(start >= 0 && end > start);
  const discard = analyze.indexOf("discardPortfolioImportPreview(");
  const token = analyze.indexOf("const requestId = ++portfolioImportRequestId");
  const read = analyze.indexOf("await file.text()");
  assert.ok(discard >= 0 && token > discard && read > token);
  assert.ok(analyze.slice(0, read).includes('$("portfolioAnalyzeButton").disabled = true;'));
});

test("Eine erneute Backup-Prüfung entfernt eine alte Vorschau bevor die neue Datei gelesen wird", () => {
  const start = html.indexOf("async function analyzePortfolioBackup()");
  const end = html.indexOf("function confirmPortfolioBackupRestore()", start);
  const analyze = html.slice(start, end);
  assert.ok(start >= 0 && end > start);
  const clearState = analyze.indexOf("portfolioBackupPreviewState = null");
  const hidePreview = analyze.indexOf('$("portfolioBackupPreview").hidden = true');
  const read = analyze.indexOf("await file.text()");
  assert.ok(clearState >= 0 && hidePreview > clearState && read > hidePreview);
  assert.ok(analyze.slice(0, read).includes('$("portfolioBackupRestoreButton").disabled = true;'));
});


test("Manuelle Bestandskorrektur und Rücksetzen entwerten alte Backup-Vorschauen erst nach dem Speichern", () => {
  const updateStart = html.indexOf("function saveManualPortfolioPosition()");
  const resetStart = html.indexOf("function resetManualPortfolioPosition()", updateStart);
  const end = html.indexOf("async function exportPortfolioBackup()", resetStart);
  assert.ok(updateStart >= 0 && resetStart > updateStart && end > resetStart);
  const handlers = html.slice(updateStart, end);
  const saveHandler = handlers.slice(0, resetStart - updateStart);
  const resetHandler = handlers.slice(resetStart - updateStart);
  for (const [name, handler] of [["manuell speichern", saveHandler], ["manuell zurücksetzen", resetHandler]]) {
    const persist = handler.indexOf("persistLocalPortfolio(next)");
    const invalidate = handler.indexOf("invalidatePortfolioBackupAnalysis(");
    assert.ok(persist >= 0 && invalidate > persist, name + " invalidates backup only after successful persistence");
  }
});


test("Dividendenkalender erfindet keine USD-Währung und verwirft ungültige Beträge", () => {
  const start = html.indexOf("function normalizeDividendCurrency(");
  const end = html.indexOf("function renderDividendCalendar(", start);
  assert.ok(start >= 0 && end > start);
  const context = { Intl, formatNumber: (value, digits) => Number(value).toFixed(digits) };
  vm.createContext(context);
  vm.runInContext(html.slice(start, end), context);
  assert.equal(context.normalizeDividendCurrency(" eur "), "EUR");
  assert.equal(context.normalizeDividendCurrency(null), "");
  assert.equal(context.normalizeDividendCurrency("EURO"), "");
  assert.match(context.formatDividendPerShare(1.25, null), /Währung unbekannt/);
  assert.doesNotMatch(context.formatDividendPerShare(1.25, "eur"), /unbekannt/);
  assert.match(html, /Number\.isFinite\(event\.portfolio_total\)/);
  assert.match(html, /unknownCurrencyCount\+\+/);
  assert.doesNotMatch(html, /String\(event\.currency \|\| "USD"\)/);
});


test("Kalenderdaten akzeptieren nur echte ISO-Tage einschließlich Schaltjahrregeln", () => {
  const start = html.indexOf("function normalizeDividendCurrency(");
  const end = html.indexOf("function renderDividendCalendar(", start);
  assert.ok(start >= 0 && end > start);
  const context = { Intl, formatNumber: (value, digits) => Number(value).toFixed(digits) };
  vm.createContext(context);
  vm.runInContext(html.slice(start, end), context);

  assert.equal(context.isValidIsoCalendarDate("2024-02-29"), true);
  assert.equal(context.isValidIsoCalendarDate("2000-02-29"), true);
  assert.equal(context.isValidIsoCalendarDate("2028-02-29"), true);
  assert.equal(context.isValidIsoCalendarDate("1900-02-29"), false);
  assert.equal(context.isValidIsoCalendarDate("2026-02-29"), false);
  assert.equal(context.isValidIsoCalendarDate("2026-02-31"), false);
  assert.equal(context.isValidIsoCalendarDate("2026-13-01"), false);
  assert.equal(context.isValidIsoCalendarDate("2026-00-10"), false);
  assert.equal(context.isValidIsoCalendarDate("2026-1-01"), false);
  assert.equal(context.isValidIsoCalendarDate(""), false);

  const formatterStart = html.indexOf("function formatPortfolioCurrency(");
  const formatterEnd = html.indexOf("function renderPortfolioPositionsTable(", formatterStart);
  assert.ok(formatterStart >= 0 && formatterEnd > formatterStart);
  vm.runInContext(html.slice(formatterStart, formatterEnd), context);
  assert.match(context.formatPortfolioCurrency(1.23, null), /Währung unbekannt/);
  assert.match(context.formatPortfolioCurrency(1.23, null), /1\.23/);
  assert.match(context.formatPortfolioCurrency(1.23, "EUR"), /€/);
  assert.doesNotMatch(context.formatPortfolioCurrency(1.23, "EUR"), /unbekannt/);

  assert.match(html, /const events = filterCalendarEventsForYear\(payload\.events, year\)/);
  assert.match(html, /const calendarEvents = filterCalendarEventsForYear\(payload && payload\.events, year\)/);
});

test("Öffentlicher und persönlicher Kalender zählen nur Zahlungstage des ausgewählten Jahres", () => {
  const start = html.indexOf("function normalizeDividendCurrency(");
  const end = html.indexOf("function renderDividendCalendar(", start);
  assert.ok(start >= 0 && end > start);
  const context = { Intl, formatNumber: (value, digits) => Number(value).toFixed(digits) };
  vm.createContext(context);
  vm.runInContext(html.slice(start, end), context);

  const events = [
    { payment_date: "2026-02-28" },
    { payment_date: "2027-01-04" },
    { payment_date: "2026-02-29" },
    { payment_date: "2026-02-30" },
    { payment_date: "2026-2-03" },
    { payment_date: null }
  ];
  assert.deepEqual(Array.from(context.filterCalendarEventsForYear(events, 2026), event => event.payment_date), ["2026-02-28"]);
  assert.deepEqual(Array.from(context.filterCalendarEventsForYear(events, 2027), event => event.payment_date), ["2027-01-04"]);
  assert.deepEqual(Array.from(context.filterCalendarEventsForYear(events, 0), event => event.payment_date), []);
  assert.match(html, /const events = filterCalendarEventsForYear\(payload\.events, year\)/);
  assert.match(html, /filterCalendarEventsForYear\(payload && payload\.events, year\)/);
});

test("Trade-Republic-Import verarbeitet den vollständigen 23-Spalten-Export und ignoriert Cash-Dividenden", () => {
  const csv = [
    "datetime,date,account_type,category,type,asset_class,name,symbol,shares,price,amount,fee,tax,currency,original_amount,original_currency,fx_rate,description,transaction_id,counterparty_name,counterparty_iban,payment_reference,mcc_code",
    '2026-01-10T09:00:00Z,2026-01-10,SECURITIES,TRADING,BUY,STOCK,VICI Properties,US9256521090,2,30.00,-60.00,1.00,0.00,USD,-61.00,USD,1.0000,"Buy order, monthly plan",tr-buy-full-1,,,,',
    '2026-02-10T09:00:00Z,2026-02-10,SECURITIES,TRADING,SELL,STOCK,VICI Properties,US9256521090,-0.5,32.00,16.00,0.50,0.00,USD,15.50,USD,1.0000,"Partial sale",tr-sell-full-1,,,,',
    '2026-02-11T08:00:00Z,2026-02-11,CASH,CASH,DIVIDEND,STOCK,VICI Properties,US9256521090,0,,0.46,0.00,0.00,USD,0.46,USD,1.0000,"Cash dividend",tr-dividend-full-1,,,,',
    '2026-02-12T08:00:00Z,2026-02-12,SECURITIES,CORPORATE_ACTION,SHARES,STOCK,VICI Properties,US9256521090,0,,0.00,0.00,0.00,USD,0.00,USD,1.0000,"Stock split",tr-split-full-1,,,,',
    '2026-02-13T08:00:00Z,2026-02-13,CASH,CASH,INTEREST_PAYMENT,CASH,Cash balance,,0,,0.12,0.00,0.00,USD,0.12,USD,1.0000,"Interest",tr-interest-full-1,,,,'
  ].join(String.fromCharCode(10));

  const parsed = api.parseBrokerCsv(csv, "trade_republic");
  assert.equal(parsed.rowCount, 5);
  assert.equal(parsed.trades.length, 2);
  assert.equal(parsed.trades[0].id, "trade_republic:tr-buy-full-1");
  assert.equal(parsed.trades[0].isin, "US9256521090");
  assert.equal(parsed.trades[0].sharesDelta, 2);
  assert.equal(parsed.trades[1].sharesDelta, -0.5);
  assert.equal(parsed.ignored, 3);
  assert.equal(parsed.corporateActions, 1);
  assert.equal(parsed.trades.some(trade => trade.id.includes("dividend")), false);
  assert.match(html, /andere Buchungen \(z\. B\. Dividenden, Zinsen, Überweisungen oder Kartenzahlungen\) wurden ignoriert/);
});


test("Trade-Republic-Import nutzt asset_class, damit Krypto und Derivate nicht auf gleichnamige Aktien-Ticker fallen", () => {
  const csv = [
    "date,category,type,asset_class,symbol,shares,price,amount,transaction_id",
    "2026-03-01,TRADING,BUY,CRYPTO,BTC,0.01,90000,-900,crypto-btc",
    "2026-03-02,TRADING,BUY,DERIVATIVE,LINK,1,20,-20,derivative-link",
    "2026-03-03,TRADING,BUY,FUND,US9256521090,2,30,-60,fund-with-isin",
    "2026-03-04,TRADING,BUY,FUND,BTC,1,50,-50,fund-without-isin",
    "2026-03-05,TRADING,BUY,STOCK,LINK,1,20,-20,stock-link"
  ].join("\n");

  const parsed = api.parseBrokerCsv(csv, "trade_republic");
  assert.equal(parsed.trades.length, 2);
  assert.equal(parsed.trades[0].type, "BUY");
  assert.equal(parsed.trades[0].isin, "US9256521090");
  assert.equal(parsed.trades[0].ticker, "");
  assert.equal(parsed.trades[1].ticker, "LINK");
  assert.equal(parsed.unsupportedAssetClasses, 3);
  assert.equal(parsed.ignored, 3);
  assert.equal(parsed.unsupported, 0);
  assert.deepEqual(plain(api.getPortfolioImportNoticeCounts(parsed)), { ignored: 0, unsupported: 0 });
  assert.match(html, /state\.parsed\.unsupportedAssetClasses/);
  assert.match(html, /um Ticker-Verwechslungen zu vermeiden/);
});


test("Scalable-Capital-Import verarbeitet das 14-Spalten-Exportlayout mit ausgeführten Trades", () => {
  const csv = [
    "date;time;status;reference;description;assetType;type;isin;shares;price;amount;fee;tax;currency",
    "10.01.2026;09:15;Executed;sc-full-buy-1;VICI Properties;Security;Buy;US9256521090;1,5;30,00;45,00;0,00;0,00;EUR",
    "12.01.2026;10:30;Executed;sc-full-sell-1;VICI Properties;Security;Sell;US9256521090;0,25;32,00;8,00;0,00;0,00;EUR",
    "13.01.2026;11:00;Pending;sc-full-pending;VICI Properties;Security;Buy;US9256521090;1,00;31,00;31,00;0,00;0,00;EUR",
    "14.01.2026;12:00;Executed;sc-full-split;VICI Properties;Security;Stock Split;US9256521090;0;0,00;0,00;0,00;0,00;EUR",
    "15.01.2026;13:00;Executed;sc-full-dividend;VICI Properties;Security;Dividend;US9256521090;0;0,00;0,46;0,00;0,00;EUR"
  ].join(String.fromCharCode(10));

  const parsed = api.parseBrokerCsv(csv, "scalable_capital");
  assert.equal(parsed.rowCount, 5);
  assert.equal(parsed.trades.length, 2);
  assert.equal(parsed.trades[0].id, "scalable_capital:sc-full-buy-1");
  assert.equal(parsed.trades[0].sharesDelta, 1.5);
  assert.equal(parsed.trades[1].sharesDelta, -0.25);
  assert.equal(parsed.trades[0].isin, "US9256521090");
  assert.equal(parsed.ignored, 1);
  assert.equal(parsed.corporateActions, 1);
  assert.equal(parsed.unsupported, 2);
});


test("Persönlicher Dividendenkalender leert seinen Container ohne HTML-String-Injection", () => {
  const start = html.indexOf("function renderPersonalDividendCalendar(");
  const end = html.indexOf("\nfunction ", start + 10);
  assert.ok(start >= 0 && end > start, "Persönlicher Kalender-Renderer muss vorhanden sein.");
  const renderer = html.slice(start, end);
  assert.match(renderer, /grid\.replaceChildren\(\)/);
  assert.doesNotMatch(renderer, /\.innerHTML\s*=/);
});


test("CSV-Parser schneidet zusätzliche Datenfelder nicht stillschweigend ab", () => {
  assert.throws(
    () => api.parseCsvRecords("date,name\n2026-03-10,VICI,unexpected"),
    /mehr Felder als die Spaltenüberschrift/
  );
});


test("Trade-Republic-CSV mit aktuellem 23-Spalten-Export verarbeitet ISIN-Symbole und negative Verkäufe", () => {
  const header = [
    "datetime","date","account_type","category","type","asset_class","name","symbol",
    "shares","price","amount","fee","tax","currency","original_amount","original_currency",
    "fx_rate","description","transaction_id","counterparty_name","counterparty_iban",
    "payment_reference","mcc_code"
  ];
  const makeRow = values => values.map(value =>
    '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"'
  ).join(",");
  const csv = [
    makeRow(header),
    makeRow([
      "2026-11-03T09:14:22.512Z","2026-11-03","DEFAULT","TRADING","BUY","STOCK",
      "Apple","US0378331005","0.5000000000","245.1000000000","-122.55","-1.00",
      "","EUR","","","","Buy trade US0378331005 APPLE INC.","tr-buy-real-1","","","",""
    ]),
    makeRow([
      "2026-11-04T09:14:22.512Z","2026-11-04","DEFAULT","TRADING","SELL","STOCK",
      "Apple","US0378331005","-0.5000000000","246.2000000000","123.10","-1.00",
      "","EUR","","","","Sell trade US0378331005 APPLE INC.","tr-sell-real-1","","","",""
    ]),
    makeRow([
      "2026-11-05T09:14:22.512Z","2026-11-05","DEFAULT","CASH","DIVIDEND",
      "","Apple","US0378331005","","","","","","EUR","","","","Dividend","tr-div-real-1","","","",""
    ]),
    makeRow([
      "2026-11-06T09:14:22.512Z","2026-11-06","DEFAULT","CORPORATE_ACTION",
      "STOCK_SPLIT","STOCK","Apple","US0378331005","","","","","","EUR","","","","Stock split",
      "tr-split-real-1","","","",""
    ]),
    makeRow([
      "2026-11-07T09:14:22.512Z","2026-11-07","DEFAULT","DELIVERY","FREE_RECEIPT",
      "STOCK","Apple","US0378331005","2.0000000000","","","","","EUR","","","","Free receipt from depot transfer",
      "tr-transfer-real-1","","","",""
    ]),
    makeRow([
      "2026-11-08T09:14:22.512Z","2026-11-08","DEFAULT","DELIVERY","MIGRATION",
      "STOCK","Apple","US0378331005","2.0000000000","","","","","EUR","","","","Technical migration",
      "tr-migration-1","","","",""
    ])
  ].join("\n");

  const parsed = api.parseBrokerCsv(csv, "trade_republic");
  assert.equal(parsed.trades.length, 3);
  assert.equal(parsed.trades[0].date, "2026-11-03");
  assert.equal(parsed.trades[0].isin, "US0378331005");
  assert.equal(parsed.trades[0].ticker, "");
  assert.equal(parsed.trades[0].sharesDelta, 0.5);
  assert.equal(parsed.trades[0].reference, "tr-buy-real-1");
  assert.equal(parsed.trades[1].sharesDelta, -0.5);
  assert.equal(parsed.trades[1].isin, "US0378331005");
  assert.equal(parsed.trades[2].type, "FREE_RECEIPT");
  assert.equal(parsed.trades[2].sharesDelta, 2);
  assert.equal(parsed.trades[2].reference, "tr-transfer-real-1");
  assert.equal(parsed.ignored, 2);
  assert.equal(parsed.corporateActions, 1);
  assert.equal(parsed.transferReceipts, 1);
  assert.equal(parsed.otherDeliveryEntries, 1);
  assert.equal(parsed.unsupported, 1);
  assert.equal(parsed.rowCount, 6);
  assert.match(html, /state\.parsed\.transferReceipts/);
  assert.match(html, /als Zugang zur Stückzahl erfasst/);
  assert.match(html, /state\.parsed\.otherDeliveryEntries/);
  assert.match(html, /weitere Depotbewegungen \(DELIVERY\/\.\.\.\) wurden nicht übernommen/);

  api.setPortfolioDirectory([aapl]);
  const positions = plain(api.buildPortfolioPositions(parsed.trades, {}, {}));
  assert.equal(positions.length, 1);
  assert.equal(positions[0].quantity, 2);

  const backup = api.createPortfolioBackup({
    version: 1,
    transactions: parsed.trades,
    manualMappings: {},
    manualOverrides: {},
    updatedAt: "2026-11-07T09:14:22.512Z"
  });
  const restored = plain(api.parsePortfolioBackup(JSON.stringify(backup)));
  const restoredReceipt = restored.transactions.find(trade => trade.type === "FREE_RECEIPT");
  assert.ok(restoredReceipt);
  assert.equal(restoredReceipt.sharesDelta, 2);
  assert.equal(
    plain(api.buildPortfolioPositions(restored.transactions, {}, {}))[0].quantity,
    2
  );
});

test("Scalable-Capital-CSV mit date/time/status/assetType verarbeitet Kauf, Verkauf und Sparplan mit Dezimalkommas", () => {
  const csv = [
    "date;time;status;reference;description;assetType;type;isin;shares;price;amount;fee;tax;currency",
    '2024-10-23;13:10:35;Executed;"SCALBUY01";"Uranium Energy Co";Security;Buy;US9168961038;0,5;7,34;-3,67;0,00;0,00;EUR',
    '2024-10-22;16:04:22;Executed;"SCALSELL01";"Uranium Energy Co";Security;Sell;US9168961038;0,25;7,34;1,835;0,00;0,00;EUR',
    '2024-10-24;09:15:00;Executed;"SCALSAVE01";"Uranium Energy Co";Security;Savings plan;US9168961038;0,127;7,42;-0,94;0,00;0,00;EUR'
  ].join("\n");

  const parsed = api.parseBrokerCsv(csv, "scalable_capital");
  assert.equal(parsed.trades.length, 3);
  assert.equal(parsed.trades[0].isin, "US9168961038");
  assert.equal(parsed.trades[0].sharesDelta, 0.5);
  assert.equal(parsed.trades[0].reference, "SCALBUY01");
  assert.equal(parsed.trades[1].sharesDelta, -0.25);
  assert.equal(parsed.trades[1].reference, "SCALSELL01");
  assert.equal(parsed.trades[2].type, "SAVINGS PLAN");
  assert.equal(parsed.trades[2].sharesDelta, 0.127);
  assert.equal(parsed.trades[2].reference, "SCALSAVE01");
  assert.equal(parsed.unsupported, 0);
  assert.equal(parsed.ignored, 0);
});


test("Portfolio-Resolver übernimmt nur eindeutige und identifier-konsistente Treffer", () => {
  const appleTrade = { isin: "US0378331005", ticker: "", securityName: "Apple Inc." };
  const exactIsin = {
    security_id: "security-aapl",
    verified_isin: "US0378331005",
    match_status: "matched_isin",
    match_count: 1
  };
  assert.equal(api.isSafePortfolioResolverMatch(appleTrade, exactIsin), true);
  assert.equal(api.isSafePortfolioResolverMatch(appleTrade, {
    ...exactIsin,
    verified_isin: "US5949181045"
  }), false);
  assert.equal(api.isSafePortfolioResolverMatch(appleTrade, {
    ...exactIsin,
    match_count: 2
  }), false);
  assert.equal(api.isSafePortfolioResolverMatch(appleTrade, {
    ...exactIsin,
    match_status: "ambiguous"
  }), false);

  const appleNameOnly = { isin: "US0378331005", ticker: "", securityName: "Apple Inc." };
  assert.equal(api.isSafePortfolioResolverMatch(appleNameOnly, {
    security_id: "security-aapl",
    verified_isin: null,
    ticker: "AAPL",
    match_status: "matched_name",
    match_count: 1
  }), true);
  assert.equal(api.isSafePortfolioResolverMatch(appleNameOnly, {
    security_id: "security-aapl",
    verified_isin: "US5949181045",
    ticker: "AAPL",
    match_status: "matched_name",
    match_count: 1
  }), false);
  assert.equal(api.isSafePortfolioResolverMatch({
    ...appleNameOnly,
    ticker: "MSFT"
  }, {
    security_id: "security-aapl",
    verified_isin: null,
    ticker: "AAPL",
    match_status: "matched_name",
    match_count: 1
  }), false);
});

test("Wertpapier-Stammdaten bleiben im lokalen Portfolio-Backup erhalten und alte Backups bleiben lesbar", () => {
  const securityCache = [{
    security_id: "5722411b-57ba-4054-90ec-25aeef172602",
    company_id: "b06d6344-9866-43a8-92d8-f8e18567d54c",
    ticker: "AAPL",
    verified_isin: null,
    exchange: "Nasdaq",
    security_name: "Apple Inc.",
    company_name: "Apple Inc.",
    currency: "USD",
    asset_type: "stock"
  }];
  const normalized = plain(api.normalizePortfolioSecurityCache(securityCache));
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].ticker, "AAPL");
  assert.equal(normalized[0].isin, "");

  const snapshot = {
    version: 1,
    transactions: [],
    manualMappings: {},
    manualOverrides: {},
    securityCache: normalized,
    updatedAt: "2026-12-27T12:00:00.000Z"
  };
  const backup = api.createPortfolioBackup(snapshot);
  const restored = plain(api.parsePortfolioBackup(JSON.stringify(backup)));
  assert.equal(restored.securityCache.length, 1);
  assert.equal(restored.securityCache[0].security_id, securityCache[0].security_id);
  assert.equal(restored.securityCache[0].ticker, "AAPL");

  const legacyBackup = {
    format: "dividendenpilot-portfolio",
    formatVersion: 1,
    portfolio: {
      version: 1,
      transactions: [],
      manualMappings: {},
      manualOverrides: {}
    }
  };
  assert.deepEqual(plain(api.parsePortfolioBackup(JSON.stringify(legacyBackup))).securityCache, []);
});


test("Portfolio-Resolver nutzt den lokalen Cache erneut und sendet nur neue Kennungen", async () => {
  const securityId = "5722411b-57ba-4054-90ec-25aeef172602";
  const securityCache = [{
    security_id: securityId,
    company_id: "b06d6344-9866-43a8-92d8-f8e18567d54c",
    ticker: "AAPL",
    verified_isin: "US0378331005",
    exchange: "Nasdaq",
    security_name: "Apple Inc.",
    company_name: "Apple Inc.",
    currency: "USD"
  }];
  const trade = {
    isin: "US0378331005",
    ticker: "",
    securityName: "Apple Inc."
  };
  const mappingKey = api.makePortfolioMappingKey(trade);
  let calls = [];
  const resolver = loadResolverApi(async (name, args) => {
    calls.push({ name, args: plain(args) });
    return {
      data: [{
        input_isin: "US0378331005",
        input_name: "Apple Inc.",
        security_id: securityId,
        company_id: "b06d6344-9866-43a8-92d8-f8e18567d54c",
        verified_isin: "US0378331005",
        ticker: "AAPL",
        exchange: "Nasdaq",
        security_name: "Apple Inc.",
        match_status: "matched_isin",
        match_count: 1
      }],
      error: null
    };
  });

  const cached = await resolver.resolvePortfolioSecurities(
    [trade, { ...trade, securityName: "Apple Inc." }],
    { [mappingKey]: securityId },
    securityCache
  );
  assert.equal(calls.length, 0, "Eine bereits lokal gespeicherte Zuordnung darf nicht erneut an Supabase gehen.");
  assert.equal(cached.reusedCount, 1, "Mehrere Transaktionen derselben ISIN zählen als eine Wertpapierkennung.");
  assert.equal(cached.matchedCount, 0);

  const fresh = await resolver.resolvePortfolioSecurities([trade], {}, []);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, "resolve_mvp_portfolio_positions");
  assert.deepEqual(Object.keys(calls[0].args).sort(), ["isin_values", "name_values"]);
  assert.deepEqual(calls[0].args.isin_values, ["US0378331005"]);
  assert.deepEqual(calls[0].args.name_values, ["Apple Inc."]);
  assert.equal(fresh.manualMappings[mappingKey], securityId);
  assert.equal(fresh.securityCache.length, 1);
  assert.equal(fresh.matchedCount, 1);
});


test("Nicht zugeordnete Bestandszeilen lassen sich direkt über v5 suchen und lokal zuordnen", () => {
  const start = html.indexOf("function renderPortfolioPositionsTable(");
  const end = html.indexOf("\nfunction renderPortfolioCurrent(", start);
  assert.ok(start >= 0 && end > start);
  const source = html.slice(start, end);
  assert.match(source, /if \(!position\.security\)/);
  assert.match(source, /searchPortfolioSecurities\(query, 8\)/);
  assert.match(source, /\[position\.mappingKey\]: String\(security\.security_id\)/);
  assert.match(source, /securityCache: mergePortfolioSecurityCache\(portfolioData\.securityCache, \[security\]\)/);
  assert.match(source, /persistLocalPortfolio\(next\)/);
});
