import { LegalDocument } from "@/components/legal-doc";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Community guidelines" };

export default function Page() {
  return <LegalDocument title="Community guidelines" file="community-guidelines-and-academic-integrity.md" />;
}
