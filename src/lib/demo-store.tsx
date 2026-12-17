"use client";

import {
  applicationAction,
  applyAction,
  certificateListedAction,
  courseReviewAction,
  completeCourseAction,
  assignmentAction,
  cancelAction,
  checkoutAction,
  createCourseAction,
  createModuleAction,
  createQuizAction,
  courseImageAction,
  demoRoleAction,
  enrolAction,
  gradeAction,
  guardianPayRequestAction,
  labGuideAction,
  lessonAction,
  lessonResourceAction,
  moduleTitleAction,
  logoutAction,
  markNotificationReadAction,
  passwordAction,
  playbackAction,
  postAction,
  priceAction,
  profileAction,
  instructorPayoutAction,
  refreshPayoutAction,
  rejectInstructorPayoutAction,
  flutterwaveBanksAction,
  flutterwaveBranchesAction,
  reconcilePayoutAction,
  questionAction,
  bulkQuestionsAction,
  bulkAssignmentsAction,
  profileImageAction,
  revokeCertificateAction,
  revokeConsentAction,
  quizAction,
  refundAction,
  replyAction,
  settingsAction,
  statusAction,
  summaryAction,
  supportAction,
  supportStatusAction,
  taskAction,
  toggleLessonAction,
  userAction,
  videoAction,
} from "@/server/actions";
import type { AppSnapshot } from "@/server/snapshot";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo } from "react";

type Snapshot = AppSnapshot;

const DemoContext = createContext<ReturnType<typeof bind> | null>(null);

