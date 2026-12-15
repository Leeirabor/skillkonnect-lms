import { AssignmentView } from "@/components/learn";
import { assignments } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Assignment" };
export function generateStaticParams() {
  return assignments.map((item) => ({ slug: item.courseSlug, assignmentId: item.id }));
}
export default async function Page({ params }: { params: Promise<{ slug: string; assignmentId: string }> }) {
  const { slug, assignmentId } = await params;
  return <AssignmentView slug={slug} assignmentId={assignmentId} />;
}
