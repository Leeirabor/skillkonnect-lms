import { GoogleSignupCompleteForm } from "@/components/public-forms";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Complete Google sign-up" };

export default async function Page() {
  const pending = (await cookies()).get("sk_google_signup")?.value;
  if (!pending) redirect("/signup");
  return <GoogleSignupCompleteForm />;
}
