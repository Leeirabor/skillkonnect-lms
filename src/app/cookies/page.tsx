import { LegalDocument } from "@/components/legal-doc";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Cookies" };

export default function Page() {
  return <LegalDocument title="Cookie policy" file="cookie-policy.md" />;
}
