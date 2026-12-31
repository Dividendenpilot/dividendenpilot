import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const runbook = readFileSync(new URL("../docs/release-rollout-runbook.md", import.meta.url), "utf8");
const reconciliation = readFileSync(new URL("../docs/migration-history-reconciliation.md", import.meta.url), "utf8");
const migrationDir = new URL("../supabase/migrations/", import.meta.url);

const restoredMigrations = [
  ["20261227192244_create_verified_mvp_search_index.sql", "create table if not exists public.mvp_search_index"],
  ["20261227193602_safe_mvp_stock_finder_search_v5.sql", "create or replace function public.search_mvp_securities_with_valuation_filters_v5"],
  ["20261227200203_resolve_mvp_portfolio_isin_or_exact_name.sql", "create or replace function public.resolve_mvp_portfolio_positions"],
  ["20261227200905_harden_legacy_public_mvp_search_rpcs.sql", "revoke execute on function public.list_mvp_securities() from anon, authenticated"],
];

test("all remote migration sources are restored locally and versions are unique", () => {
  const files = readdirSync(migrationDir).filter((file) => file.endsWith(".sql"));

  for (const [file, expectedSql] of restoredMigrations) {
    const version = file.slice(0, 14);
    assert.equal(
      files.filter((candidate) => candidate.startsWith(`${version}_`)).length,
      1,
      `Expected exactly one local file for restored migration ${version}`,
    );
    assert.ok(files.includes(file), `Missing restored migration file: ${file}`);
    const sql = readFileSync(new URL(file, migrationDir), "utf8");
    assert.ok(sql.includes(expectedSql), `Restored migration content missing expected SQL: ${file}`);
    assert.ok(sql.length > 1000, `Restored migration appears truncated: ${file}`);
  }
});

test("reconciliation documents 67 applied remote versions and 24 pending files", () => {
  assert.match(reconciliation, /Remote registrierte Migrationen \| 67/);
  assert.match(reconciliation, /Lokale SQL-Dateien im aktuellen Branch \| 91/);
  assert.match(reconciliation, /Übereinstimmende Versionen \| 67/);
  assert.match(reconciliation, /Remote-only \| 0/);
  assert.match(reconciliation, /Local-only \/ ausstehend \| 24/);
  assert.match(reconciliation, /statements\[1\]/);
  assert.match(runbook, /Insgesamt liegen 91 SQL-Dateien im Branch: 67 bereits angewendet und 24 noch ausstehend/);
  assert.match(runbook, /91 Einträge insgesamt/);
});

test("rollout runbook keeps hosted writes behind CLI preflight and approval", () => {
  assert.match(reconciliation, /supabase migration list --remote/);
  assert.match(reconciliation, /supabase db push --dry-run --remote/);
  assert.match(reconciliation, /Nicht ausgeführt/);
  assert.match(runbook, /Keine migration repair/);
  assert.match(runbook, /kein --include-all/);
});

 
test("dated migration ledger snapshot records the independently read-only checked 67/91/24 set", () => {
  const snapshot = JSON.parse(readFileSync(
    new URL("../supabase/fixtures/migration-ledger-2026-12-31.json", import.meta.url),
    "utf8",
  ));
  assert.equal(snapshot.snapshot_date, "2026-12-31");
  assert.equal(snapshot.remote_count, 67);
  assert.equal(snapshot.local_count, 91);
  assert.equal(snapshot.pending_count, 24);
  assert.equal(snapshot.remote_migrations.length, 67);
  assert.equal(snapshot.expected_pending.length, 24);
});
