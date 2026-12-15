"use client";

import {
  applications,
  attendance,
  auditLog,
  cohorts,
  courses,
  enrolments,
  getAssignment,
  getCourse,
  getQuiz,
  initialCompleted,
  posts,
  submissions,
  subscriptions,
  supportRequests,
  transactions,
  users,
  type ApplicationStatus,
  type AppUser,
  type Attendance,
  type AttendanceMark,
  type AuditEntry,
  type Cohort,
  type CourseStatus,
  type Enrolment,
  type InstructorApplication,
  type PlanId,
  type Post,
  type Question,
  type QuizAttempt,
  type Role,
  type Submission,
  type SubmissionStatus,
  type Subscription,
  type SupportRequest,
  type SupportStatus,
  type Transaction,
} from "@/data/mock-data";
import { daysLate, latePenalty, uid } from "@/lib/format";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";

const STORAGE_KEY = "skillkonnect-prototype-v1";

export type Profile = {
  name: string;
  email: string;
  phone: string;
  city: string;
  goal: string;
  productUpdates: boolean;
  assignmentReminders: boolean;
};

type ExtraLesson = { id: string; courseSlug: string; moduleId: string; title: string };
type ExtraQuestion = Question & { quizId: string };

type State = {
  role: Role;
  signedIn: boolean;
  profile: Profile;
  completed: string[];
  quizzes: Record<string, QuizAttempt>;
  submissions: Submission[];
  posts: Post[];
  enrolments: Enrolment[];
  subscriptions: Subscription[];
  transactions: Transaction[];
  courseStatus: Record<string, CourseStatus>;
  applications: InstructorApplication[];
  support: SupportRequest[];
  users: AppUser[];
  audit: AuditEntry[];
  extras: ExtraLesson[];
  courseEdits: Record<string, { summary?: string }>;
  attendance: Attendance[];
  cohorts: Cohort[];
  extraQuestions: ExtraQuestion[];
};

type CheckoutInput = {
  kind: "course" | "subscription";
  result: "success" | "fail";
  slug?: string;
  planId?: PlanId;
};

function score(quizId: string, answers: Record<string, string>, at: string): QuizAttempt {
  const quiz = getQuiz(quizId);
  const questions = quiz?.questions ?? [];
  const correct = questions.filter((question) => answers[question.id] === question.correctId).length;
  const total = questions.length || 1;
  const scorePercent = Math.round((correct / total) * 100);
  return {
    quizId,
    answers,
    correct,
    total: questions.length,
    scorePercent,
    passed: scorePercent >= (quiz?.passMark ?? 70),
    at,
  };
}

function seededAttempt(quizId: string, missLast: boolean): QuizAttempt {
  const quiz = getQuiz(quizId);
  const answers: Record<string, string> = {};
  quiz?.questions.forEach((question, index) => {
    const wrong = question.choices.find((choice) => choice.id !== question.correctId);
    const miss = missLast && index === (quiz.questions.length - 1);
    answers[question.id] = miss && wrong ? wrong.id : question.correctId;
  });
  return score(quizId, answers, "2026-11-25T12:00:00+01:00");
}

function freshState(): State {
  return {
    role: "student",
    signedIn: true,
    profile: {
      name: "Ada Okafor",
      email: "ada.okafor@example.com",
      phone: "0800 000 0000",
      city: "Lagos",
      goal: "Move into a junior IT support role.",
      productUpdates: true,
      assignmentReminders: true,
    },
    completed: [...initialCompleted],
    quizzes: {
      "it-week-1": seededAttempt("it-week-1", true),
      "cy-week-1": seededAttempt("cy-week-1", true),
    },
    submissions: structuredClone(submissions),
    posts: structuredClone(posts),
    enrolments: structuredClone(enrolments),
    subscriptions: structuredClone(subscriptions),
    transactions: structuredClone(transactions),
    courseStatus: Object.fromEntries(courses.map((course) => [course.slug, course.status])),
    applications: structuredClone(applications),
    support: structuredClone(supportRequests),
    users: structuredClone(users),
    audit: structuredClone(auditLog),
    extras: [],
    courseEdits: {},
    attendance: structuredClone(attendance),
    cohorts: structuredClone(cohorts),
    extraQuestions: [],
  };
}

