"use client";

import { PriceNote } from "@/components/bits";
import { CertificateSheet } from "@/components/certificate";
import { brand, faqs, PRICE_NOTE, refunds, TERMS_VERSION } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import { vatOf } from "@/server/rules";
import { forgotAction, googleSignupCompleteAction, loginAction, signupAction } from "@/server/actions";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const homes: Record<string, string> = {
  student: "/student",
  instructor: "/instructor",
  course_manager: "/manage",
  admin: "/admin",
  support_officer: "/support",
};

export function LoginForm({ googleError = "", next = "" }: { googleError?: string; next?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Log in</h1>
        <p>Use the email and password for your SkillKonnect account.</p>
        <form
          className="card stack"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            setBusy(true);
            const result = await loginAction({ email: String(data.get("email") ?? ""), password: String(data.get("password") ?? "") });
            setBusy(false);
            if (!result.ok) {
              if (result.error === "No SkillKonnect account found for this email. Create an account to continue.") {
                const params = new URLSearchParams();
                params.set("email", String(data.get("email") ?? ""));
                if (next) params.set("next", next);
                router.push("/signup?" + params.toString());
                return;
              }
              setError(result.error);
              return;
            }
            const destination = (next.startsWith("/courses/") || next.startsWith("/checkout")) && !next.startsWith("//") ? next : homes[result.role] ?? "/student";
            router.push(destination);
            router.refresh();
          }}
        >
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label className="field">
            <span>Password</span>
            <div className="flex gap-2">
              <input className="min-w-0 flex-1" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required minLength={8} />
              <button className="btn btn-secondary" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          {googleError ? <p className="error" role="alert">{googleError}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Please wait" : "Log in"}
          </button>
          <a className="btn btn-secondary text-center" href="/api/auth/google">Continue with Google</a>
          <p className="hint">You can use Google to sign in to an existing account or create a new account.</p>
          <Link href="/forgot-password">Forgot password</Link>
          <Link href={next ? "/signup?next=" + encodeURIComponent(next) : "/signup"}>Create an account</Link>
        </form>
      </div>
    </div>
  );
}

function ageFromDob(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - year!;
  const before = now.getMonth() + 1 < month! || (now.getMonth() + 1 === month && now.getDate() < day!);
  if (before) age -= 1;
  return age;
}

