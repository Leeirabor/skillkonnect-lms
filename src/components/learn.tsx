"use client";

import { BulletList, CohortBanner, Locked, Progress } from "@/components/bits";
import {
  assignments,
  curricula,
  findLesson,
  getAssignment,
  getCourse,
  getQuiz,
  lateRule,
  refunds,
  studentNames,
  videoNote,
} from "@/data/mock-data";
import { actorId, useDemo } from "@/lib/demo-store";
import { daysLate, formatDate, formatWhen, latePenalty, naira, recordedGrade } from "@/lib/format";
import { canAccessLesson, nextLesson, progressPercent } from "@/lib/learning";
import Link from "next/link";
import { useMemo, useState } from "react";

function useAccess(slug: string) {
  const demo = useDemo();
  const suspended = demo.users.find((user) => user.id === "ada")?.status === "suspended";
  return canAccessLesson({
    role: demo.role,
    signedIn: demo.signedIn,
    slug,
    enrolments: demo.enrolments,
    suspended: Boolean(suspended),
  });
}

function Gate({ slug, reason }: { slug: string; reason?: string }) {
  const course = getCourse(slug);
  if (reason === "suspended") {
    return (
      <Locked
        title="This sample account is suspended"
        body="A suspended account cannot open lessons. An administrator can set Ada Okafor back to active on the users screen."
        href="/admin/users"
        action="Open users"
      />
    );
  }
  if (reason === "signed-out") {
    return <Locked title="Sign in to study" body="Sign-in is simulated. It does not create an account." href="/login" action="Log in" />;
  }
  const paid = (course?.priceNaira ?? 0) > 0;
  return (
    <Locked
      title={paid ? "Buy this course to open the lessons" : "Enrol to open the lessons"}
      body={paid ? `Lifetime access after a successful payment. Example price ${naira(course?.priceNaira ?? 0)}. ${refunds.selfPaced}` : "This course is free. Enrolment does not take a payment."}
      href={paid ? `/checkout?kind=course&slug=${slug}` : `/courses/${slug}`}
      action={paid ? "Go to checkout" : "Back to the course"}
    />
  );
}

