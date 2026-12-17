import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { asActor, resetDatabaseForTests, sql } from "../src/lib/db.ts";
import { AppError } from "../src/server/domain.ts";
import { apiError, apiFailure, apiSuccess } from "../src/server/api-response.ts";
import { daysLate, latePenalty, recordedGrade, refundDecision, scoreQuiz, vatOf, type QuizQuestion } from "../src/server/rules.ts";
import { resetSeedForTests } from "../src/server/seed.ts";
import { applyFlutterwaveTransferEvent, createInstructorPayout, refreshInstructorPayout } from "../src/server/payouts.ts";
import {
  applyPaystackEvent,
  applyFlutterwaveEvent,
  applyToTeach,
  beginCheckout,
  confirmGuardian,
  confirmPaymentReturn,
  fulfilPayment,
  createCourse,
  createFirstAdmin,
  enrolInCourse,
  gradeAttempt,
  lessonPlayback,
  publicCertificate,
  purgeExpiredTeens,
  registerAccount,
  revokeCertificate,
  submitAssignmentWork,
  submitQuizAttempt,
  updateProfile,
  verifyEmailToken,
} from "../src/server/domain.ts";

const service = { id: "", role: "service" };

async function fresh() {
  await resetDatabaseForTests();
  resetSeedForTests();
  delete process.env.RESEND_API_KEY;
  delete process.env.PAYSTACK_SECRET_KEY;
}

test("API responses use a consistent success and error envelope", async () => {\n  const success = apiSuccess("Course retrieved successfully.", { id: "123" });\n  assert.equal(success.status, 200);\n  assert.deepEqual(await success.json(), { success: true, message: "Course retrieved successfully.", data: { id: "123" } });\n\n  const paginated = apiSuccess("Courses retrieved successfully.", [], 200, { page: 1, limit: 10, total: 0, totalPages: 0 });\n  assert.deepEqual((await paginated.json()).meta, { page: 1, limit: 10, total: 0, totalPages: 0 });\n\n  const expected = apiError(new AppError("Course not found."));\n  assert.equal(expected.status, 400);\n  assert.deepEqual(await expected.json(), { success: false, message: "Course not found.", error: { code: "REQUEST_ERROR", details: null } });\n\n  const unexpected = apiError(new Error("database password must not leak"), "The request could not be completed.");\n  assert.equal(unexpected.status, 500);\n  assert.deepEqual(await unexpected.json(), { success: false, message: "The request could not be completed.", error: { code: "INTERNAL_SERVER_ERROR", details: null } });\n\n  const disabled = apiFailure("Provider disabled.", "PAYMENT_PROVIDER_DISABLED", 410);\n  assert.equal(disabled.status, 410);\n  assert.deepEqual(await disabled.json(), { success: false, message: "Provider disabled.", error: { code: "PAYMENT_PROVIDER_DISABLED", details: null } });\n});\n\ntest("late penalty, quiz score and refund rules", () => {
  assert.equal(latePenalty(0).percent, 0);
  assert.equal(latePenalty(1).percent, 10);
  assert.equal(latePenalty(3).accepted, true);
  assert.equal(latePenalty(4).accepted, false);
  assert.equal(recordedGrade(80, 10), 72);
  assert.equal(daysLate(new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(), new Date()), 2);
  const questions: QuizQuestion[] = [
    { id: "q1", kind: "multiple_choice", prompt: "A", choices: [], correctId: "a", explanation: "" },
    { id: "q2", kind: "true_false", prompt: "B", choices: [], correctId: "true", explanation: "" },
  ];
  assert.equal(scoreQuiz(questions, { q1: "b", q2: "false" }).passed, false);
  assert.equal(scoreQuiz(questions, { q1: "a", q2: "true" }).scorePercent, 100);
  const now = new Date("2026-12-16T12:00:00Z");
  assert.equal(refundDecision({ kind: "course", paidAt: new Date("2026-12-10T12:00:00Z"), now, progressPercent: 10, hasCertificate: false }).ok, true);
  assert.equal(refundDecision({ kind: "course", paidAt: new Date("2026-12-01T12:00:00Z"), now, progressPercent: 0, hasCertificate: false }).ok, false);
  assert.equal(refundDecision({ kind: "subscription", paidAt: now, now, progressPercent: 0, hasCertificate: false }).ok, false);
  assert.equal(refundDecision({ kind: "subscription", paidAt: now, now, progressPercent: 0, hasCertificate: false, billingError: true }).ok, true);
});