type Action =
  | { type: "hydrate"; state: State }
  | { type: "reset" }
  | { type: "role"; role: Role }
  | { type: "signedIn"; value: boolean }
  | { type: "profile"; profile: Profile }
  | { type: "complete"; lessonId: string }
  | { type: "quiz"; attempt: QuizAttempt }
  | { type: "clear-quiz"; quizId: string }
  | { type: "enrol"; slug: string; cohortId?: string }
  | { type: "set-cohort"; slug: string; cohortId: string }
  | { type: "checkout"; input: CheckoutInput; reference: string }
  | { type: "cancel-sub" }
  | { type: "submit"; assignmentId: string; text: string; fileName?: string }
  | { type: "grade"; id: string; decision: "graded" | "revision_requested"; grade?: number; feedback: string }
  | { type: "post"; courseSlug: string; title: string; body: string; authorId: string }
  | { type: "reply"; postId: string; body: string; authorId: string }
  | { type: "status"; slug: string; status: CourseStatus }
  | { type: "edit-course"; slug: string; summary: string }
  | { type: "extra-lesson"; lesson: ExtraLesson }
  | { type: "extra-question"; question: ExtraQuestion }
  | { type: "application"; id: string; status: ApplicationStatus; note: string }
  | { type: "add-application"; application: State["applications"][number] }
  | { type: "support"; id: string; status: SupportStatus }
  | { type: "add-support"; request: State["support"][number] }
  | { type: "user"; id: string; role?: State["users"][number]["role"]; status?: State["users"][number]["status"] }
  | { type: "attendance"; id: string; mark: AttendanceMark }
  | { type: "announce"; cohortId: string; title: string; body: string }
  | { type: "add-cohort"; name: string; courseSlug: string }
  | { type: "refund"; id: string }
  | { type: "audit"; action: string; target: string; actor: string };

