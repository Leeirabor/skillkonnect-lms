import { GuardianPay } from "@/components/guardian";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Guardian payment" };

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-8">Loading</div>}>
      <GuardianPay />
    </Suspense>
  );
}
