import { CheckoutResult } from "@/components/checkout";
import { confirmPaymentReturn } from "@/server/domain";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Payment status" };

export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string; reference?: string; transaction_id?: string }> }) {
  const query = await searchParams;
  const reference = query.reference ?? query.ref ?? "";
  const ok = await confirmPaymentReturn(reference, query.transaction_id ?? "");
  return <CheckoutResult ok={ok} reference={reference} />;
}