function withAudit(state: State, actor: string, action: string, target: string): State["audit"] {
  return [{ id: uid("aud"), at: "2026-12-15T12:05:00+01:00", actor, action, target }, ...state.audit];
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "reset":
      return freshState();
    case "role":
      return { ...state, role: action.role, signedIn: true };
    case "signedIn":
      return { ...state, signedIn: action.value };
    case "profile":
      return {
        ...state,
        profile: action.profile,
        users: state.users.map((user) =>
          user.id === "ada" ? { ...user, name: action.profile.name, email: action.profile.email } : user,
        ),
      };
    case "complete": {
      const completed = state.completed.includes(action.lessonId)
        ? state.completed.filter((id) => id !== action.lessonId)
        : [...state.completed, action.lessonId];
      return { ...state, completed };
    }
    case "quiz":
      return { ...state, quizzes: { ...state.quizzes, [action.attempt.quizId]: action.attempt } };
    case "clear-quiz": {
      const quizzes = { ...state.quizzes };
      delete quizzes[action.quizId];
      return { ...state, quizzes };
    }
    case "set-cohort":
      return {
        ...state,
        enrolments: state.enrolments.map((item) =>
          item.studentId === "ada" && item.courseSlug === action.slug && item.status === "active"
            ? { ...item, cohortId: action.cohortId }
            : item,
        ),
        audit: withAudit(state, "Ada Okafor", "Joined cohort", action.cohortId),
      };
    case "enrol": {
      if (state.enrolments.some((item) => item.studentId === "ada" && item.courseSlug === action.slug && item.status !== "refunded")) {
        return state;
      }
      return {
        ...state,
        enrolments: [
          {
            id: uid("enr"),
            studentId: "ada",
            courseSlug: action.slug,
            access: action.cohortId ? "cohort" : "free",
            status: "active",
            startedOn: "2026-12-15T12:00:00+01:00",
            cohortId: action.cohortId,
          },
          ...state.enrolments,
        ],
        transactions: [
          {
            id: uid("txn"),
            studentId: "ada",
            description: getCourse(action.slug)?.title ?? action.slug,
            amountNaira: 0,
            status: "free",
            reference: `FREE-SAMPLE-${uid("r")}`,
            date: "2026-12-15T12:00:00+01:00",
            kind: "free_enrolment",
            courseSlug: action.slug,
          },
          ...state.transactions,
        ],
        audit: withAudit(state, "Ada Okafor", "Enrolled", action.slug),
      };
    }
    case "checkout": {
      const { input, reference } = action;
      const course = input.slug ? getCourse(input.slug) : undefined;
      const amount = input.kind === "course" ? course?.priceNaira ?? 0 : input.planId === "annual" ? 18000 : 2000;
      const description =
        input.kind === "course" ? course?.title ?? "Course" : input.planId === "annual" ? "SkillKonnect annual subscription" : "SkillKonnect monthly subscription";
      const failed = input.result === "fail";
      const transaction = {
        id: uid("txn"),
        studentId: "ada",
        description,
        amountNaira: amount,
        status: failed ? "failed" : "paid",
        reference,
        date: "2026-12-15T12:00:00+01:00",
        kind: input.kind === "course" ? "course" : "subscription",
        courseSlug: input.slug,
        refundHint: failed ? undefined : input.kind === "course" ? "eligible" : "billing_error",
      } as State["transactions"][number];
      let next: State = { ...state, transactions: [transaction, ...state.transactions] };
      if (!failed && input.kind === "course" && input.slug) {
        const already = state.enrolments.some((item) => item.studentId === "ada" && item.courseSlug === input.slug && item.status !== "refunded");
        if (!already) {
          next = {
            ...next,
            enrolments: [
              {
                id: uid("enr"),
                studentId: "ada",
                courseSlug: input.slug,
                access: "purchase",
                status: "active",
                startedOn: "2026-12-15T12:00:00+01:00",
              },
              ...next.enrolments,
            ],
          };
        }
      }
      if (!failed && input.kind === "subscription" && input.planId) {
        next = {
          ...next,
          subscriptions: [
            {
              id: uid("sub"),
              studentId: "ada",
              planId: input.planId,
              status: "active",
              startedOn: "2026-12-15T12:00:00+01:00",
              renewsOn: input.planId === "annual" ? "2027-12-15T12:00:00+01:00" : "2027-01-15T12:00:00+01:00",
            },
            ...next.subscriptions.filter((item) => item.studentId !== "ada"),
          ],
        };
      }
      next.audit = withAudit(state, "Paystack sample", failed ? "Payment failed" : "Payment succeeded", reference);
      return next;
    }
    case "cancel-sub":
      return {
        ...state,
        subscriptions: state.subscriptions.map((item) =>
          item.studentId === "ada" && item.status === "active" ? { ...item, status: "cancels_at_period_end" } : item,
        ),
        audit: withAudit(state, "Ada Okafor", "Cancelled renewal", "Subscription"),
      };
    case "submit": {
      const assignment = getAssignment(action.assignmentId);
      const late = assignment ? daysLate(assignment.due) : 0;
      const penalty = latePenalty(late);
      if (!penalty.accepted) return state;
      const attempt = {
        id: uid("att"),
        submittedAt: "2026-12-15T12:00:00+01:00",
        text: action.text,
        fileName: action.fileName,
        daysLate: late,
        penaltyPercent: penalty.percent,
        status: "submitted" as const,
      };
      const existing = state.submissions.find((item) => item.assignmentId === action.assignmentId && item.studentId === "ada");
      const submissionsNext = existing
        ? state.submissions.map((item) =>
            item.id === existing.id ? { ...item, status: "submitted" as const, attempts: [...item.attempts, attempt] } : item,
          )
        : [
            { id: uid("sub"), assignmentId: action.assignmentId, studentId: "ada", status: "submitted" as const, attempts: [attempt] },
            ...state.submissions,
          ];
      return {
        ...state,
        submissions: submissionsNext,
        audit: withAudit(state, "Ada Okafor", "Submitted assignment", action.assignmentId),
      };
    }
    case "grade":
      return {
        ...state,
        submissions: state.submissions.map((item) => {
          if (item.id !== action.id) return item;
          const attempts = item.attempts.map((attempt, index) =>
            index === item.attempts.length - 1
              ? { ...attempt, status: action.decision, grade: action.grade, feedback: action.feedback }
              : attempt,
          );
          return { ...item, status: action.decision satisfies SubmissionStatus, attempts };
        }),
        audit: withAudit(state, "Elisha Irabor", action.decision === "graded" ? "Graded assignment" : "Requested revision", action.id),
      };
    case "post":
      return {
        ...state,
        posts: [
          {
            id: uid("post"),
            courseSlug: action.courseSlug,
            authorId: action.authorId,
            title: action.title,
            body: action.body,
            createdAt: "2026-12-15T12:00:00+01:00",
            replies: [],
          },
          ...state.posts,
        ],
      };
    case "reply":
      return {
        ...state,
        posts: state.posts.map((post) =>
          post.id === action.postId
            ? {
                ...post,
                replies: [
                  ...post.replies,
                  { id: uid("reply"), authorId: action.authorId, body: action.body, createdAt: "2026-12-15T12:00:00+01:00" },
                ],
              }
            : post,
        ),
      };
    case "status":
      return {
        ...state,
        courseStatus: { ...state.courseStatus, [action.slug]: action.status },
        audit: withAudit(state, "Course manager", "Updated course status", `${action.slug} → ${action.status}`),
      };
    case "edit-course":
      return { ...state, courseEdits: { ...state.courseEdits, [action.slug]: { summary: action.summary } } };
    case "extra-lesson":
      return { ...state, extras: [...state.extras, action.lesson] };
    case "extra-question":
      return { ...state, extraQuestions: [...state.extraQuestions, action.question] };
    case "application":
      return {
        ...state,
        applications: state.applications.map((item) =>
          item.id === action.id ? { ...item, status: action.status, note: action.note } : item,
        ),
        audit: withAudit(state, "Course manager", "Updated instructor application", action.id),
      };
    case "add-application":
      return { ...state, applications: [action.application, ...state.applications] };
    case "support":
      return {
        ...state,
        support: state.support.map((item) => (item.id === action.id ? { ...item, status: action.status } : item)),
        audit: withAudit(state, "Yetunde Balogun", "Updated support request", action.id),
      };
    case "add-support":
      return { ...state, support: [action.request, ...state.support] };
    case "user":
      return {
        ...state,
        users: state.users.map((user) =>
          user.id === action.id ? { ...user, role: action.role ?? user.role, status: action.status ?? user.status } : user,
        ),
        audit: withAudit(state, "Ibrahim Lawal", "Updated user", action.id),
      };
    case "attendance":
      return {
        ...state,
        attendance: state.attendance.map((row) => (row.id === action.id ? { ...row, mark: action.mark } : row)),
      };
    case "add-cohort":
      return {
        ...state,
        cohorts: [
          ...state.cohorts,
          {
            id: uid("coh"),
            courseSlug: action.courseSlug,
            name: action.name,
            start: "2027-03-02",
            end: "2027-03-27",
            instructorId: "elisha",
            seats: 50,
            sessions: [
              {
                id: uid("ses"),
                week: 1,
                date: "2027-03-04T18:00:00+01:00",
                start: "18:00",
                end: "20:00",
                title: "Cohort start",
                agenda: ["Review and questions", "Demonstration", "Guided practice"],
              },
            ],
            announcements: [],
          },
        ],
        audit: withAudit(state, "Ngozi Okeke", "Created cohort", action.name),
      };
    case "announce":
      return {
        ...state,
        cohorts: state.cohorts.map((cohort) =>
          cohort.id === action.cohortId
            ? {
                ...cohort,
                announcements: [
                  { id: uid("ann"), title: action.title, body: action.body, date: "2026-12-15T12:00:00+01:00" },
                  ...cohort.announcements,
                ],
              }
            : cohort,
        ),
      };
    case "refund":
      return {
        ...state,
        transactions: state.transactions.map((item) => (item.id === action.id ? { ...item, status: "refunded" } : item)),
        enrolments: state.enrolments.map((item) => {
          const txn = state.transactions.find((row) => row.id === action.id);
          if (!txn?.courseSlug) return item;
          if (item.studentId === txn.studentId && item.courseSlug === txn.courseSlug) return { ...item, status: "refunded" };
          return item;
        }),
        audit: withAudit(state, "Ibrahim Lawal", "Recorded refund", action.id),
      };
    case "audit":
      return { ...state, audit: withAudit(state, action.actor, action.action, action.target) };
    default:
      return state;
  }
}