function Outline({ slug }: { slug: string }) {
  const demo = useDemo();
  const modules = curricula[slug] ?? [];
  const extras = demo.extras.filter((item) => item.courseSlug === slug);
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
                  <Link className="flex min-h-11 items-center justify-between gap-2 py-1" href={`/learn/${slug}/${lesson.id}`}>
                    <span>{lesson.title}</span>
                    <span className="text-sm text-muted">{done ? "Done" : lesson.kind}</span>
                  </Link>
                </li>
              );
            })}
            {extras
              .filter((item) => item.moduleId === mod.id)
              .map((item) => (
                <li key={item.id}>
                  <Link className="flex min-h-11 items-center py-1" href={`/learn/${slug}/${item.id}`}>
                    {item.title} <span className="ml-2 text-sm text-muted">New</span>
                  </Link>
                </li>
              ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}

export function CourseHome({ slug }: { slug: string }) {
  const demo = useDemo();
  const course = getCourse(slug);
  const access = useAccess(slug);
  if (!course) return <Missing />;
  const progress = progressPercent(slug, demo.completed);
  const next = nextLesson(slug, demo.completed);
  const mine = assignments.filter((item) => item.courseSlug === slug);
  const cohort = demo.enrolments.find((item) => item.studentId === "ada" && item.courseSlug === slug)?.cohortId;

  return (
    <div className="wrap py-6 stack">
      <p className="text-sm font-semibold">
        <Link href="/student">Dashboard</Link> · {course.title}
      </p>
      <h1 className="text-3xl">{course.title}</h1>
      {demo.role !== "student" ? <p className="notice">Staff preview. Learners need an enrolment.</p> : null}
      {!access.ok ? <Gate slug={slug} reason={access.reason} /> : null}
      <Progress value={progress} />
      {next ? (
        <Link className="btn btn-primary" href={`/learn/${slug}/${next.lesson.id}`}>
          Continue: {next.lesson.title}
        </Link>
      ) : (
        <p className="notice">Every lesson in the sample outline is marked complete.</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link className="card" href={`/learn/${slug}/discussion`}>
          <h2>Course discussion</h2>
          <p className="hint mt-1">Questions and replies for people on this course.</p>
        </Link>
        {cohort ? (
          <Link className="card" href={`/learn/${slug}/cohort`}>
            <h2>Cohort timetable</h2>
            <p className="hint mt-1">Phase 2. Live session, attendance and announcements.</p>
          </Link>
        ) : null}
      </div>
      <section className="stack">
        <h2 className="text-2xl">Assignments</h2>
        {mine.map((item) => {
          const submission = demo.submissions.find((row) => row.assignmentId === item.id && row.studentId === "ada");
          return (
            <Link key={item.id} className="card" href={`/learn/${slug}/assignment/${item.id}`}>
              <span className="font-semibold">{item.title}</span>
              <span className="mt-1 block text-sm text-muted">Due {formatWhen(item.due)} · {submission?.status.replaceAll("_", " ") ?? "Not started"}</span>
            </Link>
          );
        })}
      </section>
      <Outline slug={slug} />
    </div>
  );
}

export function Player({ slug, lessonId }: { slug: string; lessonId: string }) {
  const demo = useDemo();
  const access = useAccess(slug);
  const course = getCourse(slug);
  const found = findLesson(slug, lessonId);
  const extra = demo.extras.find((item) => item.id === lessonId && item.courseSlug === slug);
  const [quality, setQuality] = useState<"480p" | "720p">("480p");
  const [playing, setPlaying] = useState(false);
  const ids = useMemo(() => {
    const base = (curricula[slug] ?? []).flatMap((mod) => mod.lessons.map((lesson) => lesson.id));
    const more = demo.extras.filter((item) => item.courseSlug === slug).map((item) => item.id);
    return [...base, ...more];
  }, [demo.extras, slug]);
  const index = ids.indexOf(lessonId);

  if (!course) return <Missing />;
  if (!found && !extra) {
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
        <h1 className="text-3xl">{found?.lesson.title ?? extra?.title}</h1>
        <Gate slug={slug} reason={access.reason} />
      </div>
    );
  }

  const lesson = found?.lesson;
  const done = lesson ? demo.completed.includes(lesson.id) : false;
  const prev = index > 0 ? ids[index - 1] : undefined;
  const next = index >= 0 && index < ids.length - 1 ? ids[index + 1] : undefined;

  return (
    <div className="wrap py-6">
      <p className="text-sm font-semibold">
        <Link href={`/learn/${slug}`}>{course.title}</Link>
        {found ? ` · Week ${found.module.week}` : " · Added lesson"}
      </p>
      <div className="learn-layout mt-4">
        <article className="stack min-w-0">
          <h1 className="text-3xl">{lesson?.title ?? extra?.title}</h1>
          {lesson ? <p className="lede">{lesson.objective}</p> : <p>This lesson was added in the course builder. It is stored only in this browser.</p>}
          {demo.role !== "student" ? <p className="notice">Staff preview.</p> : null}
          {lesson?.videoMinutes ? (
            <section className="stack" aria-label="Video placeholder">
              <div className={`player ${playing ? "is-playing" : ""}`}>
                <p className="watermark watermark-a" aria-hidden="true">
                  {demo.profile.email}
                </p>
                <p className="watermark watermark-b" aria-hidden="true">
                  {demo.profile.email}
                </p>
                <div className="player-ui">
                  <p className="max-w-[16rem] text-sm text-white">Video placeholder · {lesson.videoMinutes} min · no file is loaded</p>
                  <div>
                    <div className="mb-2 h-1.5 rounded-full bg-white/30">
                      <div className="playhead rounded-full" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" className="btn btn-on-dark px-3" aria-pressed={playing} onClick={() => setPlaying((value) => !value)}>
                        {playing ? "Pause" : "Play"}
                      </button>
                      <label className="flex items-center gap-2 text-sm text-white">
                        Quality
                        <select
                          className="h-11 w-auto bg-white text-navy"
                          value={quality}
                          onChange={(event) => setQuality(event.target.value as "480p" | "720p")}
                        >
                          <option value="480p">480p</option>
                          <option value="720p">720p</option>
                        </select>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
              <p className="hint" role="status">
                Playback quality is {quality}. {videoNote}
              </p>
            </section>
          ) : null}
          {lesson?.paragraphs.map((paragraph) => (
            <p key={paragraph} className="prose-measure">
              {paragraph}
            </p>
          ))}
          {lesson?.lab ? (
            <section className="card stack">
              <h2>Lab guide</h2>
              <p>{lesson.lab.title}</p>
              <ol className="bullets" style={{ listStyle: "decimal" }}>
                {lesson.lab.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <a className="btn btn-secondary" href={lesson.lab.file} download>
                Download lab guide
              </a>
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
  const quiz = getQuiz(quizId);
  const extras = demo.extraQuestions.filter((question) => question.quizId === quizId);
  const questions = [...(quiz?.questions ?? []), ...extras];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const saved = demo.quizzes[quizId];

  if (!quiz) return <Missing label="Quiz not found" />;
  if (!access.ok) {
    return (
      <div className="wrap py-6">
        <Gate slug={slug} reason={access.reason} />
      </div>
    );
  }

  if (saved) {
    return (
      <div className="wrap py-6 stack">
        <p className="text-sm font-semibold">
          <Link href={`/learn/${slug}`}>Back to the course</Link>
        </p>
        <h1 className="text-3xl">{quiz.title}</h1>
        <div className={saved.passed ? "notice" : "notice notice-bad"} role="status">
          <p className="font-display text-2xl font-bold">{saved.passed ? "Pass" : "Fail"}</p>
          <p>
            {saved.correct} of {saved.total} correct · {saved.scorePercent}%. The pass mark is {quiz.passMark}%.
          </p>
        </div>
        <ol className="stack">
          {questions.map((question, index) => {
            const picked = saved.answers[question.id];
            const correct = picked === question.correctId;
            return (
              <li key={question.id} className="card">
                <p className="font-semibold">
                  {index + 1}. {question.prompt}
                </p>
                <p className={correct ? "mt-1" : "error mt-1"}>{correct ? "Correct" : "Not the best answer"}</p>
                <p className="hint mt-1">{question.explanation}</p>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setStep(0);
            setAnswers({});
            demo.retakeQuiz(quizId);
          }}
        >
          Retake quiz
        </button>
      </div>
    );
  }

  const question = questions[step];
  const last = step === questions.length - 1;

  return (
    <div className="wrap py-6 stack">
      <p className="text-sm font-semibold">
        <Link href={`/learn/${slug}`}>Back to the course</Link>
      </p>
      <h1 className="text-3xl">{quiz.title}</h1>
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
  const assignment = getAssignment(assignmentId);
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const submission = demo.submissions.find((item) => item.assignmentId === assignmentId && item.studentId === "ada");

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
  const canResubmit = !submission || submission.status === "revision_requested" || submission.status === "graded" || submission.status === "not_started";

  return (
    <div className="wrap py-6 stack">
      <p className="text-sm font-semibold">
        <Link href={`/learn/${slug}`}>Back to the course</Link>
      </p>
      <h1 className="text-3xl">{assignment.title}</h1>
      <p>{assignment.objective}</p>
      <p className="font-semibold">Status: {(submission?.status ?? "not_started").replaceAll("_", " ")}</p>
      <p>Due {formatWhen(assignment.due)} WAT. Prototype clock: 15 Dec 2026, 12:00.</p>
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
                {attempt.fileName ? <p className="hint">File name recorded: {attempt.fileName}. The file itself is not uploaded.</p> : null}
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
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim() && !fileName) {
              setError("Add a written answer or choose a file. Both are accepted.");
              return;
            }
            const result = demo.submitAssignment(assignmentId, text.trim(), fileName || undefined);
            if (result === "closed") setError("The late window has closed, so this was not saved.");
            else {
              setError("");
              setText("");
              setFileName("");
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
            <input
              type="file"
              onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
            />
            <span className="hint">Only the file name is kept in this prototype.</span>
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
        <p className="hint">This attempt is {submission?.status.replaceAll("_", " ")}. You can resubmit after a revision request, or once it is graded.</p>
      )}
    </div>
  );
}

export function DiscussionView({ slug }: { slug: string }) {
  const demo = useDemo();
  const access = useAccess(slug);
  const course = getCourse(slug);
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
  const author = actorId(demo.role);
  return (
    <div className="wrap py-6 stack">
      <p className="text-sm font-semibold">
        <Link href={`/learn/${slug}`}>{course.title}</Link>
      </p>
      <h1 className="text-3xl">Course discussion</h1>
      <p className="hint">Only people on this course. The general community is on WhatsApp, not here.</p>
      <form
        className="card stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim() || !body.trim()) return;
          demo.addPost(slug, title.trim(), body.trim(), author);
          setTitle("");
          setBody("");
        }}
      >
        <h2>Ask a question</h2>
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
        </label>
        <label className="field">
          <span>Question</span>
          <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={1000} />
        </label>
        <button className="btn btn-primary" type="submit">
          Post
        </button>
      </form>
      {threads.map((post) => (
        <article key={post.id} className="card stack">
          <h2>{post.title}</h2>
          <p className="text-sm text-muted">
            {studentNames[post.authorId] ?? post.authorId} · {formatDate(post.createdAt)}
          </p>
          <p>{post.body}</p>
          <ul className="stack">
            {post.replies.map((item) => (
              <li key={item.id} className="rounded-[10px] bg-cloud p-3">
                <p className="text-sm font-semibold">{studentNames[item.authorId] ?? item.authorId}</p>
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
              demo.addReply(post.id, text, author);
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
  const access = useAccess(slug);
  const course = getCourse(slug);
  const enrolment = demo.enrolments.find((item) => item.studentId === "ada" && item.courseSlug === slug && item.status !== "refunded");
  const cohort = demo.cohorts.find((item) => item.id === enrolment?.cohortId) ?? demo.cohorts.find((item) => item.courseSlug === slug);
  if (!course || !cohort) return <Missing label="No cohort on this course" />;
  if (!access.ok) {
    return (
      <div className="wrap py-6">
        <Gate slug={slug} reason={access.reason} />
      </div>
    );
  }
  const rows = demo.attendance.filter((row) => row.cohortId === cohort.id && row.studentId === "ada");
  return (
    <div className="wrap py-6 stack">
      <CohortBanner />
      <h1 className="text-3xl">
        {course.title} · {cohort.name}
      </h1>
      <p>
        {formatDate(cohort.start)} to {formatDate(cohort.end)}. One active cohort per course. Times are WAT.
      </p>
      <section className="card stack">
        <h2>Live session</h2>
        <p>The room link is a placeholder. Nothing is scheduled for real, and no video call opens from here.</p>
        <p className="font-semibold">Next listed session: Thursday 17 Dec 2026, 18:00–20:00 WAT.</p>
      </section>
      <section className="stack">
        <h2 className="text-2xl">Timetable</h2>
        {cohort.sessions.map((session) => (
          <article key={session.id} className="card">
            <h3>
              Week {session.week} · {session.title}
            </h3>
            <p className="hint">
              {formatWhen(session.date)} · {session.start}–{session.end} WAT
            </p>
            <ul className="bullets mt-2">
              {session.agenda.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
      <section className="card stack">
        <h2>Your attendance</h2>
        {rows.length === 0 ? <p>No attendance row for this seat yet.</p> : null}
        <ul className="stack">
          {rows.map((row) => {
            const session = cohort.sessions.find((item) => item.id === row.sessionId);
            return (
              <li key={row.id} className="flex items-center justify-between gap-3">
                <span>{session?.title}</span>
                <span className="badge badge-muted">{row.mark.replaceAll("_", " ")}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="stack">
        <h2 className="text-2xl">Announcements</h2>
        {cohort.announcements.map((item) => (
          <article key={item.id} className="card">
            <h3>{item.title}</h3>
            <p className="hint">{formatDate(item.date)}</p>
            <p className="mt-2">{item.body}</p>
          </article>
        ))}
      </section>
    </div>
  );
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
