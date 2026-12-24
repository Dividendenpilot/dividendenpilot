import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const migration=fs.readFileSync(path.join(root,"supabase/migrations/20261224140000_add_valuation_aware_search_filters.sql"),"utf8");

test("Valuation search returns annualized yield and explicitly unavailable P/E",()=>{
 assert.match(migration,/annualized_dividend_per_share numeric/);
 assert.match(migration,/dividend_yield_annualized_pct numeric/);
 assert.match(migration,/null::numeric/);
 assert.match(migration,/'eps_not_available'/);
});
test("Yield calculation requires current status, fresh filing and fresh matching-currency price",()=>{
 assert.match(migration,/dividend_status\.status='current'/);
 assert.match(migration,/dividend\.filed>=current_date-548/);
 assert.match(migration,/price\.price_date>=current_date-7/);
 assert.match(migration,/dividend\.unit=price\.currency\|\|'\/shares'/);
 assert.match(migration,/price\.currency=s\.currency/);
});
test("Minimum yield filter excludes unknown or stale yield values",()=>{
 assert.match(migration,/min_dividend_yield is null or/);
 assert.match(migration,/(100\*dividend\.annualized_current_rate\/price\.close_price)>=min_dividend_yield/);
 assert.match(migration,/limit least\(greatest\(coalesce\(result_limit,20\),1\),50\)/);
});
test("Public execution is revoked and intended read roles are granted",()=>{
 assert.match(migration,/revoke all on function public\.search_mvp_securities_with_valuation_filters/);
 assert.match(migration,/grant execute on function public\.search_mvp_securities_with_valuation_filters[\s\S]*to anon,authenticated,service_role/);
});
test("UI offers 3, 4 and 5 percent filters and keeps unsupported KGV disabled",()=>{
 assert.match(html,/id="minDividendYield"/);
 assert.match(html,/option value="3">Ab 3 %/);
 assert.match(html,/option value="4">Ab 4 %/);
 assert.match(html,/option value="5">Ab 5 %/);
 assert.match(html,/id="peFilter"[^>]*disabled/);
});
test("Comparison limits selections to three and handles 2-3 separate currency analyses",()=>{
 assert.match(html,/selectedComparisonItems\.length < 3/);
 assert.match(html,/Promise\.all\(selectedComparisonItems\.map/);
 assert.match(html,/comparisonValue\(e\.data\.market_quote\.price,e\.data\.market_quote\.currency\)/);
 assert.match(html,/Vergleichswerte bleiben in der jeweiligen Berichtswährung/);
});
test("Search clears and applies the yield filter through the valuation RPC",()=>{
 assert.match(html,/search_mvp_securities_with_valuation_filters/);
 assert.match(html,/min_dividend_yield: minDividendYield \? Number\(minDividendYield\) : null/);
 assert.match(html,/\$\("minDividendYield"\)\.value = ""/);
});
