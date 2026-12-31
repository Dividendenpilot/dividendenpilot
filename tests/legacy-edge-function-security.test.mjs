import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const config = readFileSync(new URL("../supabase/config.toml", import.meta.url), "utf8");

const protectedFunctions = [
  "get-stock-data",
  "import-sec-companies",
  "import-sec-facts",
];

test("legacy service-role Edge Functions keep JWT validation and require service_role claims", () => {
  for (const name of protectedFunctions) {
    const source = readFileSync(
      new URL(`../supabase/functions/${name}/index.ts`, import.meta.url),
      "utf8",
    );
    const section = config.split(`[functions.${name}]`)[1]?.split(/\n\[functions\./, 1)[0] ?? "";

    assert.match(section, /verify_jwt = true/, `${name} must keep gateway JWT validation enabled`);
    assert.match(source, /hasServiceRoleJwt\(req\)/, `${name} must require service_role`);
    assert.match(source, /Nicht autorisiert\./, `${name} must reject non-service callers`);
    assert.ok(
      source.indexOf("hasServiceRoleJwt(req)") < source.indexOf("createClient(") ||
        source.indexOf("hasServiceRoleJwt(req)") < source.indexOf("fetch("),
      `${name} must authorize before external or database side effects`,
    );
  }
});

test("shared JWT helper checks only the gateway-verified role claim", () => {
  const auth = readFileSync(
    new URL("../supabase/functions/_shared/auth.ts", import.meta.url),
    "utf8",
  );
  assert.match(auth, /\.role === "service_role"/);
  assert.match(auth, /signature-verified/);
  assert.match(auth, /verify_jwt = true/);
});


test("the current website does not call the legacy service-role endpoints", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const name of protectedFunctions) {
    assert.equal(
      html.includes(name),
      false,
      `Current frontend must not call legacy endpoint ${name}`,
    );
  }
});
