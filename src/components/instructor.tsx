"use client";

import { CohortBanner, PriceNote } from "@/components/bits";
import { StatusBadge, Workspace } from "@/components/shell";
import { CreateCourseForm } from "@/components/compose";
import { SPLIT } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { formatDate, formatWhen, naira } from "@/lib/format";
import { progressPercent } from "@/lib/learning";
import Link from "next/link";
import { useState } from "react";

function progressFor(studentId: string, slug: string, completedByUser: Record<string, string[]>, curricula: Parameters<typeof progressPercent>[2]) {
  return progressPercent(slug, completedByUser[studentId] ?? [], curricula);
}

export function MyCourses() {
  const demo = useDemo();
  const mine = demo.courses.filter((course) => course.instructorId === demo.viewerId);
  const mySlugs = new Set(mine.map((course) => course.slug));
  const learnerRows = demo.enrolments.filter((item) => mySlugs.has(item.courseSlug) && item.status !== "refunded");
  const learnerCount = new Set(learnerRows.map((item) => item.studentId)).size;
  const myAssignments = demo.assignments.filter((item) => mySlugs.has(item.courseSlug));
  const myAssignmentIds = new Set(myAssignments.map((item) => item.id));
  const reviewCount = demo.submissions.filter((item) => myAssignmentIds.has(item.assignmentId) && ["submitted", "under_review"].includes(item.status)).length;
  const publishedCount = mine.filter((item) => demo.courseStatus[item.slug] === "published").length;
  return (
    <Workspace title="My courses" lede="Manage your courses, learners and submitted work."><div className="mb-4"><div className="flex flex-wrap gap-2"><Link className="btn btn-secondary" href="/instructor/cohorts">My cohorts and sessions</Link><Link className="btn btn-secondary" href="/instructor/portfolio">Portfolio reviews</Link></div></div>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Teaching overview">
        <article className="card stack"><p className="text-sm text-muted">My courses</p><p className="font-display text-2xl font-bold">{mine.length}</p></article>
        <article className="card stack"><p className="text-sm text-muted">Published</p><p className="font-display text-2xl font-bold">{publishedCount}</p></article>
        <article className="card stack"><p className="text-sm text-muted">Learners</p><p className="font-display text-2xl font-bold">{learnerCount}</p></article>
        <article className="card stack"><p className="text-sm text-muted">To review</p><p className="font-display text-2xl font-bold">{reviewCount}</p></article>
      </section>
      <section className="card stack">
        <h2 className="text-lg">Teaching workspace</h2>
        <div className="flex flex-wrap gap-2">
          <Link className="btn btn-primary" href="/instructor/submissions">Review submissions{reviewCount ? ` (${reviewCount})` : ""}</Link>
          <Link className="btn btn-secondary" href="/instructor/students">View learners</Link>
          <Link className="btn btn-secondary" href="/instructor/cohorts">My cohorts</Link>
          <Link className="btn btn-secondary" href="/instructor/earnings">Earnings</Link>
          <Link className="btn btn-secondary" href="/instructor/portfolio">Portfolio reviews</Link>
        </div>
      </section>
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
            <p className="text-sm text-muted">{course.enrolledCount} {course.enrolledCount === 1 ? "student" : "students"} enrolled</p>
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
  const [uploading, setUploading] = useState("");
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
            setUploading("Course image is uploading…"); setNote("Your image is being uploaded. Please keep this page open.");
            const result = await demo.uploadCourseImage(slug, file);
            setUploading(""); setNote(result.ok ? "✓ Course image uploaded successfully." : "Upload failed: " + result.error);
          }}>
            <input name="courseImage" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Course card image" />
            <button className="btn btn-secondary" type="submit" disabled={Boolean(uploading)}>{uploading ? "Uploading…" : "Upload course image"}</button>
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
                        setUploading("Video is uploading…"); setNote("Your video is being uploaded. Large videos may take a few minutes. Please keep this page open.");
                        const result = await demo.uploadVideo(lesson.id, chosen);
                        setUploading(""); setNote(result.ok ? "✓ Video uploaded successfully." : "Upload failed: " + result.error);
                      }}
                    >
                      <input name="file" type="file" accept="video/*" aria-label={`Video for ${lesson.title}`} />
                      <button className="btn btn-secondary" type="submit" disabled={Boolean(uploading)}>
                        {uploading ? "Uploading…" : "Upload video"}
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
                        setUploading("Document is uploading…"); setNote("Your document is being uploaded. Please keep this page open.");
                        const result = await demo.uploadLessonResource(lesson.id, file, String(data.get("resourceTitle") ?? ""));
                        setUploading(""); setNote(result.ok ? "✓ Lesson document uploaded successfully." : "Upload failed: " + result.error);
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
                        <button className="btn btn-secondary" type="submit" disabled={Boolean(uploading)}>{uploading ? "Uploading…" : "Upload document"}</button>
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
        {uploading ? <p className="notice" role="status" aria-live="polite">{uploading}</p> : null}
        {note ? <p role="status" aria-live="polite">{note}</p> : null}
      </div>
    </Workspace>
  );
}

