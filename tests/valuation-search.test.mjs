import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const migration=fs.readFileSync(path.join(root,"supabase/migrations/20261224130258_add_valuation_aware_search_filters.sql"),"utf8");
const peMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261224130909_add_sec_eps_based_pe_filters.sql"),"utf8");
const sortedMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261224133008_add_server_side_search_sorting.sql"),"utf8");
const latestEpsMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261224142633_handle_non_positive_annual_eps.sql"),"utf8");
const dividendYieldGuardMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261227150000_guard_implausible_recurring_dividend_yields.sql"),"utf8");
const reitPeMigration=fs.readFileSync(path.join(root,"supabase/migrations/20261228000000_make_reit_pe_not_applicable.sql"),"utf8");

test("Valuation search returns annualized yield and SEC annual EPS based P/E",()=>{
 assert.match(peMigration,/search_mvp_securities_with_valuation_filters_v2/);
 assert.match(peMigration,/EarningsPerShareDiluted/);
 assert.match(peMigration,/DilutedEarningsLossPerShare/);
 assert.match(peMigration,/pe_ratio numeric/);
 assert.match(peMigration,/\(f\.period_end-f\.period_start\+1\) between 350 and 380/);
 assert.match(peMigration,/f\.filed>=current_date-548/);
 assert.match(peMigration,/f\.period_end>=current_date-548/);
 assert.match(peMigration,/price\.price_date>=current_date-7/);
});
test("Yield calculation requires current status, fresh filing and fresh matching-currency price",()=>{
 assert.match(migration,/dividend_status\.status\s*=\s*'current'/);
 assert.match(migration,/dividend\.filed\s*>=\s*current_date\s*-\s*548/);
 assert.match(migration,/price\.price_date\s*>=\s*current_date\s*-\s*7/);
 assert.match(migration,/dividend\.unit\s*=\s*price\.currency\s*\|\|\s*'\/shares'/);
 assert.match(migration,/price\.currency\s*=\s*s\.currency/);
});
test("Minimum yield filter excludes unknown or stale yield values",()=>{
 assert.match(migration,/min_dividend_yield\s+is\s+null\s+or/);
 assert.match(peMigration,/candidate_rows\.dividend_yield_annualized_pct>=min_dividend_yield/);
 assert.match(migration,/limit\s+least\(greatest\(coalesce\(result_limit,\s*20\),\s*1\),\s*50\)/);
});
test("Public execution is revoked and intended read roles are granted",()=>{
 assert.match(migration,/revoke all on function public\.search_mvp_securities_with_valuation_filters/);
 assert.match(migration,/grant execute on function public\.search_mvp_securities_with_valuation_filters[\s\S]*to anon,\s*authenticated,\s*service_role/);
});
test("UI offers dividend yield and KGV range filters",()=>{
 assert.match(html,/id="minDividendYield"/);
 assert.match(html,/option value="3">Ab 3 %/);
 assert.match(html,/option value="4">Ab 4 %/);
 assert.match(html,/option value="5">Ab 5 %/);
 assert.match(html,/id="minPeRatio"/);
 assert.match(html,/id="maxPeRatio"/);
 assert.match(html,/search_mvp_securities_with_valuation_filters_v5/);
 assert.match(html,/min_pe_ratio: minPeRatio \? Number\(minPeRatio\) : null/);
 assert.match(html,/max_pe_ratio: maxPeRatio \? Number\(maxPeRatio\) : null/);
});
test("Comparison limits selections to three and handles 2-3 separate currency analyses",()=>{
 assert.match(html,/selectedComparisonItems\.length < 3/);
 assert.match(html,/Promise\.all\(selectedComparisonItems\.map/);
 assert.match(html,/comparisonValue\(e\.data\.market_quote\.price,e\.data\.market_quote\.currency\)/);
 assert.match(html,/Vergleichswerte bleiben in der jeweiligen Berichtswährung/);
});
test("Search clears and applies the yield filter through the valuation RPC",()=>{
 assert.match(html,/search_mvp_securities_with_valuation_filters_v5/);
 assert.match(html,/min_dividend_yield: minDividendYield \? Number\(minDividendYield\) : null/);
 assert.match(html,/\$\("minDividendYield"\)\.value = ""/);
 assert.match(html,/\$\("minPeRatio"\)\.value = ""/);
 assert.match(html,/\$\("maxPeRatio"\)\.value = ""/);
});

test("KGV filter excludes missing EPS and supports an inclusive numeric range",()=>{
 assert.match(peMigration,/min_pe_ratio is null or \(candidate_rows\.pe_ratio is not null and candidate_rows\.pe_ratio>=min_pe_ratio\)/);
 assert.match(peMigration,/max_pe_ratio is null or \(candidate_rows\.pe_ratio is not null and candidate_rows\.pe_ratio<=max_pe_ratio\)/);
 assert.match(html,/Der KGV-Mindestwert darf nicht über dem Höchstwert liegen/);
});
test("KGV output discloses the annual EPS period and REIT limitation",()=>{
 assert.match(html,/pe_eps_period_end/);
 assert.match(html,/letzte veröffentlichte Geschäftsjahres-EPS/);
 assert.match(html,/Bei REITs sind FFO\/AFFO meist aussagekräftiger/);
});

test("Search sorting supports yield descending and KGV ascending with missing metrics last",()=>{
 assert.match(html,/currentSearchSort === "yield" \|\| currentSearchSort === "pe"/);
 assert.match(html,/currentSearchSort === "yield" \? -1 : 1/);
 assert.match(html,/if \(!aValid\) return 1/);
 assert.match(html,/if \(!bValid\) return -1/);
 assert.match(html,/option value="yield">Höchste Dividendenrendite/);
 assert.match(html,/option value="pe">Niedrigstes KGV/);
});
test("KGV 8–12 preset applies both bounds without changing other filters",()=>{
 assert.match(html,/id="applyPeValuePreset"/);
 assert.match(html,/\$\("minPeRatio"\)\.value = "8"/);
 assert.match(html,/\$\("maxPeRatio"\)\.value = "12"/);
});
test("Search cards disclose closing-price date and dividend-rate caveat",()=>{
 assert.match(html,/Letzter Schlusskurs:/);
 assert.match(html,/market_price_date/);
 assert.match(html,/Sonderdividenden können mangels einheitlicher Kennzeichnung/);
 assert.match(html,/Dividendenrendite \(annualisiert\):/);
});

test("Search sorting is applied server-side before the 50-result limit",()=>{
 assert.match(sortedMigration,/search_mvp_securities_with_valuation_filters_v3/);
 assert.match(sortedMigration,/sort_by text default 'relevance'/);
 assert.match(sortedMigration,/then candidate_rows\.dividend_yield_annualized_pct end desc nulls last/);
 assert.match(sortedMigration,/then candidate_rows\.pe_ratio end asc nulls last/);
 assert.match(sortedMigration,/then lower\(coalesce\(candidate_rows\.company_name,candidate_rows\.security_name\)\) end asc nulls last/);
 assert.match(sortedMigration,/limit least\(greatest\(coalesce\(result_limit,20\),1\),50\)/);
 assert.match(latestEpsMigration,/search_mvp_securities_with_valuation_filters_v4/);
 assert.match(latestEpsMigration,/sort_by text default 'relevance'/);
 assert.match(latestEpsMigration,/then candidate_rows\.dividend_yield_annualized_pct end desc nulls last/);
 assert.match(latestEpsMigration,/then candidate_rows\.pe_ratio end asc nulls last/);
 assert.match(latestEpsMigration,/limit least\(greatest\(coalesce\(result_limit,20\),1\),50\)/);
 assert.match(html,/search_mvp_securities_with_valuation_filters_v5/);
 assert.match(html,/sort_by: currentSearchSort \|\| "relevance"/);
 assert.match(html,/currentSearchSort = \$\("searchSort"\)\.value \|\| "relevance";\s*searchSecurities\(\);/);
});

test("Company analysis explains missing, unknown and unsupported data quality states",()=>{
 assert.match(html,/Für diesen Datenbereich liegt noch kein dokumentierter Qualitätsstatus vor/);
 assert.match(html,/Die Datenquelle stuft den erfassten Datenbestand als aktuell ein/);
 assert.match(html,/Das bestätigt nicht, dass jede einzelne Kennzahl vorhanden ist/);
 assert.match(html,/Datenabdeckung und Aktualität konnten bisher nicht zuverlässig eingestuft werden/);
 assert.match(html,/kein verwendbarer Datensatz verfügbar/);
 assert.match(html,/Letzter erfolgreicher Datenabruf:/);
 assert.match(html,/quality\.last_success_at/);
});

test("Latest annual EPS including losses prevents a stale positive KGV",()=>{
 assert.match(latestEpsMigration,/search_mvp_securities_with_valuation_filters_v4/);
 const selector=latestEpsMigration.slice(latestEpsMigration.indexOf("left join lateral (\n  select f.fact_value"),latestEpsMigration.indexOf(") eps on true"));
 assert.match(selector,/f\.fact_value is not null/);
 assert.doesNotMatch(selector,/f\.fact_value>0/);
 assert.match(selector,/order by f\.period_end desc,f\.filed desc/);
 assert.match(latestEpsMigration,/when eps\.fact_value<=0[\s\S]*then 'non_positive_eps'/);
 assert.match(latestEpsMigration,/revoke all on function public\.search_mvp_securities_with_valuation_filters_v4/);
});

test("Non-positive EPS is explained in the result card, detail analysis, and comparison",()=>{
 assert.match(html,/item\.pe_data_status === "non_positive_eps"/);
 assert.match(html,/Das letzte Geschäftsjahr weist ein nicht positives EPS aus/);
 assert.match(html,/Nicht aussagekräftig \(EPS ≤ 0\)/);
 assert.match(html,/search_mvp_securities_with_valuation_filters_v5/);
});


test("Invalid KGV range clears stale search cards before returning", () => {
 const start=html.indexOf("async function searchSecurities()");
 const end=html.indexOf("async function loadCompanyAnalysis(",start);
 const source=html.slice(start,end);
 const validation=source.indexOf("if (minPeRatio && maxPeRatio");
 const resultsClear=source.indexOf("results.replaceChildren()",validation);
 const panelHide=source.indexOf("panel.hidden = true",validation);
 const message=source.indexOf("Der KGV-Mindestwert darf nicht über dem Höchstwert liegen",validation);
 const returnIndex=source.indexOf("return;",message);
 assert.ok(validation>=0 && resultsClear>validation);
 assert.ok(panelHide>resultsClear);
 assert.ok(message>panelHide);
 assert.ok(returnIndex>message);
});


test("Recurring stock-finder yields prefer fresh issuer declarations over SEC-derived fallback rates",()=>{
 assert.match(dividendYieldGuardMigration,/public\.company_dividend_announcements/);
 assert.match(dividendYieldGuardMigration,/a\.announcement_date>=current_date-548/);
 assert.match(dividendYieldGuardMigration,/a\.currency=s\.currency/);
 assert.match(dividendYieldGuardMigration,/a\.frequency in \('monthly','quarterly','semiannual','annual'\)/);
 assert.match(dividendYieldGuardMigration,/when 'monthly' then 12::numeric/);
 assert.match(dividendYieldGuardMigration,/when 'quarterly' then 4::numeric/);
 assert.match(dividendYieldGuardMigration,/when 'semiannual' then 2::numeric/);
 assert.match(dividendYieldGuardMigration,/when 'annual' then 1::numeric/);
 assert.match(dividendYieldGuardMigration,/announced_dividend\.annualized_current_rate is not null/);
});

test("Annualized SEC fallback dividends above 100 percent of the share price are suppressed",()=>{
 assert.match(dividendYieldGuardMigration,/dividend\.annualized_current_rate<=price\.close_price/);
 assert.match(dividendYieldGuardMigration,/dividend\.annualized_current_rate>price\.close_price and price\.close_price>0 then 'outlier'/);
 assert.match(dividendYieldGuardMigration,/candidate_rows\.annualized_dividend_per_share<=candidate_rows\.market_price/);
 assert.match(dividendYieldGuardMigration,/candidate_rows\.dividend_yield_annualized_pct<=100/);
});

test("Implausible declarations are also suppressed and status is marked as an outlier",()=>{
 const declaredRatePriceGuards=dividendYieldGuardMigration.match(/announced_dividend\.annualized_current_rate<=price\.close_price/g)||[];
 assert.equal(declaredRatePriceGuards.length,3,"Declaration amount, yield and status must all apply the 100 percent guard.");
 assert.match(dividendYieldGuardMigration,/announced_dividend\.annualized_current_rate>price\.close_price and price\.close_price>0 then 'outlier'/);
 assert.match(dividendYieldGuardMigration,/else null end annualized_dividend_per_share/);
});

test("Dividend-yield outlier guard preserves the v4 RPC signature and public read grants",()=>{
 assert.match(dividendYieldGuardMigration,/create or replace function public\.search_mvp_securities_with_valuation_filters_v4/);
 assert.match(dividendYieldGuardMigration,/revoke all on function public\.search_mvp_securities_with_valuation_filters_v4\(text,text,text,numeric,numeric,numeric,integer,text\) from public/);
 assert.match(dividendYieldGuardMigration,/grant execute on function public\.search_mvp_securities_with_valuation_filters_v4\(text,text,text,numeric,numeric,numeric,integer,text\) to anon,authenticated,service_role/);
 assert.match(html,/search_mvp_securities_with_valuation_filters_v5/);
});


test("Stock-finder cards explain outlier and reviewed dividend rates",()=>{
 assert.match(html,/item\.dividend_data_status === "outlier" \|\| item\.dividend_data_status === "review_scale"/);
 assert.match(html,/ungewöhnlich hoch oder weist eine unplausible Größenordnung auf/);
 assert.match(html,/Wir blenden die Rendite vorsichtshalber aus/);
});


test("REITs are marked not applicable for EPS-based KGV in both valuation RPC versions",()=>{
 const migrationSql = reitPeMigration.toLowerCase();
 for (const version of ["v4", "v5"]) {
   assert.ok(migrationSql.includes("create or replace function public.search_mvp_securities_with_valuation_filters_" + version));
   assert.ok(migrationSql.includes("revoke all on function public.search_mvp_securities_with_valuation_filters_" + version));
   assert.ok(migrationSql.includes("grant execute on function public.search_mvp_securities_with_valuation_filters_" + version));
 }
 assert.ok(migrationSql.includes("real estate investment trusts"));
 assert.ok(migrationSql.includes("immobiliengesellschaften (reits)"));
 assert.ok(migrationSql.includes("from public.reit_metrics rm"));
 assert.ok(migrationSql.includes("then null"));
 assert.ok(migrationSql.includes("end as pe_ratio"));
 assert.ok(migrationSql.includes("then 'not_applicable_reit'"));
 assert.ok(migrationSql.includes("min_pe_ratio is null or (candidate_rows.pe_ratio is not null"));
 assert.ok(migrationSql.includes("max_pe_ratio is null or (candidate_rows.pe_ratio is not null"));
 const v4AclStart = migrationSql.indexOf("revoke all on function public.search_mvp_securities_with_valuation_filters_v4(");
 const v5FunctionStart = migrationSql.indexOf("CREATE OR REPLACE FUNCTION public.search_mvp_securities_with_valuation_filters_v5(");
 assert.ok(v4AclStart >= 0 && v5FunctionStart > v4AclStart);
 const v4Acl = migrationSql.slice(v4AclStart, v5FunctionStart);
 assert.ok(v4Acl.includes("from public, anon, authenticated"));
 assert.ok(v4Acl.includes("to service_role"));
 assert.ok(!v4Acl.includes("to anon"));
 assert.ok(!v4Acl.includes("to authenticated"));
 assert.ok(migrationSql.includes("to anon, authenticated, service_role"));
 assert.ok(migrationSql.includes("dividend.filed is not null"));
 assert.ok(migrationSql.includes("dividend.filed < current_date - 548"));
 assert.ok(migrationSql.includes("then 'stale'"));
 assert.ok(html.includes('item.dividend_data_status === "stale"'));
 assert.ok(html.includes("Eine aktuelle Bestätigung liegt nicht vor; wir blenden sie aus."));
 assert.ok(html.includes("KGV nicht anwendbar: Für REITs sind FFO/AFFO aussagekräftiger."));
 assert.ok(html.includes("Nicht anwendbar (REIT; FFO/AFFO)"));
});


test("Unternehmensanalyse unterscheidet nicht anwendbares REIT-KGV von fehlenden oder nicht positiven EPS-Daten", () => {
  const blockStart = html.indexOf('const peUnavailableStatus = searchValuation.pe_data_status;');
  const blockEnd = html.indexOf('addMetric(marketGrid, "KGV", peUnavailableLabel, peUnavailableReason);', blockStart);
  assert.ok(blockStart >= 0 && blockEnd > blockStart);
  const source = html.slice(blockStart, blockEnd + 'addMetric(marketGrid, "KGV", peUnavailableLabel, peUnavailableReason);'.length);
  assert.match(source, /peUnavailableStatus === "not_applicable_reit"/);
  assert.match(source, /"Nicht anwendbar \(REIT\)"/);
  assert.match(source, /reitMetrics\.length/);
  assert.match(source, /im separaten REIT-Abschnitt geprüft/);
  assert.match(source, /in Dividendenpilot derzeit jedoch noch nicht hinterlegt/);
  assert.match(source, /peUnavailableStatus === "non_positive_eps"/);
  assert.match(source, /"Nicht verfügbar"/);
});


test("Search v5 prefers current recurring issuer declarations and caps implausible yields",()=>{
 const migration = reitPeMigration.toLowerCase();
 const start = migration.indexOf("create or replace function public.search_mvp_securities_with_valuation_filters_v5");
 assert.ok(start >= 0);
 const v5 = migration.slice(start);
 assert.match(v5, /from public\.company_dividend_announcements/);
 assert.match(v5, /a\.announcement_date >= current_date - 548/);
 assert.match(v5, /a\.frequency in \('monthly','quarterly','semiannual','annual'\)/);
 assert.match(v5, /when 'monthly' then 12::numeric/);
 assert.match(v5, /when 'quarterly' then 4::numeric/);
 assert.match(v5, /when 'semiannual' then 2::numeric/);
 assert.match(v5, /when 'annual' then 1::numeric/);
 assert.match(v5, /prior_announced_dividend\.annualized_current_rate/);
 assert.match(v5, /order by a\.announcement_date desc, a\.payment_date desc\s+limit 1\s+\) prior_announced_dividend on true/);
 assert.match(v5, /when dividend\.annualized_current_rate is not null\s+and announced_dividend\.annualized_current_rate is null/);
 assert.match(v5, /coalesce\(announced_dividend\.filed, dividend\.filed\)/);
 assert.ok(v5.indexOf("from public.company_dividend_announcements") < v5.indexOf("from public.company_dividend_analysis"));
 assert.match(v5, /candidate_rows\.annualized_dividend_per_share <= candidate_rows\.market_price/);
 assert.match(v5, /candidate_rows\.dividend_yield_annualized_pct <= 100/);
});

