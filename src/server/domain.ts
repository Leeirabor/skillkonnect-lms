import { randomBytes } from "node:crypto";
import { PASS_MARK, TERMS_VERSION } from "@/lib/copy";
import { asActor, sql } from "@/lib/db";
import { audit, hashPassword, nid, rateLimit, sha256, slugify, validEmail, validPassword, verifyPassword } from "@/server/auth";
import { mailConfigured, sendEmail } from "@/server/mail";
import { createFlutterwaveSubaccount, initializeFlutterwave, paymentsMode, refundFlutterwave, refundPaystack, verifyFlutterwaveSignature, verifyFlutterwaveTransaction, verifyPayScrowSignature, verifyPaystackSignature } from "@/server/payments";
import { paidCheckoutEnabled, splitCheckoutEnabled } from "@/server/flags";
import { applyFlutterwaveTransferEvent, listFlutterwaveBanks, listFlutterwaveBranches, resolveFlutterwaveAccount } from "@/server/payouts";
import { ageYears, daysLate, dueFromEnrolment, latePenalty, priceBand, quizAllowance, recordedGrade, scoreQuiz, vatOf, type AttemptStamp, type QuizQuestion } from "@/server/rules";
import { ensureSeed } from "@/server/seed";
import { imageUrl, playbackUrl, uploadImage, uploadVideo, videoConfigured, type VideoQuality } from "@/server/video";
import { notifyCourseInstructor, notifyRoles, notifyUser } from "@/server/notifications";

const service = { id: "", role: "service" };

export class AppError extends Error {}

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  google_sub?: string | null;
  profile_image_public_id?: string | null;
  name: string;
  role: string;
  status: string;
  email_verified_at: string | null;
  location: string;
  bio: string;
  occupation: string;
  interests: string[];
  public_slug: string;
  paystack_subaccount: string;
  payscrow_bank_code: string;
  payscrow_account_number: string;
  payscrow_account_name: string;
  payout_bank_code: string;
  payout_account_number: string;
  payout_account_name: string;
  payout_account_verified_at: string | null;
  payout_branch_code: string;
  payout_mobile: string;
  flutterwave_subaccount_id: string | null;
  date_of_birth: string | Date | null;
  portfolio_public: boolean;
  terms_version: string;
  terms_accepted_at: string | null;
};

export type AccountGate = "adult" | "confirmed" | "pending" | "revoked" | "too_young";

export async function registerAccount(input: {
  name: string;
  email: string;
  password: string;
  consent: boolean;
  dateOfBirth: string;
  origin: string;
  ip: string;
  userAgent: string;
  guardian?: { name: string; email: string; phone: string; relationship: string; consent: boolean };
}) {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!input.consent) throw new AppError("Please accept the Terms and the Privacy notice.");
  if (name.length < 2) throw new AppError("Enter your name.");
  if (!validEmail(email)) throw new AppError("Enter a valid email address.");
  if (!validPassword(input.password)) throw new AppError("Use at least 8 characters, including a letter and a number.");
  const age = ageYears(input.dateOfBirth, new Date());
  if (age == null) throw new AppError("Enter a real date of birth.");
  if (age < 13) throw new AppError("SkillKonnect is for learners aged 13 and over.");
  const minor = age < 18;
  const guardian = input.guardian;
  if (minor) {
    if (!guardian?.consent) throw new AppError("A parent or guardian must consent before a learner under 18 can register.");
    if (!guardian.name || guardian.name.trim().length < 2) throw new AppError("Enter the guardian's full name.");
    if (!validEmail(guardian.email)) throw new AppError("Enter the guardian's email.");
    if (guardian.email.trim().toLowerCase() === email) throw new AppError("The guardian's email must be different from the learner's email.");
    if (guardian.phone.replace(/\D/g, "").length < 7) throw new AppError("Enter the guardian's phone number.");
    if (!["Parent", "Legal guardian", "Grandparent"].includes(guardian.relationship)) throw new AppError("Choose how the guardian is related to the learner.");
  }
  if (!(await rateLimit(`signup:${input.ip}`, 8))) throw new AppError("Too many attempts. Wait a few minutes and try again.");
  await ensureSeed();
  await purgeExpiredTeens();
  const existing = await asActor(service, () => sql<{ id: string }>("select id from users where email = $1", [email]));
  if (existing.length) throw new AppError("That email is already registered. Log in instead.");
  const id = nid();
  const passwordHash = await hashPassword(input.password);
  await asActor(service, () =>
    sql(
      `insert into users (id, email, password_hash, name, role, status, public_slug, date_of_birth, terms_version, terms_accepted_at)
       values ($1,$2,$3,$4,'student','active',$5,$6,$7,now())`,
      [id, email, passwordHash, name, slugify(name), input.dateOfBirth, TERMS_VERSION],
    ),
  );
  let guardianUrl: string | null = null;
  if (minor && guardian) {
    await asActor(service, () =>
      sql(
        `insert into guardian_consents (id, user_id, guardian_name, guardian_email, guardian_phone, relationship, consent_ip, consent_user_agent)
         values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [nid(), id, guardian.name.trim(), guardian.email.trim().toLowerCase(), guardian.phone.trim(), guardian.relationship, input.ip, input.userAgent.slice(0, 300)],
      ),
    );
    guardianUrl = await issueToken(id, "guardian", input.origin, "/guardian/confirm?token=");
    await sendEmail({
      to: guardian.email.trim().toLowerCase(),
      subject: `Please confirm ${name}'s SkillKonnect account`,
      text: `${name} has asked to learn on SkillKonnect and named you as their ${guardian.relationship.toLowerCase()}.\n\nConfirm the account within 14 days:\n${guardianUrl}\n\nUntil you confirm, ${name} can browse and watch free previews only. Only you can pay. If you do not confirm within 14 days, the account is deleted.\n\nIf you did not expect this, you can ignore it.`,
    });
  }
  const verifyUrl = await issueToken(id, "verify", input.origin, "/verify-email?token=");
  await sendEmail({
    to: email,
    subject: "Welcome to SkillKonnect",
    text: `Welcome, ${name}.\n\nConfirm your email:\n${verifyUrl}\n\n${minor ? "Your guardian also has 14 days to confirm the account. Until then you can browse and watch free previews. Only your guardian can pay.\n\n" : ""}If you did not create this account, you can ignore this message.`,
  });
  await audit(name, "Registered", `${email} terms ${TERMS_VERSION}`);
  await notifyRoles(["admin"], { kind: "registration", title: "New learner registration", message: `${name} created a learner account.`, href: "/admin/users" });
  const showLinks = !mailConfigured();
  return { verifyUrl: showLinks ? verifyUrl : null, guardianUrl: showLinks ? guardianUrl : null };
}

export async function createFirstAdmin(input: { name: string; email: string; password: string; origin: string }) {
  await ensureSeed();
  const admins = await asActor(service, () => sql("select id from users where role = 'admin' limit 1"));
  if (admins.length) throw new AppError("An administrator already exists. Log in instead.");
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (name.length < 2 || !validEmail(email) || !validPassword(input.password)) throw new AppError("Enter a name, a valid email, and a password with a letter and a number.");
  const id = nid();
  const passwordHash = await hashPassword(input.password);
  await asActor(service, () =>
    sql(
      `insert into users (id, email, password_hash, name, role, status, email_verified_at, public_slug) values ($1,$2,$3,$4,'admin','active',now(),$5)`,
      [id, email, passwordHash, name, slugify(name)],
    ),
  );
  await audit(name, "Created the first administrator", email);
  return saveSession(id);
}

export async function loginAccount(input: { email: string; password: string; ip: string }) {
  const email = input.email.trim().toLowerCase();
  if (!(await rateLimit(`login:${input.ip}:${email}`, 8))) throw new AppError("Too many attempts. Wait a few minutes and try again.");
  await ensureSeed();
  await purgeExpiredTeens();
  const rows = await asActor(service, () => sql<UserRow>("select * from users where email = $1", [email]));
  const user = rows[0];
  if (!user) throw new AppError("No SkillKonnect account found for this email. Create an account to continue.");
  if (!(await verifyPassword(input.password, user.password_hash))) throw new AppError("That email and password do not match.");
  await audit(user.name, "Logged in", user.email);
  return saveSession(user.id);
}

export async function loginWithGoogle(emailInput: string, googleSubject: string) {
  const email = emailInput.trim().toLowerCase();
  if (!validEmail(email) || !googleSubject) throw new AppError("Google did not provide a valid account.");
  await ensureSeed();
  const rows = await asActor(service, () => sql<{ id: string; name: string; role: string; status: string; google_sub: string | null }>(
    "select id, name, role, status, google_sub from users where email = $1",
    [email],
  ));
  const user = rows[0];
  if (!user) throw new AppError("No SkillKonnect account uses this Google email yet. Create an account with your email first.");
  if (user.status !== "active") throw new AppError("This account is not active. Contact SkillKonnect support.");
  if (user.google_sub && user.google_sub !== googleSubject) throw new AppError("This account is already linked to a different Google account.");
  await asActor(service, () => sql(
    "update users set google_sub = $2, email_verified_at = coalesce(email_verified_at, now()) where id = $1",
    [user.id, googleSubject],
  ));
  await audit(user.name, "Logged in with Google", email);
  return saveSession(user.id);
}

export async function verifyEmailToken(token: string) {
  const userId = await consumeToken(token, "verify");
  await asActor(service, () => sql("update users set email_verified_at = now() where id = $1", [userId]));
  return saveSession(userId);
}

export async function requestPasswordReset(input: { email: string; origin: string; ip: string }) {
  const email = input.email.trim().toLowerCase();
  if (!(await rateLimit(`reset:${input.ip}`, 8))) throw new AppError("Too many attempts. Wait a few minutes and try again.");
  await ensureSeed();
  const rows = await asActor(service, () => sql<{ id: string }>("select id from users where email = $1", [email]));
  if (!rows[0]) return { resetUrl: null as string | null };
  const resetUrl = await issueToken(rows[0].id, "reset", input.origin, "/reset-password?token=");
  await sendEmail({
    to: email,
    subject: "Reset your SkillKonnect password",
    text: `Use this link within one hour to choose a new password:\n${resetUrl}\n\nIf you did not ask for this, you can ignore it.`,
  });
  return { resetUrl: mailConfigured() ? null : resetUrl };
}

export async function resetPassword(token: string, password: string) {
  if (!validPassword(password)) throw new AppError("Use at least 8 characters, including a letter and a number.");
  const userId = await consumeToken(token, "reset");
  const passwordHash = await hashPassword(password);
  await asActor(service, () => sql("update users set password_hash = $2 where id = $1", [userId, passwordHash]));
  return saveSession(userId);
}

export async function userBySession(token: string): Promise<UserRow | null> {
  const rows = await asActor(service, () =>
    sql<UserRow>(
      `select u.* from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`,
      [sha256(token)],
    ),
  );
  return rows[0] ?? null;
}

export async function destroySession(token: string) {
  await asActor(service, () => sql("delete from sessions where token_hash = $1", [sha256(token)]));
}

