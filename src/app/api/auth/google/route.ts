import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) return NextResponse.redirect(new URL("/login?error=google_not_configured", request.url));
  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set("sk_google_state", state, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 600 });
  jar.set("sk_google_nonce", nonce, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 600 });
  const callback = new URL("/api/auth/google/callback", request.url).toString();
  const target = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  target.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callback,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(target);
}
