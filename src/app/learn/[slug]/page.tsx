import { CourseHome } from "@/components/learn";
import { courses } from "@/data/mock-data";
import type { Metadata } from "next";
export function generateStaticParams() { return courses.map((course) => ({ slug: course.slug })); }
export const metadata: Metadata = { title: "Course" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CourseHome slug={slug} />;
}