export async function enrolInCourse(userId: string, slug: string, origin: string) {
  const user = await mustUser(userId);
  assertActive(user);
  assertVerified(user);
  if (user.role !== "student") throw new AppError("Only student accounts can enrol in courses.");
  await assertCanStudy(user);
  const course = await mustCourse(slug);
  if (course.status !== "published") throw new AppError("That course is not in the catalogue.");
  const existing = await asActor(service, () => sql<{ status: string }>("select status from enrolments where user_id = $1 and course_slug = $2", [userId, slug]));
  if (existing[0] && existing[0].status !== "refunded") return { status: "already" as const };
  if (course.price_naira === 0) {
    await writeEnrolment(userId, slug, "free");
    await sendEmail({ to: user.email, subject: `You joined ${course.title}`, text: `You are enrolled on ${course.title}. Open it here:\n${origin}/learn/${slug}` });
    await audit(user.name, "Enrolled", slug);
    await notifyUser(userId, { kind: "enrolment", title: "Course enrolment confirmed", message: `You are enrolled in ${course.title}.`, href: `/learn/${slug}` });
    await notifyCourseInstructor(slug, { kind: "enrolment", title: "New course enrolment", message: `${user.name} enrolled in ${course.title}.`, href: "/instructor/students" });
    await notifyRoles(["admin"], { kind: "enrolment", title: "New course enrolment", message: `${user.name} enrolled in ${course.title}.`, href: "/admin/enrolments" });
    return { status: "enrolled" as const };
  }
  if (!paidCheckoutEnabled()) throw new AppError("Paid checkout is closed for now. Free courses remain open.");
  if ((await liveSubscription(userId)) && course.subscription_eligible && course.owner === "leenkonnect") {
    await writeEnrolment(userId, slug, "subscription");
    await sendEmail({ to: user.email, subject: `You joined ${course.title}`, text: `Your subscription covers ${course.title}.\n${origin}/learn/${slug}` });
    await notifyUser(userId, { kind: "enrolment", title: "Course enrolment confirmed", message: `Your subscription gives you access to ${course.title}.`, href: `/learn/${slug}` });
    await notifyCourseInstructor(slug, { kind: "enrolment", title: "New course enrolment", message: `${user.name} enrolled in ${course.title}.`, href: "/instructor/students" });
    await notifyRoles(["admin"], { kind: "enrolment", title: "New course enrolment", message: `${user.name} enrolled in ${course.title}.`, href: "/admin/enrolments" });
    return { status: "enrolled" as const };
  }
  return { status: "payment" as const };
}

export async function beginCheckout(input: { userId: string; kind: "course" | "subscription"; slug?: string; planId?: "monthly" | "annual"; origin: string; payer?: "learner" | "guardian"; provider?: "flutterwave"; customerPhone?: string }) {
  const user = await mustUser(input.userId);
  assertActive(user);
  assertVerified(user);
  if (user.role !== "student") throw new AppError("Only student accounts can purchase courses or subscriptions.");
  const gate = await accountGate(user);
  if ((gate === "pending" || gate === "revoked" || gate === "too_young") && input.payer !== "guardian") {
    throw new AppError("Only a parent or guardian can pay while this account is waiting for confirmation.");
  }
  if (gate === "revoked" || gate === "too_young") throw new AppError("This account cannot make a payment.");
  if (!paidCheckoutEnabled()) {
    throw new AppError("Paid checkout is closed for now. Free courses remain open.");
  }
  const settings = await readSettings();
  let net = 0;
  let description = "";
  let instructorId = "";
  let subaccountId = "";
  if (input.kind === "course") {
    const course = await mustCourse(input.slug ?? "");
    if (course.status !== "published" || Number(course.price_naira) <= 0) throw new AppError("That course does not need a payment.");
    net = Number(course.price_naira);
    description = String(course.title);
    if (course.owner === "instructor" && !course.instructor_id) throw new AppError("This instructor-led course is missing its settlement owner. Please contact support.");
    instructorId = course.owner === "instructor" ? String(course.instructor_id) : "";
  } else {
    net = input.planId === "annual" ? settings.annual : settings.monthly;
    description = input.planId === "annual" ? "SkillKonnect annual subscription" : "SkillKonnect monthly subscription";
  }

  const priced = vatOf(net, settings.vatRate, settings.vatEnabled);
  const mode = paymentsMode();
  // Ledger mode collects the full amount into SkillKonnect, then pays the
  // instructor from the 7-day admin bank-transfer queue. Split checkout stays
  // in the codebase and runs only when INSTRUCTOR_PAYOUT_MODE=split and
  // FLW_MARKETPLACE_APPROVED=true.
  if (mode === "flutterwave" && input.kind === "course" && instructorId && splitCheckoutEnabled()) {
    const instructors = await asActor(service, () => sql<{
      id: string; role: string; name: string; email: string; payout_bank_code: string;
      payout_account_number: string; payout_account_verified_at: string | null;
      payout_mobile: string; flutterwave_subaccount_id: string | null;
    }>(
      "select id, role, name, email, payout_bank_code, payout_account_number, payout_account_verified_at, payout_mobile, flutterwave_subaccount_id from users where id = $1",
      [instructorId],
    ));
    const instructor = instructors[0];
    if (!instructor || instructor.role !== "instructor" || !instructor.payout_bank_code ||
        !/^\d{10}$/.test(instructor.payout_account_number) || !instructor.payout_account_verified_at ||
        instructor.payout_mobile.replace(/\D/g, "").length < 10 || !instructor.flutterwave_subaccount_id) {
      throw new AppError("This instructor has not completed direct-settlement setup. Please try again after their payout account is verified.");
    }
    subaccountId = instructor.flutterwave_subaccount_id;
  } else if (mode === "flutterwave" && input.kind === "course" && instructorId && !splitCheckoutEnabled()) {
    const instructors = await asActor(service, () => sql<{ role: string }>("select role from users where id = $1", [instructorId]));
    if (instructors[0]?.role !== "instructor") {
      throw new AppError("This instructor-led course is missing its settlement owner. Please contact support.");
    }
  }

  // Only external-instructor course purchases are split. Leenkonnect-owned
  // courses and subscriptions remain entirely with the platform.
  const instructorShare = instructorId ? Math.round(priced.net * 0.7) : 0;
  const platformShare = priced.total - instructorShare;
  // Never allow a missing production credential to fall back to free simulated enrolment.
  if (mode === "simulated" && process.env.NODE_ENV === "production") {
    throw new AppError("Flutterwave is not configured. Please try again later.");
  }
  const reference = `PSK-${nid()}`;
  await asActor(service, () =>
    sql(
      `insert into payments (id, user_id, reference, description, amount_naira, net_naira, vat_naira, status, kind, course_slug, plan_id, instructor_share, platform_share, mode, split_subaccount_id)
       values ($1,$2,$3,$4,$5,$6,$7,'pending',$8,$9,$10,$11,$12,$13,$14)`,
      [nid(), user.id, reference, description, priced.total, priced.net, priced.vat, input.kind, input.slug ?? null, input.planId ?? null, instructorShare, platformShare, mode, subaccountId || null],
    ),
  );
  if (mode === "simulated") {
    await fulfilPayment(reference);
    return { mode, reference, url: `${input.origin}/checkout/success?reference=${reference}` };
  }
  let url = "";
  try {
    if (mode === "flutterwave") {
      url = await initializeFlutterwave({
        email: user.email,
        name: user.name,
        amountNaira: priced.total,
        reference,
        callbackUrl: input.origin + "/checkout/success?reference=" + reference,
        ...(subaccountId ? { subaccountId, platformShareNaira: platformShare } : {}),
      });
    }
  } catch (error) {
    await asActor(service, () => sql("update payments set status = 'failed' where reference = $1 and status = 'pending'", [reference]));
    throw new AppError(error instanceof Error ? error.message : "Payment could not start.");
  }
  return { mode, reference, url };
}

export async function fulfilPayment(reference: string) {
  // Claim payment and grant its entitlement in one database statement. If
  // enrolment or subscription creation fails, PostgreSQL rolls the payment
  // status and instructor earnings back together so a provider retry can heal it.
  const claimed = await asActor(service, () =>
    sql<{
      id: string;
      user_id: string;
      status: string;
      kind: "course" | "subscription";
      course_slug: string | null;
      plan_id: string | null;
      description: string;
      amount_naira: number;
      net_naira: number;
      vat_naira: number;
      instructor_share: number;
    }>(
      `with claimed as (
         update payments set status = 'paid' where reference = $1 and status = 'pending' returning *
       ),
       earned as (
         insert into instructor_earnings (id, payment_id, instructor_id, course_slug, amount_naira)
         select $2, p.id, c.instructor_id, p.course_slug, p.instructor_share
         from claimed p join courses c on c.slug = p.course_slug
         where p.kind = 'course' and p.mode = 'flutterwave' and c.instructor_id is not null and p.instructor_share > 0
           and p.split_subaccount_id is null
         on conflict (payment_id) do nothing
         returning id
       ),
       enrolled as (
         insert into enrolments (id, user_id, course_slug, access, status)
         select $3, p.user_id, p.course_slug, 'purchase', 'active'
         from claimed p where p.kind = 'course' and p.course_slug is not null
         on conflict (user_id, course_slug) do update
           set access = excluded.access, status = 'active', started_on = now()
         returning id
       ),
       expired as (
         update subscriptions s set status = 'expired'
         from claimed p
         where p.kind = 'subscription' and s.user_id = p.user_id
           and s.status in ('active', 'cancels_at_period_end')
         returning s.id
       ),
       subscribed as (
         insert into subscriptions (id, user_id, plan_id, status, renews_on)
         select $4, p.user_id, p.plan_id, 'active',
           now() + case when p.plan_id = 'annual' then interval '12 months' else interval '1 month' end
         from claimed p where p.kind = 'subscription' and p.plan_id is not null
         returning id
       )
       select * from claimed`,
      [reference, nid(), nid(), nid()],
    ),
  );
  const payment = claimed[0];
  if (!payment) return;
  const user = await mustUser(payment.user_id);
  const net = Number(payment.net_naira || payment.amount_naira);
  const vat = Number(payment.vat_naira || 0);
  const total = Number(payment.amount_naira);
  await sendEmail({
    to: user.email,
    subject: "SkillKonnect payment receipt",
    text: `Receipt ${reference}\n${payment.description}\nPrice: ₦${net}\nVAT: ₦${vat}\nTotal: ₦${total}\nThis ${paymentsMode() === "simulated" ? "was a simulated payment. No money moved." : "payment was received."}`,
  });
  await audit(user.name, "Payment succeeded", reference);
  await notifyUser(user.id, { kind: "payment", title: "Payment received", message: `Your payment for ${payment.description} was received.`, href: "/student/payments" });
  await notifyRoles(["admin"], { kind: "payment", title: "Payment received", message: `A payment was received for ${payment.description}.`, href: "/admin/transactions" });
  if (payment.course_slug) await notifyCourseInstructor(payment.course_slug, { kind: "payment", title: "Course sale", message: `A learner purchased ${payment.description}.`, href: "/instructor/earnings" });
}

export async function applyPaystackEvent(raw: string, signature: string | null) {
  if (!verifyPaystackSignature(raw, signature)) throw new AppError("The payment signature did not match.");
  const event = JSON.parse(raw) as { event?: string; data?: { reference?: string } };
  if (event.event === "charge.success" && event.data?.reference) await fulfilPayment(event.data.reference);
}

