import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

class MockElement {
  constructor(tagName) {
    this.tagName = String(tagName).toLowerCase();
    this.children = [];
    this.attributes = {};
    this.className = "";
    this.textContent = "";
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
}

function collect(node, tagName) {
  return [
    ...(node.tagName === tagName ? [node] : []),
    ...node.children.flatMap(child => collect(child, tagName))
  ];
}

const helperStart = html.indexOf("function selectTrendFundamentals(");
const helperEnd = html.indexOf("function renderCompanyAnalysis(", helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart,
  "Trend-Hilfsfunktionen müssen vor renderCompanyAnalysis stehen.");
const helperSource = html.slice(helperStart, helperEnd);

const document = {
  createElement: tagName => new MockElement(tagName),
  createElementNS: (_namespace, tagName) => new MockElement(tagName)
};
function addTextElement(parent, tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = String(text);
  parent.appendChild(element);
  return element;
}

const sandbox = { document, addTextElement };
vm.createContext(sandbox);
vm.runInContext(
  helperSource + "\nglobalThis.trendTestApi = {" +
    "selectTrendFundamentals, normalizeTrendCurrency, formatTrendPeriod, renderTrendChart" +
  "};",
  sandbox,
  { filename: "index.html:trend-helpers" }
);
const api = sandbox.trendTestApi;

test("das vollständige Inline-JavaScript ist syntaktisch gültig", () => {
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const inlineScripts = scriptTags
    .filter(match => !/\bsrc\s*=/.test(match[1]))
    .map(match => match[2])
    .filter(source => source.trim());
  assert.ok(inlineScripts.length > 0, "Mindestens ein Inline-Script muss vorhanden sein.");
  inlineScripts.forEach((source, index) => {
    assert.doesNotThrow(
      () => new vm.Script(source, { filename: `index.html:inline-${index + 1}` })
    );
  });
});

test("SEC-API-Periodentypen und Währungen werden getrennt", () => {
  const rows = [
    { quarter_end: "2025-12-31", period_type: "annual", currency: "USD", revenue_value: 400 },
    { quarter_end: "2026-03-31", period_type: "quarterly", currency: "USD", revenue_value: 100 },
    { quarter_end: "2026-06-30", period_type: "quarterly", currency: "USD", revenue_value: 110 },
    { quarter_end: "2026-09-30", period_type: "quarterly", currency: "USD", revenue_value: 120 },
    { quarter_end: "2026-12-31", period_type: "ytd", currency: "USD", revenue_value: 330 },
    { quarter_end: "2026-12-31", period_type: "quarter", currency: "USD", revenue_value: 999 },
    { quarter_end: "2026-12-31", period_type: "quarterly", currency: "USD", revenue_value: 130 },
    { quarter_end: "2026-12-31", period_type: "quarterly", currency: "EUR", revenue_value: 131 }
  ];
  assert.deepEqual(
    api.selectTrendFundamentals(rows, "quarterly", "usd").map(row => row.revenue_value),
    [100, 110, 120, 130]
  );
  assert.deepEqual(
    api.selectTrendFundamentals(rows, "annual", "USD").map(row => row.revenue_value),
    [400]
  );
  assert.deepEqual(
    api.selectTrendFundamentals(rows, "quarterly", "EUR").map(row => row.revenue_value),
    [131]
  );
  assert.deepEqual(Array.from(api.selectTrendFundamentals(rows, "unknown", "USD")), []);
  assert.deepEqual(Array.from(api.selectTrendFundamentals(rows, null, "USD")), []);
});

test("die Finanzhistorie begrenzt sich auf die letzten zwölf Zeitpunkte", () => {
  const rows = Array.from({ length: 15 }, (_, index) => ({
    quarter_end: `2023-${String(index + 1).padStart(2, "0")}-01`,
    period_type: "quarterly",
    currency: "USD",
    value: index
  }));
  assert.deepEqual(
    api.selectTrendFundamentals(rows, "quarterly", "USD").map(row => row.value),
    [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
  );
});

test("Dividendeneinheiten werden unabhängig von Leerzeichen normalisiert", () => {
  assert.equal(api.normalizeTrendCurrency({ unit: "USD / Aktie" }, "EUR"), "USD");
  assert.equal(api.normalizeTrendCurrency({ unit: "eur/Aktie" }, "USD"), "EUR");
  assert.equal(api.normalizeTrendCurrency({ currency: "gbp", unit: "USD / Aktie" }, "EUR"), "GBP");
  assert.equal(api.normalizeTrendCurrency({}, " chf "), "CHF");
});

test("Quartals- und Jahreslabels sind eindeutig", () => {
  assert.equal(api.formatTrendPeriod({ quarter_end: "2026-12-31", period_type: "quarter" }), "Q4 2026");
  assert.equal(api.formatTrendPeriod({ quarter_end: "2025-06-30", period_type: "annual" }), "2025");
  assert.equal(api.formatTrendPeriod({}), "Zeitraum unbekannt");
});

test("ein einzelner Datenpunkt erzeugt kein irreführendes Diagramm", () => {
  const parent = new MockElement("div");
  const rendered = api.renderTrendChart(
    parent, "Umsatz", "Einzelwert", [{ label: "Q1 2026", value: 100 }],
    value => String(value), value => String(value)
  );
  assert.equal(rendered, false);
  assert.equal(parent.children.length, 0);
});

test("SVG zeigt positive und negative Werte mit Beschriftung und Tooltips", () => {
  const parent = new MockElement("div");
  const points = [
    { label: "Q1 2026", value: -50 },
    { label: "Q2 2026", value: 0 },
    { label: "Q3 2026", value: 125 }
  ];
  const rendered = api.renderTrendChart(
    parent, "Nettogewinn", "Negative Werte sind möglich.",
    points, value => `${value} USD`, value => String(Math.round(value))
  );
  assert.equal(rendered, true);

  const svg = collect(parent, "svg")[0];
  assert.ok(svg, "SVG muss vorhanden sein.");
  assert.equal(svg.attributes.role, "img");
  assert.match(svg.attributes["aria-label"], /Nettogewinn/);
  assert.equal(collect(svg, "polyline").length, 1);
  assert.equal(collect(svg, "circle").length, 3);
  assert.equal(collect(svg, "title").length, 4, "SVG-Titel plus drei Punkt-Tooltips.");
  assert.equal(collect(svg, "line").length, 4, "Drei Rasterlinien plus Nulllinie.");
  const polylinePoints = collect(svg, "polyline")[0].attributes.points;
  assert.ok(!/NaN|Infinity/.test(polylinePoints));
});

test("konstante Nullwerte bleiben ohne NaN oder Infinity darstellbar", () => {
  const parent = new MockElement("div");
  assert.equal(
    api.renderTrendChart(parent, "Cashflow", "Nullreihe",
      [{ label: "Q1 2026", value: 0 }, { label: "Q2 2026", value: 0 }],
      value => String(value), value => String(value)),
    true
  );
  const points = collect(parent, "polyline")[0].attributes.points;
  assert.ok(!/NaN|Infinity/.test(points));
});