test("Stock-finder cards explain scale and sudden-change dividend review statuses",()=>{
 assert.match(html,/item\.dividend_data_status === "review_scale"/);
 assert.match(html,/item\.dividend_data_status === "review_change"/);
 assert.match(html,/ungewöhnlich hoch oder weist eine unplausible Größenordnung auf/);
 assert.match(html,/weicht stark vom vorherigen gemeldeten Wert ab/);
});
test("REIT v5 and portfolio resolver function statements terminate before their ACL grants", () => {
 assert.match(reitPeMigration, /\$function\$;\s*revoke all on function public\.search_mvp_securities_with_valuation_filters_v5/);
 assert.match(reitPeMigration, /\$function\$;\s*revoke all on function public\.resolve_mvp_portfolio_positions/);
});


test("Legacy live search cannot expose or sort an EPS-based KGV for classified REITs", () => {
 const sortStart=html.indexOf("function getSortedSearchResults(items)");
 const sortEnd=html.indexOf("function renderSearchResults()",sortStart);
 const sorting=html.slice(sortStart,sortEnd);
 assert.match(sorting,/aIsReitForPe = key === "pe_ratio" && \(a\.pe_data_status === "not_applicable_reit" \|\| isReitCompany\(a\)\)/);
 assert.match(sorting,/bIsReitForPe = key === "pe_ratio" && \(b\.pe_data_status === "not_applicable_reit" \|\| isReitCompany\(b\)\)/);
 assert.match(html,/const isReitForPe = item\.pe_data_status === "not_applicable_reit" \|\| isReitCompany\(item\);/);
 assert.match(html,/KGV nicht anwendbar: Für REITs sind FFO\/AFFO aussagekräftiger/);
});

