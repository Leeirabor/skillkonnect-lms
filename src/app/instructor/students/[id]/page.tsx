import { StudentRecord } from "@/components/instructor";
import { users } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Student" };
export function generateStaticParams() { return users.map((user) => ({ id: user.id })); }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudentRecord id={id} />;
}
