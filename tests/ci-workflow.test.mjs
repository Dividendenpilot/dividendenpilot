import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflow = fs.readFileSync(
  path.join(root, ".github/workflows/frontend-validation.yml"),
  "utf8"
);

test("CI typprüft alle zusätzlich versionierten Supabase-Edge-Functions mit gepinnter Deno-Version", () => {
  assert.match(
    workflow,
    /uses: denoland\/setup-deno@22d081ff2d3a40755e97629de92e3bcbfa7cf2ed # v2\.0\.5/
  );
  assert.match(workflow, /deno-version: 2\.9\.9/);
  assert.match(workflow, /deno check supabase\/functions\/get-company-analysis\/index\.ts/);
  assert.match(workflow, /deno check supabase\/functions\/get-dividend-calendar\/index\.ts/);
  assert.match(workflow, /deno check supabase\\/functions\\/get-stock-data\\/index\\.ts/);
  assert.match(workflow, /deno check supabase\\/functions\\/dp-fmp-probe\\/index\\.ts/);
  assert.match(workflow, /deno check supabase\\/functions\\/import-sec-companies\\/index\\.ts/);
});

test("CI behält die vollständige Node-Frontend-Regressionstestsuite bei", () => {
  assert.match(workflow, /node --test tests\/\*\.test\.mjs/);
});
