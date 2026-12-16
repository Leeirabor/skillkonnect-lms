import { requireRole } from "@/server/route-guard";

export default async function SupportLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["admin", "support_officer"]);
  return children;
}
