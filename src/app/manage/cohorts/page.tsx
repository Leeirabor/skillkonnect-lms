import { CohortList } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cohorts" };
export default function Page() { return <CohortList manage />; }
