import { cookies } from "next/headers";
import { unstable_cache } from "next/cache";
import type { QuizQuestion } from "@/server/rules";
import { publicQuestions } from "@/server/rules";
import { asActor, sql } from "@/lib/db";
import { accountGate, purgeExpiredTeens, readSettings, remindInstructorIdDeletion, userBySession } from "@/server/domain";
import { cohortsEnabled, paidCheckoutEnabled } from "@/server/flags";
import { ensureSeed } from "@/server/seed";
import { mailConfigured } from "@/server/mail";
import { paymentsMode } from "@/server/payments";
import { videoConfigured, imageUrl } from "@/server/video";
import { dueFromEnrolment, quizAllowance, type AttemptStamp } from "@/server/rules";

const service = { id: "", role: "service" };

const loadPublicCatalogue = unstable_cache(async () => {
  const courseRows = await asActor(service, () => sql<Record<string, unknown>>("select * from courses where status = 'published' order by title"));
  const slugs = courseRows.map((course) => String(course.slug));
  const instructorIds = Array.from(new Set(courseRows.map((course) => String(course.instructor_id ?? "")).filter(Boolean)));
  const [enrolmentCountRows, courseReviewRows, instructorReviewRows] = await Promise.all([
    slugs.length
      ? asActor(service, () => sql<{ course_slug: string; count: number }>("select course_slug, count(distinct user_id)::int as count from enrolments where status in ('active','completed') and course_slug = any($1::text[]) group by course_slug", [slugs]))
      : Promise.resolve([] as { course_slug: string; count: number }[]),
    slugs.length
      ? asActor(service, () => sql<{ course_slug: string; course_rating: number; review_count: number }>(
          `select course_slug, round(avg(course_rating)::numeric, 1)::float as course_rating, count(*)::int as review_count
           from course_reviews where course_slug = any($1::text[]) group by course_slug`,
          [slugs],
        ))
      : Promise.resolve([] as { course_slug: string; course_rating: number; review_count: number }[]),
    instructorIds.length
      ? asActor(service, () => sql<{ instructor_id: string; rating: number; review_count: number }>(
          `select c.instructor_id, round(avg(r.instructor_rating)::numeric, 1)::float as rating, count(*)::int as review_count
           from course_reviews r join courses c on c.slug = r.course_slug
           where c.instructor_id = any($1::text[]) group by c.instructor_id`,
          [instructorIds],
        ))
      : Promise.resolve([] as { instructor_id: string; rating: number; review_count: number }[]),
  ]);
  return { courseRows, enrolmentCountRows, courseReviewRows, instructorReviewRows };
}, ["skillkonnect-public-catalogue-v1"], { revalidate: 30 });


function json<T>(value: unknown, fallback: T): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  if (value == null) return fallback;
  return value as T;
}

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(String(value)).toISOString();
}