function bind(snapshot: Snapshot, refresh: () => void) {
  const run = async <T extends { ok: boolean }>(work: Promise<T>) => {
    const result = await work;
    if (result.ok) refresh();
    return result;
  };
  return {
    ...snapshot,
    quizzes: snapshot.quizMap as Snapshot["quizMap"],
    quizList: snapshot.quizzes,
    cohorts: snapshot.cohorts,
    attendance: snapshot.attendance,
    getCourse: (slug: string) => snapshot.courses.find((course) => course.slug === slug),
    getQuiz: (id: string) => snapshot.quizzes.find((quiz) => quiz.id === id),
    getAssignment: (id: string) => snapshot.assignments.find((item) => item.id === id),
    findLesson: (slug: string, lessonId: string) => {
      for (const mod of snapshot.curricula[slug] ?? []) {
        const lesson = mod.lessons.find((item) => item.id === lessonId);
        if (lesson) return { module: mod, lesson };
      }
      return undefined;
    },
    enrolFree: (slug: string) => run(enrolAction(slug)),
    checkout: (input: { kind: "course" | "subscription"; slug?: string; planId?: "monthly" | "annual"; provider?: "flutterwave" }) => checkoutAction(input),
    toggleComplete: (lessonId: string) => run(toggleLessonAction(lessonId)),
    completeCourse: (slug: string) => run(completeCourseAction(slug)),
    submitQuiz: (quizId: string, answers: Record<string, string>) => run(quizAction(quizId, answers)),
    submitCourseReview: (slug: string, courseRating: number, instructorRating: number, review: string) => run(courseReviewAction(slug, courseRating, instructorRating, review)),
    submitAssignment: (assignmentId: string, text: string, fileName?: string, bytes?: number[], link = "") =>
      run(assignmentAction(assignmentId, text, link, bytes && fileName ? { name: fileName, data: bytes } : undefined)),
    gradeSubmission: (id: string, decision: "graded" | "revision_requested", feedback: string, grade?: number) => run(gradeAction(id, decision, feedback, grade)),
    addPost: (slug: string, title: string, body: string) => run(postAction(slug, title, body)),
    addReply: (postId: string, body: string) => run(replyAction(postId, body)),
    editCourse: (slug: string, summary: string) => run(summaryAction(slug, summary)),
    savePrice: (slug: string, priceNaira: number, subscriptionEligible: boolean) => run(priceAction(slug, priceNaira, subscriptionEligible)),
    createCourse: (input: { title: string; summary: string; category: string; priceNaira: number; subscriptionEligible: boolean; publish: boolean }) => run(createCourseAction(input)),
    addLesson: (slug: string, moduleId: string, title: string, objective = "", body = "") => run(lessonAction(slug, title, objective, body, moduleId)),
    renameModule: (slug: string, moduleId: string, title: string) => run(moduleTitleAction(slug, moduleId, title)),
    createModule: (slug: string, title: string, week: number) => run(createModuleAction(slug, title, week)),
    saveLabGuide: (lessonId: string, title: string, steps: string) => run(labGuideAction(lessonId, title, steps)),
    uploadProfileImage: async (file: File) => {
      const form = new FormData(); form.set("file", file);
      const result = await profileImageAction(form); if (result.ok) refresh(); return result;
    },
    uploadCourseImage: async (slug: string, file: File) => {
      const form = new FormData(); form.set("file", file);
      const result = await courseImageAction(slug, form); if (result.ok) refresh(); return result;
    },
    uploadLessonResource: async (lessonId: string, file: File, title: string) => {
      const form = new FormData(); form.set("file", file); form.set("title", title);
      const result = await lessonResourceAction(lessonId, form); if (result.ok) refresh(); return result;
    },
    uploadVideo: async (lessonId: string, file: File) => {
      const form = new FormData();
      form.set("file", file);
      const result = await videoAction(lessonId, form);
      if (result.ok) refresh();
      return result;
    },
    playback: (lessonId: string, quality: "480" | "720") => playbackAction(lessonId, quality),
    createQuiz: (slug: string, title: string, passMark: number, lessonId?: string) => run(createQuizAction(slug, title, passMark, lessonId)),
    addQuestion: (quizId: string, question: { prompt: string; kind: "multiple_choice" | "true_false"; correctId: string; choices: { id: string; text: string }[]; explanation?: string }) => run(questionAction(quizId, question)),
    importQuestions: (quizId: string, questions: { prompt: string; kind: "multiple_choice" | "true_false"; correctId: string; choices: { id: string; text: string }[]; explanation?: string }[]) => run(bulkQuestionsAction(quizId, questions)),
    importTasks: (slug: string, tasks: { title: string; instructions: string; dueDays: number; moduleId?: string; kind: "assignment" | "lab" | "capstone" }[]) => run(bulkAssignmentsAction(slug, tasks)),
    addTask: (slug: string, title: string, instructions: string, dueDays: number, moduleId?: string, kind: "assignment" | "lab" | "capstone" = "assignment") => run(taskAction(slug, title, instructions, dueDays, moduleId, kind)),
    setCourseStatus: (slug: string, status: string) => run(statusAction(slug, status)),
    addApplication: (areas: string, outline: string, termsAccepted: boolean) => run(applyAction(areas, outline, termsAccepted)),
    setApplication: (id: string, status: string, note: string) => run(applicationAction(id, status, note)),
    setUser: (id: string, patch: { role?: string; status?: string }) => run(userAction(id, patch)),
    addSupport: (topic: string, body: string) => run(supportAction(topic, body)),
    setSupport: (id: string, status: string) => run(supportStatusAction(id, status)),
    saveSettings: (input: { monthly: number; annual: number; whatsapp: string; vatEnabled: boolean; vatRate: number; quizAttempts: number; quizLockHours: number; assignmentSubmissions: number }) => run(settingsAction(input)),
    cancelRenewal: () => run(cancelAction()),
    getFlutterwaveBanks: () => flutterwaveBanksAction(),
    getFlutterwaveBranches: (bankId: string) => flutterwaveBranchesAction(bankId),
    updateProfile: (profile: { name: string; location: string; bio: string; occupation: string; interests: string[]; portfolioPublic: boolean; payoutBankCode: string; payoutAccountNumber: string; payoutBranchCode: string; payoutMobile: string }) => run(profileAction(profile)),
    payInstructor: (instructorId: string) => run(instructorPayoutAction(instructorId)),
    refreshPayout: (payoutId: string) => run(refreshPayoutAction(payoutId)),
    rejectInstructor: (instructorId: string, reason: string) => run(rejectInstructorPayoutAction(instructorId, reason)),
    reconcilePayout: (payoutId: string, outcome: "paid" | "failed", reason: string) => run(reconcilePayoutAction(payoutId, outcome, reason)),
    setCertificateListed: (id: string, listed: boolean) => run(certificateListedAction(id, listed)),
    revokeCertificate: (id: string, reason: string) => run(revokeCertificateAction(id, reason)),
    revokeConsent: (id: string, note: string) => run(revokeConsentAction(id, note)),
    requestGuardianPay: (kind: "course" | "subscription", slug: string, planId: string) => guardianPayRequestAction(kind, slug, planId),
    changePassword: (current: string, next: string) => run(passwordAction(current, next)),
    refund: (id: string, billingError = false) => run(refundAction(id, billingError)),
    markNotificationRead: async (id: string) => run(markNotificationReadAction(id)),
    signOut: async () => {
      await logoutAction();
      refresh();
    },
    setRole: async (role: string) => {
      await demoRoleAction(role);
      refresh();
    },
  };
}

export function DemoProvider({ snapshot, children }: { snapshot: Snapshot; children: React.ReactNode }) {
  const router = useRouter();
  const value = useMemo(() => bind(snapshot, () => router.refresh()), [router, snapshot]);
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo must be used inside DemoProvider");
  return value;
}

export type Profile = Snapshot["profile"];
