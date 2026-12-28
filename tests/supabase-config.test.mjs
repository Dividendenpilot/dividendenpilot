import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const config = fs.readFileSync(path.join(root, "supabase/config.toml"), "utf8");

const expected = {
  "get-company-analysis": false,
  "get-dividend-calendar": false,
  "dp-market-data-worker": false,
  "dp-sec-facts-worker": false,
  "dp-sec-classification-import": false,
  "dp-sec-taxonomy-probe": false,
  "dp-sec-dividend-monitor-worker": false,
  "dp-dividend-newswire-monitor": false,
  "import-sec-facts": true,
  "get-stock-data": true,
  "dp-fmp-probe": true,
  "import-sec-companies": true
};

test("Supabase CLI config explicitly declares JWT verification for all 12 currently deployed Edge Functions", () => {
  const actual = {};
  const sectionPattern = /^\[functions\.([^\]]+)\]\s*\nverify_jwt\s*=\s*(true|false)\s*$/gm;
  for (const match of config.matchAll(sectionPattern)) {
    assert.equal(actual[match[1]], undefined, "Doppelte Funktionskonfiguration: " + match[1]);
    actual[match[1]] = match[2] === "true";
  }
  assert.deepEqual(actual, expected);
});

test("Worker ohne Supabase-JWT verlangen weiterhin das private Worker-Secret", () => {
  const workers = [
    "dp-market-data-worker",
    "dp-sec-facts-worker",
    "dp-sec-classification-import",
    "dp-sec-taxonomy-probe",
    "dp-sec-dividend-monitor-worker",
    "dp-dividend-newswire-monitor"
  ];
  workers.forEach(name => {
    const source = fs.readFileSync(
      path.join(root, "supabase", "functions", name, "index.ts"),
      "utf8"
    );
    assert.match(source, /x-worker-secret/i, name + " muss den Worker-Secret-Header unterstützen.");
    assert.match(source, /dp_get_worker_secret/, name + " muss das Worker-Secret serverseitig prüfen.");
  });
});

test("alle zwölf konfigurierten Edge Functions besitzen einen versionierten lokalen Quellcode", () => {
  for (const name of Object.keys(expected)) {
    const sourcePath = path.join(root, "supabase", "functions", name, "index.ts");
    assert.ok(fs.existsSync(sourcePath), `Fehlender Edge-Function-Quellcode: ${name}`);
  }
});
