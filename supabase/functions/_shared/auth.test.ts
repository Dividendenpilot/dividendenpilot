import { assertEquals } from "jsr:@std/assert@1";
import { hasServiceRoleJwt } from "./auth.ts";

function base64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function requestWithRole(role: string): Request {
  const payload = base64Url(JSON.stringify({ role }));
  return new Request("https://example.invalid/functions/v1/internal", {
    method: "POST",
    headers: { authorization: `Bearer e30.${payload}.c2ln` },
  });
}

Deno.test("verified service_role claim is accepted", () => {
  assertEquals(hasServiceRoleJwt(requestWithRole("service_role")), true);
});

Deno.test("anon and authenticated claims are rejected", () => {
  assertEquals(hasServiceRoleJwt(requestWithRole("anon")), false);
  assertEquals(hasServiceRoleJwt(requestWithRole("authenticated")), false);
});

Deno.test("missing and malformed Authorization headers are rejected", () => {
  assertEquals(
    hasServiceRoleJwt(new Request("https://example.invalid")),
    false,
  );
  assertEquals(
    hasServiceRoleJwt(new Request("https://example.invalid", {
      headers: { authorization: "Bearer not-a-jwt" },
    })),
    false,
  );
});