export async function applyFlutterwaveEvent(raw: string, signature: string | null) {
  if (!verifyFlutterwaveSignature(signature)) throw new AppError("The Flutterwave webhook signature did not match.");
  const event = JSON.parse(raw) as { event?: string; data?: { id?: number | string; tx_ref?: string; reference?: string; amount?: number; currency?: string; status?: string } };
  if (event.event === "transfer.completed") { await applyFlutterwaveTransferEvent(event); return; }
  const data = event.data;
  if (event.event !== "charge.completed" || data?.status !== "successful" || !data.id || !data.tx_ref) return;
  const rows = await asActor(service, () => sql<{ amount_naira: number; mode: string }>("select amount_naira, mode from payments where reference = $1", [data.tx_ref]));
  const payment = rows[0];
  if (!payment || payment.mode !== "flutterwave" || data.currency !== "NGN" || Number(data.amount) < Number(payment.amount_naira)) return;
  if (await verifyFlutterwaveTransaction(String(data.id), data.tx_ref, Number(payment.amount_naira))) {
    await asActor(service, () => sql("update payments set provider_reference = $2 where reference = $1 and provider_reference = ''", [data.tx_ref, String(data.id)]));
    await fulfilPayment(data.tx_ref);
  }
}

export async function applyPayScrowEvent(raw: Buffer, timestamp: string | null, signature: string | null) {
  if (!verifyPayScrowSignature(raw, timestamp, signature)) throw new AppError("The PayScrow webhook signature did not match.");
  const event = JSON.parse(raw.toString("utf8")) as { transactionNumber?: string; externalReference?: string; paymentStatus?: string; escrowStatus?: string; amountPaid?: string; currency?: string };
  if (event.paymentStatus !== "Paid" || event.escrowStatus !== "InEscrow" || !event.externalReference) return;
  const rows = await asActor(service, () => sql<{ amount_naira: number; mode: string; provider_reference: string }>("select amount_naira, mode, provider_reference from payments where reference = $1", [event.externalReference]));
  const payment = rows[0];
  if (!payment || payment.mode !== "payscrow" || payment.provider_reference !== event.transactionNumber || event.currency !== "NGN" || Number(event.amountPaid) < Number(payment.amount_naira)) return;
  await fulfilPayment(event.externalReference);
}

export async function confirmPaymentReturn(reference: string, transactionId = ""): Promise<boolean> {
  if (!reference) return false;
  const rows = await asActor(service, () => sql<{ amount_naira: number; mode: string; status: string; provider_reference: string }>("select amount_naira, mode, status, provider_reference from payments where reference = $1", [reference]));
  const payment = rows[0];
  if (!payment) return false;
  if (payment.status === "paid") return true;
  if (payment.mode === "flutterwave" && transactionId) {
    const valid = await verifyFlutterwaveTransaction(transactionId, reference, Number(payment.amount_naira));
    if (valid) {
      await asActor(service, () => sql("update payments set provider_reference = $2 where reference = $1 and (provider_reference = '' or provider_reference = $2)", [reference, transactionId]));
      await fulfilPayment(reference);
    }
    return valid;
  }
  if (payment.mode === "payscrow" || payment.mode === "paystack") return false;
  return false;
}

export async function recordRefund(actorId: string, paymentId: string, billingError = false) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin") throw new AppError("Only an administrator can record a refund.");
  const rows = await asActor(service, () => sql<Record<string, unknown>>("select * from payments where id = $1", [paymentId]));
  const payment = rows[0];
  if (!payment || payment.status !== "paid") throw new AppError("That payment cannot be refunded.");
  const progress = payment.course_slug ? await progressFor(String(payment.user_id), String(payment.course_slug)) : 0;
  const certs = payment.course_slug
    ? await asActor(service, () => sql("select id from certificates where user_id = $1 and course_slug = $2", [payment.user_id, payment.course_slug]))
    : [];
  const { refundDecision } = await import("@/server/rules");
  const decision = refundDecision({
    kind: payment.kind as "course" | "subscription",
    paidAt: new Date(String(payment.created_at)),
    now: new Date(),
    progressPercent: progress,
    hasCertificate: certs.length > 0,
    billingError,
  });
  if (!decision.ok) throw new AppError(decision.reason);
  const refundTotal = Number(payment.amount_naira);
  if (payment.mode === "paystack") await refundPaystack(String(payment.reference));
  else if (payment.mode === "flutterwave") {
    const transactionId = String(payment.provider_reference ?? "");
    try {
      await refundFlutterwave(transactionId, refundTotal);
    } catch (error) {
      throw new AppError(error instanceof Error ? error.message : "Flutterwave did not accept the refund.");
    }
  } else if (payment.mode === "payscrow") throw new AppError("This provider refund must be completed and reconciled with the provider before recording it in SkillKonnect.");
  await asActor(service, () => sql("update payments set status = 'refunded', refund_reason = $2 where id = $1", [paymentId, decision.reason]));
  await asActor(service, () => sql("update instructor_earnings set status = 'reversed' where payment_id = $1 and status in ('pending', 'processing')", [paymentId]));
  const payer = await asActor(service, () => sql<{ email: string }>("select email from users where id = $1", [payment.user_id]));
  if (payer[0]) {
    await sendEmail({
      to: payer[0].email,
      subject: "SkillKonnect refund",
      text: `Refund ${payment.reference}\n₦${refundTotal} has been recorded. That is the full amount paid, including VAT.`,
    });
  }
  if (payment.course_slug) {
    await asActor(service, () => sql("update enrolments set status = 'refunded' where user_id = $1 and course_slug = $2", [payment.user_id, payment.course_slug]));
  }
  await audit(actor.name, "Recorded refund", String(payment.reference));
  return decision.reason;
}

async function assertPreviousLessonComplete(user: UserRow, lessonId: string, courseSlug: string) {
  if (user.role === "admin" || user.role === "course_manager" || user.role === "instructor") return;
  const courseRows = await asActor(service, () => sql<{ formats: unknown }>("select formats from courses where slug = $1", [courseSlug]));
  const formats = parseJson<string[]>(courseRows[0]?.formats, []);
  if (!formats.includes("self_paced")) return;
  const lessons = await asActor(service, () => sql<{ id: string }>(
    `select l.id from lessons l join modules m on m.id = l.module_id
     where l.course_slug = $1 order by m.position, l.position`,
    [courseSlug],
  ));
  const index = lessons.findIndex((row) => row.id === lessonId);
  if (index <= 0) return;
  const previous = await asActor(service, () => sql(
    "select lesson_id from lesson_progress where user_id = $1 and lesson_id = $2",
    [user.id, lessons[index - 1].id],
  ));
  if (!previous.length) throw new AppError("Complete the previous lesson before opening this one.");
}

export async function toggleLesson(userId: string, lessonId: string) {
  const user = await mustUser(userId);
  assertActive(user);
  await assertCanStudy(user);
  const lesson = await lessonRow(lessonId);
  await assertEnrolled(user, lesson.course_slug);
  const existing = await asActor(service, () => sql("select lesson_id from lesson_progress where user_id = $1 and lesson_id = $2", [userId, lessonId]));
  if (existing.length) await asActor(service, () => sql("delete from lesson_progress where user_id = $1 and lesson_id = $2", [userId, lessonId]));
  else {
    await assertPreviousLessonComplete(user, lessonId, lesson.course_slug);
    await asActor(service, () => sql("insert into lesson_progress (user_id, lesson_id) values ($1,$2)", [userId, lessonId]));
    await asActor(service, () => sql("insert into learning_activity(id,user_id,activity_type,reference_id) values($1,$2,'lesson_completed',$3)", [nid(),userId,lessonId]));
  }
  await maybeCertify(userId, lesson.course_slug);
}

export async function submitQuizAttempt(userId: string, quizId: string, answers: Record<string, string>) {
  const user = await mustUser(userId);
  assertActive(user);
  await assertCanStudy(user);
  const quizzes = await asActor(service, () => sql<{ course_slug: string; pass_mark: number; questions: QuizQuestion[] | string }>("select * from quizzes where id = $1", [quizId]));
  const quiz = quizzes[0];
  if (!quiz) throw new AppError("Quiz not found.");
  await assertEnrolled(user, quiz.course_slug);
  const settings = await readSettings();
  const prior = await asActor(service, () =>
    sql<{ score_percent: number; passed: boolean; created_at: string }>("select score_percent, passed, created_at from quiz_attempts where user_id = $1 and quiz_id = $2 order by created_at", [userId, quizId]),
  );
  const locks = await asActor(service, () => sql<{ locked_until: string }>("select locked_until from quiz_locks where user_id = $1 and quiz_id = $2", [userId, quizId]));
  const stamps: AttemptStamp[] = prior.map((row) => ({ passed: Boolean(row.passed), scorePercent: Number(row.score_percent), createdAt: new Date(row.created_at).toISOString() }));
  const before = quizAllowance({ attempts: stamps, lockedUntil: locks[0] ? new Date(locks[0].locked_until).toISOString() : null, now: new Date(), limit: settings.quizAttempts });
  if (before.locked) throw new AppError(`This quiz is locked for ${settings.quizLockHours} hours after ${settings.quizAttempts} failed attempts. Rewatch the module, then you can try again.`);
  if (before.remaining <= 0) throw new AppError(before.bestPassed ? "Your highest score stands. There are no attempts left in this round." : "There are no attempts left in this round.");
  const questions = parseJson<QuizQuestion[]>(quiz.questions, []);
  const scored = scoreQuiz(questions, answers, quiz.pass_mark || PASS_MARK);
  const now = new Date();
  await asActor(service, () =>
    sql(
      `insert into quiz_attempts (id, user_id, quiz_id, answers, correct, total, score_percent, passed, created_at) values ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9)`,
      [nid(), userId, quizId, JSON.stringify(answers), scored.correct, scored.total, scored.scorePercent, scored.passed, now.toISOString()],
    ),
  );
  const after = quizAllowance({
    attempts: [...stamps, { passed: scored.passed, scorePercent: scored.scorePercent, createdAt: now.toISOString() }],
    lockedUntil: before.lockedUntil,
    now,
    limit: settings.quizAttempts,
  });
  let lockedUntil: string | null = null;
  if (after.shouldLock) {
    lockedUntil = new Date(now.getTime() + settings.quizLockHours * 60 * 60 * 1000).toISOString();
    await asActor(service, () =>
      sql(
        `insert into quiz_locks (user_id, quiz_id, locked_until) values ($1,$2,$3)
         on conflict (user_id, quiz_id) do update set locked_until = excluded.locked_until`,
        [userId, quizId, lockedUntil],
      ),
    );
  }
  if (scored.passed) await maybeCertify(userId, quiz.course_slug);
  return { ...scored, best: Math.max(after.best, scored.scorePercent), remaining: after.shouldLock ? 0 : after.remaining, lockedUntil };
}