export function SignupForm({ next = "", email = "" }: { next?: string; email?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [dob, setDob] = useState("");
  const age = ageFromDob(dob);
  const tooYoung = age != null && age < 13;
  const minor = age != null && age >= 13 && age < 18;
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Create an account</h1>
        <p>Use an email address you can open. You will confirm it before you enrol.</p>
        <form
          className="card stack"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const password = String(data.get("password") ?? "");
            const confirm = String(data.get("confirm") ?? "");
            if (!/[A-Za-z]/.test(password) || !/\d/.test(password) || password.length < 8) {
              setError("Use at least 8 characters, including a letter and a number.");
              return;
            }
            if (password !== confirm) {
              setError("The two passwords do not match.");
              return;
            }
            if (!data.get("consent")) {
              setError("Tick the box to accept the terms and the privacy notice.");
              return;
            }
            const dateOfBirth = String(data.get("dob") ?? "");
            const years = ageFromDob(dateOfBirth);
            if (years == null) {
              setError("Enter a real date of birth.");
              return;
            }
            if (years < 13) return;
            const guardian = years < 18
              ? {
                  name: String(data.get("guardianName") ?? ""),
                  email: String(data.get("guardianEmail") ?? ""),
                  phone: String(data.get("guardianPhone") ?? ""),
                  relationship: String(data.get("relationship") ?? ""),
                  consent: Boolean(data.get("guardianConsent")),
                }
              : undefined;
            if (guardian && !guardian.consent) {
              setError("A parent or guardian must tick the consent box.");
              return;
            }
            setBusy(true);
            const result = await signupAction({
              name: String(data.get("name") ?? ""),
              email: String(data.get("email") ?? ""),
              password,
              consent: true,
              dateOfBirth,
              guardian,
            });
            setBusy(false);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.push(next ? "/signup/check-email?next=" + encodeURIComponent(next) : "/signup/check-email");
          }}
        >
          <label className="field">
            <span>Full name</span>
            <input name="name" type="text" autoComplete="name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" defaultValue={email} required />
          </label>
          <label className="field">
            <span>Date of birth</span>
            <input name="dob" type="date" required value={dob} onChange={(event) => { setDob(event.target.value); setError(""); }} autoComplete="bday" />
          </label>
          {tooYoung ? <p className="error" role="alert">SkillKonnect is for learners aged 13 and over.</p> : null}
          {minor ? (
            <fieldset className="stack">
              <legend className="font-semibold">Parent or guardian</legend>
              <p className="hint">Learners aged 13 to 17 need a guardian. The account can browse and watch free previews until the guardian confirms. Only the guardian can pay. If they do not confirm within 14 days, the account is deleted.</p>
              <label className="field">
                <span>Guardian full name</span>
                <input name="guardianName" type="text" autoComplete="name" required />
              </label>
              <label className="field">
                <span>Guardian email</span>
                <input name="guardianEmail" type="email" autoComplete="email" required />
              </label>
              <label className="field">
                <span>Guardian phone</span>
                <input name="guardianPhone" type="tel" autoComplete="tel" required />
              </label>
              <label className="field">
                <span>Relationship</span>
                <select name="relationship" required defaultValue="">
                  <option value="" disabled>Choose</option>
                  <option>Parent</option>
                  <option>Legal guardian</option>
                  <option>Grandparent</option>
                </select>
              </label>
              <label className="flex min-h-11 items-start gap-3">
                <input className="mt-1 h-5 w-5" name="guardianConsent" type="checkbox" />
                <span>I am the parent or guardian and I consent to this learner using SkillKonnect.</span>
              </label>
            </fieldset>
          ) : null}
          <label className="field">
            <span>Password</span>
            <input name="password" type="password" autoComplete="new-password" required />
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input name="confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" required />
          </label>
          <label className="flex min-h-11 items-start gap-3">
            <input className="mt-1 h-5 w-5" name="consent" type="checkbox" />
            <span>
              I agree to the <Link href="/terms">Terms</Link> (version {TERMS_VERSION}), the <Link href="/privacy">Privacy notice</Link>, the <Link href="/refund-policy">Refund policy</Link> and the <Link href="/community-guidelines">Community guidelines</Link>.
            </span>
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Please wait" : "Create account"}
          </button>
        </form>
        <a className="btn btn-secondary text-center" href="/api/auth/google?intent=signup">Sign up with Google</a>
        <p className="hint">Google sign-up will ask for your date of birth and required consent details.</p>
      </div>
    </div>
  );
}

