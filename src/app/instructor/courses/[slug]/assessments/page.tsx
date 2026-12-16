import { AssessmentBuilder } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Assessments" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <AssessmentBuilder slug={slug} />;
}
