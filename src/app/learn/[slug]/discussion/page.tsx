import { DiscussionView } from "@/components/learn";
import { courses } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Discussion" };
export function generateStaticParams() { return courses.map((course) => ({ slug: course.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <DiscussionView slug={slug} />;
}
