import { CourseView } from "@/components/course-view";
import { courses } from "@/data/mock-data";
import type { Metadata } from "next";

export function generateStaticParams() {
  return courses.map((course) => ({ slug: course.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: courses.find((course) => course.slug === slug)?.title ?? "Course" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CourseView slug={slug} />;
}
