import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const helperStart = html.indexOf("function clearPersonalDividendCalendar(");
const helperEnd = html.indexOf("async function loadDividendCalendar(", helperStart);
const loaderEnd = html.indexOf("const PORTFOLIO_STORAGE_KEY", helperEnd);
assert.ok(helperStart >= 0 && helperEnd > helperStart && loaderEnd > helperEnd,
  "Die Funktionen für den öffentlichen und persönlichen Kalender müssen vorhanden sein.");
const calendarSource = html.slice(helperStart, loaderEnd);

function makeElement(initial = {}) {
  return {
    textContent: "",
    value: "",
    attributes: {},
    replaceChildrenCalls: 0,
    classList: {
      added: [],
      removed: [],
      add(value) { this.added.push(value); },
      remove(value) { this.removed.push(value); }
    },
    replaceChildren() { this.replaceChildrenCalls++; },
    setAttribute(name, value) { this.attributes[name] = value; },
    ...initial
  };
}

function createCalendarContext(fetchImpl) {
  const elements = {
    calendarYear: makeElement({ value: "2027" }),
    calendarStatus: makeElement(),
    calendarRetryButton: makeElement({ hidden: true, disabled: true }),
    calendarGrid: makeElement(),
    calendarNote: makeElement(),
    portfolioCalendarGrid: makeElement(),
    portfolioCalendarYearLabel: makeElement(),
    portfolioDividendCount: makeElement(),
    portfolioDividendCompanies: makeElement(),
    portfolioDividendTotal: makeElement(),
    portfolioCalendarStatus: makeElement()
  };
  const rendered = [];
  const context = {
    activeCalendarRequest: 0,
    currentDividendCalendarPayload: { year: 2026, events: [{ ticker: "OLD" }] },
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_KEY: "public-test-key",
    fetch: fetchImpl,
    $: id => elements[id],
    renderDividendCalendar: payload => rendered.push({ kind: "public", year: payload.year }),
    renderPersonalDividendCalendar: payload => {
      rendered.push({ kind: "personal", year: payload.year });
      elements.portfolioCalendarYearLabel.textContent = "Kalenderjahr " + payload.year + " · synchron mit dem Unternehmenskalender";
    }
  };
  vm.createContext(context);
  vm.runInContext(calendarSource + "\nglobalThis.runCalendar = loadDividendCalendar;", context);
  return { context, elements, rendered };
}

test("ein Kalender-Ladefehler entfernt alte persönliche Zahlungen statt das Vorjahr stehen zu lassen", async () => {
  const { context, elements, rendered } = createCalendarContext(async () => ({
    ok: false,
    status: 503,
    json: async () => ({ success: false, error: "Vorübergehend nicht erreichbar" })
  }));

  await context.runCalendar();

  assert.equal(context.currentDividendCalendarPayload, null);
  assert.equal(elements.calendarGrid.replaceChildrenCalls, 2);
  assert.equal(elements.portfolioCalendarGrid.replaceChildrenCalls, 2);
  assert.equal(elements.portfolioCalendarYearLabel.textContent, "Kalenderjahr 2027 · nicht verfügbar");
  assert.match(elements.portfolioCalendarStatus.textContent, /nicht verfügbar/);
  assert.equal(elements.portfolioDividendCount.textContent, "–");
  assert.equal(elements.portfolioDividendCompanies.textContent, "–");
  assert.equal(elements.portfolioDividendTotal.textContent, "–");
  assert.match(elements.calendarStatus.textContent, /Vorübergehend nicht erreichbar/);
  assert.equal(elements.calendarRetryButton.hidden, false);
  assert.equal(elements.calendarRetryButton.disabled, false);
  assert.ok(html.includes('$("calendarRetryButton").addEventListener("click", loadDividendCalendar)'));
  assert.deepEqual(rendered, []);
  assert.equal(elements.calendarGrid.attributes["aria-busy"], "false");
});

test("eine verspätete Antwort für ein älteres Kalenderjahr überschreibt keine neuere Auswahl", async () => {
  const pending = [];
  const { context, elements, rendered } = createCalendarContext(
    () => new Promise(resolve => pending.push(resolve))
  );

  elements.calendarYear.value = "2026";
  const olderRequest = context.runCalendar();
  elements.calendarYear.value = "2027";
  const newerRequest = context.runCalendar();

  pending[1]({
    ok: true,
    json: async () => ({ success: true, year: 2027, events: [] })
  });
  await newerRequest;
  pending[0]({
    ok: true,
    json: async () => ({ success: true, year: 2026, events: [] })
  });
  await olderRequest;

  assert.deepEqual(JSON.parse(JSON.stringify(rendered)), [
    { kind: "public", year: 2027 },
    { kind: "personal", year: 2027 }
  ]);
  assert.equal(elements.portfolioCalendarYearLabel.textContent, "Kalenderjahr 2027 · synchron mit dem Unternehmenskalender");
  assert.equal(elements.calendarRetryButton.hidden, true);
  assert.equal(elements.calendarRetryButton.disabled, true);
  assert.equal(elements.calendarGrid.attributes["aria-busy"], "false");
});


