import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("US IEX market data retains the required Sparcero and IEX source credits", () => {
  assert.match(html, /US stock data by Sparcero/);
  assert.match(
    html,
    /Data provided for free by IEX\. By accessing or using IEX Historical Data, you agree to the\s*<a href="https:\/\/www\.iexexchange\.io\/legal\/hist-data-terms"[^>]*>IEX Historical Data Terms of Use<\/a>/
  );
});

test("IEX price cards disclose the single-venue and unadjusted-history limitations", () => {
  assert.match(
    html,
    /IEX-Handelsplatzfeed über Sparcero\. Er bildet nur IEX-Trades ab, nicht den konsolidierten US-Markt; historische Tagesdaten sind nicht um Splits oder Dividenden bereinigt\./
  );
});