export async function submitAssignmentWork(userId: string, assignmentId: string, text: string, file?: { name: string; data: Buffer }, link = "") {
  const user = await mustUser(userId);
  assertActive(user);
  await assertCanStudy(user);
  const body = text.trim();
  if (link && !/^https:\/\//i.test(link)) throw new AppError("The link must start with https://");
  if (body.length < 10 && !link && !file) throw new AppError("Write at least a short answer, or add a file or a link.");
  if (file && file.data.byteLength > 5 * 1024 * 1024) throw new AppError("The file is over 5 MB.");
  const tasks = await asActor(service, () => sql<{ course_slug: string; due_days: number | null }>("select * from assignments where id = $1", [assignmentId]));
  const task = tasks[0];
  if (!task) throw new AppError("Assignment not found.");
  await assertEnrolled(user, task.course_slug);
  const enrolment = await asActor(service, () => sql<{ started_on: string }>("select started_on from enrolments where user_id = $1 and course_slug = $2 and status <> 'refunded'", [userId, task.course_slug]));
  const due = dueFromEnrolment(String(enrolment[0].started_on), task.due_days);
  const late = daysLate(due, new Date());
  const penalty = latePenalty(late);
  if (!penalty.accepted) throw new AppError("This assignment is more than 3 days late, so it is no longer accepted.");
  const open = await asActor(service, () => sql<{ id: string; status: string }>("select id, status from submissions where assignment_id = $1 and user_id = $2", [assignmentId, userId]));
  if (open[0] && (open[0].status === "submitted" || open[0].status === "under_review")) throw new AppError("This submission is already with the instructor.");
  const settings = await readSettings();
  const used = open[0]
    ? await asActor(service, () => sql<{ n: number }>("select count(*)::int as n from attempts where submission_id = $1", [open[0].id]))
    : [{ n: 0 }];
  if (Number(used[0]?.n ?? 0) >= settings.assignmentSubmissions) throw new AppError("You have used the original submission and both resubmissions.");
  const submissionId = open[0]?.id ?? nid();
  if (!open[0]) {
    await asActor(service, () => sql("insert into submissions (id, assignment_id, user_id, status) values ($1,$2,$3,'submitted')", [submissionId, assignmentId, userId]));
  } else {
    await asActor(service, () => sql("update submissions set status = 'submitted' where id = $1", [submissionId]));
  }
  await asActor(service, () =>
    sql(
      `insert into attempts (id, submission_id, body, file_name, file_data, link_url, days_late, penalty_percent, status) values ($1,$2,$3,$4,$5,$6,$7,$8,'submitted')`,
      [nid(), submissionId, body, file?.name ?? "", file?.data ?? null, link, late, penalty.percent],
    ),
  );
  await notifyCourseInstructor(task.course_slug, { kind: "submission", title: "New assignment submission", message: `${user.name} submitted work for an assignment or lab.`, href: "/instructor/submissions" });
  const cohortManagers = await asActor(service, () => sql<{ manager_id: string }>(
    `select distinct ch.manager_id from enrolments e join cohorts ch on ch.id = e.cohort_id
     where e.user_id = $1 and e.course_slug = $2 and e.status in ('active','completed') and ch.manager_id is not null`,
    [user.id, task.course_slug],
  ));
  for (const manager of cohortManagers) {
    await notifyUser(manager.manager_id, { kind: "submission", title: "Cohort work submitted", message: `${user.name} submitted an assignment or lab for review.`, href: "/manage/submissions" });
  }
  await notifyRoles(["admin"], { kind: "submission", title: "New assignment submission", message: `${user.name} submitted course work.`, href: "/admin" });
  return { daysLate: late, penalty: penalty.percent };
}

export async function gradeAttempt(actorId: string, submissionId: string, decision: "graded" | "revision_requested", feedback: string, grade?: number) {
  const actor = await mustUser(actorId);
  const rows = await asActor(service, () =>
    sql<{ user_id: string; course_slug: string; instructor_id: string | null; assigned_cohort: boolean }>(
      `select s.user_id, a.course_slug, c.instructor_id,
         exists(
           select 1 from enrolments e join cohorts ch on ch.id = e.cohort_id
           where e.user_id = s.user_id and e.course_slug = a.course_slug
             and e.status in ('active','completed') and ch.manager_id = $2
         ) as assigned_cohort
       from submissions s
       join assignments a on a.id = s.assignment_id join courses c on c.slug = a.course_slug
       where s.id = $1`,
      [submissionId, actorId],
    ),
  );
  const row = rows[0];
  if (!row) throw new AppError("Submission not found.");
  const allowed = actor.role === "admin" || (actor.role === "course_manager" && row.assigned_cohort) || (actor.role === "instructor" && row.instructor_id === actor.id);
  if (!allowed) throw new AppError("You cannot mark this submission.");
  if (decision === "graded" && (grade == null || grade < 0 || grade > 100)) throw new AppError("Enter a mark from 0 to 100.");
  await asActor(service, () =>
    sql(
      `update attempts set status = $2, grade = $3, feedback = $4 where id = (
         select id from attempts where submission_id = $1 order by submitted_at desc limit 1
       )`,
      [submissionId, decision, decision === "graded" ? grade : null, feedback.trim()],
    ),
  );
  await asActor(service, () => sql("update submissions set status = $2 where id = $1", [submissionId, decision]));
  if (decision === "graded") await maybeCertify(row.user_id, row.course_slug);
  await audit(actor.name, decision === "graded" ? "Graded submission" : "Requested revision", submissionId);
  await notifyUser(row.user_id, { kind: "grade", title: decision === "graded" ? "Assignment graded" : "Revision requested", message: decision === "graded" ? "Your course team has graded your submission." : "Your course team has requested a revision to your submission.", href: "/student" });
}

async function canModerateCourseDiscussion(user: UserRow, slug: string) {
  if (user.role === "admin" || user.role === "course_manager") return true;
  if (user.role !== "instructor") return false;
  const rows = await asActor(service, () => sql<{ instructor_id: string | null }>(
    "select instructor_id from courses where slug = $1",
    [slug],
  ));
  return rows[0]?.instructor_id === user.id;
}

export async function addDiscussionPost(userId: string, slug: string, title: string, body: string) {
  const user = await mustUser(userId);
  assertActive(user);
  const staff = await canModerateCourseDiscussion(user, slug);
  if (!staff) {
    await assertCanStudy(user);
    await assertEnrolled(user, slug);
  }
  if (title.trim().length < 3 || body.trim().length < 3) throw new AppError("Add a title and a message.");
  await asActor(service, () => sql("insert into posts (id, course_slug, user_id, title, body) values ($1,$2,$3,$4,$5)", [nid(), slug, userId, title.trim(), body.trim()]));
}

export async function addDiscussionReply(userId: string, postId: string, body: string) {
  const user = await mustUser(userId);
  assertActive(user);
  const posts = await asActor(service, () => sql<{ course_slug: string }>("select course_slug from posts where id = $1", [postId]));
  if (!posts[0]) throw new AppError("That discussion was not found.");
  const staff = await canModerateCourseDiscussion(user, posts[0].course_slug);
  if (!staff) {
    await assertCanStudy(user);
    await assertEnrolled(user, posts[0].course_slug);
  }
  if (body.trim().length < 2) throw new AppError("Write a reply.");
  await asActor(service, () => sql("insert into replies (id, post_id, user_id, body) values ($1,$2,$3,$4)", [nid(), postId, userId, body.trim()]));
}

export async function createCourse(actorId: string, input: { title: string; summary: string; category: string; priceNaira: number; subscriptionEligible: boolean; publish: boolean }) {
  const actor = await mustUser(actorId);
  const admin = actor.role === "admin";
  if (!admin && actor.role !== "instructor") throw new AppError("Only an approved instructor or an administrator can create a course.");
  const title = input.title.trim();
  if (title.length < 3 || input.summary.trim().length < 10) throw new AppError("Add a title and a short summary.");
  const band = priceBand(admin ? "leenkonnect" : "instructor", input.priceNaira, admin);
  if (band) throw new AppError(band);
  const slug = slugify(title);
  const status = admin && input.publish ? "published" : "draft";
  await asActor(service, () =>
    sql(
      `insert into courses (slug, title, summary, description, category, level, duration, formats, price_naira, subscription_eligible, owner, instructor_id, instructor_name, status, objectives, prerequisites, audience, boundaries, completion)
       values ($1,$2,$3,$3,$4,'Beginner','Self-paced',$5::jsonb,$6,$7,$8,$9,$10,$11,$12::jsonb,'[]'::jsonb,'', '[]'::jsonb, $13::jsonb)`,
      [
        slug,
        title,
        input.summary.trim(),
        input.category || "IT support",
        JSON.stringify(["self_paced"]),
        input.priceNaira,
        admin ? input.subscriptionEligible : false,
        admin ? "leenkonnect" : "instructor",
        admin ? null : actor.id,
        actor.name,
        status,
        JSON.stringify(["To be completed by the instructor."]),
        JSON.stringify(["Complete the lessons, pass the quizzes at 70%, and receive a grade on each assignment."]),
      ],
    ),
  );
  await asActor(service, () => sql("insert into modules (id, course_slug, title, week, outcome, position) values ($1,$2,'Lessons',1,'',1)", [nid(), slug]));
  await audit(actor.name, "Created course", slug);
  return slug;
}

export async function saveCourseSummary(actorId: string, slug: string, summary: string) {
  await assertCanEdit(actorId, slug);
  if (summary.trim().length < 10) throw new AppError("The summary is too short.");
  await asActor(service, () => sql("update courses set summary = $2, description = $2 where slug = $1", [slug, summary.trim()]));
}

export async function saveCoursePrice(actorId: string, slug: string, priceNaira: number, subscriptionEligible: boolean) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin") throw new AppError("Only an administrator can change a price.");
  const course = await mustCourse(slug);
  const band = priceBand(course.owner as "leenkonnect" | "instructor", priceNaira, true);
  if (band) throw new AppError(band);
  await asActor(service, () => sql("update courses set price_naira = $2, subscription_eligible = $3 where slug = $1", [slug, priceNaira, subscriptionEligible && course.owner === "leenkonnect"]));
  await audit(actor.name, "Updated price", slug);
}

export async function updateCourseModuleTitle(actorId: string, slug: string, moduleId: string, title: string) {
  await assertCanEdit(actorId, slug);
  const clean = title.trim();
  if (clean.length < 2 || clean.length > 80) throw new AppError("Module title must be between 2 and 80 characters.");
  const result = await asActor(service, () => sql(
    "update modules set title = $3 where id = $1 and course_slug = $2 returning id",
    [moduleId, slug, clean],
  ));
  if (!result.length) throw new AppError("That module was not found in this course.");
}

export async function createCourseModule(actorId: string, slug: string, title: string, week: number) {
  await assertCanEdit(actorId, slug);
  const clean = title.trim();
  if (clean.length < 2 || clean.length > 80) throw new AppError("Module title must be between 2 and 80 characters.");
  if (!Number.isInteger(week) || week < 1 || week > 52) throw new AppError("Choose a week number from 1 to 52.");
  const duplicate = await asActor(service, () => sql("select id from modules where course_slug = $1 and week = $2", [slug, week]));
  if (duplicate.length) throw new AppError("A module already exists for that week. Edit its title instead.");
  await asActor(service, () => sql(
    "insert into modules (id, course_slug, title, week, position) values ($1,$2,$3,$4,$5)",
    [nid(), slug, clean, week, week],
  ));
}

export async function addLessonToCourse(actorId: string, slug: string, input: { title: string; objective: string; body: string; moduleId?: string }) {
  await assertCanEdit(actorId, slug);
  if (input.title.trim().length < 3) throw new AppError("Add a lesson title.");
  const modules = await asActor(service, () => sql<{ id: string }>("select id from modules where course_slug = $1 order by position limit 1", [slug]));
  const moduleId = input.moduleId || modules[0]?.id;
  if (!moduleId) throw new AppError("Add a module first.");
  const id = nid();
  await asActor(service, () =>
    sql(
      `insert into lessons (id, course_slug, module_id, title, kind, objective, paragraphs, position)
       values ($1,$2,$3,$4,'reading',$5,$6::jsonb, (select coalesce(max(position),0)+1 from lessons where module_id = $3))`,
      [id, slug, moduleId, input.title.trim(), input.objective.trim(), JSON.stringify(input.body.trim() ? [input.body.trim()] : [input.title.trim()])],
    ),
  );
  return id;
}

