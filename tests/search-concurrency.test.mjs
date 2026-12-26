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
