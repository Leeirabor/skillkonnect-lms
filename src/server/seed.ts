import { assignments, quizzes } from "@/data/mock-data";
import { curricula } from "@/data/curriculum";
import { WHATSAPP_URL } from "@/lib/copy";
import { asActor, sql } from "@/lib/db";
import type { Lesson, Module } from "@/data/types";

const service = { id: "", role: "service" };

const DEMO_COURSE_SLUGS = [
  "web-development-cohort",
  "python-automation-cohort",
  "data-analytics-cohort",
  "cloud-devops-cohort",
  "cybersecurity-practitioner-cohort",
  "networking-fundamentals-self-paced",
  "ui-ux-design-self-paced",
  "digital-productivity-self-paced",
  "it-career-readiness-self-paced",
  "spreadsheets-for-support",
] as const;

const DEMO_COHORT_IDS = [
  "cohort-web-2026-12",
  "cohort-python-2026-12",
  "cohort-data-2026-12",
  "cohort-cloud-2026-12",
  "cohort-security-2026-12",
] as const;

type LaunchCourse = {
  slug: string;
  sourceSlug: "it-support-helpdesk" | "cybersecurity-fundamentals";
  title: string;
  summary: string;
  description: string;
  category: string;
  duration: string;
  priceNaira: number;
  subscriptionEligible: boolean;
  skills: string;
  audience: string;
  prerequisites: string[];
  objectives: string[];
  boundaries: string[];
  completion: string[];
  moduleIds?: string[];
  idPrefix?: string;
};

const launchCourses: LaunchCourse[] = [
  {
    slug: "helpdesk-101",
    sourceSlug: "it-support-helpdesk",
    title: "Helpdesk 101: How IT Support Really Works",
    summary: "A free foundation in helpdesk work, Windows checks and clear ticket notes.",
    description:
      "This free course uses IT Support Modules 1 and 4. You learn how support is organised, how to troubleshoot a Windows workstation in a safe order, and how to write a ticket another technician can use. Placeholder lesson text is in place where a video is not uploaded yet.",
    category: "IT support",
    duration: "2 weeks",
    priceNaira: 0,
    subscriptionEligible: true,
    skills: "Helpdesk support, Windows checks, and ticket notes.",
    audience: "Beginners who already have basic computer skills and want to see how IT support really works.",
    prerequisites: ["Basic computer skills. You can use a keyboard, a browser and files."],
    objectives: [
      "Explain how IT support, the helpdesk and the lines of support fit together.",
      "Troubleshoot a Windows workstation in a safe order.",
      "Write ticket notes, a knowledge-base article and an onboarding checklist.",
    ],
    boundaries: [
      "Linux, macOS and server administration are out of scope.",
      "This free course does not replace the paid Job-Ready IT Support course.",
    ],
    completion: [
      "Complete the required lessons.",
      "Score at least 70% on the required quiz.",
      "Submit the required assignments, including the capstone, and receive a grade.",
    ],
    moduleIds: ["it-w1", "it-w4"],
    idPrefix: "h101-",
  },
  {
    slug: "cyber-101",
    sourceSlug: "cybersecurity-fundamentals",
    title: "Cyber 101: Spot It, Stop It, Report It",
    summary: "A free foundation in everyday threats, safer accounts and reporting.",
    description:
      "This free course uses Cybersecurity Modules 1 and 2. You learn to recognise common threats, protect accounts and describe everyday network protection. Practical work stays in controlled scenarios. Placeholder lesson text is in place where a video is not uploaded yet.",
    category: "Cybersecurity",
    duration: "2 weeks",
    priceNaira: 0,
    subscriptionEligible: true,
    skills: "Threat recognition, account security, and incident reporting.",
    audience: "Beginners, and IT support staff who are starting to take on security responsibilities.",
    prerequisites: ["Basic computer literacy."],
    objectives: [
      "Explain confidentiality, integrity and availability, and the idea of a control.",
      "Recognise malware and social engineering, including phishing.",
      "Describe identity, access and everyday network protection at a beginner level.",
    ],
    boundaries: [
      "No penetration testing, offensive exercises or exploit technique.",
      "This free course does not replace the paid Security Ready course.",
    ],
    completion: [
      "Complete the required lessons.",
      "Score at least 70% on the required quiz.",
      "A certificate is issued only when those rules are met.",
    ],
    moduleIds: ["cy-w1", "cy-w2"],
    idPrefix: "c101-",
  },
  {
    slug: "it-support-helpdesk",
    sourceSlug: "it-support-helpdesk",
    title: "Job-Ready IT Support: From First Ticket to Fix",
    summary: "The paid IT support course, from the first ticket through troubleshooting, documentation and a workplace capstone.",
    description:
      "A four-module beginner course for people who want to handle common workplace support issues. You learn to receive a problem, investigate it in a safe order, document the work and escalate when you should. The listed price is ₦15,000 before 7.5% VAT. Placeholder lesson text is in place where a video is not uploaded yet.",
    category: "IT support",
    duration: "4 weeks",
    priceNaira: 15000,
    subscriptionEligible: true,
    skills: "Helpdesk support, troubleshooting, and safe day-to-day computer care.",
    audience: "Beginners and young professionals who already have basic computer skills and want entry-level IT support readiness.",
    prerequisites: ["Basic computer skills. You can use a keyboard, a browser and files."],
    objectives: [
      "Explain how IT support, the helpdesk and the lines of support fit together.",
      "Troubleshoot a Windows workstation and common connectivity complaints in a safe order.",
      "Support everyday Microsoft 365 user problems at a junior level.",
      "Write ticket notes, a knowledge-base article and an onboarding checklist.",
      "Communicate professionally and escalate with a clear record.",
    ],
    boundaries: [
      "Linux, macOS and server administration are out of scope.",
      "Active Directory Domain Services, PowerShell and advanced networking are out of scope.",
      "Advanced Intune and advanced Entra ID are out of scope. You only need them at a support level.",
    ],
    completion: [
      "Complete the required lessons.",
      "Score at least 70% on the required quizzes.",
      "Submit the required assignments, including the capstone, and receive a grade.",
      "A certificate is issued only after those rules are met. Buying or joining the course does not issue one.",
    ],
  },
  {
    slug: "cybersecurity-fundamentals",
    sourceSlug: "cybersecurity-fundamentals",
    title: "Security Ready: Practical Cybersecurity for Beginners",
    summary: "The paid cybersecurity course covering threats, accounts, devices, data and incident reporting.",
    description:
      "A four-module beginner course. You learn to recognise common threats, protect accounts and devices, handle information with care and report an incident. Practical exercises stay in controlled scenarios. Offensive security is out of scope. The listed price is ₦12,000 before 7.5% VAT. Placeholder lesson text is in place where a video is not uploaded yet.",
    category: "Cybersecurity",
    duration: "4 weeks",
    priceNaira: 12000,
    subscriptionEligible: true,
    skills: "Defensive cybersecurity fundamentals for everyday technology use.",
    audience: "Beginners, and IT support staff who are starting to take on security responsibilities.",
    prerequisites: ["Basic computer literacy."],
    objectives: [
      "Explain confidentiality, integrity and availability, and the idea of a control.",
      "Recognise malware and social engineering, including phishing.",
      "Describe identity, access, network, endpoint and data protection at a beginner level.",
      "Read a simple log and write an incident report a senior can use.",
    ],
    boundaries: [
      "No penetration testing, offensive exercises or exploit technique.",
      "Practical work stays safe, authorised and inside a controlled scenario or your own device.",
      "This course does not promise a job or an external certification.",
    ],
    completion: [
      "Complete the required lessons.",
      "Score at least 70% on the required quiz.",
      "Submit the capstone and receive a grade.",
      "A certificate is issued only when those rules are met.",
    ],
  },
];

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