export async function saveLessonLabGuide(actorId: string, lessonId: string, title: string, stepsText: string) {
  const lesson = await lessonRow(lessonId);
  await assertCanEdit(actorId, lesson.course_slug);
  const cleanTitle = title.trim();
  const steps = stepsText.split("\n").map((line) => line.trim()).filter(Boolean);
  if (cleanTitle && steps.length === 0) throw new AppError("Add at least one practical step to the lab guide.");
  if (cleanTitle.length > 120 || steps.some((step) => step.length > 500) || steps.length > 30) {
    throw new AppError("Keep the lab guide to 30 steps, with each step under 500 characters.");
  }
  await asActor(service, () => sql(
    "update lessons set lab_title = $2, lab_steps = $3::jsonb where id = $1",
    [lessonId, cleanTitle, JSON.stringify(steps)],
  ));
}

export async function attachLessonVideo(actorId: string, lessonId: string, file: Buffer, filename: string) {
  const lesson = await lessonRow(lessonId);
  await assertCanEdit(actorId, lesson.course_slug);
  if (!videoConfigured()) throw new AppError("Video storage is not configured yet. The lesson can stay as text until the keys are added.");
  const stored = await uploadVideo(file, filename);
  await asActor(service, () => sql("update lessons set video_public_id = $2, video_provider = $3, video_minutes = coalesce(video_minutes, 10), kind = 'video' where id = $1", [lessonId, stored.publicId, stored.provider]));
}

export async function attachProfileImage(actorId: string, file: Buffer) {
  if (file.byteLength < 1 || file.byteLength > 5 * 1024 * 1024) throw new AppError("Profile images must be 5 MB or smaller.");
  const publicId = await uploadImage(file);
  await asActor(service, () => sql("update users set profile_image_public_id = $2 where id = $1", [actorId, publicId]));
  return imageUrl(publicId);
}

export async function attachCourseImage(actorId: string, slug: string, file: Buffer) {
  await assertCanEdit(actorId, slug);
  const publicId = await uploadImage(file);
  await asActor(service, () => sql("update courses set image_public_id = $2 where slug = $1", [slug, publicId]));
}

export async function attachLessonResource(actorId: string, lessonId: string, title: string, fileName: string, mimeType: string, data: Buffer) {
  const lesson = await lessonRow(lessonId);
  await assertCanEdit(actorId, lesson.course_slug);
  const allowed = new Set([
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ]);
  if (!allowed.has(mimeType)) throw new AppError("Upload a PDF, Word, PowerPoint, Excel or plain-text document.");
  if (data.byteLength < 1 || data.byteLength > 10 * 1024 * 1024) throw new AppError("Lesson documents must be 10 MB or smaller.");
  const cleanTitle = title.trim() || fileName.trim();
  if (!cleanTitle || cleanTitle.length > 120) throw new AppError("Enter a document title under 120 characters.");
  await asActor(service, () => sql(
    "insert into lesson_resources (id, lesson_id, course_slug, title, file_name, mime_type, file_data) values ($1,$2,$3,$4,$5,$6,$7)",
    [nid(), lessonId, lesson.course_slug, cleanTitle, fileName.slice(0, 200), mimeType, data],
  ));
}

export async function lessonResourceDownload(userId: string | null, resourceId: string) {
  if (!userId) throw new AppError("Sign in to download this lesson resource.");
  const user = await mustUser(userId);
  assertActive(user);
  await assertCanStudy(user);
  const rows = await asActor(service, () => sql<{ course_slug: string; file_name: string; mime_type: string; file_data: Buffer }>(
    "select course_slug, file_name, mime_type, file_data from lesson_resources where id = $1",
    [resourceId],
  ));
  const resource = rows[0];
  if (!resource) throw new AppError("Lesson resource not found.");
  await assertEnrolled(user, resource.course_slug);
  return resource;
}

export async function lessonPlayback(userId: string | null, lessonId: string, quality: VideoQuality) {
  const lesson = await lessonRow(lessonId);
  if (!userId) throw new AppError("Sign in to play this lesson.");
  const user = await mustUser(userId);
  const gate = await accountGate(user);
  const previewOnly = gate === "pending" && lesson.preview;
  if (!previewOnly) {
    await assertCanStudy(user);
    await assertEnrolled(user, lesson.course_slug);
    await assertPreviousLessonComplete(user, lessonId, lesson.course_slug);
  }
  if (!lesson.video_public_id) return null;
  const provider = lesson.video_provider === "bunny" || lesson.video_provider === "cloudinary-upload" ? lesson.video_provider : "cloudinary";
  return playbackUrl({ provider, publicId: lesson.video_public_id }, quality);
}

export async function createCourseQuiz(actorId: string, slug: string, title: string, passMark: number, lessonId?: string) {
  await assertCanEdit(actorId, slug);
  const cleanTitle = title.trim();
  if (cleanTitle.length < 3 || cleanTitle.length > 120) throw new AppError("Quiz title must be between 3 and 120 characters.");
  if (!Number.isInteger(passMark) || passMark < 1 || passMark > 100) throw new AppError("Choose a pass mark from 1 to 100.");
  if (lessonId) {
    const lessons = await asActor(service, () => sql("select id from lessons where id = $1 and course_slug = $2", [lessonId, slug]));
    if (!lessons.length) throw new AppError("That lesson does not belong to this course.");
  }
  const id = nid();
  await asActor(service, () => sql(
    "insert into quizzes (id, course_slug, title, pass_mark, questions) values ($1,$2,$3,$4,'[]'::jsonb)",
    [id, slug, cleanTitle, passMark],
  ));
  if (lessonId) await asActor(service, () => sql("update lessons set quiz_id = $2 where id = $1", [lessonId, id]));
  return id;
}

type QuizQuestionInput = { prompt: string; kind: "multiple_choice" | "true_false"; correctId: string; choices: { id: string; text: string }[]; explanation?: string };

function normalizeQuizQuestion(input: QuizQuestionInput): Omit<QuizQuestion, "id"> {
  const prompt = input.prompt.trim();
  if (prompt.length < 5 || prompt.length > 1000) throw new AppError("Questions must be between 5 and 1,000 characters.");
  if (input.kind !== "multiple_choice" && input.kind !== "true_false") throw new AppError("Choose a valid question type.");
  const choices = input.choices.map((choice) => ({ id: String(choice.id).trim(), text: String(choice.text).trim() }));
  if (input.kind === "true_false") {
    if (choices.length !== 2 || !choices.some((choice) => choice.id === "true" && choice.text.toLowerCase() === "true") || !choices.some((choice) => choice.id === "false" && choice.text.toLowerCase() === "false")) throw new AppError("True/False questions must have True and False options.");
  } else if (choices.length < 2 || choices.length > 6 || choices.some((choice) => !choice.id || !choice.text) || new Set(choices.map((choice) => choice.id)).size !== choices.length) {
    throw new AppError("Multiple-choice questions need 2–6 distinct, non-empty options.");
  }
  if (!choices.some((choice) => choice.id === input.correctId)) throw new AppError("Select the correct answer from the options.");
  return { kind: input.kind, prompt, choices, correctId: input.correctId, explanation: (input.explanation ?? "").trim().slice(0, 2000) };
}

export async function addQuizQuestion(actorId: string, quizId: string, input: QuizQuestionInput) {
  const quizzes = await asActor(service, () => sql<{ id: string; course_slug: string; questions: unknown }>("select id, course_slug, questions from quizzes where id = $1", [quizId]));
  if (!quizzes[0]) throw new AppError("Quiz not found.");
  await assertCanEdit(actorId, quizzes[0].course_slug);
  const questions = parseJson<QuizQuestion[]>(quizzes[0].questions, []);
  questions.push({ id: nid(), ...normalizeQuizQuestion(input) });
  await asActor(service, () => sql("update quizzes set questions = $2::jsonb where id = $1", [quizId, JSON.stringify(questions)]));
}

export async function addQuizQuestions(actorId: string, quizId: string, inputs: QuizQuestionInput[]) {
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > 300) throw new AppError("Import between 1 and 300 questions at a time.");
  const quizzes = await asActor(service, () => sql<{ id: string; course_slug: string; questions: unknown }>("select id, course_slug, questions from quizzes where id = $1", [quizId]));
  if (!quizzes[0]) throw new AppError("Quiz not found.");
  await assertCanEdit(actorId, quizzes[0].course_slug);
  const clean = inputs.map((input) => ({ id: nid(), ...normalizeQuizQuestion(input) }));
  const questions = parseJson<QuizQuestion[]>(quizzes[0].questions, []);
  questions.push(...clean);
  await asActor(service, () => sql("update quizzes set questions = $2::jsonb where id = $1", [quizId, JSON.stringify(questions)]));
  return clean.length;
}

export async function addAssignmentTask(actorId: string, slug: string, title: string, instructions: string, dueDays: number, moduleId?: string, kind: "assignment" | "lab" | "capstone" = "assignment") {
  await assertCanEdit(actorId, slug);
  if (title.trim().length < 3) throw new AppError("Add a title for this practical work.");
  if (!["assignment", "lab", "capstone"].includes(kind)) throw new AppError("Choose a valid practical work type.");
  if (kind !== "capstone" && !moduleId) throw new AppError("Select the module for this work.");
  if (moduleId) {
    const modules = await asActor(service, () => sql("select id from modules where id = $1 and course_slug = $2", [moduleId, slug]));
    if (!modules.length) throw new AppError("That module does not belong to this course.");
  }
  const lines = instructions.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) throw new AppError("Add practical instructions.");
  await asActor(service, () =>
    sql(
      `insert into assignments (id, course_slug, module_id, kind, title, objective, instructions, due_days)
       values ($1,$2,$3,$4,$5,$5,$6::jsonb,$7)`,
      [nid(), slug, moduleId ?? null, kind, title.trim(), JSON.stringify(lines), dueDays],
    ),
  );
}

export async function addAssignmentTasks(actorId: string, slug: string, inputs: { title: string; instructions: string; dueDays: number; moduleId?: string; kind: "assignment" | "lab" | "capstone" }[]) {
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > 100) throw new AppError("Import between 1 and 100 practical tasks at a time.");
  await assertCanEdit(actorId, slug);
  const modules = await asActor(service, () => sql<{ id: string }>("select id from modules where course_slug = $1", [slug]));
  const moduleIds = new Set(modules.map((module) => module.id));
  const rows = inputs.map((input) => {
    const title = input.title.trim();
    const lines = input.instructions.split("\n").map((line) => line.trim()).filter(Boolean);
    if (title.length < 3 || title.length > 160) throw new AppError("Each task title must be between 3 and 160 characters.");
    if (!["assignment", "lab", "capstone"].includes(input.kind)) throw new AppError("Choose assignment, lab or capstone for every imported task.");
    if (input.kind !== "capstone" && (!input.moduleId || !moduleIds.has(input.moduleId))) throw new AppError("Every assignment and lab must reference a module in this course.");
    if (input.moduleId && !moduleIds.has(input.moduleId)) throw new AppError("An imported task references a module outside this course.");
    if (!Number.isInteger(input.dueDays) || input.dueDays < 1 || input.dueDays > 365) throw new AppError("Due days must be between 1 and 365.");
    if (!lines.length) throw new AppError("Every task needs practical instructions.");
    return { id: nid(), module_id: input.moduleId ?? null, kind: input.kind, title, instructions: lines, due_days: input.dueDays };
  });
  await asActor(service, () => sql(
    `insert into assignments (id, course_slug, module_id, kind, title, objective, instructions, due_days)
     select x.id, $1, x.module_id, x.kind, x.title, x.title, x.instructions, x.due_days
     from jsonb_to_recordset($2::jsonb) as x(id text, module_id text, kind text, title text, instructions jsonb, due_days integer)`,
    [slug, JSON.stringify(rows)],
  ));
  return rows.length;
}

