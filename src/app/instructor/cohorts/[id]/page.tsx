import { CohortDesk } from "@/components/instructor";
import { cohorts } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohort" };
export function generateStaticParams() { return cohorts.map((cohort) => ({ id: cohort.id })); }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CohortDesk id={id} />;
}