test("KGV-filtered searches discard REIT hits returned by an older live v5 function", () => {
 const start=html.indexOf("async function searchSecurities()");
 const end=html.indexOf("async function loadCompanyAnalysis(",start);
 const search=html.slice(start,end);
 assert.match(search,/const hasPeFilter = Boolean\(minPeRatio \|\| maxPeRatio\)/);
 assert.match(search,/data\.filter\(item => item\.pe_data_status !== "not_applicable_reit" && !isReitCompany\(item\)\)/);
 assert.match(search,/excludedReitCount/);
 assert.match(search,/currentSearchResults = safeData/);
});

test("Company detail and comparisons suppress stale EPS KGV for REITs independently of RPC status", () => {
 const comparisonStart=html.indexOf("async function runCompanyComparison()");
 const comparisonEnd=html.indexOf("function getSortedSearchResults(",comparisonStart);
 const comparison=html.slice(comparisonStart,comparisonEnd);
 assert.match(comparison,/const isReitForPe = e\.item\.pe_data_status === "not_applicable_reit" \|\| isReitCompany\(e\.item\)/);
 const detailStart=html.indexOf("function renderCompanyAnalysis(panel, data)");
 const detailEnd=html.indexOf("function render",detailStart+20);
 const detail=html.slice(detailStart,detailEnd);
 assert.match(detail,/const peNotApplicableReit = searchValuation\.pe_data_status === "not_applicable_reit"/);
 assert.match(detail,/isReitCompany\(company\) \|\| isReitCompany\(searchValuation\)/);
 assert.match(detail,/peNotApplicableReit \|\| peUnavailableStatus === "not_applicable_reit"/);
});
