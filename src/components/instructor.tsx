"use client";

import { CohortBanner, PriceNote } from "@/components/bits";
import { StatusBadge, Workspace } from "@/components/shell";
import { CreateCourseForm } from "@/components/compose";
import { SPLIT } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { formatWhen, naira } from "@/lib/format";
import { progressPercent } from "@/lib/learning";
import Link from "next/link";
import { useState } from "react";

function progressFor(studentId: string, slug: string, completedByUser: Record<string, string[]>, curricula: Parameters<typeof progressPercent>[2]) {
  return progressPercent(slug, completedByUser[studentId] ?? [], curricula);
}

export function MyCourses() {
  const demo = useDemo();
  const mine = demo.courses.filter((course) => course.instructorId === demo.viewerId);
  return (
    <Workspace title="My courses" lede="Courses you create stay in draft until an administrator publishes them.">
      <CreateCourseForm canPublish={false} />
      <ul className="stack">
        {mine.map((course) => (
          <li key={course.slug} className="card stack">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={demo.courseStatus[course.slug]} />
              {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)} example</span>}
            </div>
            <h2>{course.title}</h2>
            <p className="hint">{course.owner === "leenkonnect" ? "Leenkonnect course" : "Outside instructor"} · {demo.users.find((user) => user.id === course.instructorId)?.name}</p>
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
  const course = demo.getCourse(slug);
  const [summary, setSummary] = useState(demo.courseEdits[slug]?.summary || course?.summary || "");
  const [title, setTitle] = useState("");
  const modules = demo.curricula[slug] ?? [];
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [moduleTitles, setModuleTitles] = useState<Record<string, string>>({});
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [newModuleWeek, setNewModuleWeek] = useState(String(Math.max(0, ...modules.map((item) => item.week)) + 1));
  if (!course) return <Workspace title="Course not found"><p>That course is not available.</p></Workspace>;
  const status = demo.courseStatus[slug];
  return (
    <Workspace title="Course builder" lede={course.title}>
      <div className="stack">
        <p>
          Status <StatusBadge status={status} />
        </p>
        <form
          className="card stack"
          onSubmit={(event) => {
            event.preventDefault();
            demo.editCourse(slug, summary);
            setNote("Summary saved.");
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
        <section className="card stack">
          <h2>Course card image</h2>
          {course.imageUrl ? <img src={course.imageUrl} alt={course.title + " course cover"} className="max-h-56 w-full rounded-xl object-cover" /> : <p className="hint">No course image uploaded yet.</p>}
          <form className="flex flex-wrap items-center gap-2" onSubmit={async (event) => {
            event.preventDefault();
            const input = event.currentTarget.elements.namedItem("courseImage");
            const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
            if (!file) { setNote("Choose an image first."); return; }
            const result = await demo.uploadCourseImage(slug, file);
            setNote(result.ok ? "Course image uploaded." : result.error);
          }}>
            <input name="courseImage" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Course card image" />
            <button className="btn btn-secondary" type="submit">Upload course image</button>
          </form>
          <p className="hint">Use JPG, PNG or WebP, up to 5 MB.</p>
        </section>
        <section className="stack">
          <h2 className="text-2xl">Modules and lessons</h2>
          <form className="card stack" onSubmit={async (event) => {
            event.preventDefault();
            const result = await demo.createModule(slug, newModuleTitle.trim(), Number(newModuleWeek));
            setNote(result.ok ? "Module created." : result.error);
            if (result.ok) { setNewModuleTitle(""); setNewModuleWeek(String(Number(newModuleWeek) + 1)); }
          }}>
            <h3>Add a module / week</h3>
            <label className="field">
              <span>Module title</span>
              <input value={newModuleTitle} onChange={(event) => setNewModuleTitle(event.target.value)} placeholder="e.g. Network fundamentals" required minLength={2} />
            </label>
            <label className="field">
              <span>Week number</span>
              <input type="number" min={1} max={52} value={newModuleWeek} onChange={(event) => setNewModuleWeek(event.target.value)} required />
            </label>
            <button className="btn btn-secondary" type="submit">Add module</button>
          </form>
          {modules.map((mod) => (
            <article key={mod.id} className="card stack">
              <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
                event.preventDefault();
                const value = (moduleTitles[mod.id] ?? mod.title).trim();
                const result = await demo.renameModule(slug, mod.id, value);
                setNote(result.ok ? "Module title updated." : result.error);
              }}>
                <label className="field min-w-0 flex-1">
                  <span>Week {mod.week} module title</span>
                  <input value={moduleTitles[mod.id] ?? mod.title} onChange={(event) => setModuleTitles((current) => ({ ...current, [mod.id]: event.target.value }))} maxLength={80} />
                </label>
                <button className="btn btn-secondary" type="submit">Save title</button>
              </form>
              <ul className="mt-2 grid">
                {mod.lessons.map((lesson) => (
                  <li key={lesson.id} className="grid gap-2 py-2 sm:grid-cols-[1fr_auto] sm:items-center">
                    <span>
                      {lesson.title} <span className="text-sm text-muted">{lesson.hasVideo ? "Video attached" : lesson.kind}</span>
                    </span>
                    <form
                      className="flex flex-wrap items-center gap-2"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const input = event.currentTarget.elements.namedItem("file");
                        const chosen = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
                        if (!chosen) return;
                        const result = await demo.uploadVideo(lesson.id, chosen);
                        setNote(result.ok ? "Video stored." : result.error);
                      }}
                    >
                      <input name="file" type="file" accept="video/*" aria-label={`Video for ${lesson.title}`} />
                      <button className="btn btn-secondary" type="submit">
                        Upload video
                      </button>
                    </form>
                    <details className="sm:col-span-2">
                      <summary className="cursor-pointer py-2 font-semibold">Lab guide (optional)</summary>
                      <form className="card stack" onSubmit={async (event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        const result = await demo.saveLabGuide(lesson.id, String(data.get("labTitle") ?? ""), String(data.get("labSteps") ?? ""));
                        setNote(result.ok ? "Lab guide saved to this lesson." : result.error);
                      }}>
                        <label className="field">
                          <span>Practical title</span>
                          <input name="labTitle" defaultValue={lesson.lab?.title ?? ""} placeholder="e.g. Configure a secure workstation" />
                        </label>
                        <label className="field">
                          <span>Guided practical steps (one step per line)</span>
                          <textarea name="labSteps" rows={5} defaultValue={lesson.lab?.steps.join("\n") ?? ""} placeholder={"Prepare the environment\nComplete the practical task\nCapture evidence and explain the result"} />
                        </label>
                        <button className="btn btn-secondary" type="submit">Save lab guide</button>
                      </form>
                    </details>
                    <details className="sm:col-span-2">
                      <summary className="cursor-pointer py-2 font-semibold">Lesson documents and downloads</summary>
                      {lesson.resources.length ? <ul className="bullets">{lesson.resources.map((resource) => <li key={resource.id}><a href={"/api/lesson-resources/" + resource.id}>{resource.title} · {resource.fileName}</a></li>)}</ul> : <p className="hint">No documents uploaded for this lesson.</p>}
                      <form className="card stack" onSubmit={async (event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        const input = event.currentTarget.elements.namedItem("resourceFile");
                        const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
                        if (!file) { setNote("Choose a document first."); return; }
                        const result = await demo.uploadLessonResource(lesson.id, file, String(data.get("resourceTitle") ?? ""));
                        setNote(result.ok ? "Lesson document uploaded." : result.error);
                      }}>
                        <label className="field">
                          <span>Document title</span>
                          <input name="resourceTitle" placeholder="e.g. Lab worksheet or lesson notes" />
                        </label>
                        <label className="field">
                          <span>Document file</span>
                          <input name="resourceFile" type="file" accept=".pdf,.txt,.doc,.docx,.ppt,.pptx,.xls,.xlsx" />
                        </label>
                        <p className="hint">PDF, Word, PowerPoint, Excel or text · up to 10 MB.</p>
                        <button className="btn btn-secondary" type="submit">Upload document</button>
                      </form>
                    </details>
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
              setNote("Lesson added.");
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
          <h2>Course resources</h2>
          <p>Upload the course cover above and add lesson videos beside each lesson. Structured lab guides, practical activities and course documents are being added to the course builder.</p>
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
  const course = demo.getCourse(slug);
  const courseQuizzes = demo.quizList.filter((quiz) => quiz.courseSlug === slug);
  const courseTasks = demo.assignments.filter((item) => item.courseSlug === slug);
  const [quizId, setQuizId] = useState(courseQuizzes[0]?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [kind, setKind] = useState<"multiple_choice" | "true_false">("multiple_choice");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizPassMark, setQuizPassMark] = useState("70");
  const [quizLesson, setQuizLesson] = useState("");
  const [note, setNote] = useState("");
  const [workTitle, setWorkTitle] = useState("");
  const [workInstructions, setWorkInstructions] = useState("");
  const [workKind, setWorkKind] = useState<"assignment" | "lab" | "capstone">("assignment");
  const [workModule, setWorkModule] = useState(demo.curricula[slug]?.[0]?.id ?? "");
  const [dueDays, setDueDays] = useState("14");
  if (!course) return <Workspace title="Course not found"><p>Missing course.</p></Workspace>;
  return (
    <Workspace title="Assessments and practical work" lede={course.title}>
      <div className="stack">
        <p>Pass mark is fixed at 70% for this prototype. The late rule is 10% per day, and nothing is accepted after 3 days.</p>
        <section className="card stack">
          <h2>Create a quiz</h2>
          <p className="hint">Create a course-wide quiz or attach it to a specific lesson. Objective questions are automatically graded.</p>
          <form className="stack" onSubmit={async (event) => {
            event.preventDefault();
            const result = await demo.createQuiz(slug, quizTitle.trim(), Number(quizPassMark), quizLesson || undefined);
            if (result.ok) { setQuizId(result.id); setQuizTitle(""); setNote("Quiz created. Add its questions below."); }
            else setNote(result.error);
          }}>
            <label className="field">
              <span>Quiz title</span>
              <input value={quizTitle} onChange={(event) => setQuizTitle(event.target.value)} minLength={3} required />
            </label>
            <label className="field">
              <span>Attach to lesson (optional)</span>
              <select value={quizLesson} onChange={(event) => setQuizLesson(event.target.value)}>
                <option value="">Course-wide quiz</option>
                {(demo.curricula[slug] ?? []).flatMap((mod) => mod.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{mod.title} — {lesson.title}</option>))}
              </select>
            </label>
            <label className="field">
              <span>Pass mark (%)</span>
              <input type="number" min={1} max={100} value={quizPassMark} onChange={(event) => setQuizPassMark(event.target.value)} required />
            </label>
            <button className="btn btn-primary" type="submit">Create quiz</button>
          </form>
        </section>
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
          <h2 className="text-2xl">Assignments, guided labs and capstones</h2>
          {courseTasks.map((item) => (
            <article key={item.id} className="card stack">
              <h3>{item.title}</h3>
              <p className="hint">{item.kind === "lab" ? "Guided practical lab" : item.kind === "capstone" ? "End-of-course capstone" : "Module assignment"} · {item.moduleId ? demo.curricula[slug]?.find((mod) => mod.id === item.moduleId)?.title ?? "Module" : "End of course"}</p>
              <p>Due {item.due ? formatWhen(item.due) : "after enrolment"}</p>
              <ul className="bullets">
                {item.instructions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="hint">Learners can send text and a file. Resubmission is allowed inside the late window.</p>
            </article>
          ))}
          <form className="card stack" onSubmit={async (event) => {
            event.preventDefault();
            if (!workTitle.trim() || !workInstructions.trim()) return;
            const result = await demo.addTask(slug, workTitle.trim(), workInstructions.trim(), Number(dueDays), workKind === "capstone" ? undefined : workModule, workKind);
            setNote(result.ok ? "Practical work added to the course." : result.error);
            if (result.ok) { setWorkTitle(""); setWorkInstructions(""); }
          }}>
            <h3>Add practical work</h3>
            <label className="field">
              <span>Type</span>
              <select value={workKind} onChange={(event) => setWorkKind(event.target.value as "assignment" | "lab" | "capstone")}>
                <option value="assignment">Assignment — mini project for a module</option>
                <option value="lab">Guided lab — practical activity with instructor review</option>
                <option value="capstone">Capstone — final end-of-course project</option>
              </select>
            </label>
            {workKind !== "capstone" ? <label className="field">
              <span>Module</span>
              <select value={workModule} onChange={(event) => setWorkModule(event.target.value)} required>
                {(demo.curricula[slug] ?? []).map((mod) => <option key={mod.id} value={mod.id}>{mod.title}</option>)}
              </select>
            </label> : <p className="hint">Capstones are listed at the end of the course.</p>}
            <label className="field">
              <span>Title</span>
              <input value={workTitle} onChange={(event) => setWorkTitle(event.target.value)} required minLength={3} />
            </label>
            <label className="field">
              <span>Instructions and expected submission (one item per line)</span>
              <textarea value={workInstructions} onChange={(event) => setWorkInstructions(event.target.value)} rows={5} required />
            </label>
            <label className="field">
              <span>Days after enrolment to submit</span>
              <input type="number" min={1} max={365} value={dueDays} onChange={(event) => setDueDays(event.target.value)} required />
            </label>
            <button className="btn btn-primary" type="submit">Add practical work</button>
          </form>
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
          const assignment = demo.getAssignment(item.assignmentId);
          return (
            <li key={item.id} className="card stack">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={item.status} />
              </div>
              <h2>{assignment?.title}</h2>
              <p>
                {demo.names[item.studentId]} · {demo.getCourse(assignment?.courseSlug ?? "")?.title}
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
  const assignment = demo.getAssignment(submission.assignmentId);
  const latest = submission.attempts.at(-1);
  return (
    <Workspace title="Grade submission" lede={assignment?.title}>
      <div className="stack">
        <p>
          {demo.names[submission.studentId]} · <StatusBadge status={submission.status} />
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
    const course = demo.getCourse(item.courseSlug);
    return course?.instructorId === demo.viewerId;
  });
  return (
    <Workspace title="Students and progress" lede="Ada’s bar follows lessons she has marked complete. Other rows are sample progress.">
      <ul className="stack">
        {rows.map((item) => (
          <li key={item.id} className="card stack">
            <h2>{demo.names[item.studentId]}</h2>
            <p>{demo.getCourse(item.courseSlug)?.title}</p>
            <p className="font-semibold">{progressFor(item.studentId, item.courseSlug, demo.progressByUser, demo.curricula)}% of lessons</p>
            <Link href={`/instructor/students/${item.studentId}`}>Open record</Link>
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function StudentRecord({ id }: { id: string }) {
  const demo = useDemo();
  const person = demo.users.find((user) => user.id === id);
  const enrolments = demo.enrolments.filter((item) => item.studentId === id);
  const work = demo.submissions.filter((item) => item.studentId === id);
  if (!person) return <Workspace title="Student not found"><p>Unknown sample learner.</p></Workspace>;
  return (
    <Workspace title={person.name} lede={`${person.email} · ${person.location} · ${person.status}`}>
      <div className="stack">
        {enrolments.map((item) => (
          <article key={item.id} className="card">
            <h2>{demo.getCourse(item.courseSlug)?.title}</h2>
            <p>
              {progressFor(id, item.courseSlug, demo.progressByUser, demo.curricula)}% · {item.access} · {item.status}
            </p>
          </article>
        ))}
        <h2 className="text-2xl">Submissions</h2>
        {work.length === 0 ? <p>No submission in the sample.</p> : null}
        {work.map((item) => (
          <article key={item.id} className="card">
            <StatusBadge status={item.status} />
            <p className="mt-2">{demo.getAssignment(item.assignmentId)?.title}</p>
            <Link href={`/instructor/submissions/${item.id}`}>Review</Link>
          </article>
        ))}
      </div>
    </Workspace>
  );
}

export function CohortList({ manage = false }: { manage?: boolean }) {
  return (
    <Workspace title={manage ? "Cohorts" : "Cohorts"} lede="Cohort courses are not open yet.">
      <CohortBanner />
    </Workspace>
  );
}

export function CohortDesk({ id }: { id: string }) {
  return (
    <Workspace title="Cohort">
      <CohortBanner />
      <p className="mt-4">There is no cohort {id}. Cohort courses are not open yet.</p>
    </Workspace>
  );
}

export function Earnings() {
  const demo = useDemo();
  const sales = demo.transactions.filter((item) => item.kind === "course" && (item.status === "paid" || item.status === "refunded"));
  const gross = sales.filter((item) => item.status === "paid").reduce((sum, item) => sum + item.amountNaira, 0);
  const instructorShare = sales.filter((item) => item.status === "paid").reduce((sum, item) => sum + item.instructorShare, 0);
  const platformShare = sales.filter((item) => item.status === "paid").reduce((sum, item) => sum + item.platformShare, 0);
  return (
    <Workspace title="Earnings" lede="Individual course purchases only. 70% is recorded for the instructor and 30% for SkillKonnect. Subscriptions are not split.">
      <div className="stack">
        <PriceNote />
        <section className="grid gap-3 sm:grid-cols-3">
          <article className="card">
            <h2 className="text-base">Gross</h2>
            <p className="font-display text-3xl">{naira(gross)}</p>
          </article>
          <article className="card">
            <h2 className="text-base">Instructor {SPLIT.instructorPercent}%</h2>
            <p className="font-display text-3xl">{naira(instructorShare)}</p>
          </article>
          <article className="card">
            <h2 className="text-base">SkillKonnect {SPLIT.platformPercent}%</h2>
            <p className="font-display text-3xl">{naira(platformShare)}</p>
          </article>
        </section>
        <section className="card stack">
          <h2>Instructor payout status</h2>
          <p className="hint">Payouts become eligible 7 days after a learner earns a course-completion certificate. They are processed monthly, with a ₦5,000 minimum balance.</p>
          {demo.payouts.length === 0 ? <p>No payouts have been processed yet.</p> : null}
          {demo.payouts.map((item) => (
            <article key={item.id} className="border-t pt-3">
              <p><strong>{naira(item.grossAmount)}</strong> · {item.status}</p>
              <p className="hint">Transfer {naira(item.transferAmount)} · fee {naira(item.transferFee)} · {item.reference}</p>
              {item.failureReason ? <p className="error">{item.failureReason}</p> : null}
            </article>
          ))}
          <Link className="btn btn-secondary" href="/profile">Manage payout bank account</Link>
        </section>
        {demo.earnings.length > 0 ? (
          <section className="card stack">
            <h2>Course earnings ledger</h2>
            {demo.earnings.map((item) => (
              <div key={item.id} className="border-t pt-3">
                <p><strong>{item.description}</strong> · {naira(item.amountNaira)}</p>
                <p className="hint">{item.status} {item.eligibleOn ? "· eligible from " + formatWhen(item.eligibleOn) : "· awaiting course completion"}</p>
                {item.rejectionReason ? <p className="error">{item.rejectionReason}</p> : null}
              </div>
            ))}
          </section>
        ) : null}
        {sales.length === 0 ? <p>No course payments yet. Free enrolments pay nothing.</p> : null}
        <ul className="stack">
          {sales.map((item) => (
            <li key={item.id} className="card">
              <p className="font-semibold">{item.description}</p>
              <p>
                Gross {naira(item.amountNaira)} · instructor {naira(item.instructorShare)} · platform {naira(item.platformShare)} · {item.status}
              </p>
              <p className="hint">
                {item.reference} · {item.mode === "simulated" ? "Simulated. No money moved." : "Flutterwave"}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Workspace>
  );
}
