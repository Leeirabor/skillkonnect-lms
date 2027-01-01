import { CohortView } from "@/components/learn";
import { requireCohortsEnabled } from "@/server/route-guard";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohort" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  await requireCohortsEnabled();
  const { slug } = await params;
  return <CohortView slug={slug} />;
}