test("signup, enrolment, quiz, late work, certificate and payment webhook", async () => {
  await fresh();
  await createFirstAdmin({ name: "Owner Admin", email: "owner@example.com", password: "Admin1234", origin: "http://localhost" });
  const first = await registerAccount({ name: "Amina Bello", email: "amina@example.com", password: "Student1", consent: true, dateOfBirth: "2000-04-01", userAgent: "test", origin: "http://localhost", ip: "203.0.113.8" });
  assert.ok(first.verifyUrl?.includes("/verify-email?token="));
  const token = new URL(first.verifyUrl!).searchParams.get("token")!;
  await verifyEmailToken(token);
  const students = await asActor(service, () => sql<{ id: string; email_verified_at: string }>("select id, email_verified_at from users where email = $1", ["amina@example.com"]));
  const studentId = students[0]!.id;
  assert.ok(students[0]!.email_verified_at);
  await assert.rejects(() => registerAccount({ name: "Amina Bello", email: "amina@example.com", password: "Student1", consent: true, dateOfBirth: "2000-04-01", userAgent: "test", origin: "http://localhost", ip: "203.0.113.9" }));

  const enrolled = await enrolInCourse(studentId, "it-support-helpdesk", "http://localhost");
  assert.equal(enrolled.status, "enrolled");
  const again = await enrolInCourse(studentId, "it-support-helpdesk", "http://localhost");
  assert.equal(again.status, "already");

  const lessons = await asActor(service, () => sql<{ id: string }>("select id from lessons where course_slug = 'it-support-helpdesk'"));
  for (const lesson of lessons) {
    await asActor(service, () => sql("insert into lesson_progress (user_id, lesson_id) values ($1,$2) on conflict do nothing", [studentId, lesson.id]));
  }
  const quizzes = await asActor(service, () => sql<{ id: string; questions: QuizQuestion[] | string }>("select id, questions from quizzes where course_slug = 'it-support-helpdesk'"));
  for (const quiz of quizzes) {
    const questions = typeof quiz.questions === "string" ? (JSON.parse(quiz.questions) as QuizQuestion[]) : quiz.questions;
    const wrong = Object.fromEntries(questions.map((question) => [question.id, "nope"]));
    const failed = await submitQuizAttempt(studentId, quiz.id, wrong);
    assert.equal(failed.passed, false);
    const right = Object.fromEntries(questions.map((question) => [question.id, question.correctId]));
    const passed = await submitQuizAttempt(studentId, quiz.id, right);
    assert.equal(passed.passed, true);
  }
  const tasks = await asActor(service, () => sql<{ id: string }>("select id from assignments where course_slug = 'it-support-helpdesk'"));
  const admins = await asActor(service, () => sql<{ id: string }>("select id from users where role = 'admin'"));
  for (const task of tasks) {
    await submitAssignmentWork(studentId, task.id, "This is a complete written answer for the practical task.");
    const submission = await asActor(service, () => sql<{ id: string }>("select id from submissions where assignment_id = $1 and user_id = $2", [task.id, studentId]));
    await gradeAttempt(admins[0]!.id, submission[0]!.id, "graded", "Clear and practical.", 80);
  }
  const certificates = await asActor(service, () => sql<{ id: string }>("select id from certificates where user_id = $1", [studentId]));
  assert.equal(certificates.length, 1);
  const shown = await publicCertificate(certificates[0]!.id);
  assert.equal(shown?.student_name, "Amina Bello");
  assert.equal("email" in (shown ?? {}), false);

  const adminId = admins[0]!.id;
  const lateSlug = await createCourse(adminId, { title: "Late work sample", summary: "A short paid practice course for the late rule.", category: "IT support", priceNaira: 0, subscriptionEligible: false, publish: true });
  await enrolInCourse(studentId, lateSlug, "http://localhost");
  const taskId = "late-task";
  await asActor(service, () => sql("insert into assignments (id, course_slug, title, objective, instructions, due_days) values ($1,$2,'Late task','','[]'::jsonb,1)", [taskId, lateSlug]));
  await asActor(service, () => sql("update enrolments set started_on = now() - interval '5 days' where user_id = $1 and course_slug = $2", [studentId, lateSlug]));
  await assert.rejects(() => submitAssignmentWork(studentId, taskId, "This answer is too late to accept now."));
  await asActor(service, () => sql("update enrolments set started_on = now() - interval '30 hours' where user_id = $1 and course_slug = $2", [studentId, lateSlug]));
  const late = await submitAssignmentWork(studentId, taskId, "This answer is one day late and should be marked down.");
  assert.equal(late.daysLate, 1);
  assert.equal(late.penalty, 10);

  process.env.PAYSTACK_SECRET_KEY = "test_webhook_secret";
  const paidSlug = await createCourse(adminId, { title: "Paid sample course", summary: "A sample course used to test a payment notice.", category: "Data", priceNaira: 7500, subscriptionEligible: false, publish: true });
  const reference = "PSK-webhook-test";
  await asActor(service, () =>
    sql(
      `insert into payments (id, user_id, reference, description, amount_naira, status, kind, course_slug, instructor_share, platform_share, mode)
       values ('pay-webhook', $1, $2, 'Paid sample course', 7500, 'pending', 'course', $3, 5250, 2250, 'paystack')`,
      [studentId, reference, paidSlug],
    ),
  );
  const payload = JSON.stringify({ event: "charge.success", data: { reference } });
  const signature = createHmac("sha512", "test_webhook_secret").update(payload).digest("hex");
  await assert.rejects(() => applyPaystackEvent(payload, "bad-signature"));
  await applyPaystackEvent(payload, signature);
  const payment = await asActor(service, () => sql<{ status: string }>("select status from payments where reference = $1", [reference]));
  assert.equal(payment[0]!.status, "paid");
  const access = await asActor(service, () => sql<{ access: string }>("select access from enrolments where user_id = $1 and course_slug = $2", [studentId, paidSlug]));
  assert.equal(access[0]!.access, "purchase");
  delete process.env.PAYSTACK_SECRET_KEY;
});

