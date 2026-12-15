import { SubmissionQueue } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Submissions" };
export default function Page() { return <SubmissionQueue />; }
