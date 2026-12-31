import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const eventMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227180000_add_dividend_status_event_guard.sql"),
  "utf8"
);
const reitMigration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261228000000_make_reit_pe_not_applicable.sql"),
  "utf8"
);
const companyAnalysis = fs.readFileSync(
  path.join(root, "supabase/functions/get-company-analysis/index.ts"),
  "utf8"
);
const frontend = fs.readFileSync(path.join(root, "index.html"), "utf8");

function normalize(source) {
  return source.replace(/\s+/g, " ").toLowerCase();
}

function extractFunction(source, functionName) {
  const start = source.toLowerCase().indexOf(
    "create or replace function public." + functionName.toLowerCase() + "("
  );
  assert.ok(start >= 0, "Missing function public." + functionName);
  const bodyStart = source.indexOf("AS $function$", start);
  assert.ok(bodyStart > start, "Missing SQL body for public." + functionName);
  const bodyEnd = source.indexOf("$function$;", bodyStart);
  assert.ok(bodyEnd > bodyStart, "Missing SQL terminator for public." + functionName);
  return normalize(source.slice(bodyStart, bodyEnd));
}

test("Dividend status event table is backend-only and protected by RLS", function () {
  const normalized = normalize(eventMigration);
  assert.ok(normalized.includes("alter table public.company_dividend_status_events enable row level security"));
  assert.ok(normalized.includes("revoke all on table public.company_dividend_status_events from public, anon, authenticated"));
  assert.ok(normalized.includes("grant select,insert,update,delete on table public.company_dividend_status_events to service_role"));
});

test("FMC suspension event is explicitly sourced and dated", function () {
  const normalized = normalize(eventMigration);
  assert.ok(normalized.includes("s.ticker='fmc'"));
  assert.ok(normalized.includes("'suspended',date '2026-12-21',date '2026-12-21'"));
  assert.ok(normalized.includes("investors.fmc.com/news/news-details/2026/fmc-corporation-suspends-quarterly-dividend"));
});

for (const functionName of [
  "search_mvp_securities_with_valuation_filters_v4",
  "search_mvp_securities_with_valuation_filters_v5"
]) {
  test(functionName + " keeps the latest dividend-status event authoritative", function () {
    const body = extractFunction(reitMigration, functionName);
    assert.ok(body.includes("from public.company_dividend_status_events e"));
    assert.match(body, /e\.effective_date\s*<=\s*current_date/);
    assert.match(body, /order by e\.effective_date desc\s*,\s*e\.announcement_date desc/);
    const suppressed = body.match(/when dividend_status_event\.event_type\s*=\s*'suspended'\s+then\s+null/g) || [];
    assert.equal(suppressed.length, 2, "Suspension must suppress both annualized dividend and dividend yield");
    assert.match(body, /when dividend_status_event\.event_type\s*=\s*'suspended'\s+then\s*'suspended'/);
    assert.ok(body.includes("not_applicable_reit"));
    assert.ok(body.includes("public.reit_metrics"));
  });
}


test("Company analysis honours suspension while retaining historical TTM data", function () {
  const edge = normalize(companyAnalysis);
  assert.ok(edge.includes('.from("company_dividend_status_events")'));
  assert.ok(edge.includes('.lte("effective_date", dividendstatustoday)'));
  assert.ok(edge.includes('.order("effective_date", { ascending: false })'));
  assert.ok(edge.includes('.order("announcement_date", { ascending: false })'));
  assert.ok(edge.includes('const isdividendsuspended = dividendstatusevent?.event_type === "suspended"'));
  assert.ok(edge.includes("const validreporteddividend = reportedttmcandidate &&"));
  assert.ok(edge.includes("const annualizedreporteddividend = !isdividendsuspended && annualizedcandidate &&"));
  assert.ok(edge.includes('next_dividend_payment: isdividendsuspended ? null : (() => {'));
  assert.ok(edge.includes('dividend_data_status: isdividendsuspended ? "suspended" : null'));
  assert.ok(edge.includes("die ttm-summe bleibt nur als historische zahlungshistorie sichtbar"));
  assert.ok(frontend.includes('const dividendTtmLabel = data.dividend_data_status === "suspended"'));
  assert.ok(frontend.includes('"Historische Dividendenrendite (TTM)"'));
  assert.ok(frontend.includes("Historischer Rückblick; keine laufende Ausschüttung."));
  const renderedWarning = frontend.includes("if (data.dividend_data_warning)") &&
    frontend.includes("addTextElement(panel, \"p\", \"analysis-note\", data.dividend_data_warning)");
  assert.ok(renderedWarning, "The detail panel must render the explicit suspension explanation.");
});
