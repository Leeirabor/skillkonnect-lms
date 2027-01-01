"use client";

import { BulletList, Locked, Progress } from "@/components/bits";
import { WhatsAppCommunityLink } from "@/components/whatsapp-community";
import { useDemo } from "@/lib/demo-store";
import { lateRule, PASS_MARK, refunds, videoNote } from "@/lib/copy";
import { daysLate, formatDate, formatWhen, latePenalty, naira, recordedGrade } from "@/lib/format";
import { canAccessLesson, nextLesson, progressPercent } from "@/lib/learning";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

function useAccess(slug: string, preview = false) {
  const demo = useDemo();
  return canAccessLesson({
    role: demo.role,
    signedIn: demo.signedIn,
    slug,
    viewerId: demo.viewerId,
    enrolments: demo.enrolments,
    suspended: demo.accountStatus === "suspended",
    gate: demo.viewer.gate,
    preview,
  });
}

function Gate({ slug, reason }: { slug: string; reason?: string }) {
  const course = useDemo().getCourse(slug);
  if (reason === "suspended") {
    return (
      <Locked
        title="This account is suspended"
        body="A suspended account cannot open lessons. An administrator can set it back to active."
        href="/admin/users"
        action="Open users"
      />
    );
  }
  if (reason === "signed-out") {
    return <Locked title="Sign in to study" body="Create an account or log in, then confirm your email." href="/login" action="Log in" />;
  }
  if (reason === "guardian") {
    return (
      <Locked
        title="Waiting for a guardian"
        body="Until a parent or guardian confirms this account, you can browse and watch free previews. Enrolment, quizzes, assignments and discussion stay closed. Only the guardian can pay."
        href={`/courses/${slug}`}
        action="Back to the course"
      />
    );
  }
  const paid = (course?.priceNaira ?? 0) > 0;
  return (
    <Locked
      title={paid ? "Buy this course to open the lessons" : "Enrol to open the lessons"}
      body={paid ? `Lifetime access after a successful payment. The price is ${naira(course?.priceNaira ?? 0)}. ${refunds.selfPaced}` : "This course is free. Enrolment does not take a payment."}
      href={paid ? `/checkout?kind=course&slug=${slug}` : `/courses/${slug}`}
      action={paid ? "Go to checkout" : "Back to the course"}
    />
  );
}

