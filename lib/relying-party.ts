/** RP ID and origin for WebAuthn. Env overrides win; otherwise the request host is used. */
export function relyingParty(request: Request) {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host") || url.host;
  const hostname = host.split(":")[0];
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || url.protocol.replace(":", "") || "https";
  const rpID = process.env.WEBAUTHN_RP_ID?.trim() || hostname;
  const origin = process.env.WEBAUTHN_ORIGIN?.trim() || `${proto}://${host}`;
  return { rpID, origin, rpName: "HELPY" };
}
