import { Profile } from "@/components/student";
import { requireRole } from "@/server/route-guard";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "My profile" };

export default async function Page() {
  await requireRole(["student", "instructor", "course_manager", "admin", "support_officer"]);
  return <Profile />;
}
