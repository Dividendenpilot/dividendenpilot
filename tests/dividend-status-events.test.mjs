import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migration = fs.readFileSync(
  path.join(root, "supabase/migrations/20261227180000_add_dividend_status_event_guard.sql"),
  "utf8"
);
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("FMC's issuer-confirmed suspension is recorded with its effective date and primary source", () => {
  assert.ok(migration.includes("('suspended'"));
  assert.ok(migration.includes("date '2026-12-21',date '2026-12-21'"));
  assert.ok(migration.includes("FMC Corporation Suspends Quarterly Dividend to Reinforce Liquidity · 21.12.2026"));
  assert.ok(migration.includes("https://investors.fmc.com/news/news-details/2026/FMC-Corporation-Suspends-Quarterly-Dividend-to-Reinforce-Liquidity-Reaffirms-Fourth-Quarter-2026-Adjusted-EBITDA-Outlook/default.aspx"));
});

test("Dividend status events support both suspension and a later reinstatement", () => {
  assert.ok(migration.includes("event_type text not null check (event_type in ('suspended','reinstated'))"));
  assert.ok(migration.includes("and e.effective_date<=current_date"));\n  assert.ok(migration.includes("order by e.effective_date desc,e.announcement_date desc"));
  assert.ok(migration.includes("company_dividend_status_events e"));
});

test("Dividend status events are not directly readable or writable by public client roles", () => {
  assert.ok(migration.includes("revoke all on table public.company_dividend_status_events from public, anon, authenticated"));
  assert.ok(migration.includes("grant select,insert,update,delete on table public.company_dividend_status_events to service_role"));
});

test("Suspension events suppress older issuer and SEC recurring dividend rates", () => {
  const guards = migration.match(/event_type is distinct from 'suspended'/g) || [];
  assert.equal(guards.length, 5);
  assert.ok(migration.includes("when dividend_status_event.event_type='suspended' then 'suspended'"));
  assert.ok(migration.includes("dividend_status_event.announcement_date"));
  assert.ok(migration.includes("candidate_rows.dividend_data_status='current'"));
});

test("Stock-finder cards explain officially suspended dividends to beginners", () => {
  assert.ok(html.includes('item.dividend_data_status === "suspended"'));
  assert.ok(html.includes("Das Unternehmen hat seine reguläre Dividende offiziell ausgesetzt. Wir blenden die bisherige Rendite aus."));
});
