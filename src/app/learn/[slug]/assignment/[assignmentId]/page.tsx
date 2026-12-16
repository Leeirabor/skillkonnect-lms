import { AssignmentView } from "@/components/learn";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Assignment" };
export default async function Page({ params }: { params: Promise<{ slug: string; assignmentId: string }> }) {
  const { slug, assignmentId } = await params;
  return <AssignmentView slug={slug} assignmentId={assignmentId} />;
}
