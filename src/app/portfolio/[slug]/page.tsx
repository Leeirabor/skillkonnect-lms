import { PortfolioView } from "@/components/student";
import { publicPortfolio } from "@/server/domain";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Portfolio" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const person = await publicPortfolio(slug);
  return <PortfolioView person={person} />;
}
