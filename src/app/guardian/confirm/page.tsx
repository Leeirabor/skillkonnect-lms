import { GuardianConfirm } from "@/components/guardian";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Confirm a learner" };

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap py-8">Loading</div>}>
      <GuardianConfirm />
    </Suspense>
  );
}
