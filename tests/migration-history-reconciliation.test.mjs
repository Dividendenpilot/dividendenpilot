import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const runbook = readFileSync(new URL("../docs/release-rollout-runbook.md", import.meta.url), "utf8");
const reconciliation = readFileSync(new URL("../docs/migration-history-reconciliation.md", import.meta.url), "utf8");

test("migration reconciliation records all remote-only versions and the correct totals", () => {
  for (const version of [
    "20261227192244",
    "20261227193602",
    "20261227200203",
    "20261227200905",
  ]) {
    assert.ok(reconciliation.includes(version), `Missing remote-only migration ${version}`);
  }

  assert.match(reconciliation, /Remote registrierte Migrationen \| 67/);
  assert.match(reconciliation, /Lokale SQL-Dateien im aktuellen Branch \| 87/);
  assert.match(reconciliation, /Local-only \/ ausstehend \| 24/);
  assert.match(reconciliation, /91 Remote-Einträge/);
  assert.match(runbook, /91 Einträge insgesamt/);
  assert.match(runbook, /Dieser aktuelle Stand erfüllt die Freigabekriterien nicht/);
});

test("rollout runbook blocks hosted writes until migration sources are restored", () => {
  assert.match(reconciliation, /Bis dahin nicht ausführen/);
  assert.match(reconciliation, /supabase migration repair/);
  assert.match(runbook, /Kein `supabase db push`/);
});
