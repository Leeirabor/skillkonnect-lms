import { ConfirmEmail } from "@/app/verify-email/confirm";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Confirm email" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="wrap py-8 stack">
        <h1 className="text-3xl">Confirmation link missing</h1>
        <Link href="/login">Log in</Link>
      </div>
    );
  }
  return <ConfirmEmail token={token} />;
}
