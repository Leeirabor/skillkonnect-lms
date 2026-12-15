import { Checkout } from "@/components/checkout";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Checkout" };

export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string; slug?: string; plan?: string }> }) {
  const query = await searchParams;
  return <Checkout kind={query.kind} slug={query.slug} plan={query.plan} />;
}
