import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
  new URL("../.github/workflows/supabase-migration-validation.yml", import.meta.url),
  "utf8",
);
const validator = readFileSync(
  new URL("../scripts/validate-migrations.py", import.meta.url),
  "utf8",
);

test("migration CI uses pinned actions, Python 3.13 and the PostgreSQL 17 parser", () => {
  assert.match(
    workflow,
    /uses: actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7\.0\.1/,
  );
  assert.match(
    workflow,
    /uses: actions\/setup-python@ece7cb06caefa5fff74198d8649806c4678c61a1 # v6/,
  );
  assert.match(workflow, /python-version: "3\.13"/);
  assert.match(workflow, /pglast==7\.25/);
});

test("migration CI parses every local SQL migration without touching a database", () => {
  assert.match(workflow, /python scripts\/validate-migrations\.py/);
  assert.doesNotMatch(workflow, /supabase start|supabase db reset|supabase db push|--remote|supabase link|functions deploy/i);
  assert.doesNotMatch(workflow, /SUPABASE_ACCESS_TOKEN|SUPABASE_DB_PASSWORD/);
});

test("the validator checks timestamp uniqueness and PostgreSQL syntax", () => {
  assert.match(validator, /MIGRATIONS_DIR = ROOT \/ "supabase" \/ "migrations"/);
  assert.match(validator, /\\d\{14\}/);
  assert.match(validator, /parse_sql\(/);
  assert.match(validator, /Duplicate migration version/);
  assert.match(validator, /No SQL migration files found/);
});

 
test("migration CI verifies the dated remote ledger snapshot offline", () => {
  assert.match(workflow, /python scripts\/validate_migration_ledger\.py/);
  assert.match(workflow, /python -m unittest discover -s scripts -p 'test_\*\.py'/);
  assert.match(validator, /PostgreSQL 17/);
  const ledgerValidator = readFileSync(
    new URL("../scripts/validate_migration_ledger.py", import.meta.url),
    "utf8",
  );
  assert.match(ledgerValidator, /expected_pending/);
  assert.match(ledgerValidator, /Remote migrations missing locally/);
  assert.match(ledgerValidator, /Duplicate local migration version/);
  assert.match(ledgerValidator, /live Supabase CLI/);
});

 
test("migration CI runs directly on feature, integration and release candidate branches", () => {
  assert.ok(workflow.includes("- 'improve/**'"));
  assert.ok(workflow.includes("- 'integration/**'"));
  assert.ok(workflow.includes("- 'release/**'"));
});
