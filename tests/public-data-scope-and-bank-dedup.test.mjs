import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dedup = fs.readFileSync(path.join(root, "supabase/migrations/20261225120000_bank_metric_quarter_dedup.sql"), "utf8");
const scopedSearch = fs.readFileSync(path.join(root, "supabase/migrations/20261225130000_scope_public_security_search_to_verified_mvp.sql"), "utf8");
const searchHardening = fs.readFileSync(path.join(root, "supabase/migrations/20261228000000_make_reit_pe_not_applicable.sql"), "utf8");

test("Bank quarter view deduplicates by company, metric and quarter end before deriving totals", () => {
  assert.match(dedup, /reported_metrics as \([\s\S]*?select distinct on \(company_id, metric_code, quarter_end\)/i);
  assert.match(dedup, /order by company_id, metric_code, quarter_end,\s*source_filed desc nulls last,\s*\(quarter_end - quarter_start\) asc,\s*quarter_start desc,\s*source_accession_number desc/i);
  assert.match(dedup, /from reported_metrics nii\s+join reported_metrics fee/i);
  assert.match(dedup, /fee\.metric_code = 'noninterest_income'/i);
  assert.match(dedup, /nii\.metric_code = 'net_interest_income'/i);
});

test("Legacy general security search remains server-only and requires an active verified MVP provider mapping", () => {
  assert.match(scopedSearch, /language sql\s+stable\s+security definer\s+set search_path = ''/i);
  assert.match(scopedSearch, /and exists \(\s*select 1\s*from public\.provider_symbols as ps/i);
  assert.match(scopedSearch, /ps\.provider = 'sparcero_iex'/i);
  assert.match(scopedSearch, /ps\.active is true/i);
  assert.match(scopedSearch, /ps\.mapping_status = 'verified'/i);
  assert.match(scopedSearch, /length\(trim\(search_text\)\) <= 80/i);
  assert.match(scopedSearch, /limit least\(greatest\(coalesce\(result_limit, 20\), 1\), 50\)/i);
  assert.match(scopedSearch, /revoke all on function public\.search_securities\(text, integer\) from public, anon, authenticated/i);
  assert.match(scopedSearch, /grant execute on function public\.search_securities\(text, integer\) to service_role/i);
  assert.doesNotMatch(scopedSearch, /grant execute on function public\.search_securities\(text, integer\) to (?:anon|authenticated)/i);
});



test("The pending public portfolio resolver caps database work at 50 verified MVP pairs", () => {
  const sql = searchHardening.toLowerCase();
  const start = sql.indexOf("create or replace function public.resolve_mvp_portfolio_positions");
  assert.ok(start >= 0, "Missing pending portfolio resolver definition");
  const resolver = sql.slice(start);
  assert.match(resolver, /set search_path to ''/);
  assert.match(resolver, /from generate_series\(\s*1,\s*case\s+when coalesce\(cardinality\(name_values\),\s*0\)\s*<=\s*50\s+then least\(coalesce\(cardinality\(isin_values\),\s*0\),\s*50\)\s+else 0\s+end\s*\) as i\(ordinality\)/);
  assert.match(resolver, /length\(trim\(coalesce\(isin_values\[i\.ordinality\],''\)\)\) between 1 and 32/);
  assert.match(resolver, /length\(trim\(coalesce\(name_values\[i\.ordinality\],''\)\)\) between 1 and 256/);
  assert.match(resolver, /p\.provider = 'sparcero_iex'/);
  assert.match(resolver, /p\.active is true/);
  assert.match(resolver, /p\.mapping_status = 'verified'/);
  assert.match(resolver, /s\.active is true/);
  assert.match(resolver, /revoke all on function public\.resolve_mvp_portfolio_positions\(text\[\], text\[\]\) from public/);
  assert.match(resolver, /grant execute on function public\.resolve_mvp_portfolio_positions\(text\[\], text\[\]\) to anon, authenticated, service_role/);
  assert.doesNotMatch(resolver, /from unnest\(coalesce\(isin_values/);
});

test("Bank quarter view runs as invoker and is readable only by the server role", () => {
  const sql = dedup.toLowerCase();
  assert.ok(sql.includes("security_invoker = true"));
  assert.ok(sql.includes("revoke all on table public.company_bank_metric_quarters from public, anon, authenticated"));
  assert.ok(sql.includes("grant select on table public.company_bank_metric_quarters to service_role"));
});

test("Bank SEC fact versions are ranked deterministically before period derivation", () => {
  const sql = dedup.toLowerCase();
  assert.ok(sql.includes("row_number() over (partition by f.company_id, f.taxonomy, f.fact_tag, f.unit, f.period_start_key, f.period_end"));
  assert.ok(sql.includes("order by f.filed desc nulls last, f.fetched_at desc, f.id desc"));
  assert.ok(sql.includes("where ranked.version_rank = 1"));
});

test("Bank YTD facts are converted to single quarters and matching reported quarters take precedence", () => {
  const sql = dedup.toLowerCase();
  assert.ok(sql.includes("lag(clean.fact_value) over"));
  assert.ok(sql.includes("(sequenced.period_end - sequenced.previous_end) >= 70"));
  assert.ok(sql.includes("(sequenced.period_end - sequenced.previous_end) <= 110"));
  assert.ok(sql.includes("(sequenced.period_end - sequenced.period_start + 1) > 110"));
  const derivedQuarterGuard = sql.slice(sql.indexOf("from derived_quarters d"));
  assert.ok(derivedQuarterGuard.includes("where not (exists"));
  assert.ok(derivedQuarterGuard.includes("from direct_quarters q"));
  assert.ok(derivedQuarterGuard.includes("q.quarter_start = d.quarter_start"));
  assert.ok(derivedQuarterGuard.includes("q.quarter_end = d.quarter_end"));
});

test("Bank totals are derived only after deduplication and pair identical quarter boundaries", () => {
  const sql = dedup.toLowerCase();
  const dedupPosition = sql.indexOf("reported_metrics as (");
  const totalPosition = sql.indexOf("derived_total_net_revenue as (");
  assert.ok(dedupPosition >= 0 && totalPosition > dedupPosition);
  const totalSection = sql.slice(totalPosition);
  assert.ok(totalSection.includes("from reported_metrics nii"));
  assert.ok(totalSection.includes("join reported_metrics fee on fee.company_id = nii.company_id"));
  assert.ok(totalSection.includes("fee.quarter_start = nii.quarter_start"));
  assert.ok(totalSection.includes("fee.quarter_end = nii.quarter_end"));
  assert.ok(totalSection.includes("fee.metric_code = 'noninterest_income'"));
  assert.ok(totalSection.includes("nii.metric_code = 'net_interest_income'"));
});

test("NIKE 2027 dividend seed uses only officially confirmed dates and is idempotent", () => {
  const nike = fs.readFileSync(
    path.join(root, "supabase/migrations/20261226094500_add_nike_january_2027_dividend_announcement.sql"),
    "utf8"
  );
  assert.match(nike, /'NKE', DATE '2026-11-19', DATE '2026-12-01', DATE '2026-12-01', DATE '2027-01-04'/);
  assert.match(nike, /0\.41::numeric, 'USD', 'quarterly'/);
  assert.match(nike, /investors\.nike\.com\/stock-info\/dividends/);
  assert.match(nike, /press-releases\/detail\/579\/nike-inc-declares-0-41-quarterly-dividend/);
  assert.match(nike, /ps\.provider = 'sparcero_iex'/);
  assert.match(nike, /ps\.active = true/);
  assert.match(nike, /ps\.mapping_status = 'verified'/);
  assert.match(nike, /on conflict \(company_id, announcement_date, payment_date, frequency\) do nothing/i);
});


test("January 2027 dividend seeds cover VICI, Regions and Fifth Third with only sourced dates", () => {
  const january = fs.readFileSync(
    path.join(root, "supabase/migrations/20261226100000_add_confirmed_january_2027_dividend_announcements.sql"),
    "utf8"
  );
  assert.match(january, /'VICI', DATE '2026-12-03', DATE '2026-12-16', DATE '2026-12-16', DATE '2027-01-07'/);
  assert.match(january, /0\.46::numeric, 'USD', 'quarterly'/);
  assert.match(january, /'RF', DATE '2026-10-14', NULL::date, DATE '2026-12-01', DATE '2027-01-04'/);
  assert.match(january, /0\.30::numeric, 'USD', 'quarterly'/);
  assert.match(january, /'FITB', DATE '2026-12-08', NULL::date, DATE '2026-12-31', DATE '2027-01-15'/);
  assert.match(january, /0\.42::numeric, 'USD', 'quarterly'/);
  assert.match(january, /ir\.regions\.com\/news-events\/press-releases/);
  assert.match(january, /ir\.53\.com\/news\/news-details\/2026/);
  assert.match(january, /investors\.viciproperties\.com\/stock-information\/dividend-tax-info/);
  assert.match(january, /ps\.provider = 'sparcero_iex'/);
  assert.match(january, /ps\.active = true/);
  assert.match(january, /ps\.mapping_status = 'verified'/);
  assert.match(january, /on conflict \(company_id, announcement_date, payment_date, frequency\) do nothing/i);
});


test("Aflac March 2027 dividend seed uses officially confirmed dates and is idempotent", () => {
  const aflac = fs.readFileSync(
    path.join(root, "supabase/migrations/20261226103000_add_aflac_march_2027_dividend_announcement.sql"),
    "utf8"
  );
  assert.match(aflac, /'AFL', DATE '2026-11-12', DATE '2027-02-17', DATE '2027-02-17', DATE '2027-03-01'/);
  assert.match(aflac, /0\.64::numeric, 'USD', 'quarterly'/);
  assert.match(aflac, /investors\.aflac\.com\/stock\/cash-dividend-history\/default\.aspx/);
  assert.match(aflac, /press-releases\/press-release-details\/2026\/Aflac-Incorporated-Announces-4-9-Increase-in-the-First-Quarter-2027-Dividend/);
  assert.match(aflac, /ps\.provider = 'sparcero_iex'/);
  assert.match(aflac, /ps\.active = true/);
  assert.match(aflac, /ps\.mapping_status = 'verified'/);
  assert.match(aflac, /on conflict \(company_id, announcement_date, payment_date, frequency\) do nothing/i);
});

test("Altria and BXP January 2027 dividend seeds use only officially confirmed dates and are idempotent", () => {
  const january = fs.readFileSync(
    path.join(root, "supabase/migrations/20261226110000_add_confirmed_january_2027_mo_bxp_dividend_announcements.sql"),
    "utf8"
  );
  assert.match(january, /'MO', DATE '2026-12-16', DATE '2026-12-28', DATE '2026-12-28', DATE '2027-01-11'/);
  assert.match(january, /1\.11::numeric, 'USD', 'quarterly'/);
  assert.match(january, /investor\.altria\.com\/press-releases\/news-details\/2026\/Altria-Declares-Regular-Quarterly-Dividend-of-1-11-Per-Share/);
  assert.match(january, /'BXP', DATE '2026-12-17', NULL::date, DATE '2026-12-31', DATE '2027-01-28'/);
  assert.match(january, /0\.70::numeric, 'USD', 'quarterly'/);
  assert.match(january, /investors\.bxp\.com\/news-releases\/news-release-details\/bxp-declares-regular-quarterly-dividend-16/);
  assert.match(january, /ps\.provider = 'sparcero_iex'/);
  assert.match(january, /ps\.active = true/);
  assert.match(january, /ps\.mapping_status = 'verified'/);
  assert.match(january, /on conflict \(company_id, announcement_date, payment_date, frequency\) do nothing/i);
});


test("Caterpillar February 2027 dividend correction fills only the officially confirmed ex-date", () => {
  const cat = fs.readFileSync(
    path.join(root, "supabase/migrations/20261226111500_correct_caterpillar_february_2027_ex_date.sql"),
    "utf8"
  );
  assert.match(cat, /set ex_date = date '2027-01-22'/i);
  assert.match(cat, /source_document_url = 'https:\/\/investors\.caterpillar\.com\/stock-info\/dividend-history\/default\.aspx'/);
  assert.match(cat, /s\.ticker = 'CAT'/);
  assert.match(cat, /s\.exchange = 'NYSE'/);
  assert.match(cat, /s\.active = true/);
  assert.match(cat, /ps\.provider = 'sparcero_iex'/);
  assert.match(cat, /ps\.active = true/);
  assert.match(cat, /ps\.mapping_status = 'verified'/);
  assert.match(cat, /a\.announcement_date = date '2026-12-15'/i);
  assert.match(cat, /a\.record_date = date '2027-01-22'/i);
  assert.match(cat, /a\.payment_date = date '2027-02-19'/i);
  assert.match(cat, /a\.dividend_per_share = 1\.63/);
  assert.match(cat, /a\.currency = 'USD'/);
  assert.match(cat, /a\.frequency = 'quarterly'/);
  assert.match(cat, /a\.ex_date is distinct from date '2027-01-22'/i);
});

test("Best Buy, Medtronic, Lowe's and TJX 2027 dividend seeds use confirmed dates and are idempotent", () => {
  const payments = fs.readFileSync(
    path.join(root, "supabase/migrations/20261226120000_add_confirmed_jan_feb_mar_2027_dividend_announcements.sql"),
    "utf8"
  );
  assert.match(payments, /'BBY', DATE '2026-11-25', NULL::date, DATE '2026-12-15', DATE '2027-01-05'/);
  assert.match(payments, /0\.96::numeric, 'USD', 'quarterly'/);
  assert.match(payments, /investors\.bestbuy\.com\/News--Events\/news\/news-details\/2026\/Best-Buy-Announces-Regular-Quarterly-Cash-Dividend-bf0d2fad5/);
  assert.match(payments, /'MDT', DATE '2026-12-03', DATE '2026-12-23', DATE '2026-12-23', DATE '2027-01-15'/);
  assert.match(payments, /0\.72::numeric, 'USD', 'quarterly'/);
  assert.match(payments, /news\.medtronic\.com\/2026-12-03-Medtronic-announces-cash-dividend-for-third-quarter-of-fiscal-year-2027/);
  assert.ok(payments.includes("https://investorrelations.medtronic.com/dividend-history"));
  assert.match(payments, /'LOW', DATE '2026-11-13', NULL::date, DATE '2027-01-20', DATE '2027-02-03'/);
  assert.match(payments, /1\.25::numeric, 'USD', 'quarterly'/);
  assert.match(payments, /corporate\.lowes\.com\/newsroom\/press-releases\/lowes-companies-inc-declares-cash-dividend/);
  assert.match(payments, /'TJX', DATE '2026-12-08', NULL::date, DATE '2027-02-11', DATE '2027-03-04'/);
  assert.match(payments, /0\.48::numeric, 'USD', 'quarterly'/);
  assert.match(payments, /investor\.tjx\.com\/news-releases\/news-release-details\/tjx-companies-inc-announces-quarterly-common-stock-dividend-78/);
  assert.match(payments, /ps\.provider = 'sparcero_iex'/);
  assert.match(payments, /ps\.active = true/);
  assert.match(payments, /ps\.mapping_status = 'verified'/);
  assert.match(payments, /on conflict \(company_id, announcement_date, payment_date, frequency\) do nothing/i);
});