export async function loadSnapshot() {
  await ensureSeed();
  await purgeExpiredTeens();
  await remindInstructorIdDeletion();
  const jar = await cookies();
  const token = jar.get("sk_session")?.value ?? "";
  const user = token ? await userBySession(token) : null;
  const demoOn = process.env.DEMO_MODE === "true" && user?.role === "admin";
  const requested = jar.get("sk_demo_role")?.value;
  const role = demoOn && requested ? requested : user?.role ?? "student";
  const [settings, gate] = await Promise.all([readSettings(), accountGate(user)]);
  const under18 = gate !== "adult";
  const staff = role === "admin" || role === "course_manager";
  const instructor = role === "instructor";
  const publicCatalogue = staff || instructor ? null : await loadPublicCatalogue();
  const courseRows = publicCatalogue?.courseRows ?? await asActor(service, () => sql<Record<string, unknown>>("select * from courses order by title"));
  const visibleCourses = courseRows.filter((course) => {
    if (staff) return true;
    if (instructor && course.instructor_id === user?.id) return true;
    return course.status === "published";
  });
  const slugs = visibleCourses.map((course) => String(course.slug));
  const userId = user?.id ?? "";
  const instructorIds = Array.from(new Set(visibleCourses.map((course) => String(course.instructor_id ?? "")).filter(Boolean)));

  const [
    enrolmentCountRows,
    courseReviewRows,
    instructorReviewRows,
    myReviewRows,
    moduleRows,
    lessonRows,
    resourceRows,
    quizRows,
    taskRows,
    notificationRows,
    unreadNotificationRows,
    enrolments,
    progress,
    attemptRows,
    lockRows,
    submissionRows,
    postRows,
    certificates,
    payments,
    subscriptions,
    payoutRows,
    payoutBalanceRows,
    earningsRows,
    applications,
    users,
    support,
    audit,
    progressRows,
    consents,
  ] = await Promise.all([
    publicCatalogue ? publicCatalogue.enrolmentCountRows : slugs.length ? asActor(service, () => sql<{ course_slug: string; count: number }>("select course_slug, count(distinct user_id)::int as count from enrolments where status in ('active','completed') and course_slug = any($1::text[]) group by course_slug", [slugs])) : Promise.resolve([] as { course_slug: string; count: number }[]),
    publicCatalogue ? publicCatalogue.courseReviewRows : slugs.length ? asActor(service, () => sql<{ course_slug: string; course_rating: number; review_count: number }>(
      `select course_slug, round(avg(course_rating)::numeric, 1)::float as course_rating, count(*)::int as review_count from course_reviews where course_slug = any($1::text[]) group by course_slug`,
      [slugs],
    )) : Promise.resolve([] as { course_slug: string; course_rating: number; review_count: number }[]),
    publicCatalogue ? publicCatalogue.instructorReviewRows : instructorIds.length ? asActor(service, () => sql<{ instructor_id: string; rating: number; review_count: number }>(
      `select c.instructor_id, round(avg(r.instructor_rating)::numeric, 1)::float as rating, count(*)::int as review_count from course_reviews r join courses c on c.slug = r.course_slug where c.instructor_id = any($1::text[]) group by c.instructor_id`,
      [instructorIds],
    )) : Promise.resolve([] as { instructor_id: string; rating: number; review_count: number }[]),
    role === "student" && userId ? asActor(service, () => sql<Record<string, unknown>>(
      "select course_slug, course_rating, instructor_rating, review, created_at from course_reviews where user_id = $1",
      [userId],
    )) : Promise.resolve([] as Record<string, unknown>[]),
    slugs.length ? asActor(service, () => sql<Record<string, unknown>>("select * from modules where course_slug = any($1::text[]) order by position", [slugs])) : Promise.resolve([] as Record<string, unknown>[]),
    slugs.length ? asActor(service, () => sql<Record<string, unknown>>("select * from lessons where course_slug = any($1::text[]) order by position", [slugs])) : Promise.resolve([] as Record<string, unknown>[]),
    slugs.length ? asActor(service, () => sql<Record<string, unknown>>("select id, lesson_id, title, file_name from lesson_resources where course_slug = any($1::text[]) order by created_at", [slugs])) : Promise.resolve([] as Record<string, unknown>[]),
    slugs.length ? asActor(service, () => sql<Record<string, unknown>>("select * from quizzes where course_slug = any($1::text[])", [slugs])) : Promise.resolve([] as Record<string, unknown>[]),
    slugs.length ? asActor(service, () => sql<Record<string, unknown>>("select * from assignments where course_slug = any($1::text[])", [slugs])) : Promise.resolve([] as Record<string, unknown>[]),
    userId ? asActor(service, () => sql<Record<string, unknown>>("select id, kind, title, message, href, created_at, read_at from notifications where user_id = $1 order by created_at desc limit 30", [userId])) : Promise.resolve([] as Record<string, unknown>[]),
    userId ? asActor(service, () => sql<{ count: number }>("select count(*)::int as count from notifications where user_id = $1 and read_at is null", [userId])) : Promise.resolve([] as { count: number }[]),
    user
      ? asActor(service, () => sql<Record<string, unknown>>(
          staff
            ? "select * from enrolments order by started_on desc"
            : instructor
              ? "select * from enrolments where course_slug in (select slug from courses where instructor_id = $1) order by started_on desc"
              : "select * from enrolments where user_id = $1 order by started_on desc",
          staff ? [] : [userId],
        ))
      : Promise.resolve([] as Record<string, unknown>[]),
    userId ? asActor(service, () => sql<{ lesson_id: string }>("select lesson_id from lesson_progress where user_id = $1", [userId])) : Promise.resolve([] as { lesson_id: string }[]),
    userId ? asActor(service, () => sql<Record<string, unknown>>("select * from quiz_attempts where user_id = $1 order by created_at desc", [userId])) : Promise.resolve([] as Record<string, unknown>[]),
    userId ? asActor(service, () => sql<{ quiz_id: string; locked_until: string }>("select quiz_id, locked_until from quiz_locks where user_id = $1", [userId])) : Promise.resolve([] as { quiz_id: string; locked_until: string }[]),
    asActor(service, () => sql<Record<string, unknown>>(
      role === "admin"
        ? "select * from submissions"
        : role === "course_manager"
          ? `select distinct s.* from submissions s
             join assignments a on a.id = s.assignment_id
             join enrolments e on e.user_id = s.user_id and e.course_slug = a.course_slug
             join cohorts ch on ch.id = e.cohort_id
             where ch.manager_id = $1 and e.status in ('active','completed')`
          : instructor
            ? "select s.* from submissions s join assignments a on a.id = s.assignment_id where a.course_slug in (select slug from courses where instructor_id = $1)"
            : "select * from submissions where user_id = $1",
      role === "admin" ? [] : [userId || "none"],
    )),
    slugs.length ? asActor(service, () => sql<Record<string, unknown>>("select * from posts where course_slug = any($1::text[]) order by created_at", [slugs])) : Promise.resolve([] as Record<string, unknown>[]),
    asActor(service, () => sql<Record<string, unknown>>(staff ? "select * from certificates" : "select * from certificates where user_id = $1", staff ? [] : [userId || "none"])),
    asActor(service, () => sql<Record<string, unknown>>(
      staff
        ? "select * from payments order by created_at desc"
        : instructor
          ? "select p.* from payments p join courses c on c.slug = p.course_slug where c.instructor_id = $1 and p.kind = 'course' order by p.created_at desc"
          : "select * from payments where user_id = $1 order by created_at desc",
      staff ? [] : [userId || "none"],
    )),
    asActor(service, () => sql<Record<string, unknown>>(staff ? "select * from subscriptions" : "select * from subscriptions where user_id = $1", staff ? [] : [userId || "none"])),
    role === "admin"
      ? asActor(service, () => sql<Record<string, unknown>>("select p.*, u.name as instructor_name from instructor_payouts p join users u on u.id = p.instructor_id order by p.created_at desc"))
      : instructor
        ? asActor(service, () => sql<Record<string, unknown>>("select * from instructor_payouts where instructor_id = $1 order by created_at desc", [userId]))
        : Promise.resolve([] as Record<string, unknown>[]),
    role === "admin"
      ? asActor(service, () => sql<Record<string, unknown>>(
          `select e.instructor_id, u.name, sum(e.amount_naira)::int as available_naira
           from instructor_earnings e join users u on u.id = e.instructor_id
           join payments p on p.id = e.payment_id
           where e.status = 'pending' and e.payout_id is null and e.eligible_on <= now() and p.status = 'paid' and p.mode = 'flutterwave'
           group by e.instructor_id, u.name having sum(e.amount_naira) >= 5000 order by u.name`,
        ))
      : Promise.resolve([] as Record<string, unknown>[]),
    instructor
      ? asActor(service, () => sql<Record<string, unknown>>(
          `select e.*, p.description, p.created_at as payment_date
           from instructor_earnings e join payments p on p.id = e.payment_id
           where e.instructor_id = $1 order by e.created_at desc`,
          [userId],
        ))
      : Promise.resolve([] as Record<string, unknown>[]),
    asActor(service, () => sql<Record<string, unknown>>(
      staff
        ? "select a.*, u.name, u.email, u.location from applications a join users u on u.id = a.user_id order by a.created_at desc"
        : "select a.*, u.name, u.email, u.location from applications a join users u on u.id = a.user_id where a.user_id = $1",
      staff ? [] : [userId || "none"],
    )),
    staff
      ? asActor(service, () => sql<Record<string, unknown>>("select id, name, email, role, status, location, bio, public_slug, paystack_subaccount from users order by name"))
      : instructor
        ? asActor(service, () => sql<Record<string, unknown>>(
            `select distinct u.id, u.name, u.email, u.role, u.status, u.location from users u
             join enrolments e on e.user_id = u.id
             join courses c on c.slug = e.course_slug
             where c.instructor_id = $1`,
            [userId],
          ))
        : Promise.resolve([] as Record<string, unknown>[]),
    role === "admin" || role === "support_officer"
      ? asActor(service, () => sql<Record<string, unknown>>("select * from support_requests order by opened_on desc"))
      : Promise.resolve([] as Record<string, unknown>[]),
    role === "admin" ? asActor(service, () => sql<Record<string, unknown>>("select * from audit_log order by created_at desc limit 80")) : Promise.resolve([] as Record<string, unknown>[]),
    staff
      ? asActor(service, () => sql<{ user_id: string; lesson_id: string }>("select user_id, lesson_id from lesson_progress"))
      : instructor
        ? asActor(service, () => sql<{ user_id: string; lesson_id: string }>(
            "select lp.user_id, lp.lesson_id from lesson_progress lp join lessons l on l.id = lp.lesson_id where l.course_slug in (select slug from courses where instructor_id = $1)",
            [userId],
          ))
        : Promise.resolve([] as { user_id: string; lesson_id: string }[]),
    role === "admin"
      ? asActor(service, () => sql<Record<string, unknown>>(
          "select g.*, u.name as learner_name, u.email as learner_email from guardian_consents g join users u on u.id = g.user_id order by g.consented_at desc",
        ))
      : Promise.resolve([] as Record<string, unknown>[]),
  ]);

  const enrolmentCountByCourse = new Map(enrolmentCountRows.map((row) => [row.course_slug, Number(row.count)]));
  const reviewByCourse = new Map(courseReviewRows.map((row) => [row.course_slug, { rating: Number(row.course_rating), count: Number(row.review_count) }]));
  const reviewByInstructor = new Map(instructorReviewRows.map((row) => [String(row.instructor_id), { rating: Number(row.rating), count: Number(row.review_count) }]));
  const [attemptWork, replyRows] = await Promise.all([
    submissionRows.length
      ? asActor(service, () => sql<Record<string, unknown>>(
          "select id, submission_id, body, file_name, link_url, days_late, penalty_percent, status, grade, feedback, submitted_at from attempts where submission_id = any($1::text[]) order by submitted_at",
          [submissionRows.map((row) => String(row.id))],
        ))
      : Promise.resolve([] as Record<string, unknown>[]),
    postRows.length
      ? asActor(service, () => sql<Record<string, unknown>>("select * from replies where post_id = any($1::text[]) order by created_at", [postRows.map((row) => String(row.id))]))
      : Promise.resolve([] as Record<string, unknown>[]),
  ]);
  const progressByUser: Record<string, string[]> = {};
  for (const row of progressRows) {
    const bucket = progressByUser[row.user_id] ?? [];
    bucket.push(row.lesson_id);
    progressByUser[row.user_id] = bucket;
  }
  const enrolledSlugs = new Set(enrolments.filter((row) => row.user_id === userId && row.status !== "refunded").map((row) => String(row.course_slug)));
  const postSlugs = new Set(staff || instructor ? slugs : enrolledSlugs);
  const visiblePostIds = new Set(postRows.filter((row) => postSlugs.has(String(row.course_slug))).map((row) => String(row.id)));
  const nameIds = new Set<string>();
  if (userId) nameIds.add(userId);
  for (const row of staff || instructor ? enrolments : []) nameIds.add(String(row.user_id));
  for (const row of postRows) if (postSlugs.has(String(row.course_slug))) nameIds.add(String(row.user_id));
  for (const row of replyRows) if (visiblePostIds.has(String(row.post_id))) nameIds.add(String(row.user_id));
  const namesRows = nameIds.size
    ? await asActor(service, () => sql<{ id: string; name: string }>("select id, name from users where id = any($1::text[])", [Array.from(nameIds)]))
    : [];
  const names = Object.fromEntries(namesRows.map((row) => [row.id, row.name]));
  const attempted = new Set(attemptRows.map((row) => String(row.quiz_id)));
  const ownCourseSlugs = new Set(visibleCourses.filter((course) => course.instructor_id === userId).map((course) => String(course.slug)));
  const scopedSubmissions = instructor && !staff ? submissionRows.filter((row) => ownCourseSlugs.has(String(taskRows.find((task) => task.id === row.assignment_id)?.course_slug))) : submissionRows;
  const scopedPayments = instructor && !staff ? payments.filter((row) => ownCourseSlugs.has(String(row.course_slug))) : payments;
  const scopedEnrolments = instructor && !staff ? enrolments.filter((row) => ownCourseSlugs.has(String(row.course_slug)) || row.user_id === userId) : enrolments;
  const enrolByCourse = new Map(scopedEnrolments.filter((row) => row.user_id === userId).map((row) => [String(row.course_slug), iso(row.started_on)]));
  const viewerCourseAccess = new Set(enrolments.filter((row) => row.user_id === userId && (row.status === "active" || row.status === "completed")).map((row) => String(row.course_slug)));

  const curricula: Record<
    string,
    Array<{
      id: string;
      title: string;
      week: number;
      outcome: string;
      lessons: Array<{
        id: string;
        title: string;
        minutes: number;
        kind: string;
        objective: string;
        paragraphs: string[];
        videoMinutes?: number;
        hasVideo: boolean;
        preview: boolean;
        locked: boolean;
        resources: Array<{ id: string; title: string; fileName: string }>;
        lab?: { title: string; file: string; steps: string[] };
        quizId?: string;
        assignmentId?: string;
        check?: { prompt: string; answer: string };
      }>;
    }>
  > = {};
  for (const mod of moduleRows.filter((row) => slugs.includes(String(row.course_slug)))) {
    const courseLessons = lessonRows
      .filter((lesson) => lesson.course_slug === mod.course_slug)
      .sort((left, right) => {
        const leftModule = moduleRows.find((item) => item.id === left.module_id);
        const rightModule = moduleRows.find((item) => item.id === right.module_id);
        return Number(leftModule?.position ?? 0) - Number(rightModule?.position ?? 0) || Number(left.position) - Number(right.position);
      });
    const course = visibleCourses.find((item) => item.slug === mod.course_slug);
    const selfPaced = json<string[]>(course?.formats, []).includes("self_paced");
    const canAccessCourse = staff || (instructor && course?.instructor_id === userId) || viewerCourseAccess.has(String(mod.course_slug));
    const lessons = lessonRows
      .filter((lesson) => lesson.module_id === mod.id)
      .map((lesson) => {
        const lessonIndex = courseLessons.findIndex((item) => item.id === lesson.id);
        const previousId = lessonIndex > 0 ? String(courseLessons[lessonIndex - 1].id) : "";
        const locked = role === "student" && selfPaced && Boolean(previousId) && !progress.some((item) => item.lesson_id === previousId);
        const canAccessLesson = canAccessCourse || Boolean(lesson.preview);
        const accessMessage = "Enrol in this course to unlock the lesson content.";
        return ({
        id: String(lesson.id),
        title: String(lesson.title),
        minutes: Number(lesson.minutes),
        kind: String(lesson.kind),
        objective: String(lesson.objective),
        paragraphs: locked ? ["Complete the previous lesson to unlock this lesson."] : gate === "pending" && !lesson.preview ? ["This lesson opens after a parent or guardian confirms the account."] : canAccessLesson ? json<string[]>(lesson.paragraphs, []) : [accessMessage],
        videoMinutes: lesson.video_minutes == null ? undefined : Number(lesson.video_minutes),
        hasVideo: locked || (gate === "pending" && !lesson.preview) || !canAccessLesson ? false : Boolean(lesson.video_public_id),
        preview: Boolean(lesson.preview),
        locked,
        resources: locked || (gate === "pending" && !lesson.preview) || !canAccessLesson ? [] : resourceRows.filter((resource) => resource.lesson_id === lesson.id).map((resource) => ({ id: String(resource.id), title: String(resource.title), fileName: String(resource.file_name) })),
        lab: locked || (gate === "pending" && !lesson.preview) || !canAccessLesson ? undefined : (lesson.lab_title || json<string[]>(lesson.lab_steps, []).length) ? { title: String(lesson.lab_title), file: String(lesson.lab_file ?? ""), steps: json<string[]>(lesson.lab_steps, []) } : undefined,
        quizId: !locked && canAccessCourse && lesson.quiz_id ? String(lesson.quiz_id) : undefined,
        assignmentId: !locked && canAccessCourse && lesson.assignment_id ? String(lesson.assignment_id) : undefined,
        check: locked || (gate === "pending" && !lesson.preview) || !canAccessLesson ? undefined : lesson.check_prompt ? { prompt: String(lesson.check_prompt), answer: String(lesson.check_answer) } : undefined,
      });
      });
    const bucket = curricula[String(mod.course_slug)] ?? [];
    bucket.push({ id: String(mod.id), title: String(mod.title), week: Number(mod.week), outcome: String(mod.outcome), lessons });
    curricula[String(mod.course_slug)] = bucket;
  }

  const quizzes = quizRows
    .filter((quiz) => slugs.includes(String(quiz.course_slug)))
    .map((quiz) => {
      const questions = json<QuizQuestion[]>(quiz.questions, []);
      const quizCourse = visibleCourses.find((course) => course.slug === quiz.course_slug);
      const canAccessQuiz = staff || (instructor && quizCourse?.instructor_id === userId) || viewerCourseAccess.has(String(quiz.course_slug));
      const reveal = staff || (instructor && quizCourse?.instructor_id === userId) || attempted.has(String(quiz.id));
      return {
        id: String(quiz.id),
        courseSlug: String(quiz.course_slug),
        title: String(quiz.title),
        passMark: Number(quiz.pass_mark),
        note: String(quiz.note ?? ""),
        questions: gate === "pending" || !canAccessQuiz ? [] : reveal ? questions : publicQuestions(questions),
      };
    });

  const assignments = taskRows
    .filter((task) => slugs.includes(String(task.course_slug)) && (
      staff ||
      (instructor && visibleCourses.some((course) => course.slug === task.course_slug && course.instructor_id === userId)) ||
      viewerCourseAccess.has(String(task.course_slug))
    ))
    .map((task) => ({
      id: String(task.id),
      courseSlug: String(task.course_slug),
      moduleId: task.module_id ? String(task.module_id) : undefined,
      kind: String(task.kind ?? "assignment"),
      title: String(task.title),
      objective: String(task.objective),
      instructions: json<string[]>(task.instructions, []),
      due: enrolByCourse.has(String(task.course_slug))
        ? (dueFromEnrolment(enrolByCourse.get(String(task.course_slug)) ?? "", task.due_days == null ? null : Number(task.due_days)) ?? "")
        : "",
      dueDays: task.due_days == null ? null : Number(task.due_days),
      resource: task.resource_file ? { title: String(task.resource_title), file: String(task.resource_file) } : undefined,
    }));

  const courses = visibleCourses.map((course) => ({
    slug: String(course.slug),
    title: String(course.title),
    summary: String(course.summary),
    description: String(course.description),
    category: String(course.category),
    level: String(course.level),
    duration: String(course.duration),
    formats: json<string[]>(course.formats, ["self_paced"]),
    priceNaira: Number(course.price_naira),
    subscriptionEligible: Boolean(course.subscription_eligible),
    owner: String(course.owner),
    instructorId: course.instructor_id ? String(course.instructor_id) : `credit:${course.slug}`,
    instructorName: String(course.instructor_name || names[String(course.instructor_id)] || "SkillKonnect"),
    status: String(course.status),
    objectives: json<string[]>(course.objectives, []),
    prerequisites: json<string[]>(course.prerequisites, []),
    audience: String(course.audience),
    boundaries: json<string[]>(course.boundaries, []),
    completion: json<string[]>(course.completion, []),
    imageUrl: imageUrl(String(course.image_public_id ?? "")),
    enrolledCount: enrolmentCountByCourse.get(String(course.slug)) ?? 0,
    rating: reviewByCourse.get(String(course.slug))?.rating ?? 0,
    ratingCount: reviewByCourse.get(String(course.slug))?.count ?? 0,
    instructorRating: reviewByInstructor.get(String(course.instructor_id ?? ""))?.rating ?? 0,
    instructorRatingCount: reviewByInstructor.get(String(course.instructor_id ?? ""))?.count ?? 0,
  }));

  const quizMap: Record<string, { quizId: string; answers: Record<string, string>; correct: number; total: number; scorePercent: number; passed: boolean; at: string; best: number; remaining: number; lockedUntil: string | null }> = {};
  const byQuiz = new Map<string, AttemptStamp[]>();
  for (const attempt of [...attemptRows].reverse()) {
    const id = String(attempt.quiz_id);
    const bucket = byQuiz.get(id) ?? [];
    bucket.push({ passed: Boolean(attempt.passed), scorePercent: Number(attempt.score_percent), createdAt: iso(attempt.created_at) });
    byQuiz.set(id, bucket);
  }
  for (const attempt of attemptRows) {
    const id = String(attempt.quiz_id);
    if (quizMap[id]) continue;
    const lock = lockRows.find((row) => row.quiz_id === id);
    const allowance = quizAllowance({
      attempts: byQuiz.get(id) ?? [],
      lockedUntil: lock ? iso(lock.locked_until) : null,
      now: new Date(),
      limit: settings.quizAttempts,
    });
    quizMap[id] = {
      quizId: id,
      answers: json<Record<string, string>>(attempt.answers, {}),
      correct: Number(attempt.correct),
      total: Number(attempt.total),
      scorePercent: Number(attempt.score_percent),
      passed: Boolean(allowance.bestPassed),
      at: iso(attempt.created_at),
      best: allowance.best,
      remaining: allowance.locked ? 0 : allowance.remaining,
      lockedUntil: allowance.locked ? allowance.lockedUntil : null,
    };
  }

  const submissions = scopedSubmissions.map((row) => ({
    id: String(row.id),
    assignmentId: String(row.assignment_id),
    studentId: String(row.user_id),
    status: String(row.status),
    attempts: attemptWork
      .filter((item) => item.submission_id === row.id)
      .map((item) => ({
        id: String(item.id),
        submittedAt: iso(item.submitted_at),
        text: String(item.body),
        fileName: String(item.file_name || "") || undefined,
        linkUrl: String(item.link_url || "") || undefined,
        daysLate: Number(item.days_late),
        penaltyPercent: Number(item.penalty_percent),
        status: String(item.status),
        grade: item.grade == null ? undefined : Number(item.grade),
        feedback: String(item.feedback || "") || undefined,
      })),
  }));

  const posts = postRows
    .filter((post) => postSlugs.has(String(post.course_slug)))
    .map((post) => ({
      id: String(post.id),
      courseSlug: String(post.course_slug),
      authorId: String(post.user_id),
      title: String(post.title),
      body: String(post.body),
      createdAt: iso(post.created_at),
      replies: replyRows
        .filter((reply) => reply.post_id === post.id)
        .map((reply) => ({ id: String(reply.id), authorId: String(reply.user_id), body: String(reply.body), createdAt: iso(reply.created_at) })),
    }));

  const cohortRows = user && cohortsEnabled() ? await asActor(service, () => sql<Record<string, unknown>>(
    staff
      ? `select c.*,(select count(*)::int from enrolments e where e.cohort_id=c.id and e.status in ('active','completed')) as learner_count from cohorts c order by c.starts_at`
      : instructor
        ? `select c.*,(select count(*)::int from enrolments e where e.cohort_id=c.id and e.status in ('active','completed')) as learner_count from cohorts c where c.instructor_id=$1 order by c.starts_at`
        : `select c.*,(select count(*)::int from enrolments e2 where e2.cohort_id=c.id and e2.status in ('active','completed')) as learner_count from cohorts c join enrolments e on e.cohort_id=c.id where e.user_id=$1 and e.status in ('active','completed') order by c.starts_at`,
    staff || instructor ? (instructor ? [userId] : []) : [userId],
  )) : [];
  const attendanceRows = user ? await asActor(service, () => sql<Record<string, unknown>>(
    staff
      ? "select * from cohort_attendance order by marked_at desc"
      : instructor
        ? "select a.* from cohort_attendance a join cohorts c on c.id=a.cohort_id where c.instructor_id=$1 order by a.marked_at desc"
        : "select * from cohort_attendance where student_id=$1 order by marked_at desc",
    staff || !instructor ? (staff ? [] : [userId]) : [userId],
  )) : [];
  const studentCount = staff ? users.filter((item) => item.role === "student").length : 0;
  const paid = scopedPayments.filter((item) => item.status === "paid").reduce((sum, item) => sum + Number(item.amount_naira), 0);

  return {
    signedIn: Boolean(user),
    role,
    realRole: user?.role ?? "student",
    demoMode: demoOn,
    viewerId: userId,
    verified: Boolean(user?.email_verified_at),
    accountStatus: user?.status ?? "active",
    progressByUser,
    profile: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      avatarUrl: imageUrl(String(user?.profile_image_public_id ?? "")),
      location: user?.location ?? "",
      bio: user?.bio ?? "",
      occupation: user?.occupation ?? "",
      interests: Array.isArray(user?.interests) ? user.interests.map((item: unknown) => String(item)) : [],
      slug: user?.public_slug ?? "",
      subaccount: user?.paystack_subaccount ?? "",
      payoutBankCode: user?.payout_bank_code ?? "",
      payoutAccountNumber: user?.payout_account_number ?? "",
      payoutAccountName: user?.payout_account_name ?? "",
      payoutBranchCode: user?.payout_branch_code ?? "",
      payoutMobile: user?.payout_mobile ?? "",
      payoutSubaccountReady: Boolean(user?.flutterwave_subaccount_id),
      payoutAccountVerified: Boolean(user?.payout_account_verified_at),
      portfolioPublic: Boolean(user?.portfolio_public),
    },
    notifications: notificationRows.map((row) => ({
      id: String(row.id),
      kind: String(row.kind),
      title: String(row.title),
      message: String(row.message || ""),
      href: String(row.href || "/notifications"),
      createdAt: iso(row.created_at),
      readAt: row.read_at ? iso(row.read_at) : null,
    })),
    unreadNotificationCount: Number(unreadNotificationRows[0]?.count ?? 0),
    viewer: { gate, under18 },
    courses,
    myReviews: myReviewRows.map((row) => ({ courseSlug: String(row.course_slug), courseRating: Number(row.course_rating), instructorRating: Number(row.instructor_rating), review: String(row.review ?? ""), createdAt: iso(row.created_at) })),
    curricula,
    quizzes,
    assignments,
    courseStatus: Object.fromEntries(courses.map((course) => [course.slug, course.status])),
    courseEdits: {} as Record<string, { summary?: string }>,
    extras: [] as { id: string; courseSlug: string; moduleId: string; title: string }[],
    extraQuestions: [] as { id: string; quizId: string; prompt: string }[],
    enrolments: scopedEnrolments.map((row) => ({
      id: String(row.id),
      studentId: String(row.user_id),
      courseSlug: String(row.course_slug),
      access: String(row.access),
      status: String(row.status),
      startedOn: iso(row.started_on),
      cohortId: row.cohort_id ? String(row.cohort_id) : undefined,
    })),
    completed: progress.map((row) => row.lesson_id),
    quizMap,
    submissions,
    posts,
    certificates: certificates.map((row) => ({
      id: String(row.id),
      studentId: String(row.user_id),
      courseSlug: String(row.course_slug),
      issuedOn: iso(row.issued_on),
      studentName: String(row.student_name),
      listed: row.listed !== false,
      revoked: Boolean(row.revoked_at),
      revokeReason: role === "admin" ? String(row.revoke_reason || "") : "",
      skillsLine: String(row.skills_line || ""),
      studyHours: Number(row.study_hours || 0),
      moduleCount: Number(row.module_count || 0),
    })),
    transactions: scopedPayments.map((row) => ({
      id: String(row.id),
      studentId: String(row.user_id),
      description: String(row.description),
      amountNaira: Number(row.amount_naira),
      netNaira: Number(row.net_naira || row.amount_naira),
      vatNaira: Number(row.vat_naira || 0),
      status: String(row.status),
      reference: String(row.reference),
      date: iso(row.created_at),
      kind: String(row.kind),
      courseSlug: row.course_slug ? String(row.course_slug) : undefined,
      mode: String(row.mode),
      instructorShare: Number(row.instructor_share),
      platformShare: Number(row.platform_share),
    })),
    payouts: payoutRows.map((row) => ({
      id: String(row.id),
      instructorId: String(row.instructor_id),
      instructorName: String(row.instructor_name ?? user?.name ?? ""),
      grossAmount: Number(row.gross_amount),
      transferFee: Number(row.transfer_fee),
      transferAmount: Number(row.transfer_amount),
      status: String(row.status),
      reference: String(row.transfer_reference),
      transferId: row.transfer_id ? String(row.transfer_id) : "",
      providerStatus: String(row.provider_status ?? ""),
      failureReason: String(row.failure_reason ?? ""),
      date: iso(row.created_at),
      paidAt: row.paid_at ? iso(row.paid_at) : "",
    })),
    payoutBalances: payoutBalanceRows.map((row) => ({
      instructorId: String(row.instructor_id),
      instructorName: String(row.name),
      availableNaira: Number(row.available_naira),
    })),
    earnings: earningsRows.map((row) => ({
      id: String(row.id),
      description: String(row.description),
      amountNaira: Number(row.amount_naira),
      status: String(row.status),
      rejectionReason: String(row.rejection_reason ?? ""),
      eligibleOn: row.eligible_on ? iso(row.eligible_on) : "",
      date: iso(row.payment_date),
    })),
    subscriptions: subscriptions.map((row) => ({
      id: String(row.id),
      studentId: String(row.user_id),
      planId: String(row.plan_id),
      status: String(row.status),
      startedOn: iso(row.started_on),
      renewsOn: iso(row.renews_on),
    })),
    applications: applications.map((row) => ({
      id: String(row.id),
      name: String(row.name ?? ""),
      email: String(row.email ?? ""),
      location: String(row.location ?? ""),
      areas: String(row.areas),
      outline: String(row.outline),
      status: String(row.status),
      note: String(row.note ?? ""),
    })),
    users: users.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      role: String(row.role),
      status: String(row.status),
      location: String(row.location ?? ""),
    })),
    support: support.map((row) => ({ id: String(row.id), studentId: String(row.user_id ?? ""), topic: String(row.topic), body: String(row.body), status: String(row.status), openedOn: iso(row.opened_on) })),
    consents: consents.map((row) => ({
      id: String(row.id),
      learnerName: String(row.learner_name),
      learnerEmail: String(row.learner_email),
      guardianName: String(row.guardian_name),
      guardianEmail: String(row.guardian_email),
      guardianPhone: String(row.guardian_phone),
      relationship: String(row.relationship),
      consentedAt: iso(row.consented_at),
      confirmedAt: row.confirmed_at ? iso(row.confirmed_at) : "",
      revokedAt: row.revoked_at ? iso(row.revoked_at) : "",
      consentIp: String(row.consent_ip || ""),
      confirmIp: String(row.confirm_ip || ""),
    })),
    audit: audit.map((row) => ({ id: String(row.id), at: iso(row.created_at), actor: String(row.actor_name), action: String(row.action), target: String(row.target) })),
    cohorts: cohortRows.map(row=>({id:String(row.id),name:String(row.name),courseSlug:String(row.course_slug),status:String(row.status),startsAt:iso(row.starts_at),endsAt:iso(row.ends_at),learnerCount:Number(row.learner_count||0)})),
    attendance: attendanceRows.map(row=>({id:String(row.id),cohortId:String(row.cohort_id),sessionId:String(row.session_id),studentId:String(row.student_id),status:String(row.status),markedAt:iso(row.marked_at)})),
    names: { ...names, ...Object.fromEntries(courses.map((course) => [course.instructorId, course.instructorName])) },
    plans: [
      { id: "monthly", name: "Monthly", priceNaira: settings.monthly, interval: "each month", detail: "Cancel any time. The current period is not refunded, except for a billing error." },
      { id: "annual", name: "Annual", priceNaira: settings.annual, interval: "each year", detail: "Two months free compared with paying monthly. Cancel any time to stop the next renewal." },
    ],
    settings,
    paymentsMode: paymentsMode(),
    paidCheckoutEnabled: paidCheckoutEnabled(),
    cohortsEnabled: cohortsEnabled(),
    videoReady: videoConfigured(),
    mailReady: mailConfigured(),
    metrics: [
      { label: "Students", value: String(studentCount), note: "Accounts with the student role" },
      { label: "Published courses", value: String(courses.filter((course) => course.status === "published").length), note: "Visible in the catalogue" },
      { label: "Enrolments", value: String(scopedEnrolments.filter((row) => row.status !== "refunded").length), note: "Active or completed" },
      { label: "Payments", value: `₦${paid.toLocaleString("en-NG")}`, note: "Paid total in this database" },
      { label: "Certificates", value: String(certificates.length), note: "Issued certificates" },
    ],
  };
}

export type AppSnapshot = Awaited<ReturnType<typeof loadSnapshot>>;
