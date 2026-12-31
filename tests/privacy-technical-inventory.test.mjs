import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const analysisFunction = fs.readFileSync(
  path.join(root, "supabase/functions/get-company-analysis/index.ts"),
  "utf8"
);
const calendarFunction = fs.readFileSync(
  path.join(root, "supabase/functions/get-dividend-calendar/index.ts"),
  "utf8"
);

test("Browser loads only the declared Supabase SDK as an external runtime script", () => {
  const scriptUrls = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
    .map(match => match[1]);
  assert.deepEqual(scriptUrls, [
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"
  ]);
});

test("Frontend does not embed analytics, advertising pixels or direct cookie access", () => {
  assert.doesNotMatch(
    html,
    /googletagmanager\.com|google-analytics\.com|gtag\s*\(|fbq\s*\(|connect\.facebook\.net|hotjar\.com|plausible\.io|matomo|document\.cookie/i
  );
});

test("Portfolio and watchlist data use separate local storage keys", () => {
  assert.match(html, /const PORTFOLIO_STORAGE_KEY = "dividendenpilot\.portfolio\.v1"/);
  assert.match(html, /const WATCHLIST_STORAGE_KEY = "dividendenpilot\.watchlist\.v1"/);
  assert.match(html, /function readLocalPortfolio\(\)/);
  assert.match(html, /function persistLocalPortfolio\(data\)/);
  assert.match(html, /function readWatchlist\(\)/);
  assert.match(html, /function persistWatchlist\(items\)/);
  assert.match(html, /Die Datei selbst wird nicht an unseren Server gesendet/);
  assert.match(html, /höchstens 250 unterschiedliche ISIN-/);
  assert.match(html, /search_mvp_securities_with_valuation_filters_v5/);
  assert.doesNotMatch(html, /list_mvp_securities|search_mvp_securities_with_valuation_filters_v4/);
});

test("Frontend API payloads never include local portfolio transactions or CSV data", () => {
  const bodies = [...html.matchAll(/body:\s*JSON\.stringify\(\s*\{([\s\S]*?)\}\s*\)/g)]
    .map(match => match[1]);
  assert.equal(bodies.length, 3, "Unexpected number of browser JSON request bodies");
  for (const body of bodies) {
    assert.doesNotMatch(
      body,
      /\btransactions\b|manualMappings|manualOverrides|portfolioData|portfolioBackup|csv(?:File|Content|Data)?/i
    );
  }
  assert.ok(bodies.some(body => /\bticker\b/.test(body) && /\bexchange\b/.test(body)));
  assert.ok(bodies.some(body => /\byear\b/.test(body)));
});

test("Supabase and market-data secrets remain server-side", () => {
  assert.match(html, /const SUPABASE_KEY = "sb_publishable_[^"]+"/);
  assert.doesNotMatch(
    html,
    /SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY|SPARCERO_API_KEY|FMP_API_KEY|TWELVEDATA_API_KEY|EODHD_API_KEY/i
  );
  assert.doesNotMatch(html, /supabaseClient\.auth\./);
  assert.match(analysisFunction, /Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);
  assert.match(calendarFunction, /Deno\.env\.get\("SUPABASE_SERVICE_ROLE_KEY"\)/);
});

test("Frontend exposes only the three intentionally public MVP RPCs", () => {
  const rpcNames = [...new Set(
    [...html.matchAll(/\.rpc\(\s*["']([^"']+)["']/g)].map(match => match[1])
  )].sort();
  assert.deepEqual(rpcNames, [
    "get_mvp_search_filter_options",
    "resolve_mvp_portfolio_positions",
    "search_mvp_securities_with_valuation_filters_v5"
  ]);
});


test("Portfolio resolver batches are capped and company analysis ignores the client MVP flag", () => {
  assert.ok(html.includes("const entries = [...unique.entries()].slice(0, 250);"));
  assert.ok(html.includes("const batch = entries.slice(offset, offset + 50);"));
  assert.ok(html.includes("mvp_only: true"));
  assert.ok(analysisFunction.includes("const { ticker, exchange, include_iex_daily } = await req.json();"));
  assert.ok(analysisFunction.includes("const mvpOnly = true;"));
  assert.equal(analysisFunction.includes("mvp_only"), false);
});
