import { Player } from "@/components/learn";
import { curricula, courses } from "@/data/mock-data";
import type { Metadata } from "next";

export function generateStaticParams() {
  return courses.flatMap((course) =>
    (curricula[course.slug] ?? []).flatMap((mod) => mod.lessons.map((lesson) => ({ slug: course.slug, lessonId: lesson.id }))),
  );
}

export const metadata: Metadata = { title: "Lesson" };

export default async function Page({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  return <Player slug={slug} lessonId={lessonId} />;
}