const DemoContext = createContext<ReturnType<typeof useDemoApi> | null>(null);

function useDemoApi(state: State, dispatch: React.Dispatch<Action>) {
  return useMemo(() => {
    const api = {
      ...state,
      setRole: (role: Role) => dispatch({ type: "role", role }),
      signIn: (role: Role) => dispatch({ type: "role", role }),
      signOut: () => dispatch({ type: "signedIn", value: false }),
      updateProfile: (profile: Profile) => dispatch({ type: "profile", profile }),
      toggleComplete: (lessonId: string) => dispatch({ type: "complete", lessonId }),
      submitQuiz: (quizId: string, answers: Record<string, string>) => {
        const quiz = getQuiz(quizId);
        const questions = [...(quiz?.questions ?? []), ...state.extraQuestions.filter((question) => question.quizId === quizId)];
        const correct = questions.filter((question) => answers[question.id] === question.correctId).length;
        const total = questions.length || 1;
        const scorePercent = Math.round((correct / total) * 100);
        dispatch({
          type: "quiz",
          attempt: {
            quizId,
            answers,
            correct,
            total: questions.length,
            scorePercent,
            passed: scorePercent >= (quiz?.passMark ?? 70),
            at: "2026-12-15T12:00:00+01:00",
          },
        });
      },
      retakeQuiz: (quizId: string) => dispatch({ type: "clear-quiz", quizId }),
      enrolFree: (slug: string) => {
        const course = getCourse(slug);
        const current = state;
        if (!course || current.courseStatus[slug] !== "published") return "unavailable" as const;
        if (course.priceNaira > 0) return "paid" as const;
        if (current.enrolments.some((item) => item.studentId === "ada" && item.courseSlug === slug && item.status !== "refunded")) {
          return "already" as const;
        }
        dispatch({ type: "enrol", slug });
        return "enrolled" as const;
      },
      joinCohort: (slug: string, cohortId: string) => {
        const mine = state.enrolments.find((item) => item.studentId === "ada" && item.courseSlug === slug && item.status === "active");
        if (mine?.cohortId && mine.cohortId !== cohortId) return "one-cohort" as const;
        if (mine?.cohortId === cohortId) return "already" as const;
        if (mine) {
          dispatch({ type: "set-cohort", slug, cohortId });
          return "joined" as const;
        }
        dispatch({ type: "enrol", slug, cohortId });
        return "joined" as const;
      },
      checkout: (input: CheckoutInput) => {
        const reference = `PSK-SAMPLE-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        dispatch({ type: "checkout", input, reference });
        return reference;
      },
      cancelRenewal: () => dispatch({ type: "cancel-sub" }),
      submitAssignment: (assignmentId: string, text: string, fileName?: string) => {
        const assignment = getAssignment(assignmentId);
        if (!assignment) return "missing" as const;
        const penalty = latePenalty(daysLate(assignment.due));
        if (!penalty.accepted) return "closed" as const;
        dispatch({ type: "submit", assignmentId, text, fileName });
        return "submitted" as const;
      },
      gradeSubmission: (id: string, decision: "graded" | "revision_requested", feedback: string, grade?: number) =>
        dispatch({ type: "grade", id, decision, feedback, grade }),
      addPost: (courseSlug: string, title: string, body: string, authorId: string) =>
        dispatch({ type: "post", courseSlug, title, body, authorId }),
      addReply: (postId: string, body: string, authorId: string) => dispatch({ type: "reply", postId, body, authorId }),
      setCourseStatus: (slug: string, status: CourseStatus) => dispatch({ type: "status", slug, status }),
      editCourse: (slug: string, summary: string) => dispatch({ type: "edit-course", slug, summary }),
      addLesson: (courseSlug: string, moduleId: string, title: string) => {
        const lesson = { id: uid("extra"), courseSlug, moduleId, title };
        dispatch({ type: "extra-lesson", lesson });
        return lesson.id;
      },
      addQuestion: (quizId: string, prompt: string, kind: Question["kind"]) => {
        const question: ExtraQuestion = {
          quizId,
          id: uid("q"),
          kind,
          prompt,
          choices:
            kind === "true_false"
              ? [
                  { id: "true", text: "True" },
                  { id: "false", text: "False" },
                ]
              : [
                  { id: "a", text: "Option A — edit in the real builder" },
                  { id: "b", text: "Option B" },
                  { id: "c", text: "Option C" },
                ],
          correctId: kind === "true_false" ? "true" : "a",
          explanation: "Sample question added in the prototype.",
        };
        dispatch({ type: "extra-question", question });
      },
      setApplication: (id: string, status: ApplicationStatus, note: string) =>
        dispatch({ type: "application", id, status, note }),
      addApplication: (application: State["applications"][number]) => dispatch({ type: "add-application", application }),
      setSupport: (id: string, status: SupportStatus) => dispatch({ type: "support", id, status }),
      addSupport: (topic: string, body: string) =>
        dispatch({
          type: "add-support",
          request: { id: uid("sup"), studentId: "ada", topic, body, status: "open", openedOn: "2026-12-15T12:00:00+01:00" },
        }),
      setUser: (id: string, patch: { role?: State["users"][number]["role"]; status?: State["users"][number]["status"] }) =>
        dispatch({ type: "user", id, ...patch }),
      setAttendance: (id: string, mark: AttendanceMark) => dispatch({ type: "attendance", id, mark }),
      addAnnouncement: (cohortId: string, title: string, body: string) =>
        dispatch({ type: "announce", cohortId, title, body }),
      addCohort: (courseSlug: string, name: string) => dispatch({ type: "add-cohort", courseSlug, name }),
      refund: (id: string) => {
        const txn = state.transactions.find((item) => item.id === id);
        if (!txn || txn.status !== "paid") return "unavailable" as const;
        if (txn.refundHint === "ineligible") return "ineligible" as const;
        dispatch({ type: "refund", id });
        return "refunded" as const;
      },
      reset: () => {
        localStorage.removeItem(STORAGE_KEY);
        dispatch({ type: "reset" });
      },
    };
    return api;
  }, [state, dispatch]);
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, freshState);
  const value = useDemoApi(state, dispatch);
  const skipSave = useRef(true);

  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { version?: number; state?: State };
          if (parsed.version === 1 && parsed.state?.profile && parsed.state.courseStatus) {
            dispatch({ type: "hydrate", state: parsed.state });
          }
        }
      } catch {
        /* keep the built-in sample */
      }
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state }));
  }, [state]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo must be used inside DemoProvider");
  return value;
}

export function actorId(role: Role): string {
  if (role === "instructor") return "elisha";
  if (role === "course_manager") return "ngozi";
  if (role === "admin") return "ibrahim";
  return "ada";
}

export function isStaff(role: Role): boolean {
  return role !== "student";
}
