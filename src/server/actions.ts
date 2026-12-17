"use server";

import { cookies, headers } from "next/headers";
import { createInstructorPayout, listFlutterwaveBanks, listFlutterwaveBranches, manuallyReconcileInstructorPayout, refreshInstructorPayout, rejectInstructorEarnings } from "@/server/payouts";
import { registerGoogleAccount } from "@/server/google-registration";
import { markNotificationRead } from "@/server/notifications";
import { AppError, addAssignmentTask, addAssignmentTasks, addQuizQuestions, addDiscussionPost, addDiscussionReply, addLessonToCourse, addQuizQuestion, addSupportRequest, applyToTeach, attachCourseImage, attachProfileImage, attachLessonResource, attachLessonVideo, beginCheckout, cancelRenewal, changePassword, confirmGuardian, createCourse, createCourseModule, completeCourse, createCourseQuiz, createFirstAdmin, destroySession, enrolInCourse, gradeAttempt, lessonPlayback, loginAccount, payAsGuardian, recordRefund, registerAccount, requestGuardianPayment, requestPasswordReset, resetPassword, revokeCertificate, revokeConsent, saveCoursePrice, saveCourseSummary, saveLessonLabGuide, saveSettings, setApplicationStatus, setCertificateListed, setCourseStatus, setSupportStatus, setUserAccount, submitAssignmentWork, submitCourseReview, submitQuizAttempt, toggleLesson, updateProfile, updateCourseModuleTitle, userBySession, verifyEmailToken } from "@/server/domain";

const baseCookie = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

function fail(error: unknown) {
  if (!(error instanceof AppError)) console.error(error);
  return { ok: false as const, error: error instanceof Error ? error.message : "Something went wrong. Please try again." };
}

async function origin() {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const headerStore = await headers();
  const fromBrowser = headerStore.get("origin");
  if (fromBrowser) return fromBrowser;
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

async function ip() {
  return ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0]!.trim();
}

async function userAgent() {
  return (await headers()).get("user-agent") ?? "";
}

async function viewer() {
  const token = (await cookies()).get("sk_session")?.value ?? "";
  const user = token ? await userBySession(token) : null;
  if (!user) throw new AppError("Sign in to continue.");
  return user;
}

async function remember(token: string) {
  (await cookies()).set("sk_session", token, { ...baseCookie, maxAge: 60 * 60 * 24 * 30 });
}