function prefixed(prefix: string | undefined, id: string): string {
  return prefix ? `${prefix}${id}` : id;
}

function selectedModules(course: LaunchCourse): Module[] {
  const modules = curricula[course.sourceSlug] ?? [];
  if (!course.moduleIds) return modules;
  return course.moduleIds.map((id) => modules.find((mod) => mod.id === id)).filter((mod): mod is Module => Boolean(mod));
}

async function insertCourse(course: LaunchCourse): Promise<void> {
  await sql(
    `insert into courses (
      slug, title, summary, description, category, level, duration, formats, price_naira,
      subscription_eligible, owner, instructor_name, status, objectives, prerequisites, audience, boundaries, completion, skills_line
    ) values (
      $1,$2,$3,$4,$5,'Beginner',$6,$7::jsonb,$8,$9,'leenkonnect','Elisha Irabor','published',$10::jsonb,$11::jsonb,$12,$13::jsonb,$14::jsonb,$15
    ) on conflict (slug) do update set
      title = excluded.title,
      summary = excluded.summary,
      description = excluded.description,
      category = excluded.category,
      duration = excluded.duration,
      formats = excluded.formats,
      price_naira = excluded.price_naira,
      subscription_eligible = excluded.subscription_eligible,
      owner = excluded.owner,
      instructor_name = excluded.instructor_name,
      status = 'published',
      objectives = excluded.objectives,
      prerequisites = excluded.prerequisites,
      audience = excluded.audience,
      boundaries = excluded.boundaries,
      completion = excluded.completion,
      skills_line = excluded.skills_line`,
    [
      course.slug,
      course.title,
      course.summary,
      course.description,
      course.category,
      course.duration,
      JSON.stringify(["self_paced"]),
      course.priceNaira,
      course.subscriptionEligible,
      JSON.stringify(course.objectives),
      JSON.stringify(course.prerequisites),
      course.audience,
      JSON.stringify(course.boundaries),
      JSON.stringify(course.completion),
      course.skills,
    ],
  );

  const modules = selectedModules(course);
  const quizIds = new Set<string>();
  const assignmentIds = new Set<string>();
  let modulePos = 0;
  for (const mod of modules) {
    modulePos += 1;
    const moduleId = prefixed(course.idPrefix, mod.id);
    await sql(
      `insert into modules (id, course_slug, title, week, outcome, position) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing`,
      [moduleId, course.slug, mod.title, mod.week, mod.outcome, modulePos],
    );
    let lessonPos = 0;
    for (const lesson of mod.lessons) {
      lessonPos += 1;
      if (lesson.quizId) quizIds.add(lesson.quizId);
      if (lesson.assignmentId) assignmentIds.add(lesson.assignmentId);
      await insertLesson(course, moduleId, lesson, lessonPos);
    }
  }

  for (const quiz of quizzes.filter((item) => item.courseSlug === course.sourceSlug && quizIds.has(item.id))) {
    await sql(
      `insert into quizzes (id, course_slug, title, pass_mark, note, questions) values ($1,$2,$3,$4,$5,$6::jsonb) on conflict (id) do nothing`,
      [prefixed(course.idPrefix, quiz.id), course.slug, quiz.title, quiz.passMark, quiz.note ?? "", JSON.stringify(quiz.questions)],
    );
  }
  for (const task of assignments.filter((item) => item.courseSlug === course.sourceSlug && assignmentIds.has(item.id))) {
    await sql(
      `insert into assignments (id, course_slug, title, objective, instructions, due_days, resource_title, resource_file)
       values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) on conflict (id) do nothing`,
      [
        prefixed(course.idPrefix, task.id),
        course.slug,
        task.title,
        task.objective,
        JSON.stringify(task.instructions),
        dueDays[task.id] ?? 14,
        task.resource?.title ?? "",
        task.resource?.file ?? "",
      ],
    );
  }
}

