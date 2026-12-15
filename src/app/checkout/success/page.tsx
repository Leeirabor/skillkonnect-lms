import { CheckoutResult } from "@/components/checkout";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Payment succeeded" };

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const query = await searchParams;
  return <CheckoutResult ok reference={query.ref} />;
}
