import { assignments, courses, quizzes } from "@/data/mock-data";
import { curricula } from "@/data/curriculum";
import { WHATSAPP_URL } from "@/lib/copy";
import { asActor, sql } from "@/lib/db";
import { seedCohortFoundation } from "@/server/cohort-seed";

const service = { id: "", role: "service" };
const foundation = ["it-support-helpdesk", "cybersecurity-fundamentals"] as const;

const skills: Record<string, string> = {
  "it-support-helpdesk": "Helpdesk support, troubleshooting, and safe day-to-day computer care.",
  "cybersecurity-fundamentals": "Defensive cybersecurity fundamentals for everyday technology use.",
};

const dueDays: Record<string, number> = {
  "it-slow-computer": 7,
  "it-connectivity": 14,
  "it-clarify": 10,
  "it-security-scenario": 21,
  "it-capstone": 28,
  "cy-capstone": 28,
};

let pending: Promise<void> | null = null;

export function resetSeedForTests(): void {
  pending = null;
}

export function ensureSeed(): Promise<void> {
  pending ??= asActor(service, insertFoundation).catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

async function insertFoundation(): Promise<void> {
  await sql(
    `insert into settings (key, value) values
      ('monthly_price', '2000'),
      ('annual_price', '20000'),
      ('whatsapp_url', $1),
      ('vat_enabled', 'true'),
      ('vat_rate', '7.5'),
      ('quiz_attempt_limit', '3'),
      ('quiz_lock_hours', '24'),
      ('assignment_submission_limit', '3')
    on conflict (key) do nothing`,
    [WHATSAPP_URL],
  );
  for (const slug of foundation) {
    const course = courses.find((item) => item.slug === slug);
    const modules = curricula[slug];
    if (!course || !modules) continue;
    await sql(
      `insert into courses (
        slug, title, summary, description, category, level, duration, formats, price_naira,
        subscription_eligible, owner, instructor_name, status, objectives, prerequisites, audience, boundaries, completion
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8::jsonb,0,true,'leenkonnect','Elisha Irabor','published',$9::jsonb,$10::jsonb,$11,$12::jsonb,$13::jsonb
      ) on conflict (slug) do nothing`,
      [
        course.slug,
        course.title,
        course.summary,
        course.description,
        course.category,
        course.level,
        course.duration,
        JSON.stringify(["self_paced"]),
        JSON.stringify(course.objectives),
        JSON.stringify(course.prerequisites),
        course.audience,
        JSON.stringify(course.boundaries),
        JSON.stringify(course.completion),
      ],
    );
    let modulePos = 0;
    for (const mod of modules) {
      modulePos += 1;
      await sql(
        `insert into modules (id, course_slug, title, week, outcome, position) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing`,
        [mod.id, slug, mod.title, mod.week, mod.outcome, modulePos],
      );
      let lessonPos = 0;
      for (const lesson of mod.lessons) {
        lessonPos += 1;
        await sql(
          `insert into lessons (
            id, course_slug, module_id, title, minutes, kind, objective, paragraphs, video_minutes,
            lab_title, lab_file, lab_steps, quiz_id, assignment_id, check_prompt, check_answer, position
          ) values (
            $1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12::jsonb,$13,$14,$15,$16,$17
          ) on conflict (id) do nothing`,
          [
            lesson.id,
            slug,
            mod.id,
            lesson.title,
            lesson.minutes,
            lesson.kind,
            lesson.objective,
            JSON.stringify(lesson.paragraphs),
            lesson.videoMinutes ?? null,
            lesson.lab?.title ?? "",
            lesson.lab?.file ?? "",
            JSON.stringify(lesson.lab?.steps ?? []),
            lesson.quizId ?? null,
            lesson.assignmentId ?? null,
            lesson.check?.prompt ?? "",
            lesson.check?.answer ?? "",
            lessonPos,
          ],
        );
      }
    }
    for (const quiz of quizzes.filter((item) => item.courseSlug === slug)) {
      await sql(
        `insert into quizzes (id, course_slug, title, pass_mark, note, questions) values ($1,$2,$3,$4,$5,$6::jsonb) on conflict (id) do nothing`,
        [quiz.id, slug, quiz.title, quiz.passMark, quiz.note ?? "", JSON.stringify(quiz.questions)],
      );
    }
    if (skills[slug]) await sql("update courses set skills_line = $2 where slug = $1 and skills_line = ''", [slug, skills[slug]]);
    for (const task of assignments.filter((item) => item.courseSlug === slug)) {
      await sql(
        `insert into assignments (id, course_slug, title, objective, instructions, due_days, resource_title, resource_file)
         values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) on conflict (id) do nothing`,
        [task.id, slug, task.title, task.objective, JSON.stringify(task.instructions), dueDays[task.id] ?? 14, task.resource?.title ?? "", task.resource?.file ?? ""],
      );
    }
  }
  await sql(
    `update lessons set preview = true where id in (
      select distinct on (course_slug) id from lessons order by course_slug, position
    )`,
  );
  await seedCohortFoundation();
}
