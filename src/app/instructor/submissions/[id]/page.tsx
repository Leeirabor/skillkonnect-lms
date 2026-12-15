import { GradeView } from "@/components/instructor";
import { submissions } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Grade submission" };
export function generateStaticParams() { return submissions.map((item) => ({ id: item.id })); }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GradeView id={id} />;
}
