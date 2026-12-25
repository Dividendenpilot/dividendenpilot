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