export async function setCourseStatus(actorId: string, slug: string, status: string) {
  const actor = await mustUser(actorId);
  const course = await mustCourse(slug);
  if (status === "under_review") {
    if (actor.role !== "instructor" || course.instructor_id !== actor.id) throw new AppError("Only the instructor can submit this course.");
    await asActor(service, () => sql("update courses set status = 'under_review' where slug = $1", [slug]));
  } else if (actor.role === "admin" || actor.role === "course_manager") {
    if (!["draft", "published", "archived", "under_review"].includes(status)) throw new AppError("Unknown status.");
    await asActor(service, () => sql("update courses set status = $2 where slug = $1", [slug, status]));
  } else throw new AppError("You cannot change this status.");
  await audit(actor.name, "Course status", `${slug} ${status}`);
  if (status === "under_review") await notifyRoles(["admin", "course_manager"], { kind: "course_review", title: "Course submitted for review", message: `${course.title} is awaiting approval.`, href: "/manage/courses" });
  if (status === "published" && course.instructor_id) await notifyUser(course.instructor_id, { kind: "course_published", title: "Your course is published", message: `${course.title} is now published.`, href: "/instructor" });
}

export async function applyToTeach(userId: string, areas: string, outline: string, termsAccepted: boolean) {
  const user = await mustUser(userId);
  assertVerified(user);
  if (!termsAccepted) throw new AppError("Accept the instructor terms before you apply.");
  if (areas.trim().length < 3 || outline.trim().length < 20) throw new AppError("Describe what you teach and a short outline.");
  await asActor(service, () =>
    sql(
      "insert into applications (id, user_id, areas, outline, status, terms_version, terms_accepted_at) values ($1,$2,$3,$4,'submitted',$5,now())",
      [nid(), userId, areas.trim(), outline.trim(), TERMS_VERSION],
    ),
  );
  await audit(user.name, "Applied to teach", `${user.email} terms ${TERMS_VERSION}`);
  await notifyRoles(["admin", "course_manager"], { kind: "instructor_application", title: "New instructor application", message: `${user.name} has applied to teach.`, href: "/manage/instructors" });
}

export async function setApplicationStatus(actorId: string, applicationId: string, status: string, note: string) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin" && actor.role !== "course_manager") throw new AppError("You cannot review applications.");
  const rows = await asActor(service, () => sql<{ user_id: string }>("select user_id from applications where id = $1", [applicationId]));
  if (!rows[0]) throw new AppError("Application not found.");
  await asActor(service, () => sql(
    `update applications
     set status = $2, note = $3,
         decided_at = case when $2 in ('approved', 'rejected') then coalesce(decided_at, now()) else decided_at end,
         id_document_delete_on = case when $2 in ('approved', 'rejected') then coalesce(id_document_delete_on, now() + interval '30 days') else id_document_delete_on end
     where id = $1`,
    [applicationId, status, note.trim()],
  ));
  if (status === "approved") await asActor(service, () => sql("update users set role = 'instructor' where id = $1 and role = 'student'", [rows[0].user_id]));
  await audit(actor.name, "Instructor application", `${applicationId} ${status}`);
  await notifyUser(rows[0].user_id, { kind: "application", title: status === "approved" ? "Instructor application approved" : "Instructor application updated", message: status === "approved" ? "Your instructor application has been approved." : `Your instructor application status is now ${status.replaceAll("_", " ")}.`, href: "/profile" });
}

export async function setUserAccount(actorId: string, userId: string, patch: { role?: string; status?: string }) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin") throw new AppError("Only an administrator can change accounts.");
  if (patch.role && !["student", "instructor", "course_manager", "admin", "support_officer"].includes(patch.role)) throw new AppError("Unknown role.");
  if (patch.status && !["active", "suspended", "pending"].includes(patch.status)) throw new AppError("Unknown status.");
  if (patch.role) await asActor(service, () => sql("update users set role = $2 where id = $1", [userId, patch.role]));
  if (patch.status) await asActor(service, () => sql("update users set status = $2 where id = $1", [userId, patch.status]));
  await audit(actor.name, "Updated account", userId);
}

export async function addSupportRequest(userId: string | null, topic: string, body: string) {
  if (topic.trim().length < 3 || body.trim().length < 10) throw new AppError("Describe what you need help with.");
  await asActor(service, () => sql("insert into support_requests (id, user_id, topic, body, status) values ($1,$2,$3,$4,'open')", [nid(), userId, topic.trim(), body.trim()]));
  await notifyRoles(["admin", "support_officer"], { kind: "support", title: "New support request", message: topic.trim(), href: "/support" });
}

export async function setSupportStatus(actorId: string, id: string, status: string) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin" && actor.role !== "support_officer") throw new AppError("You cannot update support requests.");
  const rows = await asActor(service, () => sql<{ user_id: string | null; topic: string }>("select user_id, topic from support_requests where id = $1", [id]));
  await asActor(service, () => sql("update support_requests set status = $2 where id = $1", [id, status]));
  if (rows[0]?.user_id) await notifyUser(rows[0].user_id, { kind: "support_update", title: "Support request updated", message: "Your request \"" + rows[0].topic + "\" is now " + status.replaceAll("_", " ") + ".", href: "/help" });
}

export async function saveSettings(actorId: string, input: { monthly: number; annual: number; whatsapp: string; vatEnabled: boolean; vatRate: number; quizAttempts: number; quizLockHours: number; assignmentSubmissions: number }) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin") throw new AppError("Only an administrator can change site settings.");
  if (!Number.isInteger(input.monthly) || input.monthly < 0 || !Number.isInteger(input.annual) || input.annual < 0) throw new AppError("Enter whole naira amounts.");
  if (!input.whatsapp.startsWith("https://")) throw new AppError("The community link must start with https://");
  if (input.vatRate < 0 || input.vatRate > 100) throw new AppError("Enter a VAT rate from 0 to 100.");
  if (!Number.isInteger(input.quizAttempts) || input.quizAttempts < 1 || !Number.isInteger(input.quizLockHours) || input.quizLockHours < 1) throw new AppError("Enter a quiz attempt limit and a lock of at least 1 hour.");
  if (!Number.isInteger(input.assignmentSubmissions) || input.assignmentSubmissions < 1) throw new AppError("Enter how many assignment submissions are allowed.");
  const pairs: [string, string][] = [
    ["monthly_price", String(input.monthly)],
    ["annual_price", String(input.annual)],
    ["whatsapp_url", input.whatsapp.trim()],
    ["vat_enabled", input.vatEnabled ? "true" : "false"],
    ["vat_rate", String(input.vatRate)],
    ["quiz_attempt_limit", String(input.quizAttempts)],
    ["quiz_lock_hours", String(input.quizLockHours)],
    ["assignment_submission_limit", String(input.assignmentSubmissions)],
  ];
  for (const [key, value] of pairs) {
    await asActor(service, () => sql("insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value", [key, value]));
  }
  await audit(actor.name, "Updated settings", "prices");
}

export async function cancelRenewal(userId: string) {
  await asActor(service, () => sql("update subscriptions set status = 'cancels_at_period_end' where user_id = $1 and status = 'active'", [userId]));
}

export async function updateProfile(userId: string, input: { name: string; location: string; bio: string; occupation: string; interests: string[]; portfolioPublic: boolean; payoutBankCode: string; payoutAccountNumber: string; payoutBranchCode: string; payoutMobile: string }) {
  const name = input.name.trim();
  if (name.length < 2) throw new AppError("Enter your name.");
  const occupation = String(input.occupation ?? "").trim().slice(0, 100);
  const interests = Array.isArray(input.interests) ? Array.from(new Set(input.interests.map((item) => String(item).trim().slice(0, 60)).filter(Boolean))).slice(0, 12) : [];
  const bankCode = input.payoutBankCode.trim();
  const accountNumber = input.payoutAccountNumber.replace(/\D/g, "");
  const mobile = input.payoutMobile.trim().replace(/[^0-9+]/g, "");
  let branchCode = input.payoutBranchCode.trim();
  let accountName = "";
  let verifiedAt: string | null = null;
  const currentRows = await asActor(service, () => sql<{
    role: string; payout_bank_code: string; payout_account_number: string; payout_mobile: string;
    flutterwave_subaccount_id: string | null;
  }>(
    "select role, payout_bank_code, payout_account_number, payout_mobile, flutterwave_subaccount_id from users where id = $1",
    [userId],
  ));
  const current = currentRows[0];
  if (!current) throw new AppError("Account not found.");
  let subaccountId = current.flutterwave_subaccount_id ?? "";
  if (bankCode || accountNumber) {
    if (!/^\d{3,8}$/.test(bankCode) || !/^\d{10}$/.test(accountNumber)) throw new AppError("Enter a valid Flutterwave bank code and 10-digit Nigerian account number.");
    if (current.role !== "instructor" && current.role !== "admin") throw new AppError("Only approved instructors can add payout bank details.");
    if (current.role === "instructor" && splitCheckoutEnabled() && !/^\+?\d{10,15}$/.test(mobile)) throw new AppError("Enter a valid mobile number for direct instructor settlements.");
    const selectedBank = (await listFlutterwaveBanks()).find((bank) => bank.code === bankCode);
    if (!selectedBank) throw new AppError("Select a bank supported by Flutterwave.");
    if (selectedBank.hasBranches) {
      if (!branchCode) throw new AppError("Select the branch for this bank.");
      const branches = await listFlutterwaveBranches(selectedBank.id);
      if (!branches.some((branch) => branch.code === branchCode)) throw new AppError("Select a valid branch for this bank.");
    } else {
      branchCode = "";
    }
    accountName = await resolveFlutterwaveAccount(bankCode, accountNumber);
    verifiedAt = new Date().toISOString();
    const bankDetailsChanged = current.payout_bank_code !== bankCode || current.payout_account_number !== accountNumber || current.payout_mobile !== mobile;
    if (current.flutterwave_subaccount_id && bankDetailsChanged) {
      const pendingSessions = await asActor(service, () => sql<{ count: number }>(
        "select count(*)::int as count from payments where split_subaccount_id = $1 and status = 'pending' and created_at > now() - interval '60 minutes'",
        [current.flutterwave_subaccount_id],
      ));
      if (Number(pendingSessions[0]?.count ?? 0) > 0) {
        throw new AppError("A checkout session is still open for your current bank account. Wait up to 60 minutes before changing settlement details.");
      }
    }
    if (current.role === "instructor" && splitCheckoutEnabled() && (!subaccountId || bankDetailsChanged)) {
      subaccountId = await createFlutterwaveSubaccount({
        bankCode,
        accountNumber,
        businessName: name,
        email: (await mustUser(userId)).email,
        mobile,
      });
    } else if (bankDetailsChanged) {
      // Do not route future payments to an old account after bank details change.
      // The previous Flutterwave subaccount is left untouched for any in-flight settlement.
      subaccountId = "";
    }
  } else {
    branchCode = "";
    accountName = "";
    verifiedAt = null;
    subaccountId = "";
  }
  await asActor(service, () => sql(
    "update users set name = $2, location = $3, bio = $4, occupation = $5, interests = $6, portfolio_public = $7, payout_bank_code = $8, payout_account_number = $9, payout_account_name = $10, payout_account_verified_at = $11, payout_branch_code = $12, payout_mobile = $13, flutterwave_subaccount_id = $14 where id = $1",
    [userId, name, input.location.trim(), input.bio.trim(), occupation, interests, input.portfolioPublic, bankCode, accountNumber, accountName, verifiedAt, branchCode, mobile, subaccountId || null],
  ));
  return { payoutAccountName: accountName, payoutAccountVerified: Boolean(verifiedAt), payoutBranchCode: branchCode, payoutMobile: mobile, payoutSubaccountReady: Boolean(subaccountId) };
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await mustUser(userId);
  if (!(await verifyPassword(current, user.password_hash))) throw new AppError("The current password is not right.");
  if (!validPassword(next)) throw new AppError("Use at least 8 characters, including a letter and a number.");
  const passwordHash = await hashPassword(next);
  await asActor(service, () => sql("update users set password_hash = $2 where id = $1", [userId, passwordHash]));
}

