import { QuizView } from "@/components/learn";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Quiz" };
export default async function Page({ params }: { params: Promise<{ slug: string; quizId: string }> }) {
  const { slug, quizId } = await params;
  return <QuizView slug={slug} quizId={quizId} />;
}
