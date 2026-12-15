import { assignments, curricula, findLesson, getCourse, lessonIds, studentNames, users } from "@/data/mock-data";
import type { Role } from "@/data/mock-data";

export function progressPercent(slug: string, completed: string[]): number {
  const ids = lessonIds(slug);
  if (!ids.length) return 0;
  const done = ids.filter((id) => completed.includes(id)).length;
  return Math.round((done / ids.length) * 100);
}

export function nextLesson(slug: string, completed: string[]) {
  const id = lessonIds(slug).find((lessonId) => !completed.includes(lessonId));
  if (!id) return undefined;
  return findLesson(slug, id);
}

export function displayName(id: string, profileName?: string): string {
  if (id === "ada" && profileName) return profileName;
  return studentNames[id] ?? users.find((user) => user.id === id)?.name ?? id;
}

export function courseTitle(slug: string): string {
  return getCourse(slug)?.title ?? slug;
}

export function assignmentsFor(slug: string) {
  return assignments.filter((item) => item.courseSlug === slug);
}

export function canAccessLesson(options: {
  role: Role;
  signedIn: boolean;
  slug: string;
  enrolments: { studentId: string; courseSlug: string; status: string }[];
  suspended: boolean;
}): { ok: boolean; reason?: string } {
  if (!options.signedIn) return { ok: false, reason: "signed-out" };
  if (options.role === "student" && options.suspended) return { ok: false, reason: "suspended" };
  if (options.role !== "student") return { ok: true };
  const enrolled = options.enrolments.some(
    (item) => item.studentId === "ada" && item.courseSlug === options.slug && item.status !== "refunded",
  );
  if (!enrolled) return { ok: false, reason: "locked" };
  return { ok: true };
}

export function flatModules(slug: string) {
  return curricula[slug] ?? [];
}
