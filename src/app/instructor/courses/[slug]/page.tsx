import { Builder } from "@/components/instructor";
import { courses } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Course builder" };
export function generateStaticParams() { return courses.map((course) => ({ slug: course.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Builder slug={slug} />;
}