export function GoogleSignupCompleteForm() {
  const router = useRouter();
  const [dob, setDob] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const age = ageFromDob(dob);
  const minor = age != null && age >= 13 && age < 18;
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Complete your Google sign-up</h1>
        <p>Your Google email has been verified. Complete these details to create your SkillKonnect learner account.</p>
        <form className="card stack" onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const years = ageFromDob(String(data.get("dob") ?? ""));
          if (years == null) { setError("Enter a real date of birth."); return; }
          if (years < 13) { setError("SkillKonnect is for learners aged 13 and over."); return; }
          if (!data.get("consent")) { setError("Accept the Terms and Privacy notice to continue."); return; }
          const guardian = years < 18 ? {
            name: String(data.get("guardianName") ?? ""),
            email: String(data.get("guardianEmail") ?? ""),
            phone: String(data.get("guardianPhone") ?? ""),
            relationship: String(data.get("relationship") ?? ""),
            consent: Boolean(data.get("guardianConsent")),
          } : undefined;
          if (guardian && !guardian.consent) { setError("A parent or guardian must consent."); return; }
          setBusy(true);
          const result = await googleSignupCompleteAction({ name: String(data.get("name") ?? ""), dateOfBirth: String(data.get("dob") ?? ""), consent: true, guardian });
          setBusy(false);
          if (!result.ok) { setError(result.error); return; }
          router.push("/student");
          router.refresh();
        }}>
          <label className="field"><span>Full name</span><input name="name" autoComplete="name" required minLength={2} /></label>
          <label className="field"><span>Date of birth</span><input name="dob" type="date" required value={dob} onChange={(event) => { setDob(event.target.value); setError(""); }} autoComplete="bday" /></label>
          {age != null && age < 13 ? <p className="error" role="alert">SkillKonnect is for learners aged 13 and over.</p> : null}
          {minor ? (
            <fieldset className="stack">
              <legend className="font-semibold">Parent or guardian</legend>
              <p className="hint">Learners aged 13 to 17 need guardian consent. They can browse and watch free previews until the guardian confirms. Only the guardian can pay.</p>
              <label className="field"><span>Guardian full name</span><input name="guardianName" autoComplete="name" required /></label>
              <label className="field"><span>Guardian email</span><input name="guardianEmail" type="email" autoComplete="email" required /></label>
              <label className="field"><span>Guardian phone</span><input name="guardianPhone" type="tel" autoComplete="tel" required /></label>
              <label className="field"><span>Relationship</span><select name="relationship" defaultValue="" required><option value="" disabled>Choose</option><option>Parent</option><option>Legal guardian</option><option>Grandparent</option></select></label>
              <label className="flex min-h-11 items-start gap-3"><input className="mt-1 h-5 w-5" name="guardianConsent" type="checkbox" /><span>I am the parent or guardian and I consent to this learner using SkillKonnect.</span></label>
            </fieldset>
          ) : null}
          <label className="flex min-h-11 items-start gap-3"><input className="mt-1 h-5 w-5" name="consent" type="checkbox" /><span>I agree to the <Link href="/terms">Terms</Link> (version {TERMS_VERSION}), the <Link href="/privacy">Privacy notice</Link>, the <Link href="/refund-policy">Refund policy</Link> and the <Link href="/community-guidelines">Community guidelines</Link>.</span></label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Creating account…" : "Create SkillKonnect account"}</button>
        </form>
        <Link href="/signup">Use email and password instead</Link>
      </div>
    </div>
  );
}

export function CheckEmail({ link = "", guardianLink = "", next = "" }: { link?: string; guardianLink?: string; next?: string }) {
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Check your email</h1>
        <p>Open the message and confirm your address. The link expires in 24 hours.</p>
        {link ? (
          <p className="notice">
            Email delivery is not configured, so the confirmation link is shown on this page. <a href={link}>Confirm your email</a>
          </p>
        ) : (
          <p className="notice">If email delivery is configured, the link is only in your inbox.</p>
        )}
        {next ? <Link className="btn btn-primary self-start" href={"/login?next=" + encodeURIComponent(next)}>Log in to continue</Link> : null}
        {guardianLink ? (
          <p className="notice">
            Give this link to the parent or guardian. It expires in 14 days. <a href={guardianLink}>Guardian confirmation</a>
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ForgotPassword() {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Reset your password</h1>
        <p>If an account exists, a reset link is sent. The page does not say whether the address is registered.</p>
        <form
          className="card stack"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const result = await forgotAction(String(data.get("email") ?? ""));
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.push("/reset-sent");
          }}
        >
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" required />
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit">
            Send reset link
          </button>
        </form>
      </div>
    </div>
  );
}

export function ResetSent({ link = "" }: { link?: string }) {
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Check your email</h1>
        <p>If that address has an account, a reset link is on its way. It expires in one hour.</p>
        {link ? (
          <p className="notice">
            Email delivery is not configured, so the reset link is shown once. <a href={link}>Choose a new password</a>
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Choose a new password</h1>
        <form
          className="card stack"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const password = String(data.get("password") ?? "");
            if (password !== String(data.get("confirm") ?? "")) {
              setError("The two passwords do not match.");
              return;
            }
            const { resetAction } = await import("@/server/actions");
            const result = await resetAction(token, password);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.push("/student");
            router.refresh();
          }}
        >
          <label className="field">
            <span>New password</span>
            <div className="flex gap-2">
              <input className="min-w-0 flex-1" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} />
              <button className="btn btn-secondary" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input name="confirm" type="password" autoComplete="new-password" required />
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit">
            Save password
          </button>
        </form>
      </div>
    </div>
  );
}

