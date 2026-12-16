import { requireRole } from "@/server/route-guard";

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["admin", "instructor"]);
  return children;
}
