import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const start = html.indexOf("function getProjectedDate(");
const end = html.indexOf("function calc()", start);
assert.ok(start >= 0 && end > start, "Datums-Hilfsfunktion muss vor calc stehen.");

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  html.slice(start, end) + "\nglobalThis.getProjectedDate = getProjectedDate;",
  sandbox,
  { filename: "index.html:calculator-date-helper" }
);

test("Dividendenrechner addiert Monate ohne Überlauf am Monatsende", () => {
  const cases = [
    ["2026-01-31T12:00:00.000Z", 1, "2026-02-01"],
    ["2026-01-30T12:00:00.000Z", 1, "2026-02-01"],
    ["2026-12-31T12:00:00.000Z", 1, "2027-01-01"],
    ["2026-08-31T12:00:00.000Z", 6, "2027-03-01"],
    ["2026-05-15T12:00:00.000Z", 0, "2026-05-01"]
  ];
  for (const [input, months, expected] of cases) {
    const result = sandbox.getProjectedDate(months, new Date(input));
    assert.equal(result.toISOString().slice(0, 10), expected);
  }
});