export function ApplyForm() {
  const demo = useDemo();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  if (!demo.signedIn) {
    return (
      <div className="wrap py-8">
        <h1 className="text-3xl">Teach on SkillKonnect</h1>
        <p className="mt-2">Log in and confirm your email before you apply.</p>
        <Link className="btn btn-primary mt-4" href="/login">
          Log in
        </Link>
      </div>
    );
  }
  if (done) {
    return (
      <div className="wrap py-8">
        <div className="mx-auto grid max-w-lg gap-4">
          <h1 className="text-3xl">Application received</h1>
          <p>An administrator will review it. You can teach only after approval, and each course still needs approval before it is published.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-2xl gap-4">
        <h1 className="text-3xl">Teach on SkillKonnect</h1>
        <p className="lede">Applying as {demo.profile.name}. You need approval before you teach. On an individual course purchase you receive 70% and SkillKonnect keeps 30%, through Flutterwave, after course completion and the 7-day payout waiting period.</p>
        <form
          className="card stack"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            if (!data.get("instructorTerms")) {
              setError("Accept the instructor terms before you apply.");
              return;
            }
            const result = await demo.addApplication(String(data.get("areas") ?? ""), String(data.get("outline") ?? ""), true);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            setDone(true);
          }}
        >
          <label className="field">
            <span>What can you teach?</span>
            <textarea name="areas" required />
          </label>
          <label className="field">
            <span>Sample lesson outline</span>
            <textarea name="outline" required placeholder="Who it is for, what they will practise, and how you will assess it." />
          </label>
          <label className="flex min-h-11 items-start gap-3">
            <input className="mt-1 h-5 w-5" name="instructorTerms" type="checkbox" />
            <span>
              I accept the <Link href="/instructor-terms">instructor terms</Link> (version {TERMS_VERSION}).
            </span>
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit">
            Submit application
          </button>
        </form>
      </div>
    </div>
  );
}

export function PriceBreakdown({ net }: { net: number }) {
  const demo = useDemo();
  const priced = vatOf(net, demo.settings.vatRate, demo.settings.vatEnabled);
  return (
    <p>
      Price {naira(priced.net)} · VAT {demo.settings.vatEnabled ? `${demo.settings.vatRate}%` : "off"} {naira(priced.vat)} · Total {naira(priced.total)}
    </p>
  );
}

export function Pricing() {
  const demo = useDemo();
  const plans = demo.plans;
  const eligible = demo.courses.filter((course) => course.subscriptionEligible && course.status === "published");
  return (
    <div className="wrap py-8 stack">
      <h1 className="text-3xl">Pricing</h1>
      <p className="lede">Free courses can be joined with no plan. A subscription is for Leenkonnect’s own eligible courses. Outside instructors are sold separately, with lifetime access. Each subscription period is one payment. It does not renew by itself.</p>
      <PriceNote />
      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => (
          <article key={plan.id} className="card stack">
            <h2>{plan.name}</h2>
            <p className="font-display text-4xl">{naira(plan.priceNaira)}</p>
            <PriceBreakdown net={plan.priceNaira} />
            <p>{plan.interval}</p>
            <p>{plan.detail}</p>
            {demo.paidCheckoutEnabled ? (
            <Link className="btn btn-primary" href={`/checkout?kind=subscription&plan=${plan.id}`}>
              Continue with {plan.name.toLowerCase()}
            </Link>
            ) : (
            <p className="notice">Paid checkout is closed for now. Free courses remain open.</p>
            )}
          </article>
        ))}
      </div>
      <section className="card stack">
        <h2>Included with a subscription</h2>
        <ul className="bullets">
          {eligible.map((course) => (
            <li key={course.slug}>
              {course.title} · {course.priceNaira === 0 ? "Free to join anyway" : naira(course.priceNaira)}
            </li>
          ))}
        </ul>
        <p className="hint">Helpdesk 101 and Cyber 101 are free, so a subscription is not required to start them.</p>
      </section>
      <section className="card stack">
        <h2>Not included</h2>
        <p>Courses from outside instructors are bought on their own. The instructor receives 70%.</p>
        <p>{refunds.subscription}</p>
      </section>
    </div>
  );
}

