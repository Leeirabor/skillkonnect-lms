import { CohortHub } from "@/components/cohort-hub";
import { requireRole } from "@/server/route-guard";
import { loadCohortHub } from "@/server/cohort-actions";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohorts" };
export default async function Page() { await requireRole(["admin"]); const data = await loadCohortHub(); return <main className="wrap py-8"><div className="stack"><h1 className="font-display text-3xl">Cohort management</h1><p className="hint">Assign an approved instructor and course manager to each cohort. Managers can then access and grade submissions from their assigned cohorts.</p><CohortHub data={data} staff={data.staff} /></div></main>; }
