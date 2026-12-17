import { createHash, createPublicKey, randomBytes, timingSafeEqual, verify as verifySignature } from "node:crypto";
import { asActor, sql } from "@/lib/db";
import { nid, sha256 } from "@/server/auth";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { loginWithGoogle, userBySession } from "@/server/domain";

export const runtime = "nodejs";

type GoogleClaims = { iss?: string; aud?: string | string[]; exp?: number; iat?: number; nonce?: string; sub?: string; email?: string; email_verified?: boolean };

function appBase(request: Request) {
  const configured = process.env.APP_URL?.trim();
  const base = configured || (process.env.NODE_ENV === "production" ? "https://skillkonnect.onrender.com" : new URL(request.url).origin);
  const parsed = new URL(base);
  if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") throw new Error("APP_URL must use HTTPS in production.");
  return parsed;
}
function redirect(request: Request, code: string) {
  let base: URL;
  try { base = appBase(request); } catch { base = new URL(request.url); }
  return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent(code), base));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const jar = await cookies();
  const state = url.searchParams.get("state") ?? "";
  const expectedState = jar.get("sk_google_state")?.value ?? "";
  const nonce = jar.get("sk_google_nonce")?.value ?? "";
  const verifier = jar.get("sk_google_verifier")?.value ?? "";
  const intent = jar.get("sk_google_intent")?.value === "signup" ? "signup" : "login";
  jar.delete("sk_google_state"); jar.delete("sk_google_nonce"); jar.delete("sk_google_verifier"); jar.delete("sk_google_intent");
  if (!state || !expectedState || state !== expectedState || !nonce || !verifier) return redirect(request, "google_state_invalid");
  const code = url.searchParams.get("code") ?? "";
  if (!code) return redirect(request, "google_cancelled");
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  if (!clientId || !clientSecret) return redirect(request, "google_not_configured");
  let verifiedIdentity: { email: string; sub: string } | null = null;
  try {
    const base = appBase(request);
    const callbackUrl = new URL("/api/auth/google/callback", base).toString();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: callbackUrl, grant_type: "authorization_code", code_verifier: verifier }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) return redirect(request, "google_token_exchange_failed");
    const tokens = await tokenResponse.json() as { id_token?: string };
    const parts = (tokens.id_token ?? "").split(".");
    if (parts.length !== 3) return redirect(request, "google_token_invalid");
    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as { alg?: string; kid?: string };
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as GoogleClaims;
    if (header.alg !== "RS256" || !header.kid) return redirect(request, "google_token_invalid");
    const certResponse = await fetch("https://www.googleapis.com/oauth2/v3/certs", { cache: "no-store" });
    if (!certResponse.ok) return redirect(request, "google_verification_unavailable");
    const certs = await certResponse.json() as { keys?: Array<Record<string, unknown> & { kid?: string }> };
    const jwk = certs.keys?.find((key) => key.kid === header.kid);
    if (!jwk) return redirect(request, "google_token_invalid");
    const publicKey = createPublicKey({ key: jwk as import("node:crypto").JsonWebKey, format: "jwk" });
    const validSignature = verifySignature("RSA-SHA256", Buffer.from(parts[0] + "." + parts[1]), publicKey, Buffer.from(parts[2], "base64url"));
    const now = Math.floor(Date.now() / 1000);
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud ?? ""];
    const nonceHash = createHash("sha256").update(claims.nonce ?? "").digest();
    const expectedNonceHash = createHash("sha256").update(nonce).digest();
    const nonceValid = timingSafeEqual(nonceHash, expectedNonceHash);
    if (!validSignature || !["accounts.google.com", "https://accounts.google.com"].includes(claims.iss ?? "") ||
        !audiences.includes(clientId) || !claims.exp || claims.exp <= now || !claims.iat || claims.iat > now + 60 ||
        !nonceValid || !claims.sub || !claims.email || claims.email_verified !== true) return redirect(request, "google_token_invalid");
    verifiedIdentity = { email: claims.email, sub: claims.sub };
    const session = await loginWithGoogle(claims.email, claims.sub);
    jar.set("sk_session", session, { httpOnly: true, sameSite: "lax", secure: base.protocol === "https:", path: "/", maxAge: 60 * 60 * 24 * 30 });
    const user = await userBySession(session);
    const homes: Record<string, string> = { student: "/student", instructor: "/instructor", course_manager: "/manage", admin: "/admin", support_officer: "/support" };
    return NextResponse.redirect(new URL(homes[user?.role ?? "student"] ?? "/", base));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (intent === "signup" && message.includes("No SkillKonnect account") && verifiedIdentity) {
      const base = appBase(request);
      const identity = verifiedIdentity;
      const pending = randomBytes(32).toString("base64url");
      await asActor({ id: "", role: "service" }, () => sql("insert into google_signup_tokens (id, token_hash, email, google_sub, expires_at) values ($1,$2,$3,$4,now() + interval '10 minutes')", [nid(), sha256(pending), identity.email, identity.sub]));
      jar.set("sk_google_signup", pending, { httpOnly: true, sameSite: "lax", secure: base.protocol === "https:", path: "/", maxAge: 600 });
      return NextResponse.redirect(new URL("/signup/complete", base));
    }
    const safe = message.includes("No SkillKonnect account") ? "google_account_not_found" : message.includes("already linked") ? "google_account_mismatch" : message.includes("not active") ? "google_account_inactive" : "google_signin_failed";
    return redirect(request, safe);
  }
}