type ImportedQuestion = { prompt: string; kind: "multiple_choice" | "true_false"; correctId: string; choices: { id: string; text: string }[]; explanation?: string };
type ImportedTask = { title: string; instructions: string; dueDays: number; moduleId?: string; kind: "assignment" | "lab" | "capstone" };
function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) { if (ch === "\r" && text[i + 1] === "\n") i += 1; row.push(cell.trim()); cell = ""; if (row.some(Boolean)) rows.push(row); row = []; }
    else cell += ch;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); return rows;
}
function csvColumnMap(header: string[]) { return Object.fromEntries(header.map((value, index) => [value.trim().toLowerCase().replace(/[^a-z0-9]/g, ""), index])); }

export function AssessmentBuilder({ slug }: { slug: string }) {
  const demo = useDemo();
  const course = demo.getCourse(slug);
  const courseQuizzes = demo.quizList.filter((quiz) => quiz.courseSlug === slug);
  const courseTasks = demo.assignments.filter((item) => item.courseSlug === slug);
  const modules = demo.curricula[slug] ?? [];
  const [quizId, setQuizId] = useState(courseQuizzes[0]?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [kind, setKind] = useState<"multiple_choice" | "true_false">("multiple_choice");
  const [choices, setChoices] = useState([{ id: "a", text: "Option A" }, { id: "b", text: "Option B" }, { id: "c", text: "Option C" }, { id: "d", text: "Option D" }]);
  const [correctId, setCorrectId] = useState("a");
  const [explanation, setExplanation] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizPassMark, setQuizPassMark] = useState("70");
  const [quizLesson, setQuizLesson] = useState("");
  const [note, setNote] = useState("");
  const [workTitle, setWorkTitle] = useState("");
  const [workInstructions, setWorkInstructions] = useState("");
  const [workKind, setWorkKind] = useState<"assignment" | "lab" | "capstone">("assignment");
  const [workModule, setWorkModule] = useState(modules[0]?.id ?? "");
  const [dueDays, setDueDays] = useState("14");
  const [questionImport, setQuestionImport] = useState<ImportedQuestion[]>([]);
  const [taskImport, setTaskImport] = useState<ImportedTask[]>([]);
  const [importError, setImportError] = useState("");
  if (!course) return <Workspace title="Course not found"><p>Missing course.</p></Workspace>;
  const resetChoices = (next: "multiple_choice" | "true_false") => {
    setKind(next);
    if (next === "true_false") { setChoices([{ id: "true", text: "True" }, { id: "false", text: "False" }]); setCorrectId("true"); }
    else { setChoices([{ id: "a", text: "Option A" }, { id: "b", text: "Option B" }, { id: "c", text: "Option C" }, { id: "d", text: "Option D" }]); setCorrectId("a"); }
  };
  const readQuestionCsv = async (file: File) => {
    setImportError(""); setQuestionImport([]);
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) throw new Error("The CSV needs a header row and at least one question.");
      const columns = csvColumnMap(rows[0]); const get = (row: string[], key: string) => row[columns[key] ?? -1] ?? "";
      const parsed = rows.slice(1).map((row, index): ImportedQuestion => {
        const rawType = get(row, "type").toLowerCase().replace(/[^a-z]/g, "");
        const qkind = rawType === "tf" || rawType === "truefalse" ? "true_false" : rawType === "mcq" || rawType === "multiplechoice" ? "multiple_choice" : "";
        const question = get(row, "question");
        if (!qkind || question.length < 5) throw new Error("Row " + (index + 2) + ": provide a valid type and question.");
        if (qkind === "true_false") {
          const answer = get(row, "correctanswer").toLowerCase();
          if (answer !== "true" && answer !== "false") throw new Error("Row " + (index + 2) + ": correctAnswer must be True or False.");
          return { prompt: question, kind: qkind, choices: [{ id: "true", text: "True" }, { id: "false", text: "False" }], correctId: answer, explanation: get(row, "explanation") };
        }
        const letters = ["a", "b", "c", "d"];
        const choices = ["optiona", "optionb", "optionc", "optiond"].map((key, i) => ({ id: letters[i], text: get(row, key) })).filter((choice) => choice.text);
        if (choices.length < 2) throw new Error("Row " + (index + 2) + ": MCQ needs at least two options.");
        const answer = get(row, "correctanswer").trim().toLowerCase();
        const selected = choices.find((choice) => choice.id === answer) ?? choices.find((choice) => choice.text.toLowerCase() === answer);
        if (!selected) throw new Error("Row " + (index + 2) + ": correctAnswer must be A/B/C/D or match an option.");
        return { prompt: question, kind: qkind, choices, correctId: selected.id, explanation: get(row, "explanation") };
      });
      setQuestionImport(parsed);
    } catch (error) { setImportError(error instanceof Error ? error.message : "Could not read this CSV."); }
  };
  const readTaskCsv = async (file: File) => {
    setImportError(""); setTaskImport([]);
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) throw new Error("The CSV needs a header row and at least one task.");
      const columns = csvColumnMap(rows[0]); const get = (row: string[], key: string) => row[columns[key] ?? -1] ?? "";
      const parsed = rows.slice(1).map((row, index): ImportedTask => {
        const title = get(row, "title"); const rawKind = get(row, "kind").toLowerCase();
        const taskKind = rawKind === "lab" || rawKind === "capstone" ? rawKind : rawKind === "assignment" || !rawKind ? "assignment" : "";
        const moduleTitle = get(row, "moduletitle"); const matchedModule = modules.find((item) => item.title.trim().toLowerCase() === moduleTitle.trim().toLowerCase());
        const days = Number(get(row, "duedays") || "14"); const instructions = get(row, "instructions").replace(/\\n/g, "\n");
        if (title.trim().length < 3 || !taskKind || !instructions.trim() || !Number.isInteger(days) || days < 1 || days > 365) throw new Error("Row " + (index + 2) + ": check title, kind, instructions and dueDays (1–365).");
        if (taskKind !== "capstone" && !matchedModule) throw new Error("Row " + (index + 2) + ": moduleTitle must exactly match a module in this course.");
        return { title, kind: taskKind, moduleId: matchedModule?.id, instructions, dueDays: days };
      });
      setTaskImport(parsed);
    } catch (error) { setImportError(error instanceof Error ? error.message : "Could not read this CSV."); }
  };
  const questionTemplate = "type,question,optionA,optionB,optionC,optionD,correctAnswer,explanation\nmultiple_choice,What does CPU stand for?,Central Processing Unit,Computer Personal Unit,Central Program Utility,Control Processing Unit,A,The CPU executes instructions.\ntrue_false,HTML is a programming language.,,,,,False,HTML is a markup language.";
  const taskTemplate = "title,kind,moduleTitle,instructions,dueDays\nBuild a simple website,assignment,Module 1,Create a responsive homepage and submit source code.,14\nFinal portfolio,capstone,,Build and submit your portfolio.,21";
  return (
    <Workspace title="Assessments and practical work" lede={course.title}>
      <div className="stack">
        <p>Pass marks are set per quiz. Objective questions are automatically graded; practical work is reviewed by an instructor.</p>
        <section className="card stack">
          <h2>Create a quiz</h2>
          <p className="hint">Create a course-wide quiz or attach it to a specific lesson.</p>
          <form className="stack" onSubmit={async (event) => {
            event.preventDefault();
            const result = await demo.createQuiz(slug, quizTitle.trim(), Number(quizPassMark), quizLesson || undefined);
            if (result.ok) { setQuizId(result.id); setQuizTitle(""); setNote("Quiz created. Add questions below."); } else setNote(result.error);
          }}>
            <label className="field"><span>Quiz title</span><input value={quizTitle} onChange={(event) => setQuizTitle(event.target.value)} minLength={3} required /></label>
            <label className="field"><span>Attach to lesson (optional)</span><select value={quizLesson} onChange={(event) => setQuizLesson(event.target.value)}><option value="">Course-wide quiz</option>{modules.flatMap((mod) => mod.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{mod.title} — {lesson.title}</option>))}</select></label>
            <label className="field"><span>Pass mark (%)</span><input type="number" min={1} max={100} value={quizPassMark} onChange={(event) => setQuizPassMark(event.target.value)} required /></label>
            <button className="btn btn-primary" type="submit">Create quiz</button>
          </form>
        </section>
        <section className="stack">
          <h2 className="text-2xl">Quizzes</h2>
          {courseQuizzes.length === 0 ? <p>No quiz on this course yet.</p> : null}
          {courseQuizzes.map((quiz) => <article key={quiz.id} className="card stack"><h3>{quiz.title}</h3><p className="hint">{quiz.questions.length} questions · pass mark {quiz.passMark}%</p><ul className="grid">{quiz.questions.map((question) => <li key={question.id}>{question.prompt}</li>)}</ul></article>)}
          {courseQuizzes.length > 0 ? (
            <form className="card stack" onSubmit={async (event) => {
              event.preventDefault();
              const result = await demo.addQuestion(quizId, { prompt, kind, choices, correctId, explanation });
              setNote(result.ok ? "Question added to the quiz." : result.error);
              if (result.ok) { setPrompt(""); setExplanation(""); }
            }}>
              <h3>Add a question</h3>
              <label className="field"><span>Quiz</span><select value={quizId} onChange={(event) => setQuizId(event.target.value)}>{courseQuizzes.map((quiz) => <option key={quiz.id} value={quiz.id}>{quiz.title}</option>)}</select></label>
              <label className="field"><span>Type</span><select value={kind} onChange={(event) => resetChoices(event.target.value as "multiple_choice" | "true_false")}><option value="multiple_choice">Multiple choice</option><option value="true_false">True or false</option></select></label>
              <label className="field"><span>Question</span><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} minLength={5} required /></label>
              <div className="stack"><h4>Answer options</h4>{choices.map((choice) => <div key={choice.id} className="grid gap-2 sm:grid-cols-[1fr_auto]"><label className="field"><span>Option {choice.id.toUpperCase()}</span><input value={choice.text} disabled={kind === "true_false"} onChange={(event) => setChoices((old) => old.map((item) => item.id === choice.id ? { ...item, text: event.target.value } : item))} required /></label><label className="flex items-center gap-2"><input type="radio" name="correct-answer" checked={correctId === choice.id} onChange={() => setCorrectId(choice.id)} /> Correct answer</label></div>)}
                {kind === "multiple_choice" && choices.length < 6 ? <button type="button" className="btn btn-secondary w-fit" onClick={() => { const id = ["a","b","c","d","e","f"][choices.length]; setChoices([...choices,{id,text:""}]); }}>Add option</button> : null}
                {kind === "multiple_choice" && choices.length > 2 ? <button type="button" className="btn btn-secondary w-fit" onClick={() => { const next = choices.slice(0,-1); setChoices(next); if (!next.some((item) => item.id === correctId)) setCorrectId(next[0].id); }}>Remove last option</button> : null}
              </div>
              <label className="field"><span>Explanation (optional)</span><textarea value={explanation} onChange={(event) => setExplanation(event.target.value)} rows={2} /></label>
              <button className="btn btn-primary" type="submit" disabled={!quizId}>Add question</button>
            </form>
          ) : null}
          <section className="card stack">
            <h3>Import quiz questions in bulk</h3>
            <p className="hint">Prepare a spreadsheet and export it as CSV. Columns: type, question, optionA–optionD, correctAnswer, explanation. Use A/B/C/D for MCQ answers and True/False for T/F. Imports are validated before saving.</p>
            <a className="btn btn-secondary w-fit" href={"data:text/csv;charset=utf-8," + encodeURIComponent(questionTemplate)} download="skillkonnect-quiz-template.csv">Download quiz CSV template</a>
            <label className="field"><span>Quiz</span><select value={quizId} onChange={(event) => setQuizId(event.target.value)}>{courseQuizzes.map((quiz) => <option key={quiz.id} value={quiz.id}>{quiz.title}</option>)}</select></label>
            <input type="file" accept=".csv,text/csv" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readQuestionCsv(file); }} />
            {questionImport.length ? <><p>{questionImport.length} questions ready to import. Preview:</p><ul className="grid">{questionImport.slice(0, 5).map((item, index) => <li key={index}>{index + 1}. {item.prompt} · {item.kind === "true_false" ? "True/False" : "MCQ"} · Correct: {item.choices.find((choice) => choice.id === item.correctId)?.text}</li>)}</ul></> : null}
            <button className="btn btn-primary w-fit" type="button" disabled={!questionImport.length || !quizId} onClick={async () => { const result = await demo.importQuestions(quizId, questionImport); setNote(result.ok ? result.count + " questions imported." : result.error); if (result.ok) setQuestionImport([]); }}>Import questions</button>
          </section>
        </section>
        <section className="stack">
          <h2 className="text-2xl">Assignments, guided labs and capstones</h2>
          {courseTasks.map((item) => <article key={item.id} className="card stack"><h3>{item.title}</h3><p className="hint">{item.kind === "lab" ? "Guided practical lab" : item.kind === "capstone" ? "End-of-course capstone" : "Module assignment"} · {item.moduleId ? modules.find((mod) => mod.id === item.moduleId)?.title ?? "Module" : "End of course"}</p><p>Due {item.due ? formatWhen(item.due) : "after enrolment"}</p><ul className="bullets">{item.instructions.map((line) => <li key={line}>{line}</li>)}</ul></article>)}
          <form className="card stack" onSubmit={async (event) => {
            event.preventDefault();
            const result = await demo.addTask(slug, workTitle.trim(), workInstructions.trim(), Number(dueDays), workKind === "capstone" ? undefined : workModule, workKind);
            setNote(result.ok ? "Practical work added to the course." : result.error);
            if (result.ok) { setWorkTitle(""); setWorkInstructions(""); }
          }}>
            <h3>Add practical work</h3>
            <label className="field"><span>Type</span><select value={workKind} onChange={(event) => setWorkKind(event.target.value as "assignment" | "lab" | "capstone")}><option value="assignment">Assignment — module project</option><option value="lab">Guided lab — practical activity</option><option value="capstone">Capstone — final project</option></select></label>
            {workKind !== "capstone" ? <label className="field"><span>Module</span><select value={workModule} onChange={(event) => setWorkModule(event.target.value)} required>{modules.map((mod) => <option key={mod.id} value={mod.id}>{mod.title}</option>)}</select></label> : <p className="hint">Capstones are listed at the end of the course.</p>}
            <label className="field"><span>Title</span><input value={workTitle} onChange={(event) => setWorkTitle(event.target.value)} required minLength={3} /></label>
            <label className="field"><span>Instructions (one item per line)</span><textarea value={workInstructions} onChange={(event) => setWorkInstructions(event.target.value)} rows={5} required /></label>
            <label className="field"><span>Days after enrolment to submit</span><input type="number" min={1} max={365} value={dueDays} onChange={(event) => setDueDays(event.target.value)} required /></label>
            <button className="btn btn-primary" type="submit">Add practical work</button>
          </form>
          <section className="card stack">
            <h3>Import assignments and practical work in bulk</h3>
            <p className="hint">CSV columns: title, kind, moduleTitle, instructions, dueDays. Kind is assignment, lab or capstone. Module title must exactly match a course module; leave blank for capstones.</p>
            <a className="btn btn-secondary w-fit" href={"data:text/csv;charset=utf-8," + encodeURIComponent(taskTemplate)} download="skillkonnect-assignments-template.csv">Download assignments CSV template</a>
            <input type="file" accept=".csv,text/csv" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readTaskCsv(file); }} />
            {taskImport.length ? <><p>{taskImport.length} tasks ready to import. Preview:</p><ul className="grid">{taskImport.slice(0, 5).map((item, index) => <li key={index}>{index + 1}. {item.title} · {item.kind} · {modules.find((mod) => mod.id === item.moduleId)?.title ?? "End of course"}</li>)}</ul></> : null}
            <button className="btn btn-primary w-fit" type="button" disabled={!taskImport.length} onClick={async () => { const result = await demo.importTasks(slug, taskImport); setNote(result.ok ? result.count + " tasks imported." : result.error); if (result.ok) setTaskImport([]); }}>Import tasks</button>
          </section>
        </section>
        {importError ? <p role="alert">{importError}</p> : null}
        {note ? <p role="status">{note}</p> : null}
      </div>
    </Workspace>
  );
}

