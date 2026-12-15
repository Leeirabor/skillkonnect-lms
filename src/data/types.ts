export type Role = "student" | "instructor" | "course_manager" | "admin";

export type CourseStatus = "draft" | "under_review" | "published" | "archived";

export type CourseFormat = "self_paced" | "cohort";

export type LessonKind = "reading" | "video" | "lab" | "quiz" | "assignment";

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  kind: LessonKind;
  objective: string;
  paragraphs: string[];
  videoMinutes?: number;
  lab?: { title: string; file: string; steps: string[] };
  quizId?: string;
  assignmentId?: string;
  check?: { prompt: string; answer: string };
};

export type Module = {
  id: string;
  title: string;
  week: number;
  outcome: string;
  lessons: Lesson[];
};

export type Course = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  level: string;
  duration: string;
  formats: CourseFormat[];
  priceNaira: number;
  subscriptionEligible: boolean;
  owner: "leenkonnect" | "instructor";
  instructorId: string;
  status: CourseStatus;
  objectives: string[];
  prerequisites: string[];
  audience: string;
  boundaries: string[];
  completion: string[];
  /** Example catalogue row, not an approved launch curriculum. */
  exampleCourse?: boolean;
};

export type Person = {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  location: string;
  bio: string;
};

export type Question = {
  id: string;
  kind: "multiple_choice" | "true_false";
  prompt: string;
  choices: { id: string; text: string }[];
  correctId: string;
  explanation: string;
};

export type Quiz = {
  id: string;
  courseSlug: string;
  title: string;
  passMark: number;
  note?: string;
  questions: Question[];
};

export type Assignment = {
  id: string;
  courseSlug: string;
  title: string;
  objective: string;
  instructions: string[];
  due: string;
  resource?: { title: string; file: string };
};

export type SubmissionStatus =
  | "not_started"
  | "submitted"
  | "under_review"
  | "revision_requested"
  | "graded";

export type Attempt = {
  id: string;
  submittedAt: string;
  text: string;
  fileName?: string;
  daysLate: number;
  penaltyPercent: number;
  status: Exclude<SubmissionStatus, "not_started">;
  grade?: number;
  feedback?: string;
};

export type Submission = {
  id: string;
  assignmentId: string;
  studentId: string;
  status: SubmissionStatus;
  attempts: Attempt[];
};

export type Reply = {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
};

export type Post = {
  id: string;
  courseSlug: string;
  authorId: string;
  title: string;
  body: string;
  createdAt: string;
  replies: Reply[];
};

export type AccessKind = "free" | "purchase" | "subscription" | "cohort";

export type Enrolment = {
  id: string;
  studentId: string;
  courseSlug: string;
  access: AccessKind;
  status: "active" | "completed" | "refunded";
  startedOn: string;
  cohortId?: string;
};

export type CohortSession = {
  id: string;
  week: number;
  date: string;
  start: string;
  end: string;
  title: string;
  agenda: string[];
};

export type Cohort = {
  id: string;
  courseSlug: string;
  name: string;
  start: string;
  end: string;
  instructorId: string;
  seats: number;
  sessions: CohortSession[];
  announcements: { id: string; title: string; body: string; date: string }[];
};

export type AttendanceMark = "present" | "late" | "absent" | "not_yet";

export type Attendance = {
  id: string;
  cohortId: string;
  sessionId: string;
  studentId: string;
  mark: AttendanceMark;
};

export type Certificate = {
  id: string;
  studentId: string;
  courseSlug: string;
  issuedOn: string;
};

export type PortfolioItem = {
  id: string;
  studentId: string;
  slug: string;
  courseSlug: string;
  title: string;
  summary: string;
  grade: number;
  feedback: string;
};

export type Transaction = {
  id: string;
  studentId: string;
  description: string;
  amountNaira: number;
  status: "paid" | "failed" | "refunded" | "free";
  reference: string;
  date: string;
  kind: "course" | "subscription" | "free_enrolment";
  courseSlug?: string;
  refundHint?: "eligible" | "ineligible" | "billing_error";
};

export type PlanId = "monthly" | "annual";

export type Subscription = {
  id: string;
  studentId: string;
  planId: PlanId;
  status: "active" | "cancels_at_period_end" | "expired";
  startedOn: string;
  renewsOn: string;
};

export type Plan = {
  id: PlanId;
  name: string;
  priceNaira: number;
  interval: string;
  detail: string;
};

export type AccountRole = Role | "support_officer";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  status: "active" | "suspended" | "pending";
  location: string;
};

export type ApplicationStatus = "submitted" | "under_review" | "approved" | "returned";

export type InstructorApplication = {
  id: string;
  name: string;
  email: string;
  location: string;
  areas: string;
  outline: string;
  status: ApplicationStatus;
  note: string;
};

export type SupportStatus = "open" | "waiting" | "resolved";

export type SupportRequest = {
  id: string;
  studentId: string;
  topic: string;
  body: string;
  status: SupportStatus;
  openedOn: string;
};

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string[];
};

export type Metric = { label: string; value: string; note: string };

export type MetricGroup = { id: string; title: string; items: Metric[] };

export type QuizAttempt = {
  quizId: string;
  answers: Record<string, string>;
  correct: number;
  total: number;
  scorePercent: number;
  passed: boolean;
  at: string;
};
