import { NotificationPage } from "@/components/notifications";
import { requireRole } from "@/server/route-guard";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Notifications" };

export default async function Page() {
  await requireRole(["student", "instructor", "course_manager", "admin", "support_officer"]);
  return <NotificationPage />;
}
