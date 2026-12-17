import { SubmissionQueue } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Assignment and lab submissions" };
export default function Page() { return <SubmissionQueue />; }
