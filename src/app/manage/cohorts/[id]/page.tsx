import { CohortDesk } from "@/components/instructor";
import { requireCohortsEnabled } from "@/server/route-guard";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohort" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireCohortsEnabled();
  const { id } = await params;
  return <CohortDesk id={id} />;
}
