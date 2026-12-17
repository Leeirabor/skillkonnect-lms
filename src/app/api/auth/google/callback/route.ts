import { createPublicKey, verify as verifySignature } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { loginWithGoogle, userBySession } from "@/server/domain";

export const runtime = "nodejs";

type GoogleClaims = {
  iss?: string;
  aud?: string;
  exp?: number;
  iat?: number;
  nonce?: string;
  sub?: string;
  email?: string;
  email_verified?: boolean;
};

function redirect(request: Request, code: string) {
  return NextResponse.redirect(new URL("/login?error=" + encodeURIComponent(code), request.url));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const jar = await cookies();
  const state = url.searchParams.get("state") ?? "";
  const expectedState = jar.get("sk_google_state")?.value ?? "";
  const nonce = jar.get("sk_google_nonce")?.value ?? "";
  jar.delete("sk_google_state");
  jar.delete("sk_google_nonce");
  if (!state || !expectedState || state !== expectedState || !nonce) return redirect(request, "google_state_invalid");

  const code = url.searchParams.get("code") ?? "";
  if (!code) return redirect(request, "google_cancelled");
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  if (!clientId || !clientSecret) return redirect(request, "google_not_configured");

  try {
    const callbackUrl = new URL("/api/auth/google/callback", request.url).toString();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) return redirect(request, "google_token_exchange_failed");
    const tokens = await tokenResponse.json() as { id_token?: string };
    const idToken = tokens.id_token ?? "";
    const parts = idToken.split(".");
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
    if (!validSignature ||
        !["accounts.google.com", "https://accounts.google.com"].includes(claims.iss ?? "") ||
        claims.aud !== clientId ||
        !claims.exp || claims.exp <= now ||
        !claims.iat || claims.iat > now + 60 ||
        claims.nonce !== nonce ||
        !claims.sub ||
        !claims.email ||
        claims.email_verified !== true) {
      return redirect(request, "google_token_invalid");
    }

    const session = await loginWithGoogle(claims.email, claims.sub);
    jar.set("sk_session", session, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    const user = await userBySession(session);
    const homes: Record<string, string> = {
      student: "/student",
      instructor: "/instructor",
      course_manager: "/manage",
      admin: "/admin",
      support_officer: "/support",
    };
    return NextResponse.redirect(new URL(homes[user?.role ?? "student"] ?? "/", request.url));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const safe = message.includes("No SkillKonnect account") ? "google_account_not_found"
      : message.includes("already linked") ? "google_account_mismatch"
      : message.includes("not active") ? "google_account_inactive"
      : "google_signin_failed";
    return redirect(request, safe);
  }
}
