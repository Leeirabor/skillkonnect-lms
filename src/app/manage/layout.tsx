import { requireRole } from "@/server/route-guard";

export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["admin", "course_manager"]);
  return children;
}
