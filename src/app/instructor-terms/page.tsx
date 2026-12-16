import { LegalDocument } from "@/components/legal-doc";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Instructor terms" };

export default function Page() {
  return <LegalDocument title="Instructor terms" file="instructor-agreement.md" />;
}
