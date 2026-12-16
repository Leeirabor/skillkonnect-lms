type Outline = Record<string, { lessons: { id: string; title: string }[] }[]>;

export function lessonIds(slug: string, curricula: Outline): string[] {
  return (curricula[slug] ?? []).flatMap((mod) => mod.lessons.map((lesson) => lesson.id));
}

export function progressPercent(slug: string, completed: string[], curricula: Outline): number {
  const ids = lessonIds(slug, curricula);
  if (!ids.length) return 0;
  const done = ids.filter((id) => completed.includes(id)).length;
  return Math.round((done / ids.length) * 100);
}

export function nextLesson(slug: string, completed: string[], curricula: Outline) {
  const id = lessonIds(slug, curricula).find((lessonId) => !completed.includes(lessonId));
  if (!id) return undefined;
  for (const mod of curricula[slug] ?? []) {
    const lesson = mod.lessons.find((item) => item.id === id);
    if (lesson) return { module: mod, lesson };
  }
  return undefined;
}

export function canAccessLesson(options: {
  role: string;
  signedIn: boolean;
  slug: string;
  viewerId: string;
  enrolments: { studentId: string; courseSlug: string; status: string }[];
  suspended: boolean;
  gate?: string;
  preview?: boolean;
}): { ok: boolean; reason?: string } {
  if (!options.signedIn) return { ok: false, reason: "signed-out" };
  if (options.role === "student" && options.suspended) return { ok: false, reason: "suspended" };
  if (options.role === "student" && (options.gate === "pending" || options.gate === "revoked" || options.gate === "too_young")) {
    if (options.gate === "pending" && options.preview) return { ok: true, reason: "preview" };
    return { ok: false, reason: "guardian" };
  }
  if (options.role !== "student") return { ok: true };
  const enrolled = options.enrolments.some(
    (item) => item.studentId === options.viewerId && item.courseSlug === options.slug && item.status !== "refunded",
  );
  if (!enrolled) return { ok: false, reason: "locked" };
  return { ok: true };
}
