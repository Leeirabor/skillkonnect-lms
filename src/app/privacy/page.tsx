import { LegalDocument } from "@/components/legal-doc";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Page() {
  return <LegalDocument title="Privacy policy" file="privacy-policy.md" />;
}