test("Flutterwave checkout verifies the provider transaction and fulfils only once", async () => {
  await fresh();
  const originalFetch = globalThis.fetch;
  process.env.FLW_SECRET_KEY = "test_flutterwave_secret";
  process.env.FLW_SECRET_HASH = "test_flutterwave_webhook_hash";
  try {
    await createFirstAdmin({ name: "Owner Admin", email: "owner@example.com", password: "Admin1234", origin: "http://localhost" });
    const admin = await asActor(service, () => sql<{ id: string }>("select id from users where role = 'admin'"));
    const account = await registerAccount({
      name: "Flutterwave Learner",
      email: "flutterwave-learner@example.com",
      password: "Student1",
      consent: true,
      dateOfBirth: "2000-04-01",
      userAgent: "test",
      origin: "http://localhost",
      ip: "203.0.113.44",
    });
    const token = new URL(account.verifyUrl!).searchParams.get("token")!;
    await verifyEmailToken(token);
    const learners = await asActor(service, () => sql<{ id: string }>("select id from users where email = 'flutterwave-learner@example.com'"));
    const courseSlug = await createCourse(admin[0]!.id, {
      title: "Flutterwave test course",
      summary: "A course used to verify hosted payment checkout.",
      category: "IT support",
      priceNaira: 7500,
      subscriptionEligible: false,
      publish: true,
    });
    let expectedAmount = 0;
    let expectedReference = "";
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith("/v3/payments")) {
        return new Response(JSON.stringify({ status: "success", data: { link: "https://checkout.flutterwave.com/test" } }), { status: 200 });
      }
      if (url.includes("/v3/transactions/123456/verify")) {
        return new Response(JSON.stringify({
          status: "success",
          data: { status: "successful", tx_ref: expectedReference, currency: "NGN", amount: expectedAmount },
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ status: "error", data: null }), { status: 404 });
    };
    const checkout = await beginCheckout({ userId: learners[0]!.id, kind: "course", slug: courseSlug, origin: "http://localhost" });
    assert.equal(checkout.mode, "flutterwave");
    assert.equal(checkout.url, "https://checkout.flutterwave.com/test");
    expectedReference = checkout.reference;
    const pending = await asActor(service, () => sql<{ amount_naira: number; mode: string }>("select amount_naira, mode from payments where reference = $1", [expectedReference]));
    expectedAmount = Number(pending[0]!.amount_naira);
    assert.equal(pending[0]!.mode, "flutterwave");
    const payload = JSON.stringify({
      event: "charge.completed",
      data: { id: 123456, tx_ref: expectedReference, status: "successful", currency: "NGN", amount: expectedAmount },
    });
    await assert.rejects(() => applyFlutterwaveEvent(payload, "incorrect-hash"));
    assert.equal(await confirmPaymentReturn(expectedReference, "123456"), true);
    await applyFlutterwaveEvent(payload, "test_flutterwave_webhook_hash");
    await applyFlutterwaveEvent(payload, "test_flutterwave_webhook_hash");
    const paid = await asActor(service, () => sql<{ status: string }>("select status from payments where reference = $1", [expectedReference]));
    assert.equal(paid[0]!.status, "paid");
    const enrolments = await asActor(service, () => sql<{ id: string }>("select id from enrolments where user_id = $1 and course_slug = $2", [learners[0]!.id, courseSlug]));
    assert.equal(enrolments.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.FLW_SECRET_KEY;
    delete process.env.FLW_SECRET_HASH;
  }
});


