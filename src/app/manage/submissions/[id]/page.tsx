import { GradeView } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Grade submission" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GradeView id={id} />;
}