test("Kalenderjahre bleiben mit der UTC-API-Grenze synchron und respektieren das Mindestjahr", () => {
  const start = html.indexOf("function getCalendarYearRange(");
  const end = html.indexOf("\n}", start) + 2;
  assert.ok(start >= 0 && end > start);
  const context = {};
  vm.createContext(context);
  vm.runInContext(html.slice(start, end), context);

  const localYearAhead = {
    getUTCFullYear: () => 2026,
    getFullYear: () => 2027
  };
  assert.deepEqual(JSON.parse(JSON.stringify(context.getCalendarYearRange(localYearAhead))), {
    first: 2025,
    last: 2031,
    selected: 2027
  });

  const earliestApiYear = { getUTCFullYear: () => 2020 };
  assert.deepEqual(JSON.parse(JSON.stringify(context.getCalendarYearRange(earliestApiYear))), {
    first: 2020,
    last: 2025,
    selected: 2021
  });

  const initStart = html.indexOf('const calendarYearSelect = $("calendarYear")');
  const initEnd = html.indexOf("calendarYearSelect.addEventListener", initStart);
  assert.ok(initStart >= 0 && initEnd > initStart);
  const initSource = html.slice(initStart, initEnd);
  assert.match(initSource, /const calendarYearRange = getCalendarYearRange\(\)/);
  assert.doesNotMatch(initSource, /new Date\(\)\.getFullYear\(\)/);
});


test("The public calendar event counter is labeled as payments, not unique payment days", () => {
  assert.ok(html.includes('<div><strong id="calendarCount">–</strong><span>bestätigte Zahlungen</span></div>'));
  assert.ok(!html.includes('<div><strong id="calendarCount">–</strong><span>bestätigte Zahlungstage</span></div>'));
  assert.ok(html.includes('$("calendarCount").textContent = String(events.length)'));
});



const calendarDateStart = html.indexOf("function isValidIsoCalendarDate(");
const calendarDateEnd = html.indexOf("function formatDividendPerShare(", calendarDateStart);
assert.ok(calendarDateStart >= 0 && calendarDateEnd > calendarDateStart,
  "Die strenge Kalender-Datumsprüfung muss vorhanden sein.");
const calendarDateContext = {};
vm.createContext(calendarDateContext);
vm.runInContext(
  html.slice(calendarDateStart, calendarDateEnd) +
  "\nglobalThis.validateCalendarDate = isValidIsoCalendarDate;" +
  "\nglobalThis.filterCalendarYear = filterCalendarEventsForYear;",
  calendarDateContext
);

test("Kalender-Datumsprüfung akzeptiert Schaltjahre und verwirft unmögliche oder nicht kanonische Daten", () => {
  for (const date of ["2000-02-29", "2024-02-29", "2027-01-01", "2027-12-31", "0001-01-01"]) {
    assert.equal(calendarDateContext.validateCalendarDate(date), true, "valid date rejected: " + date);
  }
  for (const date of ["1900-02-29", "2027-02-29", "2027-04-31", "2027-13-01", "2027-00-10", "2027-2-03", "2027-01-00", "2027-01-01T00:00:00Z", "not-a-date"]) {
    assert.equal(calendarDateContext.validateCalendarDate(date), false, "invalid date accepted: " + date);
  }
});

test("Der öffentliche Kalender filtert strikt nach Jahr und gültigem ISO-Zahlungstag", () => {
  const events = [
    { id: "in-year", payment_date: "2027-03-15" },
    { id: "other-year", payment_date: "2026-12-31" },
    { id: "invalid-leap-day", payment_date: "2027-02-29" },
    { id: "invalid-month", payment_date: "2027-13-01" },
    { id: "timestamp", payment_date: "2027-03-15T00:00:00Z" },
    { id: "missing-date" }
  ];
  const filtered = calendarDateContext.filterCalendarYear(events, 2027);
  assert.deepEqual(JSON.parse(JSON.stringify(filtered)), [{ id: "in-year", payment_date: "2027-03-15" }]);
  assert.deepEqual(JSON.parse(JSON.stringify(calendarDateContext.filterCalendarYear(events, "not-a-year"))), []);
  assert.deepEqual(JSON.parse(JSON.stringify(calendarDateContext.filterCalendarYear(null, 2027))), []);
});

test("Öffentliche Dividendennachweise akzeptieren nur sichere HTTPS-Links ohne Zugangsdaten", () => {
  const rendererStart = html.indexOf("function renderDividendCalendar(payload)");
  const rendererEnd = html.indexOf("function getCalendarYearRange(", rendererStart);
  assert.ok(rendererStart >= 0 && rendererEnd > rendererStart,
    "Der öffentliche Kalender-Renderer muss vorhanden sein.");
  const renderer = html.slice(rendererStart, rendererEnd);
  assert.match(renderer, /isSafeDividendSourceUrl\(sourceUrl\)/);
  assert.match(renderer, /link\.rel = "noopener noreferrer"/);
  assert.match(renderer, /link\.target = "_blank"/);
  assert.match(renderer, /link\.textContent = "Originalmeldung: "/);

  const start = html.indexOf("function isSafeDividendSourceUrl(");
  const end = html.indexOf("\n}", start) + 2;
  assert.ok(start >= 0 && end > start, "Die sichere Quellenlink-Prüfung muss vorhanden sein.");
  const context = { URL };
  vm.createContext(context);
  vm.runInContext(
    html.slice(start, end) + "\nglobalThis.isSafeDividendSourceUrl = isSafeDividendSourceUrl;",
    context
  );

  for (const url of [
    "https://www.sec.gov/Archives/edgar/data/example.htm",
    "https://investors.example.com/dividends?year=2027"
  ]) {
    assert.equal(context.isSafeDividendSourceUrl(url), true, "valid HTTPS source rejected: " + url);
  }

  for (const url of [
    "http://investors.example.com/dividends",
    "javascript:alert(1)",
    "data:text/html,example",
    "ftp://investors.example.com/dividends",
    "//investors.example.com/dividends",
    "https://user:password@investors.example.com/dividends",
    "https://",
    "",
    null
  ]) {
    assert.equal(context.isSafeDividendSourceUrl(url), false, "unsafe source accepted: " + url);
  }
});