test("approved instructors register verified Flutterwave settlement subaccounts", async () => {
  await fresh();
  const originalFetch = globalThis.fetch;
  process.env.FLW_SECRET_KEY = "test_flutterwave_secret";
  process.env.FLW_MARKETPLACE_APPROVED = "true";
  try {
    const account = await registerAccount({
      name: "Direct Settlement Instructor", email: "direct-instructor@example.com", password: "Instructor123",
      consent: true, dateOfBirth: "1990-01-01", userAgent: "test", origin: "http://localhost", ip: "203.0.113.60",
    });
    await verifyEmailToken(new URL(account.verifyUrl!).searchParams.get("token")!);
    const rows = await asActor(service, () => sql<{ id: string }>("select id from users where email = 'direct-instructor@example.com'"));
    const instructorId = rows[0]!.id;
    await asActor(service, () => sql("update users set role = 'instructor' where id = $1", [instructorId]));
    let createdPayload: Record<string, unknown> = {};
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith("/v3/banks/NG")) {
        return new Response(JSON.stringify({ status: "success", data: [{ id: 191, code: "044", name: "Access Bank", has_branches: false }] }), { status: 200 });
      }
      if (url.endsWith("/v3/accounts/resolve")) {
        return new Response(JSON.stringify({ status: "success", data: { account_name: "Direct Settlement Instructor", account_number: "0123456789" } }), { status: 200 });
      }
      if (url.endsWith("/v3/subaccounts")) {
        createdPayload = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        return new Response(JSON.stringify({ status: "success", data: { subaccount_id: "RS_DIRECT_TEST" } }), { status: 200 });
      }
      return new Response(JSON.stringify({ status: "error", message: "Unexpected request" }), { status: 404 });
    };
    const result = await updateProfile(instructorId, {
      name: "Direct Settlement Instructor", location: "Lagos", bio: "", occupation: "Instructor", interests: ["Cloud"], portfolioPublic: false,
      payoutBankCode: "044", payoutAccountNumber: "0123456789", payoutBranchCode: "", payoutMobile: "08012345678",
    });
    assert.equal(result.payoutAccountVerified, true);
    assert.equal(result.payoutSubaccountReady, true);
    assert.equal(createdPayload.country, "NG");
    assert.equal(createdPayload.split_type, "percentage");
    assert.equal(createdPayload.split_value, 0.3);
    assert.equal(createdPayload.business_mobile, "08012345678");
    const saved = await asActor(service, () => sql<{ flutterwave_subaccount_id: string; payout_mobile: string }>(
      "select flutterwave_subaccount_id, payout_mobile from users where id = $1",
      [instructorId],
    ));
    assert.equal(saved[0]!.flutterwave_subaccount_id, "RS_DIRECT_TEST");
    assert.equal(saved[0]!.payout_mobile, "08012345678");
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.FLW_SECRET_KEY;
    delete process.env.FLW_MARKETPLACE_APPROVED;
  }
});

