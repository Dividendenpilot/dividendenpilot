import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const validator = readFileSync(new URL("../scripts/validate-migrations.py", import.meta.url), "utf8");
const baseline = readFileSync(new URL("../docs/database-migration-baseline.md", import.meta.url), "utf8");

test("migration validator checks unique 14-digit timestamps and PostgreSQL syntax", () => {
  assert.match(validator, /FILENAME_PATTERN = re\.compile/);
  assert.match(validator, /\\d\{14\}/);
  assert.match(validator, /seen_versions/);
  assert.match(validator, /Duplicate migration version/);
  assert.match(validator, /parse_sql\(sql\)/);
  assert.match(validator, /No SQL migration files found/);
});

test("baseline gap is documented without claiming that syntax parsing is a replay", () => {
  assert.match(baseline, /public\.data_import_jobs/);
  assert.match(baseline, /42P01/);
  assert.match(baseline, /pglast 7\.25/);
  assert.match(baseline, /kein vollständiger Datenbank-Replay/);
  assert.match(baseline, /exakte Ausgangsschema unmittelbar vor der ersten Migration/);
});
