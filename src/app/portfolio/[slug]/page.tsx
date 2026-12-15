import { PortfolioView } from "@/components/student";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Portfolio" };

export function generateStaticParams() {
  return [{ slug: "ada-okafor" }];
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PortfolioView slug={slug} />;
}