test("Flutterwave instructor payout waits for admin approval and records transfer completion", async () => {
  await fresh();
  const originalFetch = globalThis.fetch;
  process.env.FLW_SECRET_KEY = "test_flutterwave_secret";
  process.env.FLW_SECRET_HASH = "test_flutterwave_webhook_hash";
  try {
    await createFirstAdmin({ name: "Owner Admin", email: "owner@example.com", password: "Admin1234", origin: "http://localhost" });
    const admin = await asActor(service, () => sql<{ id: string }>("select id from users where role = 'admin'"));
    const instructor = await registerAccount({
      name: "Course Instructor", email: "instructor@example.com", password: "Instructor1",
      consent: true, dateOfBirth: "1990-01-01", userAgent: "test", origin: "http://localhost", ip: "203.0.113.55",
    });
    const verifyToken = new URL(instructor.verifyUrl!).searchParams.get("token")!;
    await verifyEmailToken(verifyToken);
    const instructorRows = await asActor(service, () => sql<{ id: string }>("select id from users where email = 'instructor@example.com'"));
    const instructorId = instructorRows[0]!.id;
    await asActor(service, () => sql(
      "update users set role = 'instructor', payout_bank_code = '044', payout_account_number = '0123456789', payout_account_name = 'Course Instructor', payout_account_verified_at = now(), payout_mobile = '08012345678', flutterwave_subaccount_id = 'RS_TEST_INSTRUCTOR' where id = $1",
      [instructorId],
    ));
    const learner = await registerAccount({
      name: "Payout Learner", email: "payout-learner@example.com", password: "Learner123",
      consent: true, dateOfBirth: "1995-01-01", userAgent: "test", origin: "http://localhost", ip: "203.0.113.56",
    });
    const learnerToken = new URL(learner.verifyUrl!).searchParams.get("token")!;
    await verifyEmailToken(learnerToken);
    const learnerRows = await asActor(service, () => sql<{ id: string }>("select id from users where email = 'payout-learner@example.com'"));
    const courseSlug = await createCourse(admin[0]!.id, {
      title: "Payout test course", summary: "Course for payout test.", category: "IT support",
      priceNaira: 7500, subscriptionEligible: false, publish: true,
    });
    await asActor(service, () => sql("update courses set owner = 'instructor', instructor_id = $2 where slug = $1", [courseSlug, instructorId]));
    await assert.rejects(
      beginCheckout({ userId: learnerRows[0]!.id, kind: "course", slug: courseSlug, origin: "http://localhost" }),
      /marketplace approval/,
    );
    process.env.FLW_MARKETPLACE_APPROVED = "true";
    let transferReference = "";
    let paymentReference = "";
    let paymentAmount = 0;
    let providerTransferStatus = "NEW";
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith("/v3/banks/NG")) {
        return new Response(JSON.stringify({ status: "success", data: [{ id: 191, code: "044", name: "Access Bank", has_branches: false }] }), { status: 200 });
      }
      if (url.endsWith("/v3/accounts/resolve")) {
        return new Response(JSON.stringify({ status: "success", data: { account_name: "Course Instructor", account_number: "0123456789" } }), { status: 200 });
      }
      if (url.includes("/v3/transfers/fee")) {
        return new Response(JSON.stringify({ status: "success", data: [{ currency: "NGN", fee: 10 }] }), { status: 200 });
      }
      if (url.endsWith("/v3/transfers")) {
        const body = JSON.parse(String(init?.body ?? "{}")) as { reference: string; amount: number };
        transferReference = body.reference;
        assert.equal(body.amount, 5240);
        return new Response(JSON.stringify({ status: "success", data: { id: 987654, status: "NEW", fee: 10 } }), { status: 200 });
      }
      if (url.endsWith("/v3/transfers/987654")) {
        return new Response(JSON.stringify({ status: "success", data: { id: 987654, reference: transferReference, status: providerTransferStatus, fee: 10 } }), { status: 200 });
      }
      if (url.endsWith("/v3/payments")) {
        const payload = JSON.parse(String(init?.body ?? "{}")) as { session_duration?: number; subaccounts?: Array<{ id: string; transaction_charge_type: string; transaction_charge: number }> };
        assert.equal(payload.session_duration, 60);
        assert.deepEqual(payload.subaccounts, [{ id: "RS_TEST_INSTRUCTOR", transaction_charge_type: "flat", transaction_charge: 2813 }]);
        return new Response(JSON.stringify({ status: "success", data: { link: "https://checkout.flutterwave.com/payout-test" } }), { status: 200 });
      }
      if (url.includes("/v3/transactions/123456/verify")) {
        return new Response(JSON.stringify({
          status: "success",
          data: { status: "successful", tx_ref: paymentReference, currency: "NGN", amount: paymentAmount },
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ status: "error", message: "Unexpected request" }), { status: 404 });
    };
    const checkout = await beginCheckout({ userId: learnerRows[0]!.id, kind: "course", slug: courseSlug, origin: "http://localhost" });
    paymentReference = checkout.reference;
    await assert.rejects(
      updateProfile(instructorId, {
        name: "Course Instructor", location: "Lagos", bio: "", occupation: "Instructor", interests: [], portfolioPublic: false,
        payoutBankCode: "044", payoutAccountNumber: "0123456789", payoutBranchCode: "", payoutMobile: "08012345679",
      }),
      /checkout session is still open/,
    );
    const paymentRows = await asActor(service, () => sql<{ id: string; amount_naira: number; instructor_share: number; platform_share: number; split_subaccount_id: string | null }>("select id, amount_naira, instructor_share, platform_share, split_subaccount_id from payments where reference = $1", [paymentReference]));
    paymentAmount = Number(paymentRows[0]!.amount_naira);
    assert.equal(Number(paymentRows[0]!.instructor_share), 5250);
    assert.equal(Number(paymentRows[0]!.platform_share), 2813);
    assert.equal(paymentRows[0]!.split_subaccount_id, "RS_TEST_INSTRUCTOR");
    const chargeEvent = JSON.stringify({
      event: "charge.completed",
      data: { id: 123456, tx_ref: paymentReference, status: "successful", currency: "NGN", amount: paymentAmount },
    });
    await applyFlutterwaveEvent(chargeEvent, "test_flutterwave_webhook_hash");
    const splitEarnings = await asActor(service, () => sql<{ id: string }>(
      "select id from instructor_earnings where payment_id = $1",
      [paymentRows[0]!.id],
    ));
    assert.equal(splitEarnings.length, 0);

    // Historical payments created before checkout splitting still use the
    // legacy payout ledger and can be completed by an administrator.
    await asActor(service, () => sql(
      `insert into payments (id, user_id, reference, description, amount_naira, net_naira, vat_naira, status, kind, course_slug, instructor_share, platform_share, mode)
       values ('legacy-payment-1',$1,'PSK-LEGACY-1','Legacy course sale',8063,7500,563,'pending','course',$2,5250,2813,'flutterwave')`,
      [learnerRows[0]!.id, courseSlug],
    ));
    await fulfilPayment("PSK-LEGACY-1");
    const earnedRows = await asActor(service, () => sql<{ id: string; amount_naira: number; status: string }>(
      "select id, amount_naira, status from instructor_earnings where payment_id = 'legacy-payment-1'",
    ));
    assert.equal(earnedRows.length, 1);
    assert.equal(Number(earnedRows[0]!.amount_naira), 5250);
    assert.equal(earnedRows[0]!.status, "pending");
    await asActor(service, () => sql("update instructor_earnings set eligible_on = now() - interval '1 day' where id = $1", [earnedRows[0]!.id]));
    const initiated = await createInstructorPayout(admin[0]!.id, instructorId, "http://localhost/api/flutterwave/webhook");
    assert.equal(initiated.status, "processing");
    assert.equal(initiated.amount, 5240);
    assert.ok(transferReference.startsWith("SKP-"));
    const processing = await asActor(service, () => sql<{ status: string }>("select status from instructor_earnings where payment_id = 'legacy-payment-1'"));
    assert.equal(processing[0]!.status, "processing");
    const payoutRows = await asActor(service, () => sql<{ id: string; transfer_id: string; transfer_reference: string }>("select id, transfer_id, transfer_reference from instructor_payouts where transfer_reference = $1", [transferReference]));
    assert.equal(payoutRows.length, 1);
    assert.equal(payoutRows[0]!.transfer_id, "987654");
    assert.equal(payoutRows[0]!.transfer_reference, transferReference);
    assert.equal(await refreshInstructorPayout(admin[0]!.id, payoutRows[0]!.id), "PROCESSING");
    const afterPendingRefresh = await asActor(service, () => sql<{ status: string }>("select status from instructor_earnings where payment_id = 'legacy-payment-1'"));
    assert.equal(afterPendingRefresh[0]!.status, "processing");
    providerTransferStatus = "SUCCESSFUL";
    assert.equal(await applyFlutterwaveTransferEvent({
      event: "transfer.completed",
      data: { id: 987654, reference: transferReference, status: "SUCCESSFUL" },
    }), true);
    const completed = await asActor(service, () => sql<{ payout_status: string; earning_status: string }>(
      "select p.status as payout_status, e.status as earning_status from instructor_payouts p join instructor_earnings e on e.payout_id = p.id where p.transfer_reference = $1",
      [transferReference],
    ));
    assert.equal(completed[0]!.payout_status, "paid");
    assert.equal(completed[0]!.earning_status, "paid");
    // A delayed failure notification must not reverse a confirmed payout or
    // release its earnings for a second transfer.
    await applyFlutterwaveEvent(JSON.stringify({
      event: "transfer.completed",
      data: { id: 987654, reference: transferReference, status: "FAILED" },
    }), "test_flutterwave_webhook_hash");
    const afterDelayedFailure = await asActor(service, () => sql<{ payout_status: string; earning_status: string }>(
      "select p.status as payout_status, e.status as earning_status from instructor_payouts p join instructor_earnings e on e.payout_id = p.id where p.transfer_reference = $1",
      [transferReference],
    ));
    assert.equal(afterDelayedFailure[0]!.payout_status, "paid");
    assert.equal(afterDelayedFailure[0]!.earning_status, "paid");
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.FLW_SECRET_KEY;
    delete process.env.FLW_SECRET_HASH;
    delete process.env.FLW_MARKETPLACE_APPROVED;
  }
});

