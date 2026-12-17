import { LearnerGrowth, AccessibilitySettings } from "@/components/learner-growth";
import { requireRole } from "@/server/route-guard";
import { loadLearnerGrowth } from "@/server/cohort-actions";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Learning and career growth" };
export default async function Page() { await requireRole(["student"]); const data=await loadLearnerGrowth(); return <main className="wrap py-8"><div className="stack"><h1 className="font-display text-3xl">Learning and career growth</h1><p className="hint">Build a learning path, demonstrate your skills and prepare for your next technology role.</p><LearnerGrowth data={data}/><AccessibilitySettings initial={data.accessibility}/></div></main>; }
