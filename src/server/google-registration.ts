import { randomBytes } from "node:crypto";
import { asActor, sql } from "@/lib/db";
import { TERMS_VERSION } from "@/lib/copy";
import { audit, hashPassword, nid, rateLimit, sha256, slugify, validEmail } from "@/server/auth";
import { ageYears } from "@/server/rules";
import { ensureSeed } from "@/server/seed";
import { AppError, issueToken, purgeExpiredTeens, saveSession } from "@/server/domain";
import { sendEmail } from "@/server/mail";
import { notifyRoles } from "@/server/notifications";

const service = { id: "", role: "service" };

export async function registerGoogleAccount(input: {
  signupToken: string;
  name: string;
  dateOfBirth: string;
  consent: boolean;
  origin: string;
  ip: string;
  userAgent: string;
  guardian?: { name: string; email: string; phone: string; relationship: string; consent: boolean };
}) {
  const name = input.name.trim();
  if (!input.signupToken) throw new AppError("Your Google sign-up session expired. Start again.");
  if (!input.consent) throw new AppError("Please accept the Terms and the Privacy notice.");
  if (name.length < 2) throw new AppError("Enter your name.");
  const age = ageYears(input.dateOfBirth, new Date());
  if (age == null) throw new AppError("Enter a real date of birth.");
  if (age < 13) throw new AppError("SkillKonnect is for learners aged 13 and over.");
  const minor = age < 18;
  const guardian = input.guardian;
  if (minor) {
    if (!guardian?.consent) throw new AppError("A parent or guardian must consent before a learner under 18 can register.");
    if (!guardian.name || guardian.name.trim().length < 2) throw new AppError("Enter the guardian\'s full name.");
    if (!validEmail(guardian.email)) throw new AppError("Enter the guardian\'s email.");

    if (guardian.phone.replace(/\D/g, "").length < 7) throw new AppError("Enter the guardian\'s phone number.");
    if (!["Parent", "Legal guardian", "Grandparent"].includes(guardian.relationship)) throw new AppError("Choose how the guardian is related to the learner.");
  }
  if (!(await rateLimit(`google-signup:${input.ip}`, 8))) throw new AppError("Too many attempts. Wait a few minutes and try again.");
  await ensureSeed();
  await purgeExpiredTeens();
  const pendingRows = await asActor(service, () => sql<{ id: string; email: string; google_sub: string }>("select id, email, google_sub from google_signup_tokens where token_hash = $1 and consumed_at is null and expires_at > now()", [sha256(input.signupToken)]));
  const pending = pendingRows[0];
  if (!pending) throw new AppError("Your Google sign-up session expired. Start again.");
  const email = pending.email.trim().toLowerCase();
  const googleSubject = pending.google_sub;
  if (!validEmail(email) || !googleSubject) throw new AppError("Google did not provide a valid verified account.");
  if (guardian && guardian.email.trim().toLowerCase() === email) throw new AppError("The guardian's email must be different from the learner's email.");
  const existing = await asActor(service, () => sql<{ id: string }>("select id from users where email = $1 or google_sub = $2", [email, googleSubject]));
  if (existing.length) throw new AppError("A SkillKonnect account already uses this Google email. Log in with Google instead.");
  const id = nid();
  const passwordHash = await hashPassword(randomBytes(48).toString("base64url"));
  await asActor(service, () => sql(
    `insert into users (id, email, password_hash, name, role, status, email_verified_at, google_sub, public_slug, date_of_birth, terms_version, terms_accepted_at)
     values ($1,$2,$3,$4,\'student\',\'active\',now(),$5,$6,$7,$8,now())`,
    [id, email, passwordHash, name, googleSubject, slugify(name), input.dateOfBirth, TERMS_VERSION],
  ));
  await asActor(service, () => sql("update google_signup_tokens set consumed_at = now() where id = $1 and consumed_at is null", [pending.id]));
  if (minor && guardian) {
    await asActor(service, () => sql(
      `insert into guardian_consents (id, user_id, guardian_name, guardian_email, guardian_phone, relationship, consent_ip, consent_user_agent)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [nid(), id, guardian.name.trim(), guardian.email.trim().toLowerCase(), guardian.phone.trim(), guardian.relationship, input.ip, input.userAgent.slice(0, 300)],
    ));
    const guardianUrl = await issueToken(id, "guardian", input.origin, "/guardian/confirm?token=");
    await sendEmail({
      to: guardian.email.trim().toLowerCase(),
      subject: `Please confirm ${name}\'s SkillKonnect account`,
      text: `${name} has asked to learn on SkillKonnect and named you as their ${guardian.relationship.toLowerCase()}.\n\nConfirm the account within 14 days:\n${guardianUrl}\n\nUntil you confirm, ${name} can browse and watch free previews only. Only you can pay. If you did not expect this, you can ignore it.`,
    });
  }
  await audit(name, "Registered with Google", email);
  await notifyRoles(["admin"], { kind: "registration", title: "New learner registration", message: `${name} created an account with Google.`, href: "/admin/users" });
  return saveSession(id);
}
