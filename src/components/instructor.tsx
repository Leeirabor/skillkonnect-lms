"use client";

import { CohortBanner, PriceNote } from "@/components/bits";
import { StatusBadge, Workspace } from "@/components/shell";
import {
  assignments,
  courses,
  curricula,
  getAssignment,
  getCourse,
  quizzes,
  SPLIT,
  studentNames,
  users,
} from "@/data/mock-data";
import { useDemo } from "@/lib/demo-store";
import { formatDate, formatWhen, naira } from "@/lib/format";
import { progressPercent } from "@/lib/learning";
import Link from "next/link";
import { useState } from "react";

const sampleProgress: Record<string, number> = {
  "chinedu:it-support-helpdesk": 42,
  "emeka:it-support-helpdesk": 15,
  "blessing:cybersecurity-fundamentals": 33,
  "fatima:spreadsheets-for-support": 10,
  "samuel:intro-to-computers-2024": 100,
};

function progressFor(studentId: string, slug: string, completed: string[]) {
  if (studentId === "ada") return progressPercent(slug, completed);
  return sampleProgress[`${studentId}:${slug}`] ?? 0;
}

export function MyCourses() {
  const demo = useDemo();
  const mine = courses.filter((course) => course.instructorId === "elisha" || course.instructorId === "tunde");
  return (
    <Workspace title="My courses" lede="The sample instructor is Elisha Irabor. Status follows the approval flow: Draft, Under review, Published, Archived.">
      <ul className="stack">
        {mine.map((course) => (
          <li key={course.slug} className="card stack">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={demo.courseStatus[course.slug]} />
              {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)} example</span>}
              {course.exampleCourse ? <span className="badge badge-muted">Example</span> : null}
            </div>
            <h2>{course.title}</h2>
            <p className="hint">{course.owner === "leenkonnect" ? "Leenkonnect course" : "Outside instructor"} · {users.find((user) => user.id === course.instructorId)?.name}</p>
            <div className="flex flex-wrap gap-2">
              <Link className="btn btn-primary" href={`/instructor/courses/${course.slug}`}>
                Edit
              </Link>
              <Link className="btn btn-secondary" href={`/instructor/courses/${course.slug}/assessments`}>
                Quizzes and assignments
              </Link>
              <Link className="btn btn-secondary" href={`/courses/${course.slug}`}>
                Preview
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function Builder({ slug }: { slug: string }) {
  const demo = useDemo();
  const course = getCourse(slug);
  const [summary, setSummary] = useState(demo.courseEdits[slug]?.summary || course?.summary || "");
  const [title, setTitle] = useState("");
  const modules = curricula[slug] ?? [];
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "");
  const [note, setNote] = useState("");
  if (!course) return <Workspace title="Course not found"><p>That course is not in the sample data.</p></Workspace>;
  const status = demo.courseStatus[slug];
  return (
    <Workspace title="Course builder" lede={course.title}>
      <div className="stack">
        <p>
          Status <StatusBadge status={status} />
        </p>
        {course.exampleCourse ? <p className="notice notice-warn">Example outline. The approved launch courses are IT Support and Cybersecurity Fundamentals.</p> : null}
        <form
          className="card stack"
          onSubmit={(event) => {
            event.preventDefault();
            demo.editCourse(slug, summary);
            setNote("Summary saved in this browser.");
          }}
        >
          <label className="field">
            <span>Short summary</span>
            <textarea value={summary} onChange={(event) => setSummary(event.target.value)} />
          </label>
          <button className="btn btn-secondary" type="submit">
            Save summary
          </button>
        </form>
        <section className="stack">
          <h2 className="text-2xl">Modules and lessons</h2>
          {modules.map((mod) => (
            <article key={mod.id} className="card">
              <h3>
                Week {mod.week} · {mod.title}
              </h3>
              <ul className="mt-2 grid">
                {mod.lessons.map((lesson) => (
                  <li key={lesson.id} className="flex min-h-11 items-center justify-between gap-2">
                    <span>{lesson.title}</span>
                    <span className="text-sm text-muted">{lesson.kind}</span>
                  </li>
                ))}
                {demo.extras
                  .filter((item) => item.courseSlug === slug && item.moduleId === mod.id)
                  .map((item) => (
                    <li key={item.id}>{item.title} · added</li>
                  ))}
              </ul>
            </article>
          ))}
          <form
            className="card stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim() || !moduleId) return;
              demo.addLesson(slug, moduleId, title.trim());
              setTitle("");
              setNote("Lesson added for this browser. Open the course player to read it.");
            }}
          >
            <h3>Add a lesson</h3>
            <label className="field">
              <span>Module</span>
              <select value={moduleId} onChange={(event) => setModuleId(event.target.value)}>
                {modules.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    {mod.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Lesson title</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <button className="btn btn-primary" type="submit">
              Add lesson
            </button>
          </form>
        </section>
        <section className="card stack">
          <h2>Materials</h2>
          <p>Lab guides already linked from lessons are plain text files in this prototype. A real build would store them with the course.</p>
          <ul className="bullets">
            <li>Windows workstation health check</li>
            <li>Phishing detection</li>
            <li>Endpoint security checklist</li>
          </ul>
        </section>
        <div className="flex flex-wrap gap-2">
          <Link className="btn btn-secondary" href={`/instructor/courses/${slug}/assessments`}>
            Quiz and assignment builder
          </Link>
          {status === "draft" || status === "archived" ? (
            <button type="button" className="btn btn-primary" onClick={() => demo.setCourseStatus(slug, "under_review")}>
              Submit for review
            </button>
          ) : null}
        </div>
        {status === "under_review" ? <p>Waiting for a course manager. Instructors cannot publish their own course.</p> : null}
        {note ? <p role="status">{note}</p> : null}
      </div>
    </Workspace>
  );
}

export function AssessmentBuilder({ slug }: { slug: string }) {
  const demo = useDemo();
  const course = getCourse(slug);
  const courseQuizzes = quizzes.filter((quiz) => quiz.courseSlug === slug);
  const courseTasks = assignments.filter((item) => item.courseSlug === slug);
  const [quizId, setQuizId] = useState(courseQuizzes[0]?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [kind, setKind] = useState<"multiple_choice" | "true_false">("multiple_choice");
  const [note, setNote] = useState("");
  if (!course) return <Workspace title="Course not found"><p>Missing course.</p></Workspace>;
  return (
    <Workspace title="Quizzes and assignments" lede={course.title}>
      <div className="stack">
        <p>Pass mark is fixed at 70% for this prototype. The late rule is 10% per day, and nothing is accepted after 3 days.</p>
        <section className="stack">
          <h2 className="text-2xl">Quizzes</h2>
          {courseQuizzes.length === 0 ? <p>No quiz on this example course yet.</p> : null}
          {courseQuizzes.map((quiz) => (
            <article key={quiz.id} className="card">
              <h3>{quiz.title}</h3>
              <p className="hint">
                {quiz.questions.length} questions · pass mark {quiz.passMark}%
              </p>
              <ul className="mt-2 grid">
                {quiz.questions.map((question) => (
                  <li key={question.id}>{question.prompt}</li>
                ))}
                {demo.extraQuestions
                  .filter((question) => question.quizId === quiz.id)
                  .map((question) => (
                    <li key={question.id}>{question.prompt} · added</li>
                  ))}
              </ul>
            </article>
          ))}
          {courseQuizzes.length ? (
            <form
              className="card stack"
              onSubmit={(event) => {
                event.preventDefault();
                if (!prompt.trim() || !quizId) return;
                demo.addQuestion(quizId, prompt.trim(), kind);
                setPrompt("");
                setNote("Question added. It appears the next time that quiz is taken.");
              }}
            >
              <h3>Add a question</h3>
              <label className="field">
                <span>Quiz</span>
                <select value={quizId} onChange={(event) => setQuizId(event.target.value)}>
                  {courseQuizzes.map((quiz) => (
                    <option key={quiz.id} value={quiz.id}>
                      {quiz.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Type</span>
                <select value={kind} onChange={(event) => setKind(event.target.value as "multiple_choice" | "true_false")}>
                  <option value="multiple_choice">Multiple choice</option>
                  <option value="true_false">True or false</option>
                </select>
              </label>
              <label className="field">
                <span>Prompt</span>
                <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
              </label>
              <button className="btn btn-primary" type="submit">
                Add question
              </button>
            </form>
          ) : null}
        </section>
        <section className="stack">
          <h2 className="text-2xl">Assignments</h2>
          {courseTasks.map((item) => (
            <article key={item.id} className="card stack">
              <h3>{item.title}</h3>
              <p>Due {formatWhen(item.due)}</p>
              <ul className="bullets">
                {item.instructions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="hint">Learners can send text and a file. Resubmission is allowed inside the late window.</p>
            </article>
          ))}
        </section>
        {note ? <p role="status">{note}</p> : null}
      </div>
    </Workspace>
  );
}

export function SubmissionQueue() {
  const demo = useDemo();
  const [filter, setFilter] = useState("all");
  const rows = demo.submissions.filter((item) => filter === "all" || item.status === filter);
  return (
    <Workspace title="Submissions" lede="Review queue for the sample instructor. Grading updates the learner’s record in this browser.">
      <label className="field mb-4 max-w-xs">
        <span>Status</span>
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under review</option>
          <option value="revision_requested">Revision requested</option>
          <option value="graded">Graded</option>
        </select>
      </label>
      <ul className="stack">
        {rows.map((item) => {
          const assignment = getAssignment(item.assignmentId);
          return (
            <li key={item.id} className="card stack">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={item.status} />
              </div>
              <h2>{assignment?.title}</h2>
              <p>
                {studentNames[item.studentId]} · {getCourse(assignment?.courseSlug ?? "")?.title}
              </p>
              <Link className="btn btn-primary" href={`/instructor/submissions/${item.id}`}>
                Review
              </Link>
            </li>
          );
        })}
      </ul>
    </Workspace>
  );
}

export function GradeView({ id }: { id: string }) {
  const demo = useDemo();
  const submission = demo.submissions.find((item) => item.id === id);
  const [grade, setGrade] = useState("80");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  if (!submission) return <Workspace title="Submission not found"><p>It may have been cleared by Reset.</p></Workspace>;
  const assignment = getAssignment(submission.assignmentId);
  const latest = submission.attempts.at(-1);
  return (
    <Workspace title="Grade submission" lede={assignment?.title}>
      <div className="stack">
        <p>
          {studentNames[submission.studentId]} · <StatusBadge status={submission.status} />
        </p>
        {latest ? (
          <article className="card stack">
            <p>{latest.text}</p>
            {latest.fileName ? <p className="hint">File name: {latest.fileName}</p> : null}
            {latest.daysLate > 0 ? <p>{latest.daysLate} days late · {latest.penaltyPercent}% penalty will apply to the mark you enter.</p> : <p>On time.</p>}
          </article>
        ) : null}
        <form
          className="card stack"
          onSubmit={(event) => {
            event.preventDefault();
            const mark = Number(grade);
            if (!feedback.trim()) {
              setError("Write feedback so the learner can act on it.");
              return;
            }
            if (Number.isNaN(mark) || mark < 0 || mark > 100) {
              setError("Enter a mark from 0 to 100.");
              return;
            }
            demo.gradeSubmission(id, "graded", feedback.trim(), mark);
            setError("");
          }}
        >
          <label className="field">
            <span>Mark before any late penalty</span>
            <input inputMode="numeric" value={grade} onChange={(event) => setGrade(event.target.value)} />
          </label>
          <label className="field">
            <span>Feedback</span>
            <textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} />
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" type="submit">
              Mark graded
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                if (!feedback.trim()) {
                  setError("Say what should change.");
                  return;
                }
                demo.gradeSubmission(id, "revision_requested", feedback.trim());
              }}
            >
              Request revision
            </button>
          </div>
        </form>
      </div>
    </Workspace>
  );
}

export function StudentList() {
  const demo = useDemo();
  const rows = demo.enrolments.filter((item) => {
    const course = getCourse(item.courseSlug);
    return course?.instructorId === "elisha" || course?.instructorId === "tunde";
  });
  return (
    <Workspace title="Students and progress" lede="Ada’s bar follows lessons she has marked complete. Other rows are sample progress.">
      <ul className="stack">
        {rows.map((item) => (
          <li key={item.id} className="card stack">
            <h2>{studentNames[item.studentId]}</h2>
            <p>{getCourse(item.courseSlug)?.title}</p>
            <p className="font-semibold">{progressFor(item.studentId, item.courseSlug, demo.completed)}% of lessons</p>
            <Link href={`/instructor/students/${item.studentId}`}>Open record</Link>
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function StudentRecord({ id }: { id: string }) {
  const demo = useDemo();
  const person = users.find((user) => user.id === id);
  const enrolments = demo.enrolments.filter((item) => item.studentId === id);
  const work = demo.submissions.filter((item) => item.studentId === id);
  if (!person) return <Workspace title="Student not found"><p>Unknown sample learner.</p></Workspace>;
  return (
    <Workspace title={person.name} lede={`${person.email} · ${person.location} · ${person.status}`}>
      <div className="stack">
        {enrolments.map((item) => (
          <article key={item.id} className="card">
            <h2>{getCourse(item.courseSlug)?.title}</h2>
            <p>
              {progressFor(id, item.courseSlug, demo.completed)}% · {item.access} · {item.status}
            </p>
          </article>
        ))}
        <h2 className="text-2xl">Submissions</h2>
        {work.length === 0 ? <p>No submission in the sample.</p> : null}
        {work.map((item) => (
          <article key={item.id} className="card">
            <StatusBadge status={item.status} />
            <p className="mt-2">{getAssignment(item.assignmentId)?.title}</p>
            <Link href={`/instructor/submissions/${item.id}`}>Review</Link>
          </article>
        ))}
      </div>
    </Workspace>
  );
}

export function CohortList({ manage = false }: { manage?: boolean }) {
  const demo = useDemo();
  const [name, setName] = useState("March 2027");
  const [slug, setSlug] = useState("it-support-helpdesk");
  return (
    <Workspace title="Cohorts" lede="Phase 2. The same curriculum is reused. Attendance, the timetable and announcements belong to the cohort.">
      <div className="stack">
        <CohortBanner />
        <ul className="stack">
          {demo.cohorts.map((cohort) => (
            <li key={cohort.id} className="card stack">
              <h2>
                {getCourse(cohort.courseSlug)?.title} · {cohort.name}
              </h2>
              <p>
                {formatDate(cohort.start)} – {formatDate(cohort.end)} · {cohort.seats} seats
              </p>
              <Link className="btn btn-primary" href={manage ? `/manage/cohorts/${cohort.id}` : `/instructor/cohorts/${cohort.id}`}>
                Open cohort
              </Link>
            </li>
          ))}
        </ul>
        {manage ? (
          <form
            className="card stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim()) return;
              demo.addCohort(slug, name.trim());
              setName("");
            }}
          >
            <h2>New cohort</h2>
            <label className="field">
              <span>Course</span>
              <select value={slug} onChange={(event) => setSlug(event.target.value)}>
                {courses
                  .filter((course) => course.formats.includes("cohort") || course.slug === "it-support-helpdesk")
                  .map((course) => (
                    <option key={course.slug} value={course.slug}>
                      {course.title}
                    </option>
                  ))}
              </select>
            </label>
            <label className="field">
              <span>Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <button className="btn btn-primary" type="submit">
              Create cohort
            </button>
          </form>
        ) : null}
      </div>
    </Workspace>
  );
}

export function CohortDesk({ id }: { id: string }) {
  const demo = useDemo();
  const cohort = demo.cohorts.find((item) => item.id === id);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  if (!cohort) return <Workspace title="Cohort not found"><p>It is not in the sample.</p></Workspace>;
  const rows = demo.attendance.filter((row) => row.cohortId === id);
  return (
    <Workspace title={cohort.name} lede={getCourse(cohort.courseSlug)?.title}>
      <div className="stack">
        <CohortBanner />
        <section className="card stack">
          <h2>Live session link</h2>
          <p>Placeholder. The instructor will paste the meeting link here in the real app. This prototype does not open a call.</p>
        </section>
        <section className="stack">
          <h2 className="text-2xl">Timetable</h2>
          {cohort.sessions.map((session) => (
            <article key={session.id} className="card">
              <h3>{session.title}</h3>
              <p>
                {formatWhen(session.date)} · {session.start}–{session.end} WAT
              </p>
            </article>
          ))}
        </section>
        <section className="stack">
          <h2 className="text-2xl">Attendance</h2>
          {rows.length === 0 ? <p>No attendance rows yet for this cohort.</p> : null}
          {rows.map((row) => {
            const session = cohort.sessions.find((item) => item.id === row.sessionId);
            return (
              <label key={row.id} className="card grid gap-2 sm:grid-cols-[1fr_12rem] sm:items-center">
                <span>
                  {studentNames[row.studentId]} · {session?.title ?? "Session"}
                </span>
                <select value={row.mark} onChange={(event) => demo.setAttendance(row.id, event.target.value as typeof row.mark)}>
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="absent">Absent</option>
                  <option value="not_yet">Not yet</option>
                </select>
              </label>
            );
          })}
        </section>
        <section className="stack">
          <h2 className="text-2xl">Announcements</h2>
          {cohort.announcements.map((item) => (
            <article key={item.id} className="card">
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
          <form
            className="card stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim() || !body.trim()) return;
              demo.addAnnouncement(id, title.trim(), body.trim());
              setTitle("");
              setBody("");
            }}
          >
            <label className="field">
              <span>Title</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label className="field">
              <span>Message</span>
              <textarea value={body} onChange={(event) => setBody(event.target.value)} />
            </label>
            <button className="btn btn-primary" type="submit">
              Post announcement
            </button>
          </form>
        </section>
      </div>
    </Workspace>
  );
}

export function Earnings() {
  const demo = useDemo();
  const [who, setWho] = useState<"elisha" | "tunde">("elisha");
  const sales = demo.transactions.filter((item) => {
    if (item.kind !== "course" || item.status !== "paid" || !item.courseSlug) return false;
    return getCourse(item.courseSlug)?.instructorId === who;
  });
  const gross = sales.reduce((sum, item) => sum + item.amountNaira, 0);
  return (
    <Workspace title="Earnings" lede="Individual course purchases only. 70% to the instructor and 30% to SkillKonnect, through Paystack split payments. Subscriptions are not split this way.">
      <div className="stack">
        <PriceNote />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`btn ${who === "elisha" ? "btn-primary" : "btn-secondary"}`} onClick={() => setWho("elisha")}>
            Elisha Irabor
          </button>
          <button type="button" className={`btn ${who === "tunde" ? "btn-primary" : "btn-secondary"}`} onClick={() => setWho("tunde")}>
            Example outside instructor
          </button>
        </div>
        <section className="grid gap-3 sm:grid-cols-3">
          <article className="card">
            <h2 className="text-base">Gross</h2>
            <p className="font-display text-3xl">{naira(gross)}</p>
          </article>
          <article className="card">
            <h2 className="text-base">Instructor {SPLIT.instructorPercent}%</h2>
            <p className="font-display text-3xl">{naira(Math.round(gross * 0.7))}</p>
          </article>
          <article className="card">
            <h2 className="text-base">SkillKonnect {SPLIT.platformPercent}%</h2>
            <p className="font-display text-3xl">{naira(gross - Math.round(gross * 0.7))}</p>
          </article>
        </section>
        {who === "elisha" ? <p>Elisha’s sample courses are free, so there is no purchase to split until a paid Leenkonnect course exists.</p> : <p>Tunde’s row is a sample sale of the example spreadsheets course.</p>}
        <ul className="stack">
          {sales.map((item) => (
            <li key={item.id} className="card">
              <p className="font-semibold">{item.description}</p>
              <p>
                Gross {naira(item.amountNaira)} · instructor {naira(Math.round(item.amountNaira * 0.7))} · platform {naira(item.amountNaira - Math.round(item.amountNaira * 0.7))}
              </p>
              <p className="hint">{item.reference} · sample</p>
            </li>
          ))}
        </ul>
        <article className="card">
          <h2>Worked example</h2>
          <p>A {naira(1500)} purchase pays the instructor {naira(1050)} and SkillKonnect {naira(450)}. Free enrolments pay nothing.</p>
        </article>
      </div>
    </Workspace>
  );
}
