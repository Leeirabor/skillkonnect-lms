import { StudentList } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Students" };
export default function Page() { return <StudentList />; }