function Outline({ slug }: { slug: string }) {
  const demo = useDemo();
  const modules = demo.curricula[slug] ?? [];
  return (
    <nav aria-label="Lessons" className="stack">
      {modules.map((mod) => (
        <details key={mod.id} className="fold" open>
          <summary>
            Week {mod.week} · {mod.title}
          </summary>
          <ul className="grid">
            {mod.lessons.map((lesson) => {
              const done = demo.completed.includes(lesson.id);
              return (
                <li key={lesson.id}>
                  {lesson.locked ? (
                    <span className="flex min-h-11 items-center justify-between gap-2 py-1 text-muted" aria-disabled="true">
                      <span>{lesson.title}</span><span className="text-sm">Locked</span>
                    </span>
                  ) : (
                    <Link className="flex min-h-11 items-center justify-between gap-2 py-1" href={`/learn/${slug}/${lesson.id}`}>
                      <span>{lesson.title}</span>
                      <span className="text-sm text-muted">{done ? "Done" : lesson.kind}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </nav>
  );
}

function CourseReviewForm({ slug, existing }: { slug: string; existing?: { courseRating: number; instructorRating: number; review: string } }) {
  const demo = useDemo();
  const [courseRating, setCourseRating] = useState(existing?.courseRating ?? 5);
  const [instructorRating, setInstructorRating] = useState(existing?.instructorRating ?? 5);
  const [review, setReview] = useState(existing?.review ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <section className="card stack">
      <h2>{existing ? "Update your rating" : "Rate this course and instructor"}</h2>
      <p className="hint">Your feedback is available after you earn the course completion certificate. Ratings from verified students contribute to the public course and instructor scores.</p>
      <form className="stack" onSubmit={async (event) => {
        event.preventDefault(); setSaving(true); setMessage("");
        const result = await demo.submitCourseReview(slug, courseRating, instructorRating, review);
        setSaving(false); setMessage(result.ok ? "Thank you. Your rating has been saved." : result.error);
      }}>
        <label className="field"><span>Course rating</span><select value={courseRating} onChange={(event) => setCourseRating(Number(event.target.value))}><option value={5}>5 — Excellent</option><option value={4}>4 — Very good</option><option value={3}>3 — Good</option><option value={2}>2 — Fair</option><option value={1}>1 — Poor</option></select></label>
        <label className="field"><span>Instructor rating</span><select value={instructorRating} onChange={(event) => setInstructorRating(Number(event.target.value))}><option value={5}>5 — Excellent</option><option value={4}>4 — Very good</option><option value={3}>3 — Good</option><option value={2}>2 — Fair</option><option value={1}>1 — Poor</option></select></label>
        <label className="field"><span>Written feedback (optional)</span><textarea value={review} onChange={(event) => setReview(event.target.value)} maxLength={1500} rows={4} placeholder="What worked well? What could be improved?" /></label>
        <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Saving…" : existing ? "Update rating" : "Submit rating"}</button>
      </form>
      {message ? <p role="status">{message}</p> : null}
    </section>
  );
}

export function CourseHome({ slug }: { slug: string }) {
  const demo = useDemo();
  const course = demo.getCourse(slug);
  const access = useAccess(slug);
  const [completionMessage, setCompletionMessage] = useState("");
  const router = useRouter();
  if (!course) return <Missing />;
  const lessonProgress = progressPercent(slug, demo.completed, demo.curricula);
  const next = nextLesson(slug, demo.completed, demo.curricula);
  const mine = demo.assignments.filter((item) => item.courseSlug === slug);
  const courseQuizzes = demo.quizList.filter((item) => item.courseSlug === slug);
  const courseLessons = (demo.curricula[slug] ?? []).flatMap((mod) => mod.lessons);
  const completedLessons = courseLessons.filter((lesson) => demo.completed.includes(lesson.id)).length;
  const attemptedQuizzes = courseQuizzes.filter((item) => Boolean(demo.quizzes[item.id])).length;
  const passedQuizzes = courseQuizzes.filter((item) => demo.quizzes[item.id]?.passed).length;
  const pendingQuizzes = courseQuizzes.length - passedQuizzes;
  const submittedAssignments = mine.filter((item) => {
    const row = demo.submissions.find((submission) => submission.assignmentId === item.id && submission.studentId === demo.viewerId);
    return Boolean(row?.attempts.length);
  }).length;
  const passedAssignments = mine.filter((item) => {
    const row = demo.submissions.find((submission) => submission.assignmentId === item.id && submission.studentId === demo.viewerId);
    const latest = row?.attempts.at(-1);
    return row?.status === "graded" && typeof latest?.grade === "number" && recordedGrade(latest.grade, latest.penaltyPercent) >= PASS_MARK;
  }).length;
  const pendingAssignments = mine.filter((item) => {
    const row = demo.submissions.find((submission) => submission.assignmentId === item.id && submission.studentId === demo.viewerId);
    const latest = row?.attempts.at(-1);
    return row?.status !== "graded" || latest?.grade == null || recordedGrade(latest.grade, latest.penaltyPercent) < PASS_MARK;
  });
  const lessonsComplete = completedLessons === courseLessons.length;
  const totalRequirements = courseLessons.length + courseQuizzes.length + mine.length;
  const completedRequirements = completedLessons + passedQuizzes + passedAssignments;
  const progress = totalRequirements ? Math.round((completedRequirements / totalRequirements) * 100) : lessonProgress;
  const canCompleteCourse = lessonsComplete && pendingQuizzes === 0 && pendingAssignments.length === 0;
  const courseCohorts = demo.cohorts.filter((item) => item.courseSlug === slug);
  const certificate = demo.certificates.find((item) => item.courseSlug === slug && item.studentId === demo.viewerId && !item.revoked);
  const myReview = demo.myReviews.find((item) => item.courseSlug === slug);

  return (
    <div className="wrap py-6 stack">
      <div className="mb-3 flex flex-wrap gap-2"><Link className="btn btn-secondary" href="/student">← My courses / dashboard</Link><Link className="btn btn-secondary" href="/catalogue">Course catalogue</Link></div><p className="text-sm font-semibold">{course.title}</p>
      <h1 className="text-3xl">{course.title}</h1>
      {demo.role !== "student" ? <p className="notice">Staff preview. Learners need an enrolment.</p> : null}
      {!access.ok ? <Gate slug={slug} reason={access.reason} /> : null}
      <p className="text-sm font-semibold">Overall course progress: {progress}%</p>
      <Progress value={progress} />
      {access.ok ? <section className="card stack">
        <h2 className="text-lg font-bold">Course checklist</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          <li>{completedLessons === courseLessons.length ? "✓" : "○"} Lessons: {completedLessons}/{courseLessons.length}</li>
          <li>{courseQuizzes.length ? (pendingQuizzes === 0 ? "✓" : "○") + " Quizzes attempted: " + attemptedQuizzes + "/" + courseQuizzes.length + " · passed: " + passedQuizzes + "/" + courseQuizzes.length : "✓ No quizzes required"}</li>
          <li>{mine.length ? (pendingAssignments.length === 0 ? "✓" : "○") + " Assignments submitted: " + submittedAssignments + "/" + mine.length + " · graded and passed: " + passedAssignments + "/" + mine.length : "✓ No graded tasks required"}</li>
        </ul>
        {courseQuizzes.filter((item) => demo.quizzes[item.id] && !demo.quizzes[item.id].passed).map((item) => <p key={item.id} className="text-sm text-muted">{item.title}: {demo.quizzes[item.id].best}% / {item.passMark}% — retake required.</p>)}
        {pendingAssignments.map((item) => {
          const row = demo.submissions.find((submission) => submission.assignmentId === item.id && submission.studentId === demo.viewerId);
          const latest = row?.attempts[row.attempts.length - 1];
          const score = typeof latest?.grade === "number" ? recordedGrade(latest.grade, latest.penaltyPercent) : null;
          const statusText = row?.status === "submitted" || row?.status === "under_review" ? "Submitted — awaiting review" : row?.status === "revision_requested" ? "Revision requested" : score !== null ? "Score " + score + "% / " + PASS_MARK + "% — resubmit to complete" : "Not submitted yet";
          return <p key={item.id} className="text-sm text-muted">{item.title}: {statusText}.</p>;
        })}
        {mine.length ? <details className="fold">
          <summary>Grades and course staff feedback</summary>
          <div className="stack pt-3">
            {mine.map((item) => {
              const row = demo.submissions.find((submission) => submission.assignmentId === item.id && submission.studentId === demo.viewerId);
              const latest = row?.attempts[row.attempts.length - 1];
              return <div key={item.id} className="text-sm">
                <p className="font-semibold">{item.title}</p>
                <p className="text-muted">{row?.status ? row.status.replaceAll("_", " ") : "Not submitted"}{typeof latest?.grade === "number" ? " · " + latest.grade + "%" : ""}</p>
                {latest?.feedback ? <p>{latest.feedback}</p> : null}
              </div>;
            })}
          </div>
        </details> : null}
        {certificate ? <Link className="btn btn-primary self-start" href={`/student/certificates/${certificate.id}`}>View certificate</Link> : canCompleteCourse ? <button type="button" className="btn btn-primary self-start" onClick={async () => { const result = await demo.completeCourse(slug); if (result.ok) router.push(`/student/certificates/${result.certificateId}`); else setCompletionMessage(result.error); }}>Complete course</button> : null}
        {completionMessage ? <p className="text-sm" role="status">{completionMessage}</p> : null}
      </section> : null}
      <p className="text-sm text-muted">{course.ratingCount > 0 ? `Course rating: ★ ${course.rating.toFixed(1)}/5 (${course.ratingCount} verified ratings)` : "No course ratings yet"}{course.instructorRatingCount > 0 ? ` · Instructor rating: ★ ${course.instructorRating.toFixed(1)}/5` : ""}</p>
      {next ? (
        <Link className="btn btn-primary" href={`/learn/${slug}/${next.lesson.id}`}>
          Continue: {next.lesson.title}
        </Link>
      ) : (
        <p className="notice">Every lesson is marked complete.</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link className="card" href={`/learn/${slug}/discussion`}>
          <h2>Course discussion</h2>
          <p className="hint mt-1">Questions and replies for people on this course.</p>
        </Link>
        {course.formats.includes("cohort") ? <Link className="card" href={`/learn/${slug}/cohort`}>
          <h2>Cohort timetable</h2>
          <p className="hint mt-1">{courseCohorts.length ? courseCohorts.map((item) => item.name).join(", ") : "View cohort options and schedules."}</p>
        </Link> : null}
      </div>
      <section className="stack">
        <h2 className="text-2xl">Assignments and practical projects</h2>
        {mine.map((item) => {
          const submission = demo.submissions.find((row) => row.assignmentId === item.id && row.studentId === demo.viewerId);
          return (
            <Link key={item.id} className="card" href={`/learn/${slug}/assignment/${item.id}`}>
              <span className="font-semibold">{item.title}</span>
              <span className="mt-1 block text-sm text-muted">{item.kind === "lab" ? "Guided practical lab" : item.kind === "capstone" ? "Final capstone project" : "Module assignment"} · {item.due ? `Due ${formatWhen(item.due)}` : `Due ${item.dueDays ?? "a set number of"} days after you enrol`} · {submission?.status.replaceAll("_", " ") ?? "Not started"}</span>
            </Link>
          );
        })}
      </section>
      {certificate ? <CourseReviewForm slug={slug} existing={myReview} /> : null}
      {certificate ? <WhatsAppCommunityLink compact /> : null}
      <Outline slug={slug} />
    </div>
  );
}

export function Player({ slug, lessonId }: { slug: string; lessonId: string }) {
  const demo = useDemo();
  const course = demo.getCourse(slug);
  const found = demo.findLesson(slug, lessonId);
  const access = useAccess(slug, Boolean(found?.lesson.preview));
  const ids = useMemo(() => (demo.curricula[slug] ?? []).flatMap((mod) => mod.lessons.map((lesson) => lesson.id)), [demo.curricula, slug]);
  const index = ids.indexOf(lessonId);

  if (!course) return <Missing />;
  if (!found) {
    return (
      <div className="wrap py-8">
        <h1 className="text-3xl">Lesson not found</h1>
        <Link className="btn btn-primary mt-4" href={`/learn/${slug}`}>
          Back to the course
        </Link>
      </div>
    );
  }
  if (!access.ok) {
    return (
      <div className="wrap py-6 stack">
        <h1 className="text-3xl">{found?.lesson.title}</h1>
        <Gate slug={slug} reason={access.reason} />
      </div>
    );
  }
  if (found.lesson.locked) {
    return (
      <div className="wrap py-8 stack">
        <h1 className="text-3xl">{found.lesson.title}</h1>
        <section className="card stack">
          <h2>Lesson locked</h2>
          <p>Complete the previous lesson before moving forward. Your next lesson will unlock automatically.</p>
          <Link className="btn btn-secondary" href={`/learn/${slug}`}>Back to course</Link>
        </section>
      </div>
    );
  }

  const lesson = found?.lesson;
  const done = lesson ? demo.completed.includes(lesson.id) : false;
  const prev = index > 0 ? ids[index - 1] : undefined;
  const next = index >= 0 && index < ids.length - 1 ? ids[index + 1] : undefined;

  return (
    <div className="wrap py-6">
      <div className="mb-3 flex flex-wrap gap-2"><Link className="btn btn-secondary" href={`/learn/${slug}`}>← Back to course</Link><Link className="btn btn-secondary" href="/student">My courses / dashboard</Link></div><p className="text-sm font-semibold">{course.title}{found ? ` · Week ${found.module.week}` : " · Added lesson"}</p>
      <div className="learn-layout mt-4">
        <article className="stack min-w-0">
          <h1 className="text-3xl">{lesson?.title}</h1>
          {lesson ? <p className="lede">{lesson.objective}</p> : null}
          {demo.role !== "student" ? <p className="notice">Staff preview.</p> : null}
          {lesson ? <LessonVideo lessonId={lesson.id} email={demo.profile.email} hasVideo={lesson.hasVideo} minutes={lesson.videoMinutes} /> : null}
          {lesson?.paragraphs.map((paragraph) => (
            <p key={paragraph} className="prose-measure">
              {paragraph}
            </p>
          ))}
          {lesson?.resources.length ? (
            <section className="card stack">
              <h2>Lesson documents and downloads</h2>
              <ul className="bullets">
                {lesson.resources.map((resource) => (
                  <li key={resource.id}><a href={"/api/lesson-resources/" + resource.id}>{resource.title} · {resource.fileName}</a></li>
                ))}
              </ul>
            </section>
          ) : null}
          {lesson?.lab ? (
            <section className="card stack">
              <h2>Guided practical lab</h2>
              <p>{lesson.lab.title}</p>
              <ol className="bullets" style={{ listStyle: "decimal" }}>
                {lesson.lab.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {lesson.lab.file ? <a className="btn btn-secondary" href={lesson.lab.file} download>Download lab guide</a> : null}
              {demo.assignments.filter((item) => item.courseSlug === slug && item.moduleId === found.module.id && item.kind === "lab").map((item) => (
                <Link key={item.id} className="btn btn-primary self-start" href={`/learn/${slug}/assignment/${item.id}`}>Submit lab work: {item.title}</Link>
              ))}
              {!demo.assignments.some((item) => item.courseSlug === slug && item.moduleId === found.module.id && item.kind === "lab") ? <p className="hint">Follow the steps above. Your instructor has not attached a submission task to this lab yet.</p> : null}
            </section>
          ) : null}
          {lesson?.check ? (
            <details className="fold">
              <summary>Check yourself</summary>
              <p>{lesson.check.prompt}</p>
              <p className="mt-2 font-semibold">{lesson.check.answer}</p>
            </details>
          ) : null}
          {lesson?.quizId ? (
            <Link className="btn btn-primary" href={`/learn/${slug}/quiz/${lesson.quizId}`}>
              Open the quiz
            </Link>
          ) : null}
          {lesson?.assignmentId ? (
            <Link className="btn btn-primary" href={`/learn/${slug}/assignment/${lesson.assignmentId}`}>
              Open the assignment
            </Link>
          ) : null}
          {lesson ? (
            <div className="flex flex-wrap gap-2 rounded-[14px] border border-line bg-white p-3">
              <button type="button" className="btn btn-primary" aria-pressed={done} onClick={() => demo.toggleComplete(lesson.id)}>
                {done ? "Completed — tap to undo" : "Mark as complete"}
              </button>
              {prev ? (
                <Link className="btn btn-secondary" href={`/learn/${slug}/${prev}`}>
                  Previous
                </Link>
              ) : null}
              {next ? (
                <Link className="btn btn-secondary" href={`/learn/${slug}/${next}`}>
                  Next
                </Link>
              ) : null}
            </div>
          ) : null}
        </article>
        <aside className="lg:sticky lg:top-36">
          <h2 className="mb-2 text-lg">Lessons</h2>
          <Outline slug={slug} />
        </aside>
      </div>
    </div>
  );
}

export function QuizView({ slug, quizId }: { slug: string; quizId: string }) {
  const demo = useDemo();
  const access = useAccess(slug);
  const quiz = demo.getQuiz(quizId);
  const questions = quiz?.questions ?? [];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [ignoreUntil, setIgnoreUntil] = useState<string | null>(null);
  const saved = demo.quizzes[quizId];
  const showSaved = saved && saved.at !== ignoreUntil;

  if (!quiz) return <Missing label="Quiz not found" />;
  if (!access.ok) {
    return (
      <div className="wrap py-6">
        <Gate slug={slug} reason={access.reason} />
      </div>
    );
  }

  if (saved?.lockedUntil && new Date(saved.lockedUntil).getTime() > Date.now()) { // eslint-disable-line react-hooks/purity -- the lock is a real clock, not a render cache
    return (
      <div className="wrap py-6 stack">
        <div className="flex flex-wrap gap-2"><Link className="btn btn-secondary" href={`/learn/${slug}`}>← Back to course</Link><Link className="btn btn-secondary" href="/student">My courses</Link></div>
        <h1 className="text-3xl">{quiz.title}</h1>
        <div className="notice notice-bad" role="status">
          <p className="font-display text-2xl font-bold">Quiz locked</p>
          <p>Three attempts were not enough. Rewatch this module, then the quiz opens again.</p>
          <LockCountdown until={saved.lockedUntil} />
        </div>
        <Link className="btn btn-primary" href={`/learn/${slug}`}>
          Rewatch the module
        </Link>
      </div>
    );
  }

  if (showSaved && saved) {
    return (
      <div className="wrap py-6 stack">
        <p className="text-sm font-semibold">
          <Link href={`/learn/${slug}`}>Back to the course</Link>
        </p>
        <h1 className="text-3xl">{quiz.title}</h1>
        <p className="hint">Highest score {saved.best}% · {saved.remaining} {saved.remaining === 1 ? "attempt" : "attempts"} left in this round. The highest score counts.</p>
        <div className={saved.passed ? "notice" : "notice notice-bad"} role="status">
          <p className="font-display text-2xl font-bold">{saved.passed ? "Passed" : "Not yet passed"}</p>
          <p>
            {saved.correct} of {saved.total} correct · {saved.scorePercent}%. The pass mark is {quiz.passMark}%.
          </p>
        </div>
        <ol className="stack">
          {questions.map((question, index) => {
            const picked = saved.answers[question.id];
            const correctId = "correctId" in question ? question.correctId : undefined;
            const correct = Boolean(correctId) && picked === correctId;
            return (
              <li key={question.id} className="card">
                <p className="font-semibold">
                  {index + 1}. {question.prompt}
                </p>
                <p className={correct ? "mt-1" : "error mt-1"}>{correct ? "Correct" : "Not the best answer"}</p>
                {"explanation" in question && typeof question.explanation === "string" ? <p className="hint mt-1">{question.explanation}</p> : null}
              </li>
            );
          })}
        </ol>
        {saved.remaining > 0 ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setStep(0);
              setAnswers({});
              setIgnoreUntil(saved.at);
            }}
          >
            Retake quiz
          </button>
        ) : (
          <p>Your highest score stands. There are no attempts left in this round.</p>
        )}
      </div>
    );
  }

  const question = questions[step];
  const last = step === questions.length - 1;

  return (
    <div className="wrap py-6 stack">
      <div className="flex flex-wrap gap-2"><Link className="btn btn-secondary" href={`/learn/${slug}`}>← Back to course</Link><Link className="btn btn-secondary" href="/student">My courses</Link></div>
      <h1 className="text-3xl">{quiz.title}</h1>
      <p className="hint">You have {demo.settings.quizAttempts} attempts in a round. The highest score counts. After that many failed attempts the quiz locks for {demo.settings.quizLockHours} hours.</p>
      {quiz.note ? <p className="hint">{quiz.note}</p> : null}
      <p className="font-semibold">
        Question {step + 1} of {questions.length}
      </p>
      <fieldset className="stack">
        <legend className="font-display text-xl font-bold">{question.prompt}</legend>
        {question.choices.map((choice) => (
          <label key={choice.id} className="choice">
            <input
              type="radio"
              name={question.id}
              value={choice.id}
              checked={answers[question.id] === choice.id}
              onChange={() => setAnswers((current) => ({ ...current, [question.id]: choice.id }))}
            />
            <span>{choice.text}</span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        {step > 0 ? (
          <button type="button" className="btn btn-secondary" onClick={() => setStep((value) => value - 1)}>
            Back
          </button>
        ) : null}
        {last ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={questions.some((item) => !answers[item.id])}
            onClick={() => demo.submitQuiz(quizId, answers)}
          >
            Submit quiz
          </button>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!answers[question.id]} onClick={() => setStep((value) => value + 1)}>
            Next question
          </button>
        )}
      </div>
    </div>
  );
}

export function AssignmentView({ slug, assignmentId }: { slug: string; assignmentId: string }) {
  const demo = useDemo();
  const access = useAccess(slug);
  const assignment = demo.getAssignment(assignmentId);
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const submission = demo.submissions.find((item) => item.assignmentId === assignmentId && item.studentId === demo.viewerId);

  if (!assignment) return <Missing label="Assignment not found" />;
  if (!access.ok) {
    return (
      <div className="wrap py-6">
        <Gate slug={slug} reason={access.reason} />
      </div>
    );
  }

  const late = daysLate(assignment.due);
  const penalty = latePenalty(late);
  const used = submission?.attempts.length ?? 0;
  const limit = demo.settings.assignmentSubmissions;
  const canResubmit = used < limit && (!submission || submission.status === "revision_requested" || submission.status === "graded" || submission.status === "not_started");

  return (
    <div className="wrap py-6 stack">
      <p className="text-sm font-semibold">
        <Link href={`/learn/${slug}`}>Back to the course</Link>
      </p>
      <h1 className="text-3xl">{assignment.title}</h1>
      <p className="hint">{assignment.kind === "lab" ? "Guided practical lab · submit your evidence for course staff review." : assignment.kind === "capstone" ? "Final capstone project." : "Module assignment."}</p>
      <p>{assignment.objective}</p>
      <p className="font-semibold">Status: {(submission?.status ?? "not_started").replaceAll("_", " ")}</p>
      <p>{used} of {limit} submissions used. That is the original submission plus {Math.max(0, limit - 1)} resubmissions.</p>
      <p>{assignment.due ? `Due ${formatWhen(assignment.due)} WAT.` : "The due date starts when you enrol."}</p>
      <div className={penalty.accepted ? "notice notice-warn" : "notice notice-bad"}>
        <p>{lateRule}</p>
        {late === 0 ? <p>A submission today would be on time.</p> : null}
        {late > 0 && penalty.accepted ? (
          <p>
            A submission today is {late} {late === 1 ? "day" : "days"} late. The recorded mark would lose {penalty.percent}%.
          </p>
        ) : null}
        {!penalty.accepted ? <p>The 3-day window has closed. This assignment would no longer accept work.</p> : null}
      </div>
      <BulletList items={assignment.instructions} />
      {assignment.resource ? (
        <a className="btn btn-secondary" href={assignment.resource.file} download>
          Download {assignment.resource.title}
        </a>
      ) : null}
      {submission ? (
        <section className="stack">
          <h2 className="text-2xl">History</h2>
          <ol className="stack">
            {submission.attempts.map((attempt, index) => (
              <li key={attempt.id} className="card stack">
                <p className="font-semibold">
                  Attempt {index + 1} · {formatDate(attempt.submittedAt)} · {attempt.status.replaceAll("_", " ")}
                </p>
                <p>{attempt.text}</p>
                {attempt.fileName ? (
                  <p className="hint">
                    File: <a href={`/api/files/${attempt.id}`}>{attempt.fileName}</a>
                  </p>
                ) : null}
                {attempt.linkUrl ? (
                  <p className="hint">
                    Link: <a href={attempt.linkUrl}>{attempt.linkUrl}</a>
                  </p>
                ) : null}
                {attempt.daysLate > 0 ? (
                  <p>
                    {attempt.daysLate} {attempt.daysLate === 1 ? "day" : "days"} late · {attempt.penaltyPercent}% penalty
                    {typeof attempt.grade === "number" ? ` · mark ${attempt.grade} · recorded ${recordedGrade(attempt.grade, attempt.penaltyPercent)}` : ""}
                  </p>
                ) : typeof attempt.grade === "number" ? (
                  <p>Mark {attempt.grade}. No late penalty.</p>
                ) : null}
                {attempt.feedback ? <p>Feedback: {attempt.feedback}</p> : null}
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <p>Not started.</p>
      )}
      {canResubmit ? (
        <form
          className="card stack"
          onSubmit={async (event) => {
            event.preventDefault();
            if (text.trim().length < 10 && !file && !link.trim()) {
              setError("Write at least a short answer, or add a file or a link.");
              return;
            }
            const bytes = file ? Array.from(new Uint8Array(await file.arrayBuffer())) : undefined;
            const result = await demo.submitAssignment(assignmentId, text.trim(), file?.name, bytes, link.trim());
            if (!result.ok) setError(result.error);
            else {
              setError("");
              setText("");
              setLink("");
              setFile(null);
            }
          }}
        >
          <h2>{submission?.status === "revision_requested" ? "Resubmit" : submission ? "Submit another attempt" : "Your submission"}</h2>
          <label className="field">
            <span>Written answer</span>
            <textarea value={text} onChange={(event) => setText(event.target.value)} />
          </label>
          <label className="field">
            <span>File</span>
            <input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            <span className="hint">Up to 5 MB. Or paste a link instead.</span>
          </label>
          <label className="field">
            <span>Link</span>
            <input type="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://" />
          </label>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="btn btn-primary" type="submit" disabled={!penalty.accepted}>
            {submission ? "Resubmit" : "Submit"}
          </button>
        </form>
      ) : (
        <p className="hint">{used >= limit ? "No resubmissions are left." : `This attempt is ${submission?.status.replaceAll("_", " ")}. You can resubmit after a revision request, or once it is graded.`}</p>
      )}
    </div>
  );
}

export function DiscussionView({ slug }: { slug: string }) {
  const demo = useDemo();
  const accessCheck = useAccess(slug);
  const course = demo.getCourse(slug);
  const staff = demo.realRole === "admin" || demo.realRole === "course_manager" || (demo.realRole === "instructor" && course?.instructorId === demo.viewerId);
  const access = staff ? { ok: true as const } : accessCheck;
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [reply, setReply] = useState<Record<string, string>>({});
  const threads = demo.posts.filter((post) => post.courseSlug === slug);
  if (!course) return <Missing />;
  if (!access.ok) {
    return (
      <div className="wrap py-6">
        <Gate slug={slug} reason={access.reason} />
      </div>
    );
  }
  return (
    <div className="wrap py-6 stack">
      <p className="text-sm font-semibold">
        <Link href={`/learn/${slug}`}>{course.title}</Link>
      </p>
      <h1 className="text-3xl">Course discussion</h1>
      <p className="hint">Course learners and assigned staff can participate.</p>
      <form
        className="card stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim() || !body.trim()) return;
          demo.addPost(slug, title.trim(), body.trim());
          setTitle("");
          setBody("");
        }}
      >
        <h2>{staff ? "Start a discussion" : "Ask a question"}</h2>
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
        </label>
        <label className="field">
          <span>Question</span>
          <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} />
        </label>
        <button className="btn btn-primary" type="submit">
          {staff ? "Start discussion" : "Post question"}
        </button>
      </form>
      {threads.map((post) => (
        <article key={post.id} className="card stack">
          <h2>{post.title}</h2>
          <p className="text-sm text-muted">
            {demo.names[post.authorId] ?? "Learner"} · {formatDate(post.createdAt)}
          </p>
          <p>{post.body}</p>
          <ul className="stack">
            {post.replies.map((item) => (
              <li key={item.id} className="rounded-[10px] bg-cloud p-3">
                <p className="text-sm font-semibold">{demo.names[item.authorId] ?? "Learner"}</p>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              const text = reply[post.id]?.trim();
              if (!text) return;
              demo.addReply(post.id, text);
              setReply((current) => ({ ...current, [post.id]: "" }));
            }}
          >
            <label className="field">
              <span>Reply</span>
              <textarea value={reply[post.id] ?? ""} onChange={(event) => setReply((current) => ({ ...current, [post.id]: event.target.value }))} />
            </label>
            <button className="btn btn-secondary" type="submit">
              Reply
            </button>
          </form>
        </article>
      ))}
    </div>
  );
}

export function CohortView({ slug }: { slug: string }) {
  const demo = useDemo();
  const course = demo.getCourse(slug);
  const cohorts = demo.cohorts.filter((item) => item.courseSlug === slug);
  return (
    <div className="wrap py-6 stack">
      <h1 className="text-3xl">{course?.title ?? "Cohort"}</h1>
      {cohorts.length ? <section className="card stack">
        <h2 className="text-lg font-bold">Your cohort</h2>
        {cohorts.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2"><span>{item.name}</span><span className="badge badge-muted">{item.status}</span></div>)}
        <Link className="btn btn-primary self-start" href="/student/cohorts">View timetable</Link>
      </section> : <p className="hint">No cohort enrolment is linked to this course yet.</p>}
      <Link className="btn btn-secondary self-start" href={course ? `/learn/${slug}` : "/catalogue"}>Back to the course</Link>
    </div>
  );
}

function LessonVideo({ lessonId, email, hasVideo, minutes }: { lessonId: string; email: string; hasVideo: boolean; minutes?: number }) {
  const demo = useDemo();
  const [quality, setQuality] = useState<"480" | "720">("480");
  const [url, setUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!hasVideo) return;
    let live = true;
    demo.playback(lessonId, quality).then((result) => {
      if (!live) return;
      if (result.ok && result.url) setUrl(result.url);
      else setUrl(null);
      if (!result.ok) setNote(result.error);
    });
    return () => {
      live = false;
    };
  }, [demo, hasVideo, lessonId, quality]);
  if (!hasVideo && !minutes) return null;
  return (
    <section className="stack" aria-label="Lesson video">
      <div className="player">
        <p className="watermark watermark-a" aria-hidden="true">
          {email}
        </p>
        <p className="watermark watermark-b" aria-hidden="true">
          {email}
        </p>
        {url ? (
          <video className="h-full w-full" src={url} controls playsInline preload="none" />
        ) : (
          <div className="player-ui">
            <p className="max-w-xs text-sm text-white">
              {hasVideo ? note || "Preparing the video." : "No video file is attached yet. The lesson text is the main material."}
            </p>
          </div>
        )}
      </div>
      {hasVideo ? (
        <label className="field max-w-xs">
          <span>Quality</span>
          <select value={quality} onChange={(event) => setQuality(event.target.value as "480" | "720")}>
            <option value="480">480p</option>
            <option value="720">720p</option>
          </select>
        </label>
      ) : null}
      <p className="hint">Playback starts at 480p. {videoNote}</p>
    </section>
  );
}

function LockCountdown({ until }: { until: string }) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => {
      const left = new Date(until).getTime() - Date.now();
      if (left <= 0) {
        setLabel("The lock has ended. Refresh to try again.");
        return;
      }
      const hours = Math.floor(left / 3600000);
      const minutes = Math.floor((left % 3600000) / 60000);
      setLabel(`${hours} hours ${minutes} minutes remaining`);
    };
    tick();
    const timer = window.setInterval(tick, 30000);
    return () => window.clearInterval(timer);
  }, [until]);
  return <p>{label}</p>;
}

function Missing({ label = "Not found" }: { label?: string }) {
  return (
    <div className="wrap py-10">
      <h1 className="text-3xl">{label}</h1>
      <Link className="btn btn-primary mt-4" href="/catalogue">
        Browse courses
      </Link>
    </div>
  );
}
