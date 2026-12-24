import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
function loadApi(initial = null, failWrites = false) {
  const start = html.indexOf("const WATCHLIST_STORAGE_KEY");
  const end = html.indexOf("function fillSearchSelect(", start);
  assert.ok(start >= 0 && end > start);
  const storage = new Map();
  if (initial !== null) storage.set("dividendenpilot.watchlist.v1", initial);
  const sandbox = { localStorage:{getItem:key=>storage.has(key)?storage.get(key):null,setItem:(key,value)=>{if(failWrites)throw new Error("quota");storage.set(key,value)}}, console, Date, Map, JSON, String, Array, Error };
  vm.createContext(sandbox);
  vm.runInContext(html.slice(start,end)+"\nglobalThis.api={normalizeWatchlistItem,validateWatchlistItems,readWatchlist,persistWatchlist,isWatchlisted,toggleWatchlistItem,removeWatchlistItem};",sandbox);
  return {api:sandbox.api,storage};
}
const vici={security_id:"security-vici",ticker:"vici",company_name:"VICI Properties Inc.",exchange:"NYSE",sector:"Immobilien",industry_de:"REITs"};
test("Merkliste ist erreichbar und erklärt die lokale Speicherung",()=>{
 assert.match(html,/id="watchlistHeading"/); assert.match(html,/id="watchlistResults"/);
 assert.match(html,/id="watchlistCount"/); assert.match(html,/ausschließlich lokal in diesem Browser gespeichert/);
 assert.match(html,/watchlistItems = readWatchlist\(\);/); assert.match(html,/aria-pressed/);
});
test("Unternehmen werden normalisiert und nur mit stabiler Kennung gespeichert",()=>{
 const {api}=loadApi(); const item=api.normalizeWatchlistItem(vici);
 assert.equal(item.ticker,"VICI"); assert.equal(item.security_id,"security-vici");
 assert.equal(api.normalizeWatchlistItem({ticker:"VICI"}),null);
});
test("Speichern, Entfernen und erneutes Laden bleiben konsistent",()=>{
 const {api,storage}=loadApi(); assert.equal(api.toggleWatchlistItem(vici),true);
 assert.equal(api.isWatchlisted("security-vici"),true);
 assert.equal(JSON.parse(storage.get("dividendenpilot.watchlist.v1")).items.length,1);
 api.removeWatchlistItem("security-vici"); assert.equal(api.isWatchlisted("security-vici"),false);
 assert.equal(api.readWatchlist().length,0);
});
test("Dubletten werden verhindert und die Merkliste ist auf 200 Titel begrenzt",()=>{
 const {api}=loadApi(); assert.equal(api.toggleWatchlistItem(vici),true); assert.equal(api.toggleWatchlistItem(vici),false);
 assert.equal(api.validateWatchlistItems([vici,vici]).length,1);
 const items=Array.from({length:205},(_,i)=>({...vici,security_id:"security-"+i,ticker:"T"+i}));
 assert.equal(api.validateWatchlistItems(items).length,200);
});
test("Beschädigte und unbekannte Speicherformate werden sicher ignoriert",()=>{
 const {api}=loadApi("{not-json"); assert.deepEqual(Array.from(api.readWatchlist()),[]);
 const {api:other}=loadApi(JSON.stringify({version:9,items:[vici]})); assert.deepEqual(Array.from(other.readWatchlist()),[]);
});
test("Alle Inline-Scripts bleiben syntaktisch gültig",()=>{
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/\bsrc\s*=/.test(m[1])).map(m=>m[2]).filter(s=>s.trim());
 assert.ok(scripts.length>0); scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:"index.html:inline-"+i})));
});

test("fehlgeschlagene Browser-Speicherung verändert den Merkliste-Zustand nicht",()=>{
 const {api}=loadApi(null,true);
 assert.throws(()=>api.toggleWatchlistItem(vici),/nicht gespeichert/);
 assert.equal(api.isWatchlisted("security-vici"),false);
});

test("Aktienfinder nutzt renditebewusste RPC-Filter und zeigt fehlende KGV-Daten transparent",()=>{
 assert.match(html,/search_mvp_securities_with_valuation_filters/);
 assert.match(html,/min_dividend_yield/);
 assert.match(html,/id="minDividendYield"/);
 assert.match(html,/id="peFilter"[^>]*disabled/);
 assert.match(html,/EPS-Daten fehlen/);
});
test("Unternehmensvergleich ist auf drei Titel begrenzt und kennzeichnet Währungen und fehlende Werte",()=>{
 assert.match(html,/selectedComparisonItems.length < 3/);
 assert.match(html,/Unternehmen vergleichen/);
 assert.match(html,/Vergleichswerte bleiben in der jeweiligen Berichtswährung/);
 assert.match(html,/Noch nicht verfügbar – EPS-Daten fehlen/);
});
test("Suchergebnisse zeigen nur belastbar berechnete annualisierte Renditen",()=>{
 assert.match(html,/dividend_yield_annualized_pct/);
 assert.match(html,/Dividendenrendite derzeit nicht belastbar berechenbar/);
});
