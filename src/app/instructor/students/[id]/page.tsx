import { StudentRecord } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Student" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudentRecord id={id} />;
}
