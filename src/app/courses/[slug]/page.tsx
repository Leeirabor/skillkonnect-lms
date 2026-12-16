import { CourseView } from "@/components/course-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Course" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CourseView slug={slug} />;
}
