import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const quarantinePath = "supabase/migrations/20261227200000_quarantine_untrusted_sec_per_share_dividend_facts.sql";
const migration = fs.readFileSync(path.join(root, quarantinePath), "utf8");
const yieldGuard = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227150000_guard_implausible_recurring_dividend_yields.sql"),
  "utf8"
);

const quarterView = migration
  .split("CREATE OR REPLACE VIEW public.company_dividend_quarters")[1]
  .split("CREATE OR REPLACE VIEW public.company_dividend_declarations")[0];
const declarationView = migration
  .split("CREATE OR REPLACE VIEW public.company_dividend_declarations")[1];

test("SEC dividend quarter view quarantines implausible per-share values", () => {
  assert.match(quarterView, /cf\.fact_value > 0/);
  assert.match(quarterView, /cf\.fact_value <= 100/);
  assert.match(quarterView, /cf\.unit = 'USD\/shares'/);
  assert.match(quarterView, /\(cf\.period_end - cf\.period_start \+ 1\) BETWEEN 70 AND 110/);
  assert.match(quarterView, /security_invoker = true/);
  assert.match(quarterView, /version_rank = 1/);
});

test("SEC declaration view quarantines implausible US-GAAP and IFRS per-share values", () => {
  assert.match(declarationView, /cf\.fact_value > 0/);
  assert.match(declarationView, /cf\.fact_value <= 100/);
  assert.match(declarationView, /cf\.unit LIKE '%\/shares'/);
  assert.match(declarationView, /'DividendsRecognisedAsDistributionsToOwnersPerShare'/);
  assert.match(declarationView, /'DividendsProposedOrDeclaredBeforeFinancialStatementsAuthorisedForIssueButNotRecognisedAsDistributionToOwnersPerShare'/);
  assert.match(declarationView, /security_invoker = true/);
  assert.match(declarationView, /version_rank = 1/);
});

test("Raw SEC company facts are preserved without update or delete", () => {
  assert.match(migration, /retained unchanged in public\.company_facts/i);
  assert.match(migration, /original SEC facts are retained/i);
  assert.doesNotMatch(migration, /UPDATE\s+public\.company_facts/i);
  assert.doesNotMatch(migration, /DELETE\s+FROM\s+public\.company_facts/i);
  assert.doesNotMatch(migration, /INSERT\s+INTO\s+public\.company_facts/i);
});

test("The separate recurring-yield guard already caps rates at the share price and 100 percent", () => {
  assert.match(yieldGuard, /public\.company_dividend_announcements/);
  assert.match(yieldGuard, /announced_dividend\.annualized_current_rate<=price\.close_price/);
  assert.match(yieldGuard, /dividend\.annualized_current_rate<=price\.close_price/);
  assert.match(yieldGuard, /candidate_rows\.dividend_yield_annualized_pct<=100/);
  assert.match(yieldGuard, /'outlier'/);
});

test("The SEC fact quarantine does not recreate search RPCs or duplicate Mosaic declarations", () => {
  assert.doesNotMatch(migration, /CREATE OR REPLACE FUNCTION/i);
  assert.doesNotMatch(migration, /company_dividend_current_rates/i);
  assert.doesNotMatch(migration, /INSERT\s+INTO\s+public\.company_dividend_announcements/i);
  assert.doesNotMatch(migration, /'MOS'/);
  assert.match(migration, /20261227150000_guard_implausible_recurring_dividend_yields\.sql/);
});

test("The migration has a unique later timestamp than all existing dividend quality and seed guards", () => {
  assert.ok(fs.existsSync(path.join(root, quarantinePath)));
  const migrationNames = fs.readdirSync(path.join(root, "supabase/migrations"))
    .filter(name => /^2026122[78]\d{6}_.+\.sql$/.test(name))
    .sort();
  const targetName = path.basename(quarantinePath);
  assert.equal(migrationNames.filter(name => name === targetName).length, 1);
  assert.ok(migrationNames.includes(targetName));
  assert.ok(migrationNames.includes("20261227210000_add_confirmed_january_february_2027_comcast_campbells_dividends.sql"));
  assert.ok(migrationNames.indexOf(targetName) < migrationNames.length - 1);
  assert.equal(migrationNames.at(-1), "20261228000000_make_reit_pe_not_applicable.sql");
  assert.ok(migrationNames.includes("20261227230000_add_confirmed_february_2027_american_tower_dividend.sql"));
  assert.ok(migrationNames.includes("20261227140000_add_confirmed_march_2027_mosaic_dividend.sql"));
  assert.ok(migrationNames.includes("20261227150000_guard_implausible_recurring_dividend_yields.sql"));
});
