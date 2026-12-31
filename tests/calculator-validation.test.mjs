import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("const ids =");
const end = html.indexOf("ids.forEach", start);
assert.ok(start >= 0 && end > start);

function run(values) {
  const elements = {};
  for (const id of ["capital","yield","saving","goal","return","tax","years","date","gross","net","needed","pct","forecast","bar"]) {
    elements[id] = { value: values[id] ?? "", textContent: "", style: {} };
  }
  const sandbox = { Intl, $: id => elements[id] };
  vm.createContext(sandbox);
  vm.runInContext(html.slice(start, end) + "\ncalc();", sandbox);
  return elements;
}
const defaults = {capital:"10000",yield:"4",saving:"250",goal:"1000",return:"6",tax:"26.375"};

test("Standardwerte erzeugen eine plausible Berechnung", () => {
  const e = run(defaults);
  assert.equal(e.needed.textContent, "300.000 €");
  assert.notEqual(e.years.textContent, "Eingaben prüfen");
  assert.doesNotMatch(e.forecast.textContent, /NaN|Infinity/);
});

test("Leere Felder und Werte außerhalb der Grenzen werden nicht als gültige Zahlen behandelt", () => {
  const invalid = [
    {capital:""}, {saving:""}, {tax:""}, {return:""},
    {capital:"-1"}, {saving:"-1"}, {yield:"0"}, {yield:"0.09"},
    {goal:"0"}, {return:"-100"}, {return:"51"}, {tax:"101"}, {tax:"-1"},
    {capital:"abc"}, {yield:"Infinity"}, {capital:"1e308"}, {saving:"1e308"},
    {yield:"101"}, {goal:"1e10"}
  ];
  for (const change of invalid) {
    const e = run({...defaults,...change});
    assert.equal(e.years.textContent, "Eingaben prüfen", JSON.stringify(change));
    assert.equal(e.gross.textContent, "–");
    assert.equal(e.bar.style.width, "0%");
  }
});

test("Nullwerte sind dort zulässig, wo sie fachlich sinnvoll sind", () => {
  const e = run({...defaults,capital:"0",saving:"0",return:"0",tax:"0"});
  assert.equal(e.years.textContent, "Nicht erreicht");
  assert.equal(e.gross.textContent, "0 €");
});

test("Maximalwerte bleiben endlich und erzeugen keine ungültige Ausgabe", () => {
  const e = run({...defaults,capital:"1000000000000",saving:"1000000000000",goal:"1000000000",yield:"100",return:"50"});
  for (const id of ["gross","net","needed","pct","forecast"]) assert.doesNotMatch(e[id].textContent, /NaN|Infinity|∞/);
});

test("Steuerannahme verändert nur die aktuelle Netto-Ausschüttung, nicht das Bruttoziel", () => {
  const gross = run({...defaults,tax:"0"});
  const taxed = run({...defaults,tax:"50"});
  assert.equal(gross.gross.textContent, "33 €");
  assert.equal(taxed.net.textContent, "17 €");
  for (const id of ["years","date","gross","needed","pct","forecast"]) {
    if (id !== "date") assert.equal(gross[id].textContent, taxed[id].textContent);
  }
  assert.equal(gross.bar.style.width, taxed.bar.style.width);
});

test("Bereits erreichtes Ziel benötigt null Monate; negative Rendite kann Ziel unerreichbar machen", () => {
  const reached = run({...defaults,capital:"300000"});
  assert.equal(reached.years.textContent, "0 Monate");
  assert.equal(reached.pct.textContent, "100 %");
  const falling = run({...defaults,capital:"10000",saving:"0",return:"-99"});
  assert.equal(falling.years.textContent, "Nicht erreicht");
});