export async function signupAction(input: {
  name: string;
  email: string;
  password: string;
  consent: boolean;
  dateOfBirth: string;
  guardian?: { name: string; email: string; phone: string; relationship: string; consent: boolean };
}) {
  try {
    const result = await registerAccount({ ...input, origin: await origin(), ip: await ip(), userAgent: await userAgent() });
    const jar = await cookies();
    if (result.verifyUrl) jar.set("sk_flash", result.verifyUrl, { ...baseCookie, maxAge: 600 });
    if (result.guardianUrl) jar.set("sk_guardian", result.guardianUrl, { ...baseCookie, maxAge: 600 });
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function googleSignupCompleteAction(input: {
  name: string;
  dateOfBirth: string;
  consent: boolean;
  guardian?: { name: string; email: string; phone: string; relationship: string; consent: boolean };
}) {
  try {
    const jar = await cookies();
    const pending = jar.get("sk_google_signup")?.value ?? "";
    if (!pending) throw new AppError("Your Google sign-up session expired. Start again.");
    const token = await registerGoogleAccount({
      signupToken: pending, ...input, origin: await origin(), ip: await ip(), userAgent: await userAgent(),
    });
    jar.delete("sk_google_signup");
    await remember(token);
    return { ok: true as const };
  } catch (error) { return fail(error); }
}
export async function loginAction(input: { email: string; password: string }) {
  try {
    const token = await loginAccount({ ...input, ip: await ip() });
    await remember(token);
    const user = await userBySession(token);
    return { ok: true as const, role: user?.role ?? "student" };
  } catch (error) {
    return fail(error);
  }
}

export async function markNotificationReadAction(notificationId: string) {
  try {
    const user = await viewer();
    await markNotificationRead(user.id, notificationId);
    return { ok: true as const };
  } catch (error) { return fail(error); }
}
export async function logoutAction() {
  const token = (await cookies()).get("sk_session")?.value;
  if (token) await destroySession(token);
  (await cookies()).delete("sk_session");
}

export async function verifyEmailAction(token: string) {
  try {
    await remember(await verifyEmailToken(token));
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function forgotAction(email: string) {
  try {
    const result = await requestPasswordReset({ email, origin: await origin(), ip: await ip() });
    if (result.resetUrl) (await cookies()).set("sk_flash", result.resetUrl, { ...baseCookie, maxAge: 600 });
    return { ok: true as const, shown: Boolean(result.resetUrl) };
  } catch (error) {
    return fail(error);
  }
}

export async function resetAction(token: string, password: string) {
  try {
    await remember(await resetPassword(token, password));
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function setupAdminAction(input: { name: string; email: string; password: string }) {
  try {
    await remember(await createFirstAdmin({ ...input, origin: await origin() }));
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function enrolAction(slug: string) {
  try {
    const user = await viewer();
    return { ok: true as const, ...(await enrolInCourse(user.id, slug, await origin())) };
  } catch (error) {
    return fail(error);
  }
}

export async function checkoutAction(input: { kind: "course" | "subscription"; slug?: string; planId?: "monthly" | "annual"; provider?: "flutterwave" }) {
  try {
    const user = await viewer();
    const result = await beginCheckout({ userId: user.id, origin: await origin(), ...input });
    return { ok: true as const, ...result };
  } catch (error) {
    return fail(error);
  }
}

export async function completeCourseAction(slug: string) {
  try {
    const result = await completeCourse((await viewer()).id, slug);
    return { ok: true as const, ...result };
  } catch (error) {
    return fail(error);
  }
}

export async function toggleLessonAction(lessonId: string) {
  try {
    await toggleLesson((await viewer()).id, lessonId);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function quizAction(quizId: string, answers: Record<string, string>) {
  try {
    const scored = await submitQuizAttempt((await viewer()).id, quizId, answers);
    return { ok: true as const, ...scored };
  } catch (error) {
    return fail(error);
  }
}

export async function courseReviewAction(slug: string, courseRating: number, instructorRating: number, review: string) {
  try {
    await submitCourseReview((await viewer()).id, slug, courseRating, instructorRating, review);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function assignmentAction(assignmentId: string, text: string, link: string, file?: { name: string; data: number[] }) {
  try {
    const result = await submitAssignmentWork((await viewer()).id, assignmentId, text, file ? { name: file.name, data: Buffer.from(file.data) } : undefined, link);
    return { ok: true as const, ...result };
  } catch (error) {
    return fail(error);
  }
}

export async function gradeAction(id: string, decision: "graded" | "revision_requested", feedback: string, grade?: number) {
  try {
    await gradeAttempt((await viewer()).id, id, decision, feedback, grade);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function postAction(slug: string, title: string, body: string) {
  try {
    await addDiscussionPost((await viewer()).id, slug, title, body);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function replyAction(postId: string, body: string) {
  try {
    await addDiscussionReply((await viewer()).id, postId, body);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function summaryAction(slug: string, summary: string) {
  try {
    await saveCourseSummary((await viewer()).id, slug, summary);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function priceAction(slug: string, priceNaira: number, subscriptionEligible: boolean) {
  try {
    await saveCoursePrice((await viewer()).id, slug, priceNaira, subscriptionEligible);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function createCourseAction(input: { title: string; summary: string; category: string; priceNaira: number; subscriptionEligible: boolean; publish: boolean }) {
  try {
    const slug = await createCourse((await viewer()).id, input);
    return { ok: true as const, slug };
  } catch (error) {
    return fail(error);
  }
}

export async function createModuleAction(slug: string, title: string, week: number) {
  try {
    await createCourseModule((await viewer()).id, slug, title, week);
    return { ok: true as const };
  } catch (error) { return fail(error); }
}

export async function moduleTitleAction(slug: string, moduleId: string, title: string) {
  try {
    await updateCourseModuleTitle((await viewer()).id, slug, moduleId, title);
    return { ok: true as const };
  } catch (error) { return fail(error); }
}

export async function lessonAction(slug: string, title: string, objective: string, body: string, moduleId?: string) {
  try {
    await addLessonToCourse((await viewer()).id, slug, { title, objective, body, moduleId });
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}


export async function courseImageAction(slug: string, form: FormData) {
  try {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false as const, error: "Choose an image file." };
    await attachCourseImage((await viewer()).id, slug, Buffer.from(await file.arrayBuffer()));
    return { ok: true as const };
  } catch (error) { return fail(error); }
}

export async function labGuideAction(lessonId: string, title: string, steps: string) {
  try {
    await saveLessonLabGuide((await viewer()).id, lessonId, title, steps);
    return { ok: true as const };
  } catch (error) { return fail(error); }
}

export async function videoAction(lessonId: string, form: FormData) {
  try {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false as const, error: "Choose a video file." };
    await attachLessonVideo((await viewer()).id, lessonId, Buffer.from(await file.arrayBuffer()), file.name);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function lessonResourceAction(lessonId: string, form: FormData) {
  try {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false as const, error: "Choose a document." };
    const title = String(form.get("title") ?? "");
    await attachLessonResource((await viewer()).id, lessonId, title, file.name, file.type, Buffer.from(await file.arrayBuffer()));
    return { ok: true as const };
  } catch (error) { return fail(error); }
}

export async function playbackAction(lessonId: string, quality: "480" | "720") {
  try {
    const url = await lessonPlayback((await viewer()).id, lessonId, quality);
    return { ok: true as const, url };
  } catch (error) {
    return fail(error);
  }
}

export async function createQuizAction(slug: string, title: string, passMark: number, lessonId?: string) {
  try {
    const id = await createCourseQuiz((await viewer()).id, slug, title, passMark, lessonId);
    return { ok: true as const, id };
  } catch (error) { return fail(error); }
}

export async function questionAction(quizId: string, question: { prompt: string; kind: "multiple_choice" | "true_false"; correctId: string; choices: { id: string; text: string }[]; explanation?: string }) {
  try { await addQuizQuestion((await viewer()).id, quizId, question); return { ok: true as const }; }
  catch (error) { return fail(error); }
}

export async function bulkQuestionsAction(quizId: string, questions: { prompt: string; kind: "multiple_choice" | "true_false"; correctId: string; choices: { id: string; text: string }[]; explanation?: string }[]) {
  try { const count = await addQuizQuestions((await viewer()).id, quizId, questions); return { ok: true as const, count }; }
  catch (error) { return fail(error); }
}

export async function bulkAssignmentsAction(slug: string, tasks: { title: string; instructions: string; dueDays: number; moduleId?: string; kind: "assignment" | "lab" | "capstone" }[]) {
  try { const count = await addAssignmentTasks((await viewer()).id, slug, tasks); return { ok: true as const, count }; }
  catch (error) { return fail(error); }
}

export async function taskAction(slug: string, title: string, instructions: string, dueDays: number, moduleId?: string, kind: "assignment" | "lab" | "capstone" = "assignment") {
  try {
    await addAssignmentTask((await viewer()).id, slug, title, instructions, dueDays, moduleId, kind);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function statusAction(slug: string, status: string) {
  try {
    await setCourseStatus((await viewer()).id, slug, status);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function applyAction(areas: string, outline: string, termsAccepted: boolean) {
  try {
    await applyToTeach((await viewer()).id, areas, outline, termsAccepted);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function applicationAction(id: string, status: string, note: string) {
  try {
    await setApplicationStatus((await viewer()).id, id, status, note);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function userAction(id: string, patch: { role?: string; status?: string }) {
  try {
    await setUserAccount((await viewer()).id, id, patch);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function supportAction(topic: string, body: string) {
  try {
    const token = (await cookies()).get("sk_session")?.value ?? "";
    const user = token ? await userBySession(token) : null;
    await addSupportRequest(user?.id ?? null, topic, body);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function supportStatusAction(id: string, status: string) {
  try {
    await setSupportStatus((await viewer()).id, id, status);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function settingsAction(input: { monthly: number; annual: number; whatsapp: string; vatEnabled: boolean; vatRate: number; quizAttempts: number; quizLockHours: number; assignmentSubmissions: number }) {
  try {
    await saveSettings((await viewer()).id, input);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function cancelAction() {
  try {
    await cancelRenewal((await viewer()).id);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function profileAction(input: { name: string; location: string; bio: string; occupation: string; interests: string[]; portfolioPublic: boolean; payoutBankCode: string; payoutAccountNumber: string; payoutBranchCode: string; payoutMobile: string }) {
  try {
    const result = await updateProfile((await viewer()).id, input);
    return { ok: true as const, ...result };
  } catch (error) {
    return fail(error);
  }
}

export async function profileImageAction(form: FormData) {
  try {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false as const, error: "Choose a profile image." };
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return { ok: false as const, error: "Use a JPG, PNG or WebP image." };
    const avatarUrl = await attachProfileImage((await viewer()).id, Buffer.from(await file.arrayBuffer()));
    return { ok: true as const, avatarUrl };
  } catch (error) { return fail(error); }
}

export async function passwordAction(current: string, next: string) {
  try {
    await changePassword((await viewer()).id, current, next);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function refundAction(id: string, billingError: boolean) {
  try {
    const reason = await recordRefund((await viewer()).id, id, billingError);
    return { ok: true as const, reason };
  } catch (error) {
    return fail(error);
  }
}

export async function confirmGuardianAction(token: string) {
  try {
    await confirmGuardian(token, await ip(), await userAgent());
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function guardianPayRequestAction(kind: "course" | "subscription", slug: string, planId: string) {
  try {
    const result = await requestGuardianPayment((await viewer()).id, kind, slug, planId, await origin());
    if (result.url) (await cookies()).set("sk_guardian", result.url, { ...baseCookie, maxAge: 600 });
    return { ok: true as const, url: result.url };
  } catch (error) {
    return fail(error);
  }
}

export async function guardianCheckoutAction(token: string, input: { kind: "course" | "subscription"; slug?: string; planId?: "monthly" | "annual" }) {
  try {
    const result = await payAsGuardian(token, { ...input, origin: await origin() });
    return { ok: true as const, url: result.url, mode: result.mode };
  } catch (error) {
    return fail(error);
  }
}

export async function certificateListedAction(id: string, listed: boolean) {
  try {
    await setCertificateListed((await viewer()).id, id, listed);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function revokeCertificateAction(id: string, reason: string) {
  try {
    await revokeCertificate((await viewer()).id, id, reason);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function revokeConsentAction(id: string, note: string) {
  try {
    await revokeConsent((await viewer()).id, id, note);
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function demoRoleAction(role: string) {
  if (process.env.DEMO_MODE !== "true") return;
  (await cookies()).set("sk_demo_role", role, { ...baseCookie, maxAge: 60 * 60 * 8 });
}

export async function instructorPayoutAction(instructorId: string) {
  try {
    const result = await createInstructorPayout((await viewer()).id, instructorId, (await origin()) + "/api/flutterwave/webhook");
    return { ok: true as const, ...result };
  } catch (error) {
    return fail(error);
  }
}

export async function refreshPayoutAction(payoutId: string) {
  try {
    const status = await refreshInstructorPayout((await viewer()).id, payoutId);
    return { ok: true as const, status };
  } catch (error) {
    return fail(error);
  }
}

export async function rejectInstructorPayoutAction(instructorId: string, reason: string) {
  try {
    const count = await rejectInstructorEarnings((await viewer()).id, instructorId, reason);
    return { ok: true as const, count };
  } catch (error) {
    return fail(error);
  }
}

export async function reconcilePayoutAction(payoutId: string, outcome: "paid" | "failed", reason: string) {
  try {
    const status = await manuallyReconcileInstructorPayout((await viewer()).id, payoutId, outcome, reason);
    return { ok: true as const, status };
  } catch (error) {
    return fail(error);
  }
}

export async function flutterwaveBanksAction() {
  try {
    const banks = await listFlutterwaveBanks();
    return { ok: true as const, banks };
  } catch (error) {
    return fail(error);
  }
}

export async function flutterwaveBranchesAction(bankId: string) {
  try {
    const branches = await listFlutterwaveBranches(bankId);
    return { ok: true as const, branches };
  } catch (error) {
    return fail(error);
  }
}
