import { CohortHub } from "@/components/cohort-hub";
import { requireCohortsEnabled, requireRole } from "@/server/route-guard";
import { loadCohortHub } from "@/server/cohort-actions";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohorts" };
export default async function Page() { await requireRole(["course_manager"]); await requireCohortsEnabled(); const data = await loadCohortHub(); return <main className="wrap py-8"><div className="stack"><h1 className="font-display text-3xl">Cohort operations</h1><p className="hint">Join and manage instructor-led technology programmes and scheduled sessions.</p><CohortHub data={data} /></div></main>; }
