import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261228000000_make_reit_pe_not_applicable.sql"),
  "utf8"
);

function latestFunction(name) {
  const marker = "CREATE OR REPLACE FUNCTION public." + name + "(";
  const start = migration.lastIndexOf(marker);
  assert.ok(start >= 0, "Missing latest definition for " + name);
  const bodyStart = migration.indexOf("AS $function$", start);
  const bodyEnd = migration.indexOf("$function$;", bodyStart);
  assert.ok(bodyStart > start && bodyEnd > bodyStart, "Invalid SQL body for " + name);
  return migration.slice(start, bodyEnd).replace(/\s+/g, " ").toLowerCase();
}

test("Public portfolio resolver is capped to 50 ordered pairs and bounded string lengths", function () {
  const body = latestFunction("resolve_mvp_portfolio_positions");
  assert.match(body, /language sql\s+stable\s+security definer\s+set search_path to ''/);
  assert.match(body, /generate_series\(\s*1\s*,\s*case\s+when coalesce\(cardinality\(name_values\),\s*0\)\s*<=\s*50\s+then least\(coalesce\(cardinality\(isin_values\),\s*0\),\s*50\)\s+else 0\s+end\s*\)/);
  assert.match(body, /length\(trim\(coalesce\(isin_values\[i\.ordinality\],\s*''\)\)\) between 1 and 32/);
  assert.match(body, /length\(trim\(coalesce\(name_values\[i\.ordinality\],\s*''\)\)\) between 1 and 256/);
  assert.match(body, /p\.provider\s*=\s*'sparcero_iex'/);
  assert.match(body, /p\.mapping_status\s*=\s*'verified'/);
  assert.match(body, /s\.active\s+is\s+true/);
  assert.match(body, /count\(distinct company_id\)/);
});

test("Public stock finder bounds all user-supplied text filters and result count", function () {
  const body = latestFunction("search_mvp_securities_with_valuation_filters_v5");
  assert.match(body, /set search_path to ''/);
  assert.match(body, /coalesce\(length\(trim\(search_text\)\),\s*0\)\s*<=\s*80/);
  assert.match(body, /coalesce\(length\(trim\(sector_filter\)\),\s*0\)\s*<=\s*120/);
  assert.match(body, /coalesce\(length\(trim\(industry_filter\)\),\s*0\)\s*<=\s*160/);
  assert.match(body, /limit least\(greatest\(coalesce\(result_limit,\s*20\),\s*1\),\s*50\)/);
  assert.match(body, /ps\.mapping_status\s*=\s*'verified'/);
});


test("Legacy v4 search RPC stays server-only after the final migration", function () {
  const revoke = migration.indexOf(
    "revoke all on function public.search_mvp_securities_with_valuation_filters_v4("
  );
  const nextFunction = migration.indexOf(
    "CREATE OR REPLACE FUNCTION public.search_mvp_securities_with_valuation_filters_v5(",
    revoke
  );
  assert.ok(revoke >= 0 && nextFunction > revoke, "The v4 ACL block must precede the v5 public RPC.");
  const acl = migration.slice(revoke, nextFunction).replace(/\\s+/g, " ").toLowerCase();
  assert.match(acl, /from public, anon, authenticated/);
  assert.match(acl, /grant execute on function public\\.search_mvp_securities_with_valuation_filters_v4\\([^;]+\\) to service_role/);
  assert.doesNotMatch(acl, /grant execute on function public\\.search_mvp_securities_with_valuation_filters_v4\\([^;]+\\) to anon/);
  assert.doesNotMatch(acl, /grant execute on function public\\.search_mvp_securities_with_valuation_filters_v4\\([^;]+\\) to authenticated/);
});
