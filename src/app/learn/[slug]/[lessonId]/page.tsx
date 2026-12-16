import { Player } from "@/components/learn";
import type { Metadata } from "next";


export const metadata: Metadata = { title: "Lesson" };

export default async function Page({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  return <Player slug={slug} lessonId={lessonId} />;
}
