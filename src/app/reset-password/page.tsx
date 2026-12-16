import { ResetPasswordForm } from "@/components/public-forms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New password" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <p className="wrap py-8">That reset link is missing a token.</p>;
  return <ResetPasswordForm token={token} />;
}
