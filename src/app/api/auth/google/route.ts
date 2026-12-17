import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function appBase(request: Request) {
  const configured = process.env.APP_URL?.trim();
  const base = configured || (process.env.NODE_ENV === "production" ? "https://skillkonnect.onrender.com" : new URL(request.url).origin);
  const parsed = new URL(base);
  if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") throw new Error("APP_URL must use HTTPS in production.");
  return parsed;
}

export async function GET(request: Request) {
  let base: URL;
  try { base = appBase(request); } catch { return NextResponse.redirect(new URL("/login?error=google_configuration_invalid", request.url)); }
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) return NextResponse.redirect(new URL("/login?error=google_not_configured", base));
  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const jar = await cookies();
  const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: base.protocol === "https:", path: "/", maxAge: 600 };
  jar.set("sk_google_state", state, cookieOptions);
  jar.set("sk_google_nonce", nonce, cookieOptions);
  jar.set("sk_google_verifier", verifier, cookieOptions);
  const intent = new URL(request.url).searchParams.get("intent") === "signup" ? "signup" : "login";
  jar.set("sk_google_intent", intent, cookieOptions);
  const callback = new URL("/api/auth/google/callback", base).toString();
  const target = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  target.search = new URLSearchParams({
    client_id: clientId, redirect_uri: callback, response_type: "code", response_mode: "query",
    scope: "openid email profile", state, nonce, code_challenge: challenge,
    code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  return NextResponse.redirect(target);
}
