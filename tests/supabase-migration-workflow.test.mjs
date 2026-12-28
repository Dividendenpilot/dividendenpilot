import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
  new URL("../.github/workflows/supabase-migration-validation.yml", import.meta.url),
  "utf8",
);

test("Supabase migration CI uses pinned actions and a pinned stable CLI", () => {
  assert.match(
    workflow,
    /uses: actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7\.0\.1/,
  );
  assert.match(
    workflow,
    /uses: supabase\/setup-cli@689adcfb80d947100a1eab127289b97d1fb07b13 # v3\.2\.0/,
  );
  assert.match(workflow, /version: 3\.8\.0/);
});

test("migration CI replays all migrations only against a fresh local stack", () => {
  assert.match(workflow, /supabase start -x studio,inbucket,logflare,vector,supavisor/);
  assert.match(workflow, /supabase db reset --no-seed/);
  assert.match(workflow, /supabase migration list/);
  assert.match(workflow, /supabase stop \|\| true/);
  assert.match(workflow, /timeout-minutes: 30/);
  assert.doesNotMatch(workflow, /--remote|supabase link|functions deploy/i);
  assert.doesNotMatch(workflow, /SUPABASE_ACCESS_TOKEN|SUPABASE_DB_PASSWORD/);
});

test("migration CI only needs repository read permission", () => {
  assert.match(workflow, /^permissions:\n  contents: read$/m);
});
