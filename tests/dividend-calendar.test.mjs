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
