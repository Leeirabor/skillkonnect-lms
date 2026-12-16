import { CourseHome } from "@/components/learn";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Course" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CourseHome slug={slug} />;
}
