import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const start = html.indexOf("async function searchSecurities()");
const end = html.indexOf("async function loadCompanyAnalysis(", start);
assert.ok(start >= 0 && end > start, "Suchfunktion muss im erwarteten Bereich von index.html stehen.");
const searchSource = html.slice(start, end);

function createHarness() {
  const pending = [];
  const label = { textContent: "Suchen" };
  const makeElement = (value = "") => ({
    value,
    textContent: "",
    hidden: false,
    disabled: false,
    replaceChildren() {},
    querySelector(selector) {
      assert.equal(selector, ".button-label");
      return label;
    }
  });
  const elements = {
    securitySearch: makeElement("Microsoft"),
    sectorFilter: makeElement(""),
    industryFilter: makeElement(""),
    minDividendYield: makeElement(""),
    minPeRatio: makeElement(""),
    maxPeRatio: makeElement(""),
    searchStatus: makeElement(""),
    searchResults: makeElement(""),
    analysisPanel: makeElement(""),
    searchButton: makeElement("")
  };
  const sandbox = {
    $: id => {
      assert.ok(elements[id], "Unbekanntes Mock-Element: " + id);
      return elements[id];
    },
    activeSearchRequest: 0,
    currentSearchResults: [],
    currentSearchSort: "relevance",
    supabaseClient: {
      rpc() {
        return new Promise(resolve => pending.push(resolve));
      }
    },
    renderSearchResults() {},
    console: { error() {} }
  };
  vm.createContext(sandbox);
  vm.runInContext(searchSource + "\nglobalThis.runSearch = searchSecurities;", sandbox);
  return { elements, label, pending, runSearch: sandbox.runSearch };
}

test("Eine ungültige KGV-Folgeanfrage entsperrt die Schaltfläche einer laufenden Suche", async () => {
  const harness = createHarness();
  const firstSearch = harness.runSearch();
  assert.equal(harness.elements.searchButton.disabled, true);
  assert.equal(harness.label.textContent, "Suche läuft");
  assert.equal(harness.pending.length, 1);

  harness.elements.minPeRatio.value = "20";
  harness.elements.maxPeRatio.value = "10";
  await harness.runSearch();

  assert.equal(harness.elements.searchButton.disabled, false);
  assert.equal(harness.label.textContent, "Suchen");
  assert.match(harness.elements.searchStatus.textContent, /Mindestwert darf nicht über dem Höchstwert liegen/);

  harness.pending[0]({ data: [], error: null });
  await firstSearch;
  assert.equal(harness.elements.searchButton.disabled, false);
  assert.equal(harness.label.textContent, "Suchen");
});

test("Eine leere Folgeanfrage entsperrt die Schaltfläche einer laufenden Suche", async () => {
  const harness = createHarness();
  const firstSearch = harness.runSearch();
  assert.equal(harness.elements.searchButton.disabled, true);
  assert.equal(harness.pending.length, 1);

  harness.elements.securitySearch.value = "";
  await harness.runSearch();

  assert.equal(harness.elements.searchButton.disabled, false);
  assert.equal(harness.label.textContent, "Suchen");
  assert.match(harness.elements.searchStatus.textContent, /Gib einen Namen oder Ticker ein/);

  harness.pending[0]({ data: [], error: null });
  await firstSearch;
  assert.equal(harness.elements.searchButton.disabled, false);
  assert.equal(harness.label.textContent, "Suchen");
});


function createComparisonHarness() {
  const pending = [];
  const results = {
    children: [],
    replaceChildren() { this.children = []; }
  };
  const selected = [
    { security_id: "security-a", ticker: "AAA", exchange: "NYSE", company_name: "Unternehmen A" },
    { security_id: "security-b", ticker: "BBB", exchange: "NASDAQ", company_name: "Unternehmen B" }
  ];
  const sandbox = {
    activeComparisonRequest: 0,
    selectedComparisonItems: selected,
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_KEY: "public-test-key",
    $: id => {
      assert.equal(id, "comparisonResults");
      return results;
    },
    addTextElement(target, tag, className, text) {
      target.children.push({ tag, className, text });
    },
    renderComparisonPanel() {},
    renderSearchResults() {},
    fetch() {
      return new Promise(resolve => pending.push(resolve));
    }
  };
  const controlsStart = html.indexOf("function invalidateCompanyComparisonRequest()");
  const controlsEnd = html.indexOf("function comparisonValue(", controlsStart);
  const compareStart = html.indexOf("async function runCompanyComparison()");
  const compareEnd = html.indexOf("function getSortedSearchResults(", compareStart);
  assert.ok(controlsStart >= 0 && controlsEnd > controlsStart);
  assert.ok(compareStart >= 0 && compareEnd > compareStart);
  const source = html.slice(controlsStart, controlsEnd) + "\n" + html.slice(compareStart, compareEnd) +
    "\nglobalThis.runComparison = runCompanyComparison; globalThis.removeFromComparison = toggleComparisonItem; globalThis.clearSelection = clearCompanyComparisonSelection;";
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  return { sandbox, pending, results, run: sandbox.runComparison, remove: sandbox.removeFromComparison, clearSelection: sandbox.clearSelection };
}

test("Änderungen an der Vergleichsauswahl entwerten einen laufenden Vergleich", async () => {
  const harness = createComparisonHarness();
  const oldComparison = harness.run();
  assert.equal(harness.pending.length, 2);
  assert.equal(harness.results.children.length, 1);
  assert.match(harness.results.children[0].text, /Lade aktuelle Unternehmensanalysen/);

  harness.remove({ security_id: "security-b" });
  assert.equal(harness.sandbox.selectedComparisonItems.length, 1);
  assert.equal(harness.sandbox.activeComparisonRequest, 2);
  assert.equal(harness.results.children.length, 0);

  const response = {
    ok: true,
    async json() { return { success: true, market_quote: null, fundamentals: [] }; }
  };
  harness.pending[0](response);
  harness.pending[1](response);
  await oldComparison;

  assert.equal(harness.results.children.length, 0);
  assert.equal(harness.sandbox.selectedComparisonItems.length, 1);
});


test("Zurücksetzen der Vergleichsauswahl entwertet ebenfalls einen laufenden Vergleich", async () => {
  const harness = createComparisonHarness();
  const oldComparison = harness.run();
  assert.equal(harness.pending.length, 2);
  assert.equal(harness.results.children.length, 1);

  harness.clearSelection();
  assert.equal(harness.sandbox.selectedComparisonItems.length, 0);
  assert.equal(harness.sandbox.activeComparisonRequest, 2);
  assert.equal(harness.results.children.length, 0);

  const response = {
    ok: true,
    async json() { return { success: true, market_quote: null, fundamentals: [] }; }
  };
  harness.pending[0](response);
  harness.pending[1](response);
  await oldComparison;

  assert.equal(harness.results.children.length, 0);
  assert.equal(harness.sandbox.selectedComparisonItems.length, 0);
});
