import { requireRole } from "@/server/route-guard";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["student"]);
  return children;
}
