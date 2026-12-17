import { asActor, sql } from "@/lib/db";
import { nid } from "@/server/auth";

const service = { id: "", role: "service" };

export type NotificationInput = { kind: string; title: string; message: string; href: string };

export async function notifyUser(userId: string, input: NotificationInput) {
  if (!userId) return;
  await asActor(service, () => sql(
    "insert into notifications (id, user_id, kind, title, message, href) values ($1,$2,$3,$4,$5,$6)",
    [nid(), userId, input.kind, input.title, input.message, input.href],
  ));
}

export async function notifyRoles(roles: string[], input: NotificationInput) {
  if (!roles.length) return;
  const recipients = await asActor(service, () => sql<{ id: string }>(
    "select id from users where role = any($1::text[]) and status = 'active'", [roles],
  ));
  for (const recipient of recipients) await notifyUser(recipient.id, input);
}

export async function notifyCourseInstructor(courseSlug: string, input: NotificationInput) {
  const rows = await asActor(service, () => sql<{ instructor_id: string | null }>(
    "select instructor_id from courses where slug = $1", [courseSlug],
  ));
  if (rows[0]?.instructor_id) await notifyUser(rows[0].instructor_id, input);
}

export async function markNotificationRead(userId: string, notificationId: string) {
  await asActor(service, () => sql(
    "update notifications set read_at = coalesce(read_at, now()) where id = $1 and user_id = $2",
    [notificationId, userId],
  ));
}
