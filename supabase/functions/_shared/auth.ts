/**
 * Checks the role claim on a JWT that the Supabase Edge gateway has already
 * signature-verified. Keep verify_jwt = true for every caller of this helper;
 * this function deliberately does not replace cryptographic JWT validation.
 */
export function hasServiceRoleJwt(request: Request): boolean {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(
    /^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i,
  );
  if (!match) return false;

  try {
    const payloadPart = match[1].split(".")[1];
    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));

    return (
      typeof claims === "object" &&
      claims !== null &&
      !Array.isArray(claims) &&
      (claims as Record<string, unknown>).role === "service_role"
    );
  } catch {
    return false;
  }
}