test("guardian wait, VAT, quiz lock, resubmissions and certificate status", async () => {
  await fresh();
  assert.equal(vatOf(2000, 7.5, true).total, 2150);
  assert.equal(vatOf(20000, 7.5, true).total, 21500);
  assert.equal(vatOf(7500, 7.5, true).vat, 563);
  assert.equal(vatOf(2000, 7.5, false).total, 2000);
  assert.match(refundDecision({ kind: "course", paidAt: new Date("2026-12-10T12:00:00Z"), now: new Date("2026-12-16T12:00:00Z"), progressPercent: 10, hasCertificate: false }).reason, /including VAT/);

  await createFirstAdmin({ name: "Owner Admin", email: "owner@example.com", password: "Admin1234", origin: "http://localhost" });
  const admins = await asActor(service, () => sql<{ id: string }>("select id from users where role = 'admin'"));
  const adminId = admins[0]!.id;
  await assert.rejects(() => registerAccount({ name: "Too Young", email: "young@example.com", password: "Student1", consent: true, dateOfBirth: "2014-06-01", userAgent: "test", origin: "http://localhost", ip: "203.0.113.30" }), /aged 13/);

  const teen = await registerAccount({
    name: "Teen Learner",
    email: "teen@example.com",
    password: "Student1",
    consent: true,
    dateOfBirth: "2012-06-01",
    userAgent: "teen-browser",
    guardian: { name: "Grace Learner", email: "grace@example.com", phone: "08012345678", relationship: "Parent", consent: true },
    origin: "http://localhost",
    ip: "203.0.113.31",
  });
  assert.match(teen.guardianUrl ?? "", /\/guardian\/confirm\?token=/);
  await verifyEmailToken(new URL(teen.verifyUrl!).searchParams.get("token")!);
  const teens = await asActor(service, () => sql<{ id: string; terms_version: string; terms_accepted_at: string }>("select id, terms_version, terms_accepted_at from users where email = 'teen@example.com'"));
  const teenId = teens[0]!.id;
  assert.equal(teens[0]!.terms_version, "0.3");
  assert.ok(teens[0]!.terms_accepted_at);
  await assert.rejects(() => enrolInCourse(teenId, "it-support-helpdesk", "http://localhost"));
  await assert.rejects(() => beginCheckout({ userId: teenId, kind: "subscription", planId: "monthly", origin: "http://localhost" }));
  const preview = await asActor(service, () => sql<{ id: string }>("select id from lessons where course_slug = 'it-support-helpdesk' and preview = true limit 1"));
  assert.equal(await lessonPlayback(teenId, preview[0]!.id, "480"), null);
  const lockedLesson = await asActor(service, () => sql<{ id: string }>("select id from lessons where course_slug = 'it-support-helpdesk' and preview = false limit 1"));
  await assert.rejects(() => lessonPlayback(teenId, lockedLesson[0]!.id, "480"));

  await confirmGuardian(new URL(teen.guardianUrl!).searchParams.get("token")!, "203.0.113.32", "guardian-browser");
  assert.equal((await enrolInCourse(teenId, "it-support-helpdesk", "http://localhost")).status, "enrolled");
  await assert.rejects(() => applyToTeach(teenId, "Support", "A short outline of a helpdesk course for beginners.", false));
  await applyToTeach(teenId, "Support", "A short outline of a helpdesk course for beginners.", true);
  const application = await asActor(service, () => sql<{ terms_version: string; terms_accepted_at: string }>("select terms_version, terms_accepted_at from applications where user_id = $1", [teenId]));
  assert.equal(application[0]!.terms_version, "0.3");
  assert.ok(application[0]!.terms_accepted_at);

  await registerAccount({
    name: "Doomed Learner",
    email: "doomed@example.com",
    password: "Student1",
    consent: true,
    dateOfBirth: "2012-01-01",
    userAgent: "teen-browser",
    guardian: { name: "Pat Learner", email: "pat@example.com", phone: "08012345679", relationship: "Grandparent", consent: true },
    origin: "http://localhost",
    ip: "203.0.113.33",
  });
  await asActor(service, () => sql("update guardian_consents set consented_at = now() - interval '15 days' where user_id = (select id from users where email = 'doomed@example.com')"));
  await purgeExpiredTeens();
  const gone = await asActor(service, () => sql("select id from users where email = 'doomed@example.com'"));
  assert.equal(gone.length, 0);
  const audit = await asActor(service, () => sql<{ action: string }>("select action from audit_log where action = 'Deleted unconfirmed teen account'"));
  assert.equal(audit.length, 1);

  const quiz = await asActor(service, () => sql<{ id: string; questions: QuizQuestion[] | string }>("select id, questions from quizzes where course_slug = 'it-support-helpdesk' limit 1"));
  const questions = typeof quiz[0]!.questions === "string" ? (JSON.parse(quiz[0]!.questions) as QuizQuestion[]) : quiz[0]!.questions;
  const wrong = Object.fromEntries(questions.map((question) => [question.id, "nope"]));
  await submitQuizAttempt(teenId, quiz[0]!.id, wrong);
  await submitQuizAttempt(teenId, quiz[0]!.id, wrong);
  await submitQuizAttempt(teenId, quiz[0]!.id, wrong);
  await assert.rejects(() => submitQuizAttempt(teenId, quiz[0]!.id, wrong));
  await asActor(service, () => sql("update quiz_attempts set created_at = now() - interval '2 hours' where user_id = $1 and quiz_id = $2", [teenId, quiz[0]!.id]));
  await asActor(service, () => sql("update quiz_locks set locked_until = now() - interval '1 hour' where user_id = $1 and quiz_id = $2", [teenId, quiz[0]!.id]));
  assert.equal((await submitQuizAttempt(teenId, quiz[0]!.id, wrong)).passed, false);

  const task = await asActor(service, () => sql<{ id: string }>("select id from assignments where course_slug = 'it-support-helpdesk' limit 1"));
  const answer = "This is a complete written answer for the practical task.";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await submitAssignmentWork(teenId, task[0]!.id, answer);
    const submission = await asActor(service, () => sql<{ id: string }>("select id from submissions where assignment_id = $1 and user_id = $2", [task[0]!.id, teenId]));
    await gradeAttempt(adminId, submission[0]!.id, "revision_requested", "Please try once more.");
  }
  await assert.rejects(() => submitAssignmentWork(teenId, task[0]!.id, answer));

  await asActor(service, () => sql("insert into certificates (id, user_id, course_slug, student_name, course_title, skills_line, study_hours, module_count) values ('SK-2026-90001', $1, 'it-support-helpdesk', 'Teen Learner', 'IT Support', 'Helpdesk support.', 4, 2)", [teenId]));
  assert.equal((await publicCertificate("SK-2026-90001"))?.status, "valid");
  await asActor(service, () => sql("update certificates set listed = false where id = 'SK-2026-90001'"));
  const hidden = await publicCertificate("SK-2026-90001");
  assert.equal(hidden?.status, "hidden");
  assert.equal(hidden?.student_name, undefined);
  await asActor(service, () => sql("update certificates set listed = true where id = 'SK-2026-90001'"));
  await revokeCertificate(adminId, "SK-2026-90001", "Issued in error");
  const revoked = await publicCertificate("SK-2026-90001");
  assert.equal(revoked?.status, "revoked");
  assert.equal(revoked && "revoke_reason" in revoked, false);

  delete process.env.PAYSTACK_SECRET_KEY;
  const checkout = await beginCheckout({ userId: teenId, kind: "subscription", planId: "monthly", origin: "http://localhost" });
  const payment = await asActor(service, () => sql<{ net_naira: number; vat_naira: number; amount_naira: number }>("select net_naira, vat_naira, amount_naira from payments where reference = $1", [checkout.reference]));
  assert.equal(Number(payment[0]!.net_naira), 2000);
  assert.equal(Number(payment[0]!.vat_naira), 150);
  assert.equal(Number(payment[0]!.amount_naira), 2150);
});