export async function attemptFile(userId: string, attemptId: string) {
  const user = await mustUser(userId);
  const rows = await asActor(service, () =>
    sql<{ file_name: string; file_data: Buffer | null; owner: string; instructor_id: string | null; assigned_cohort: boolean }>(
      `select a.file_name, a.file_data, s.user_id as owner, c.instructor_id,
         exists(
           select 1 from enrolments e join cohorts ch on ch.id = e.cohort_id
           where e.user_id = s.user_id and e.course_slug = g.course_slug
             and e.status in ('active','completed') and ch.manager_id = $2
         ) as assigned_cohort
       from attempts a join submissions s on s.id = a.submission_id
       join assignments g on g.id = s.assignment_id join courses c on c.slug = g.course_slug
       where a.id = $1`,
      [attemptId, userId],
    ),
  );
  const row = rows[0];
  if (!row?.file_data) return null;
  const allowed = row.owner === user.id || user.role === "admin" || (user.role === "course_manager" && row.assigned_cohort) || row.instructor_id === user.id;
  if (!allowed) throw new AppError("You cannot open that file.");
  return { name: row.file_name || "submission", data: row.file_data };
}

async function maybeCertify(userId: string, slug: string) {
  const user = await mustUser(userId);
  const course = await mustCourse(slug);
  const lessons = await asActor(service, () => sql<{ id: string }>("select id from lessons where course_slug = $1", [slug]));
  const done = await asActor(service, () => sql<{ lesson_id: string }>("select lesson_id from lesson_progress where user_id = $1", [userId]));
  const doneSet = new Set(done.map((row) => row.lesson_id));
  if (lessons.some((lesson) => !doneSet.has(lesson.id))) return;
  const quizzes = await asActor(service, () => sql<{ id: string }>("select id from quizzes where course_slug = $1", [slug]));
  for (const quiz of quizzes) {
    const attempt = await asActor(service, () => sql<{ passed: boolean }>("select passed from quiz_attempts where user_id = $1 and quiz_id = $2 and passed = true limit 1", [userId, quiz.id]));
    if (!attempt.length) return;
  }
  const tasks = await asActor(service, () => sql<{ id: string }>("select id from assignments where course_slug = $1", [slug]));
  for (const task of tasks) {
    const graded = await asActor(service, () =>
      sql<{ grade: number | null; penalty_percent: number }>(
        `select a.grade, a.penalty_percent from attempts a join submissions s on s.id = a.submission_id
         where s.assignment_id = $1 and s.user_id = $2 and s.status = 'graded' order by a.submitted_at desc limit 1`,
        [task.id, userId],
      ),
    );
    const mark = graded[0];
    if (!mark || mark.grade == null || recordedGrade(mark.grade, mark.penalty_percent) < PASS_MARK) return;
  }
  const existing = await asActor(service, () => sql("select id from certificates where user_id = $1 and course_slug = $2", [userId, slug]));
  if (existing.length) return;
  const id = await uniqueCertificateId();
  const objectives = parseJson<string[]>(course.objectives, []);
  const skills = String(course.skills_line || "").trim() || objectives.slice(0, 2).join(". ");
  const minutes = await asActor(service, () => sql<{ n: number }>("select coalesce(sum(minutes), 0)::int as n from lessons where course_slug = $1", [slug]));
  const modules = await asActor(service, () => sql<{ n: number }>("select count(*)::int as n from modules where course_slug = $1", [slug]));
  const hours = Math.round((Number(minutes[0]?.n ?? 0) / 60) * 10) / 10;
  await asActor(service, () =>
    sql(
      `insert into certificates (id, user_id, course_slug, student_name, course_title, skills_line, study_hours, module_count)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, userId, slug, user.name, course.title, skills, hours, Number(modules[0]?.n ?? 0)],
    ),
  );
  await asActor(service, () => sql("update enrolments set status = 'completed' where user_id = $1 and course_slug = $2 and status = 'active'", [userId, slug]));
  await asActor(service, () => sql("update instructor_earnings e set eligible_on = (select c.issued_on + interval '7 days' from certificates c where c.user_id = $1 and c.course_slug = $2) where e.course_slug = $2 and e.status = 'pending' and e.payment_id in (select p.id from payments p where p.user_id = $1 and p.course_slug = $2 and p.status = 'paid')", [userId, slug]));
  await sendEmail({
    to: user.email,
    subject: `Your certificate for ${course.title}`,
    text: `You completed ${course.title}. Your certificate ID is ${id}. Anyone can check it on the public verification page.`,
  });
  await audit(user.name, "Certificate issued", id);
}


export async function completeCourse(userId: string, slug: string) {
  const user = await mustUser(userId);
  if (user.role !== "student") throw new AppError("Only student accounts can complete a course.");
  assertActive(user);
  await assertCanStudy(user);
  await assertEnrolled(user, slug);
  await maybeCertify(userId, slug);
  const certificates = await asActor(service, () => sql<{ id: string }>(
    "select id from certificates where user_id = $1 and course_slug = $2 and revoked_at is null",
    [userId, slug],
  ));
  if (!certificates.length) {
    throw new AppError("A few requirements are still outstanding. Complete every lesson, pass each quiz, and earn at least 70% on each graded assignment.");
  }
  return { certificateId: certificates[0].id };
}

export async function submitCourseReview(userId: string, slug: string, courseRating: number, instructorRating: number, review: string) {
  const user = await mustUser(userId);
  assertActive(user);
  if (user.role !== "student") throw new AppError("Only students can rate completed courses.");
  await assertCanStudy(user);
  await assertEnrolled(user, slug);
  if (!Number.isInteger(courseRating) || courseRating < 1 || courseRating > 5) throw new AppError("Choose a course rating from 1 to 5 stars.");
  if (!Number.isInteger(instructorRating) || instructorRating < 1 || instructorRating > 5) throw new AppError("Choose an instructor rating from 1 to 5 stars.");
  const certificates = await asActor(service, () => sql<{ id: string }>(
    "select id from certificates where user_id = $1 and course_slug = $2 and revoked_at is null limit 1",
    [userId, slug],
  ));
  if (!certificates.length) throw new AppError("Complete the course and earn its certificate before leaving a rating.");
  const cleanReview = review.trim().slice(0, 1500);
  await asActor(service, () => sql(
    `insert into course_reviews (id, user_id, course_slug, course_rating, instructor_rating, review)
     values ($1,$2,$3,$4,$5,$6)
     on conflict (user_id, course_slug) do update
       set course_rating = excluded.course_rating,
           instructor_rating = excluded.instructor_rating,
           review = excluded.review,
           updated_at = now()`,
    [nid(), userId, slug, courseRating, instructorRating, cleanReview],
  ));
  await audit(user.name, "Rated completed course", slug);
}

async function uniqueCertificateId(): Promise<string> {
  for (let i = 0; i < 5; i += 1) {
    const id = `SK-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 90000) + 10000)}`;
    const rows = await asActor(service, () => sql("select id from certificates where id = $1", [id]));
    if (!rows.length) return id;
  }
  return `SK-${new Date().getFullYear()}-${nid()}`;
}

export async function issueToken(userId: string, purpose: string, origin: string, path: string) {
  const token = randomBytes(32).toString("base64url");
  const hours = purpose === "reset" ? 1 : purpose === "verify" ? 24 : 24 * 14;
  const expires = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
  await asActor(service, () => sql("insert into email_tokens (id, user_id, purpose, token_hash, expires_at) values ($1,$2,$3,$4,$5)", [nid(), userId, purpose, sha256(token), expires]));
  return `${origin}${path}${token}`;
}

async function consumeToken(token: string, purpose: string) {
  const rows = await asActor(service, () =>
    sql<{ id: string; user_id: string }>("select id, user_id from email_tokens where token_hash = $1 and purpose = $2 and used_at is null and expires_at > now()", [sha256(token), purpose]),
  );
  if (!rows[0]) throw new AppError("That link is invalid or has expired.");
  await asActor(service, () => sql("update email_tokens set used_at = now() where id = $1", [rows[0].id]));
  return rows[0].user_id;
}

export async function saveSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await asActor(service, () => sql("insert into sessions (id, user_id, token_hash, expires_at) values ($1,$2,$3,$4)", [nid(), userId, sha256(token), expires]));
  return token;
}

async function mustUser(id: string) {
  const rows = await asActor(service, () => sql<UserRow>("select * from users where id = $1", [id]));
  if (!rows[0]) throw new AppError("Account not found.");
  return rows[0];
}

async function mustCourse(slug: string) {
  const rows = await asActor(service, () =>
    sql<{ slug: string; title: string; status: string; price_naira: number; subscription_eligible: boolean; owner: string; instructor_id: string | null; skills_line: string; objectives: unknown }>("select * from courses where slug = $1", [slug]),
  );
  if (!rows[0]) throw new AppError("Course not found.");
  return rows[0];
}

async function lessonRow(id: string) {
  const rows = await asActor(service, () => sql<{ id: string; course_slug: string; video_public_id: string; video_provider: string; preview: boolean }>("select * from lessons where id = $1", [id]));
  if (!rows[0]) throw new AppError("Lesson not found.");
  return rows[0];
}

function assertActive(user: UserRow) {
  if (user.status === "suspended") throw new AppError("This account is suspended.");
}

function assertVerified(user: UserRow) {
  if (!user.email_verified_at) throw new AppError("Confirm your email before continuing. The link is in your inbox, or on the check-email page if email delivery is not configured.");
}

async function assertEnrolled(user: UserRow, slug: string) {
  if (user.role === "admin" || user.role === "course_manager") return;
  const course = await mustCourse(slug);
  if (user.role === "instructor" && course.instructor_id === user.id) return;
  const rows = await asActor(service, () => sql("select id from enrolments where user_id = $1 and course_slug = $2 and status <> 'refunded'", [user.id, slug]));
  if (!rows.length) throw new AppError("Enrol on this course before you continue.");
  assertVerified(user);
}

async function assertCanEdit(actorId: string, slug: string) {
  const actor = await mustUser(actorId);
  const course = await mustCourse(slug);
  const allowed = actor.role === "admin" || (actor.role === "instructor" && course.instructor_id === actor.id);
  if (!allowed) throw new AppError("You cannot edit this course.");
}

async function writeEnrolment(userId: string, slug: string, access: string) {
  await asActor(service, () =>
    sql(
      `insert into enrolments (id, user_id, course_slug, access, status) values ($1,$2,$3,$4,'active')
       on conflict (user_id, course_slug) do update set access = excluded.access, status = 'active', started_on = now()`,
      [nid(), userId, slug, access],
    ),
  );
}

async function liveSubscription(userId: string) {
  const rows = await asActor(service, () =>
    sql("select id from subscriptions where user_id = $1 and status in ('active', 'cancels_at_period_end') and renews_on > now()", [userId]),
  );
  return rows.length > 0;
}

export async function progressFor(userId: string, slug: string) {
  const totals = await asActor(service, () => sql<{ n: number }>("select count(*)::int as n from lessons where course_slug = $1", [slug]));
  const done = await asActor(service, () =>
    sql<{ n: number }>("select count(*)::int as n from lesson_progress p join lessons l on l.id = p.lesson_id where p.user_id = $1 and l.course_slug = $2", [userId, slug]),
  );
  const total = Number(totals[0]?.n ?? 0);
  if (!total) return 0;
  return Math.round((Number(done[0]?.n ?? 0) / total) * 100);
}

export async function readSettings() {
  await ensureSeed();
  const rows = await asActor(service, () => sql<{ key: string; value: string }>("select key, value from settings"));
  const map = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return {
    monthly: Number(map.monthly_price ?? 2000),
    annual: Number(map.annual_price ?? 20000),
    whatsapp: map.whatsapp_url ?? "",
    vatEnabled: (map.vat_enabled ?? "true") !== "false",
    vatRate: Number(map.vat_rate ?? 7.5),
    quizAttempts: Number(map.quiz_attempt_limit ?? 3),
    quizLockHours: Number(map.quiz_lock_hours ?? 24),
    assignmentSubmissions: Number(map.assignment_submission_limit ?? 3),
  };
}

function asIso(value: unknown) {
  return value instanceof Date ? value.toISOString() : String(value ?? "");
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  if (value == null) return fallback;
  return value as T;
}

export async function hasAdmin() {
  await ensureSeed();
  const rows = await asActor(service, () => sql("select id from users where role = 'admin' limit 1"));
  return rows.length > 0;
}

export type PublicCertificate = {
  id: string;
  status: "valid" | "revoked" | "hidden";
  student_name?: string;
  course_title?: string;
  course_slug?: string;
  issued_on?: string;
  skills_line?: string;
  study_hours?: number;
  module_count?: number;
};

export async function publicCertificate(id: string): Promise<PublicCertificate | null> {
  await ensureSeed();
  const rows = await asActor(service, () =>
    sql<{ id: string; student_name: string; course_title: string; course_slug: string; issued_on: string; listed: boolean; revoked_at: string | null; skills_line: string; study_hours: number; module_count: number }>(
      "select id, student_name, course_title, course_slug, issued_on, listed, revoked_at, skills_line, study_hours, module_count from certificates where id = $1",
      [id],
    ),
  );
  const row = rows[0];
  if (!row) return null;
  if (row.listed === false) return { id: row.id, status: "hidden" };
  const shared = {
    id: row.id,
    student_name: row.student_name,
    course_title: row.course_title,
    course_slug: row.course_slug,
    issued_on: asIso(row.issued_on),
    skills_line: row.skills_line,
    study_hours: Number(row.study_hours || 0),
    module_count: Number(row.module_count || 0),
  };
  if (row.revoked_at) return { ...shared, status: "revoked" };
  return { ...shared, status: "valid" };
}

export async function certificateFile(id: string) {
  await ensureSeed();
  const rows = await asActor(service, () =>
    sql<{
      id: string;
      user_id: string;
      student_name: string;
      course_title: string;
      issued_on: string | Date;
      listed: boolean;
      revoked_at: string | null;
      skills_line: string;
      study_hours: number;
      module_count: number;
    }>("select id, user_id, student_name, course_title, issued_on, listed, revoked_at, skills_line, study_hours, module_count from certificates where id = $1", [id]),
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    listed: row.listed !== false,
    revoked: Boolean(row.revoked_at),
    studentName: row.student_name,
    courseTitle: row.course_title,
    issuedOn: asIso(row.issued_on),
    skillsLine: row.skills_line,
    studyHours: Number(row.study_hours || 0),
    moduleCount: Number(row.module_count || 0),
  };
}

export async function publicPortfolio(slug: string) {
  await ensureSeed();
  const users = await asActor(service, () => sql<{ id: string; name: string; bio: string; portfolio_public: boolean }>("select id, name, bio, portfolio_public from users where public_slug = $1", [slug]));
  const user = users[0];
  if (!user || user.portfolio_public !== true) return null;
  const items = await asActor(service, () =>
    sql<{ title: string; course_title: string; grade: number; penalty_percent: number; feedback: string }>(
      `select g.title, c.title as course_title, a.grade, a.penalty_percent, a.feedback
       from attempts a
       join submissions s on s.id = a.submission_id
       join assignments g on g.id = s.assignment_id
       join courses c on c.slug = g.course_slug
       where s.user_id = $1 and s.status = 'graded' and a.grade is not null
       order by a.submitted_at desc`,
      [user.id],
    ),
  );
  return {
    name: user.name,
    bio: user.bio,
    items: items.map((item) => ({ title: item.title, course: item.course_title, grade: recordedGrade(item.grade, item.penalty_percent), feedback: item.feedback })),
  };
}

export async function accountGate(user: UserRow | null): Promise<AccountGate> {
  if (!user) return "adult";
  const dob = dateOnly(user.date_of_birth);
  if (!dob) return "adult";
  const age = ageYears(dob, new Date());
  if (age == null || age >= 18) return "adult";
  if (age < 13) return "too_young";
  const rows = await asActor(service, () => sql<{ confirmed_at: string | null; revoked_at: string | null }>("select confirmed_at, revoked_at from guardian_consents where user_id = $1", [user.id]));
  const row = rows[0];
  if (!row?.confirmed_at) return "pending";
  if (row.revoked_at && new Date(row.revoked_at).getTime() > new Date(row.confirmed_at).getTime()) return "revoked";
  return "confirmed";
}

async function assertCanStudy(user: UserRow) {
  if (user.role !== "student") throw new AppError("This activity is available to student accounts only.");
  const gate = await accountGate(user);
  if (gate === "adult" || gate === "confirmed") return;
  throw new AppError("A parent or guardian needs to confirm this account before you can enrol, pay, or join a discussion. Until then you can browse and watch free previews.");
}

export async function confirmGuardian(token: string, ip: string, userAgent: string) {
  const userId = await consumeToken(token, "guardian");
  await asActor(service, () =>
    sql(
      "update guardian_consents set confirmed_at = now(), confirm_ip = $2, confirm_user_agent = $3, revoked_at = null where user_id = $1",
      [userId, ip, userAgent.slice(0, 300)],
    ),
  );
}

export async function requestGuardianPayment(userId: string, kind: "course" | "subscription", slug: string, planId: string, origin: string) {
  const user = await mustUser(userId);
  if ((await accountGate(user)) !== "pending") throw new AppError("A guardian payment link is only for an account that is still waiting for confirmation.");
  const consent = await asActor(service, () => sql<{ guardian_email: string; guardian_name: string }>("select guardian_email, guardian_name from guardian_consents where user_id = $1", [userId]));
  if (!consent[0]) throw new AppError("This account has no guardian on record.");
  const url = `${await issueToken(userId, "pay", origin, "/guardian/pay?token=")}&kind=${encodeURIComponent(kind)}&slug=${encodeURIComponent(slug)}&plan=${encodeURIComponent(planId)}`;
  await sendEmail({
    to: consent[0].guardian_email,
    subject: `Payment link for ${user.name}`,
    text: `${user.name} asked you to pay for SkillKonnect. Only a parent or guardian can pay while the account is waiting for confirmation.\n\n${url}\n\nThe link expires in 14 days.`,
  });
  return { url: mailConfigured() ? null : url };
}

export async function payAsGuardian(token: string, input: { kind: "course" | "subscription"; slug?: string; planId?: "monthly" | "annual"; origin: string }) {
  const userId = await peekToken(token, "pay");
  return beginCheckout({ ...input, userId, payer: "guardian" });
}

export async function setCertificateListed(userId: string, certificateId: string, listed: boolean) {
  const rows = await asActor(service, () => sql<{ user_id: string }>("select user_id from certificates where id = $1", [certificateId]));
  if (rows[0]?.user_id !== userId) throw new AppError("That certificate is not on this account.");
  await asActor(service, () => sql("update certificates set listed = $2 where id = $1", [certificateId, listed]));
}

export async function revokeCertificate(actorId: string, certificateId: string, reason: string) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin") throw new AppError("Only an administrator can revoke a certificate.");
  if (reason.trim().length < 3) throw new AppError("Record a reason. It is stored for administrators and is not shown on the public page.");
  await asActor(service, () => sql("update certificates set revoked_at = now(), revoke_reason = $2 where id = $1", [certificateId, reason.trim()]));
  await audit(actor.name, "Revoked certificate", certificateId);
}

export async function revokeConsent(actorId: string, consentId: string, note: string) {
  const actor = await mustUser(actorId);
  if (actor.role !== "admin") throw new AppError("Only an administrator can revoke guardian consent.");
  await asActor(service, () => sql("update guardian_consents set revoked_at = now(), revoked_by = $2, revoke_note = $3 where id = $1", [consentId, actor.id, note.trim()]));
  await audit(actor.name, "Revoked guardian consent", consentId);
}

export async function purgeExpiredTeens() {
  const rows = await asActor(service, () =>
    sql<{ id: string }>(
      `select u.id from users u
       join guardian_consents g on g.user_id = u.id
       where g.confirmed_at is null
         and g.consented_at < now() - interval '14 days'
         and u.date_of_birth > current_date - interval '18 years'`,
    ),
  );
  for (const row of rows) {
    const payments = await asActor(service, () => sql<{ reference: string; mode: string; status: string }>("select reference, mode, status from payments where user_id = $1", [row.id]));
    for (const payment of payments) {
      if (payment.status === "paid" && payment.mode === "paystack") await refundPaystack(payment.reference).catch(() => undefined);
      if (payment.status === "paid" && payment.mode === "flutterwave") {
        const tx = await asActor(service, () => sql<{ provider_reference: string; amount_naira: number }>("select provider_reference, amount_naira from payments where reference = $1", [payment.reference]));
        if (tx[0]?.provider_reference) await refundFlutterwave(tx[0].provider_reference, Number(tx[0].amount_naira)).catch(() => undefined);
      }
    }
    await asActor(service, () => sql("delete from users where id = $1", [row.id]));
    await audit("SkillKonnect", "Deleted unconfirmed teen account", row.id);
  }
}

export async function remindInstructorIdDeletion() {
  const due = await asActor(service, () =>
    sql<{ id: string; user_id: string; email: string; name: string }>(
      `select a.id, a.user_id, u.email, u.name
       from applications a join users u on u.id = a.user_id
       where a.id_document_delete_on is not null
         and a.id_document_reminder_sent_at is null
         and a.id_document_delete_on <= now() + interval '5 days'
         and a.id_document_delete_on > now()`,
    ),
  );
  for (const row of due) {
    await sendEmail({
      to: row.email,
      subject: "Instructor ID document deletion reminder",
      text: `${row.name}, SkillKonnect deletes copies of instructor photo ID documents 30 days after the verification decision. That deletion is due within 5 days. The LMS does not store the ID file itself; this reminder is for the offline record.`,
    });
    await notifyRoles(["admin", "course_manager"], {
      kind: "application",
      title: "Instructor ID deletion due soon",
      message: `${row.name}'s instructor ID record is due for deletion within 5 days.`,
      href: "/admin/instructors",
    });
    await asActor(service, () => sql("update applications set id_document_reminder_sent_at = now() where id = $1", [row.id]));
    await audit("SkillKonnect", "Instructor ID deletion reminder", row.id);
  }
}

async function peekToken(token: string, purpose: string) {
  const rows = await asActor(service, () =>
    sql<{ user_id: string }>("select user_id from email_tokens where token_hash = $1 and purpose = $2 and used_at is null and expires_at > now()", [sha256(token), purpose]),
  );
  if (!rows[0]) throw new AppError("That link is invalid or has expired.");
  return rows[0].user_id;
}

function dateOnly(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? null;
}

export { ensureSeed };