export function Faq() {
  const demo = useDemo();
  const under18 = demo.viewer.under18;
  const whatsapp = demo.settings.whatsapp || brand.whatsappUrl;
  return (
    <div className="wrap py-8 stack">
      <h1 className="text-3xl">FAQ</h1>
      <p className="lede">Refunds, the pass mark, certificates and where the community lives.</p>
      {faqs.map((item) => (
        <details key={item.id} id={item.id === "community" ? "community" : undefined} className="fold" open={item.id.startsWith("refund")}>
          <summary>{item.question}</summary>
          {item.answer.map((paragraph) => (
            <p key={paragraph} className="mb-2">
              {paragraph}
            </p>
          ))}
        </details>
      ))}
      {under18 ? <p>The WhatsApp community is for learners aged 18 and over, and is hidden on accounts under 18.</p> : (
        <a className="btn btn-secondary" href={whatsapp}>
          {brand.whatsappLabel} (18+)
        </a>
      )}
      <p className="hint">{PRICE_NOTE}</p>
    </div>
  );
}

export function HelpForm() {
  const demo = useDemo();
  const [sent, setSent] = useState(false);
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Contact support</h1>
        <p>Send a request to the support queue.</p>
        {sent ? (
          <p className="notice" role="status">
            Request added. Open the admin support screen to see it.
          </p>
        ) : (
          <form
            className="card stack"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              demo.addSupport(String(data.get("topic") ?? "General"), String(data.get("body") ?? ""));
              setSent(true);
            }}
          >
            <label className="field">
              <span>Topic</span>
              <select name="topic">
                <option>Lessons</option>
                <option>Payment</option>
                <option>Cohort</option>
                <option>Certificate</option>
              </select>
            </label>
            <label className="field">
              <span>What happened?</span>
              <textarea name="body" required />
            </label>
            <button className="btn btn-primary" type="submit">
              Send
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function VerifyLookup() {
  const router = useRouter();
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Check a certificate</h1>
        <p>Anyone with the certificate ID can confirm it. The page shows the name, the course and the date. It does not show an email address.</p>
        <form
          className="card stack"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const id = String(data.get("id") ?? "").trim();
            if (id) router.push(`/verify/${encodeURIComponent(id)}`);
          }}
        >
          <label className="field">
            <span>Certificate ID</span>
            <input name="id" placeholder="SK-2026-00000" />
          </label>
          <button className="btn btn-primary" type="submit">
            Check
          </button>
        </form>
      </div>
    </div>
  );
}

export function VerifyResult({ record }: { record: { id: string; status: "valid" | "revoked" | "hidden"; student_name?: string; course_title?: string; issued_on?: string; skills_line?: string; study_hours?: number; module_count?: number } | null }) {
  if (!record || record.status === "hidden") {
    return (
      <div className="wrap py-8 stack">
        <h1 className="text-3xl">{record?.status === "hidden" ? "This certificate is not listed" : "No certificate matches that ID"}</h1>
        <p>{record?.status === "hidden" ? "The learner has asked for this certificate to stay off the public page." : "Check the characters and try again. A missing record is not a certificate."}</p>
        <Link className="btn btn-secondary" href="/verify">
          Try another ID
        </Link>
      </div>
    );
  }
  return (
    <div className="wrap py-8 stack">
      <p className={record.status === "valid" ? "notice" : "notice notice-bad"} role="status">
        Status: {record.status === "valid" ? "Valid" : "Revoked"}
      </p>
      <CertificateSheet
        id={record.id}
        student={record.student_name ?? ""}
        courseTitle={record.course_title ?? ""}
        issuedOn={record.issued_on ? new Date(record.issued_on).toISOString() : ""}
        skillsLine={record.skills_line}
        studyHours={record.study_hours}
        moduleCount={record.module_count}
        status={record.status}
      />
      <p className="hint">The status is valid or revoked. The reason for a revocation is not shown here.</p>
    </div>
  );
}

