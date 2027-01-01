import { CohortHub } from "@/components/cohort-hub";
import { CreateCohortForm } from "@/components/create-cohort-form";
import { requireCohortsEnabled, requireRole } from "@/server/route-guard";
import { loadCohortHub } from "@/server/cohort-actions";
import { loadCohortCourseOptions } from "@/server/cohort-admin-actions";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohort management" };
export default async function Page() {
  await requireRole(["admin"]);
  await requireCohortsEnabled();
  const [data,courses] = await Promise.all([loadCohortHub(),loadCohortCourseOptions()]);
  return <main className="wrap py-8"><div className="stack">
    <h1 className="font-display text-3xl">Cohort management</h1>
    <p className="hint">Create and manage cohorts here. Assign an approved instructor and course manager, monitor enrolment and attendance, and manage each cohort&apos;s status.</p>
    <CreateCohortForm courses={courses}/>
    <CohortHub data={data} staff={data.staff}/>
  </div></main>;
}
