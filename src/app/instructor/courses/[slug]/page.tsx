import { Builder } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Course builder" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Builder slug={slug} />;
}