export function SubmissionQueue() {
  const demo = useDemo();
  const [filter, setFilter] = useState("all");
  const rows = demo.submissions.filter((item) => filter === "all" || item.status === filter);
  const queueHref = demo.role === "course_manager" ? "/manage/submissions" : "/instructor/submissions";
  return (
    <Workspace title="Assignment and lab submissions" lede={demo.role === "course_manager" ? "Review work submitted by learners in cohorts assigned to you." : "Review assignments and guided lab work submitted by learners on your courses."}>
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
              <p className="text-sm text-muted">{assignment?.kind === "lab" ? "Guided lab" : assignment?.kind === "capstone" ? "Capstone" : "Assignment"}</p>
              <p>{demo.names[item.studentId]} · {demo.getCourse(assignment?.courseSlug ?? "")?.title}</p>
              <Link className="btn btn-primary" href={`${queueHref}/${item.id}`}>Review and grade</Link>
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
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  if (!submission) return <Workspace title="Submission not found"><p>It may have been cleared or you may not manage the cohort that owns this submission.</p><Link className="btn btn-secondary" href={demo.role === "course_manager" ? "/manage/submissions" : "/instructor/submissions"}>Back to submissions</Link></Workspace>;
  const assignment = demo.getAssignment(submission.assignmentId);
  const latest = submission.attempts.at(-1);
  return (
    <Workspace title={assignment?.kind === "lab" ? "Grade guided lab" : "Grade assignment"} lede={assignment?.title}>
      <div className="stack">
        <Link className="text-sm font-semibold text-link" href={demo.role === "course_manager" ? "/manage/submissions" : "/instructor/submissions"}>← Back to submissions</Link>
        <p>{demo.names[submission.studentId]} · {demo.getCourse(assignment?.courseSlug ?? "")?.title} · <StatusBadge status={submission.status} /></p>
        {assignment?.objective ? <p>{assignment.objective}</p> : null}
        {assignment?.instructions?.length ? <ul className="bullets">{assignment.instructions.map((line) => <li key={line}>{line}</li>)}</ul> : null}
        {latest ? (
          <article className="card stack">
            <p>{latest.text || "No written response supplied."}</p>
            {latest.fileName ? <p className="hint"><a href={`/api/files/${latest.id}`}>Download {latest.fileName}</a></p> : null}
            {latest.linkUrl ? <p className="hint"><a href={latest.linkUrl} target="_blank" rel="noreferrer">Open submitted link</a></p> : null}
            {latest.daysLate > 0 ? <p>{latest.daysLate} days late · {latest.penaltyPercent}% penalty will apply to the mark you enter.</p> : <p>On time.</p>}
          </article>
        ) : null}
        <form
          className="card stack"
          onSubmit={async (event) => {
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
            setSaving(true);
            const result = await demo.gradeSubmission(id, "graded", feedback.trim(), mark);
            setSaving(false);
            setError(result.ok ? "" : result.error);
            setNotice(result.ok ? "Grade saved and learner notified." : "");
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
          {notice ? <p className="notice" role="status">{notice}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save grade"}
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={saving}
              onClick={async () => {
                if (!feedback.trim()) {
                  setError("Say what should change.");
                  return;
                }
                setSaving(true);
                const result = await demo.gradeSubmission(id, "revision_requested", feedback.trim());
                setSaving(false);
                setError(result.ok ? "" : result.error);
                setNotice(result.ok ? "Revision requested and learner notified." : "");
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
    <Workspace title={manage ? "Cohorts" : "Cohorts"} lede="Cohort assignments and upcoming sessions are available in the cohort workspace.">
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
  const vatCollected = sales.filter((item) => item.status === "paid").reduce((sum, item) => sum + item.vatNaira, 0);
  const platformCommission = platformShare - vatCollected;
  const instructorCourses = demo.courses.filter((course) => course.instructorId === demo.viewerId);
  const instructorRating = instructorCourses[0]?.instructorRating ?? 0;
  const instructorRatingCount = instructorCourses[0]?.instructorRatingCount ?? 0;
  return (
    <Workspace title="Earnings" lede="Course purchases split at checkout: 70% of net price to the instructor and 30% commission plus applicable VAT to SkillKonnect. Subscriptions are not split.">
      <div className="stack">
        <PriceNote />
        <p className="hint">Your instructor rating: {instructorRatingCount > 0 ? `★ ${instructorRating.toFixed(1)}/5 from ${instructorRatingCount} verified course ratings` : "No ratings yet"}</p>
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
            <h2 className="text-base">SkillKonnect commission ({SPLIT.platformPercent}%)</h2>
            <p className="font-display text-3xl">{naira(platformCommission)}</p>
          </article>
          <article className="card">
            <h2 className="text-base">Course VAT</h2>
            <p className="font-display text-3xl">{naira(vatCollected)}</p>
          </article>
        </section>
        <section className="card stack">
          <h2>Direct instructor settlement</h2>
          <p>For new eligible course purchases, Flutterwave applies the 70% instructor / 30% SkillKonnect split during checkout. Your share is sent to your registered bank account according to the Flutterwave settlement cycle. The recorded instructor share is before Flutterwave processing fees, 7.5% VAT on the transaction fee, and any applicable stamp duty. SkillKonnect does not hold or manually release these new earnings.</p>
          <p className="hint">Flutterwave settlement account: <strong>{demo.profile.payoutSubaccountReady ? "Configured" : "Not configured"}</strong>. {demo.profile.payoutSubaccountReady ? "Keep your bank details up to date." : "Add and verify your bank details. Direct settlement activation depends on Flutterwave marketplace approval."}</p>
          <Link className="btn btn-secondary" href="/profile">Manage settlement bank account</Link>
          {demo.payouts.length > 0 ? (
            <details className="border-t pt-3">
              <summary className="cursor-pointer font-semibold">Historical manual payouts</summary>
              {demo.payouts.map((item) => (
                <article key={item.id} className="border-t pt-3">
                  <p><strong>{naira(item.grossAmount)}</strong> · {item.status} · {formatDate(item.date)}</p>
                  <p className="hint">Transfer {naira(item.transferAmount)} · fee {naira(item.transferFee)} · {item.reference}</p>
                  {item.failureReason ? <p className="error">{item.failureReason}</p> : null}
                </article>
              ))}
            </details>
          ) : null}
        </section>
        {demo.earnings.length > 0 ? (
          <section className="card stack">
            <h2>Historical earnings awaiting manual settlement</h2>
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
                Gross {naira(item.amountNaira)} · instructor {naira(item.instructorShare)} · SkillKonnect commission {naira(item.platformShare - item.vatNaira)} · VAT {naira(item.vatNaira)} · {item.status}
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
