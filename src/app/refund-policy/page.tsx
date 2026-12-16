import { LegalDocument } from "@/components/legal-doc";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Refund policy" };

export default function Page() {
  return <LegalDocument title="Refund policy" file="refund-policy.md" />;
}
