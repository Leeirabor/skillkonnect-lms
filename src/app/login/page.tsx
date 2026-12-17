import { LoginForm } from "@/components/public-forms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Log in" };

const googleErrors: Record<string, string> = {
  google_not_configured: "Google sign-in is not configured yet.",
  google_account_not_found: "No SkillKonnect account uses this Google email yet. Create an account with your email first.",
  google_account_mismatch: "This SkillKonnect account is linked to a different Google account.",
  google_account_inactive: "This account is not active. Contact SkillKonnect support.",
  google_cancelled: "Google sign-in was cancelled.",
  google_state_invalid: "The Google sign-in request expired. Please try again.",
  google_token_exchange_failed: "Google could not complete sign-in. Please try again.",
  google_verification_unavailable: "Google verification is temporarily unavailable. Please try again.",
  google_token_invalid: "Google could not verify this sign-in. Please try again.",
  google_signin_failed: "Google sign-in failed. Please try again.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : undefined;
  return <LoginForm next={safeNext} googleError={error ? googleErrors[error] ?? "Sign-in failed. Please try again." : ""} />;
}