export function ScreenIndex() {
  const demo = useDemo();
  const groups: { title: string; role: string; links: [string, string][] }[] = [
    {
      title: "Public",
      role: "student",
      links: [
        ["/", "Landing"],
        ["/catalogue", "Catalogue"],
        ["/courses/it-support-helpdesk", "Course detail"],
        ["/pricing", "Pricing"],
        ["/faq", "FAQ"],
        ["/login", "Log in"],
        ["/signup", "Sign up"],
        ["/signup/check-email", "Check email"],
        ["/forgot-password", "Forgot password"],
        ["/apply", "Instructor application"],
        ["/verify", "Certificate check"],
        ["/verify/SK-2026-00418", "Valid certificate"],
        ["/portfolio/ada-okafor", "Portfolio"],
        ["/help", "Support form"],
      ],
    },
    {
      title: "Student",
      role: "student",
      links: [
        ["/student", "Dashboard"],
        ["/learn/it-support-helpdesk", "Course home"],
        ["/learn/it-support-helpdesk/it-role", "Lesson player"],
        ["/learn/it-support-helpdesk/quiz/it-week-1", "Quiz"],
        ["/learn/it-support-helpdesk/assignment/it-capstone", "Assignment"],
        ["/learn/it-support-helpdesk/discussion", "Discussion"],
        ["/learn/it-support-helpdesk/cohort", "Cohort screens"],
        ["/student/certificates", "Certificates"],
        ["/student/certificates/SK-2026-00418", "Certificate page"],
        ["/student/payments", "Payments"],
        ["/student/profile", "Profile"],
      ],
    },
    {
      title: "Checkout",
      role: "student",
      links: [
        ["/checkout?kind=course&slug=spreadsheets-for-support", "Buy a course"],
        ["/checkout?kind=subscription&plan=monthly", "Subscribe"],
        ["/checkout/success", "Success state"],
        ["/checkout/failed", "Failed state"],
      ],
    },
    {
      title: "Instructor",
      role: "instructor",
      links: [
        ["/instructor", "My courses"],
        ["/instructor/courses/it-support-helpdesk", "Course builder"],
        ["/instructor/courses/it-support-helpdesk/assessments", "Quiz and assignment builder"],
        ["/instructor/submissions", "Submissions"],
        ["/instructor/submissions/sub-eme", "Grade a submission"],
        ["/instructor/students", "Students"],
        ["/instructor/students/ada", "Student record"],
        ["/instructor/cohorts", "Cohorts"],
        ["/instructor/cohorts/its-dec-2026", "Cohort desk"],
        ["/instructor/earnings", "Earnings"],
      ],
    },
    {
      title: "Course manager",
      role: "course_manager",
      links: [
        ["/manage", "Overview"],
        ["/manage/courses", "Course approvals"],
        ["/manage/instructors", "Instructor applications"],
        ["/manage/enrolments", "Enrolments"],
        ["/manage/cohorts", "Cohorts"],
      ],
    },
    {
      title: "Admin",
      role: "admin",
      links: [
        ["/admin", "Metrics"],
        ["/admin/users", "Users and roles"],
        ["/admin/instructors", "Instructor approvals"],
        ["/admin/courses", "Course approvals"],
        ["/admin/enrolments", "Enrolments"],
        ["/admin/transactions", "Transactions and refunds"],
        ["/admin/subscriptions", "Subscriptions"],
        ["/admin/certificates", "Certificates"],
        ["/admin/support", "Support"],
        ["/admin/audit", "Audit log"],
      ],
    },
  ];
  return (
    <div className="wrap py-8 stack">
      <h1 className="text-3xl">All screens</h1>
      <p className="lede">Every screen in this prototype. Choosing a link also switches the demo role so the navigation matches.</p>
      {groups.map((group) => (
        <section key={group.title} className="stack">
          <h2 className="text-2xl">{group.title}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {group.links.map(([href, label]) => (
              <li key={href}>
                <Link
                  className="card block"
                  href={href}
                  onClick={() => demo.setRole(group.role)}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

