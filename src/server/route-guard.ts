import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { userBySession } from "@/server/domain";
import { cohortsEnabled } from "@/server/flags";

const roleHomes: Record<string, string> = {
  student: "/student",
  instructor: "/instructor",
  course_manager: "/manage",
  admin: "/admin",
  support_officer: "/support",
};

export async function requireRole(allowedRoles: string[]): Promise<void> {
  const token = (await cookies()).get("sk_session")?.value ?? "";
  const user = token ? await userBySession(token) : null;

  if (!user) redirect("/login");
  if (user.status !== "active") redirect("/login");
  if (!allowedRoles.includes(user.role)) redirect(roleHomes[user.role] ?? "/");
}

export async function requireCohortsEnabled(): Promise<void> {
  if (!cohortsEnabled()) redirect("/catalogue");
}
