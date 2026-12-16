import { LegalDocument } from "@/components/legal-doc";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function Page() {
  return <LegalDocument title="Terms of use" file="terms-of-use.md" />;
}
