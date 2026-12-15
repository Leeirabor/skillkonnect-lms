import { MyCourses } from "@/components/instructor";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "My courses" };
export default function Page() { return <MyCourses />; }
