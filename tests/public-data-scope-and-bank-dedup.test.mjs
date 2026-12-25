import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dedup = fs.readFileSync(path.join(root, "supabase/migrations/20261225120000_bank_metric_quarter_dedup.sql"), "utf8");
const scopedSearch = fs.readFileSync(path.join(root, "supabase/migrations/20261225130000_scope_public_security_search_to_verified_mvp.sql"), "utf8");

test("Bank quarter view deduplicates by company, metric and quarter end before deriving totals", () => {
  assert.match(dedup, /reported_metrics as \([\s\S]*?select distinct on \(company_id, metric_code, quarter_end\)/i);
  assert.match(dedup, /order by company_id, metric_code, quarter_end,\s*source_filed desc nulls last,\s*\(quarter_end - quarter_start\) asc,\s*quarter_start desc,\s*source_accession_number desc/i);
  assert.match(dedup, /from reported_metrics nii\s+join reported_metrics fee/i);
  assert.match(dedup, /fee\.metric_code = 'noninterest_income'/i);
  assert.match(dedup, /nii\.metric_code = 'net_interest_income'/i);
});

test("Public general security search requires an active verified MVP provider mapping", () => {
  assert.match(scopedSearch, /language sql\s+stable\s+security definer\s+set search_path = ''/i);
  assert.match(scopedSearch, /and exists \(\s*select 1\s*from public\.provider_symbols as ps/i);
  assert.match(scopedSearch, /ps\.provider = 'sparcero_iex'/i);
  assert.match(scopedSearch, /ps\.active is true/i);
  assert.match(scopedSearch, /ps\.mapping_status = 'verified'/i);
  assert.match(scopedSearch, /length\(trim\(search_text\)\) <= 80/i);
  assert.match(scopedSearch, /limit least\(greatest\(coalesce\(result_limit, 20\), 1\), 50\)/i);
});


test("Bank quarter view runs as invoker and is readable only by the server role", () => {
  assert.match(dedup, /create or replace view public\\.company_bank_metric_quarters\\s+with \\(security_invoker = true\\)/i);
  assert.match(dedup, /revoke all on table public\\.company_bank_metric_quarters from public, anon, authenticated/i);
  assert.match(dedup, /grant select on table public\\.company_bank_metric_quarters to service_role/i);
});

test("Bank SEC fact versions are ranked deterministically before period derivation", () => {
  assert.match(dedup, /row_number\\(\\) over \\(partition by f\\.company_id, f\\.taxonomy, f\\.fact_tag, f\\.unit, f\\.period_start_key, f\\.period_end\\s+order by f\\.filed desc nulls last, f\\.fetched_at desc, f\\.id desc\\)/i);
  assert.match(dedup, /where ranked\\.version_rank = 1/i);
});

test("Bank YTD facts are converted to single quarters and matching reported quarters take precedence", () => {
  assert.match(dedup, /lag\\(clean\\.fact_value\\)[\\s\\S]*?lag\\(clean\\.period_end\\)/i);
  assert.match(dedup, /sequenced\\.period_end - sequenced\\.previous_end\\) >= 70/i);
  assert.match(dedup, /sequenced\\.period_end - sequenced\\.previous_end\\) <= 110/i);
  assert.match(dedup, /sequenced\\.period_end - sequenced\\.period_start\\) > 110/i);
  assert.match(dedup, /from derived_quarters d[\\s\\S]*?where not \\(exists \\( select 1[\\s\\S]*?from direct_quarters q[\\s\\S]*?q\\.quarter_start = d\\.quarter_start[\\s\\S]*?q\\.quarter_end = d\\.quarter_end/i);
});

test("Bank totals are derived only after deduplication and pair identical quarter boundaries", () => {
  const dedupPosition = dedup.toLowerCase().indexOf("reported_metrics as (");
  const totalPosition = dedup.toLowerCase().indexOf("derived_total_net_revenue as (");
  assert.ok(dedupPosition >= 0 && totalPosition > dedupPosition);
  assert.match(dedup, /from reported_metrics nii\\s+join reported_metrics fee on fee\\.company_id = nii\\.company_id and fee\\.quarter_start = nii\\.quarter_start and fee\\.quarter_end = nii\\.quarter_end/i);
  assert.match(dedup, /fee\\.metric_code = 'noninterest_income'/i);
  assert.match(dedup, /nii\\.metric_code = 'net_interest_income'/i);
});
