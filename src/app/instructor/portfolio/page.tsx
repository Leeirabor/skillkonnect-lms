import { PortfolioReviewQueue } from "@/components/portfolio-review";
import { requireRole } from "@/server/route-guard";
import { loadPortfolioReviewQueue } from "@/server/cohort-actions";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Portfolio submissions" };
export default async function Page() { await requireRole(["instructor"]); const items=await loadPortfolioReviewQueue(); return <main className="wrap py-8"><div className="stack"><h1 className="font-display text-3xl">Portfolio submissions</h1><p className="hint">Review practical portfolio evidence and provide actionable feedback.</p><PortfolioReviewQueue items={items}/></div></main>; }