async function insertLesson(course: LaunchCourse, moduleId: string, lesson: Lesson, lessonPos: number): Promise<void> {
  await sql(
    `insert into lessons (
      id, course_slug, module_id, title, minutes, kind, objective, paragraphs, video_minutes,
      lab_title, lab_file, lab_steps, quiz_id, assignment_id, check_prompt, check_answer, position
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12::jsonb,$13,$14,$15,$16,$17
    ) on conflict (id) do nothing`,
    [
      prefixed(course.idPrefix, lesson.id),
      course.slug,
      moduleId,
      lesson.title,
      lesson.minutes,
      lesson.kind,
      lesson.objective,
      JSON.stringify(lesson.paragraphs),
      lesson.videoMinutes ?? null,
      lesson.lab?.title ?? "",
      lesson.lab?.file ?? "",
      JSON.stringify(lesson.lab?.steps ?? []),
      lesson.quizId ? prefixed(course.idPrefix, lesson.quizId) : null,
      lesson.assignmentId ? prefixed(course.idPrefix, lesson.assignmentId) : null,
      lesson.check?.prompt ?? "",
      lesson.check?.answer ?? "",
      lessonPos,
    ],
  );
}

async function hideDemoCatalogue(): Promise<void> {
  await sql(`update courses set status = 'archived' where slug = any($1::text[]) and status <> 'archived'`, [DEMO_COURSE_SLUGS]);
  await sql(`update cohorts set status = 'cancelled', updated_at = now() where id = any($1::text[]) and status <> 'cancelled'`, [DEMO_COHORT_IDS]);
  await sql(
    `insert into learning_paths (id, slug, title, description, career_goal, skill_level, estimated_weeks, published)
     values
       ('path-it', 'it-support', 'IT Support Technician', 'Start with Helpdesk 101, then take Job-Ready IT Support.', 'IT Support Technician', 'beginner', 6, true),
       ('path-security', 'cybersecurity', 'Entry-level Cybersecurity', 'Start with Cyber 101, then take Security Ready.', 'Junior Security Analyst', 'beginner', 6, true)
     on conflict (id) do update set
       description = excluded.description,
       career_goal = excluded.career_goal,
       published = true`,
  );
  await sql(`update learning_paths set published = false where id in ('path-web', 'path-cloud', 'path-data')`);
  await sql(`delete from learning_path_courses where path_id in ('path-it', 'path-security')`);
  await sql(`insert into learning_path_courses (path_id, course_slug, position) values ('path-it', 'helpdesk-101', 1), ('path-it', 'it-support-helpdesk', 2), ('path-security', 'cyber-101', 1), ('path-security', 'cybersecurity-fundamentals', 2) on conflict do nothing`);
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
      ('assignment_submission_limit', '3'),
      ('paid_checkout_enabled', 'false')
    on conflict (key) do nothing`,
    [WHATSAPP_URL],
  );
  await sql(
    `update settings set value = $1
     where key = 'whatsapp_url'
       and (value = '' or value like 'https://www.whatsapp.com/%' or value like 'https://chat.whatsapp.com/GNdxr8alSaQLvp3H14ovNp%')`,
    [WHATSAPP_URL],
  );
  for (const course of launchCourses) await insertCourse(course);
  await hideDemoCatalogue();
  await sql(
    `update lessons set preview = true where id in (
      select distinct on (course_slug) id from lessons order by course_slug, position
    )`,
  );
}
