import { QuizView } from "@/components/learn";
import { quizzes } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Quiz" };
export function generateStaticParams() {
  return quizzes.map((quiz) => ({ slug: quiz.courseSlug, quizId: quiz.id }));
}
export default async function Page({ params }: { params: Promise<{ slug: string; quizId: string }> }) {
  const { slug, quizId } = await params;
  return <QuizView slug={slug} quizId={quizId} />;
}
