import { DiscussionView } from "@/components/learn";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Discussion" };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <DiscussionView slug={slug} />;
}
