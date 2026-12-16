import { CohortView } from "@/components/learn";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohort" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CohortView slug={slug} />;
}
