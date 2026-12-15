"use client";

import { BulletList, PriceNote } from "@/components/bits";
import { CertificateSheet } from "@/components/certificate";
import {
  brand,
  certificates,
  courses,
  faqs,
  getCourse,
  plans,
  PRICE_NOTE,
  refunds,
  studentNames,
} from "@/data/mock-data";
import { useDemo } from "@/lib/demo-store";
import type { Role } from "@/data/mock-data";
import { naira } from "@/lib/format";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const homes: Record<Role, string> = {
  student: "/student",
  instructor: "/instructor",
  course_manager: "/manage",
  admin: "/admin",
};

export function LoginForm() {
  const demo = useDemo();
  const router = useRouter();
  const [role, setRole] = useState<Role>(demo.role);
  const [error, setError] = useState("");
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Log in</h1>
        <p>Prototype sign-in. No account is created and the password is not stored.</p>
        <form
          className="card stack"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const email = String(data.get("email") ?? "");
            const password = String(data.get("password") ?? "");
            if (!email.includes("@") || password.length < 8) {
              setError("Use an email address and a password of at least 8 characters. Any example will do.");
              return;
            }
            demo.signIn(role);
            router.push(homes[role]);
          }}
        >
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="username" defaultValue="ada.okafor@example.com" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input name="password" type="password" autoComplete="current-password" defaultValue="prototype" required />
          </label>
          <label className="field">
            <span>Sign in as</span>
            <select value={role} onChange={(event) => setRole(event.target.value as Role)}>
              <option value="student">Student</option>
              <option value="instructor">Instructor</option>
              <option value="course_manager">Course manager</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit">
            Log in
          </button>
          <Link href="/forgot-password">Forgot password</Link>
          <Link href="/signup">Create an account</Link>
        </form>
      </div>
    </div>
  );
}

export function SignupForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Create an account</h1>
        <p>Prototype only. Nothing is emailed and no password is kept.</p>
        <form
          className="card stack"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const password = String(data.get("password") ?? "");
            const confirm = String(data.get("confirm") ?? "");
            if (password.length < 8) {
              setError("Use at least 8 characters.");
              return;
            }
            if (password !== confirm) {
              setError("The two passwords do not match.");
              return;
            }
            if (!data.get("consent")) {
              setError("Tick the box to continue. It records consent in this prototype only.");
              return;
            }
            router.push("/signup/check-email");
          }}
        >
          <label className="field">
            <span>Full name</span>
            <input name="name" autoComplete="name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input name="password" type="password" autoComplete="new-password" required />
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input name="confirm" type="password" autoComplete="new-password" required />
          </label>
          <label className="flex min-h-11 items-start gap-3">
            <input className="mt-1 h-5 w-5" name="consent" type="checkbox" />
            <span>
              I agree to the <Link href="/terms">prototype terms</Link> and <Link href="/privacy">privacy notice</Link>.
            </span>
          </label>
          {error ? <p className="error" role="alert">{error}</p> : null}
          <button className="btn btn-primary" type="submit">
            Create account
          </button>
        </form>
      </div>
    </div>
  );
}

export function CheckEmail() {
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Check your email</h1>
        <p>In the real app, a verification email would arrive next. This prototype skips that step.</p>
        <Link className="btn btn-primary" href="/student">
          Continue to the sample dashboard
        </Link>
      </div>
    </div>
  );
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false);
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Reset your password</h1>
        <p>If an account exists, a reset link would be emailed. No message is sent from this prototype.</p>
        {sent ? (
          <p className="notice" role="status">
            Request noted. In production this would be an email, not a confirmation on the page that reveals whether the address exists.
          </p>
        ) : (
          <form
            className="card stack"
            onSubmit={(event) => {
              event.preventDefault();
              setSent(true);
            }}
          >
            <label className="field">
              <span>Email</span>
              <input type="email" required />
            </label>
            <button className="btn btn-primary" type="submit">
              Send reset link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ApplyForm() {
  const demo = useDemo();
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="wrap py-8">
        <div className="mx-auto grid max-w-lg gap-4">
          <h1 className="text-3xl">Application received</h1>
          <p>A course manager will review it. You can teach only after approval, and each course still needs approval before it is published.</p>
          <Link className="btn btn-primary" href="/manage/instructors">
            See the review queue
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-2xl gap-4">
        <h1 className="text-3xl">Teach on SkillKonnect</h1>
        <p className="lede">Outside instructors apply, are verified and need approval before they teach. On an individual course purchase you receive 70% and SkillKonnect keeps 30%, through Paystack split payments.</p>
        <form
          className="card stack"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            demo.addApplication({
              id: `app-${Date.now()}`,
              name: String(data.get("name") ?? ""),
              email: String(data.get("email") ?? ""),
              location: String(data.get("location") ?? ""),
              areas: String(data.get("areas") ?? ""),
              outline: String(data.get("outline") ?? ""),
              status: "submitted",
              note: "Submitted from the prototype form.",
            });
            setDone(true);
          }}
        >
          <label className="field">
            <span>Full name</span>
            <input name="name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" required />
          </label>
          <label className="field">
            <span>City</span>
            <input name="location" required />
          </label>
          <label className="field">
            <span>What can you teach?</span>
            <textarea name="areas" required />
          </label>
          <label className="field">
            <span>Sample lesson outline</span>
            <textarea name="outline" required placeholder="Who it is for, what they will practise, and how you will assess it." />
          </label>
          <button className="btn btn-primary" type="submit">
            Submit application
          </button>
        </form>
      </div>
    </div>
  );
}

export function Pricing() {
  const eligible = courses.filter((course) => course.subscriptionEligible && course.status === "published");
  return (
    <div className="wrap py-8 stack">
      <h1 className="text-3xl">Pricing</h1>
      <p className="lede">Free courses can be joined with no plan. A subscription is for Leenkonnect’s own eligible courses, including paid ones when those are published. Outside instructors are sold separately, with lifetime access.</p>
      <PriceNote />
      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => (
          <article key={plan.id} className="card stack">
            <h2>{plan.name}</h2>
            <p className="font-display text-4xl">{naira(plan.priceNaira)}</p>
            <p>{plan.interval}</p>
            <p>{plan.detail}</p>
            <Link className="btn btn-primary" href={`/checkout?kind=subscription&plan=${plan.id}`}>
              Continue with {plan.name.toLowerCase()}
            </Link>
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
        <p className="hint">The approved beginner courses are free in this prototype, so a subscription is not required to start them.</p>
      </section>
      <section className="card stack">
        <h2>Not included</h2>
        <p>Courses from outside instructors, such as the example spreadsheets course. Buy those on their own. The instructor receives 70%.</p>
        <p>{refunds.subscription}</p>
      </section>
    </div>
  );
}

export function Faq() {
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
      <a className="btn btn-secondary" href={brand.whatsappUrl}>
        {brand.whatsappLabel}
      </a>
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
        <p>This adds a request to the sample support queue. It is not emailed.</p>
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
            <input name="id" defaultValue="SK-2026-00418" />
          </label>
          <button className="btn btn-primary" type="submit">
            Check
          </button>
        </form>
      </div>
    </div>
  );
}

export function VerifyResult({ id }: { id: string }) {
  const certificate = certificates.find((item) => item.id.toLowerCase() === id.toLowerCase());
  if (!certificate) {
    return (
      <div className="wrap py-8 stack">
        <h1 className="text-3xl">No certificate matches that ID</h1>
        <p>Check the characters and try again. A missing record is not a certificate.</p>
        <Link className="btn btn-secondary" href="/verify">
          Try another ID
        </Link>
      </div>
    );
  }
  const course = getCourse(certificate.courseSlug);
  return (
    <div className="wrap py-8 stack">
      <p className="notice" role="status">
        This certificate is valid.
      </p>
      <CertificateSheet
        id={certificate.id}
        student={studentNames[certificate.studentId] ?? "Learner"}
        courseSlug={certificate.courseSlug}
        issuedOn={certificate.issuedOn}
      />
      <p className="hint">Course: {course?.title}. The holder can add it to LinkedIn from their own account.</p>
    </div>
  );
}

export function ScreenIndex() {
  const demo = useDemo();
  const groups: { title: string; role: Role; links: [string, string][] }[] = [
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

export function Privacy() {
  return (
    <div className="wrap prose-measure py-8 stack">
      <h1 className="text-3xl">Privacy notice</h1>
      <p>This is a prototype notice, not the final policy. SkillKonnect is owned by Leenkonnect Solutions and is aimed at learners in Nigeria.</p>
      <BulletList
        items={[
          "The sample names, emails and grades in this prototype are fictional, except where a curriculum document names the instructor. They are not a live student record.",
          "A real account would store the name, email, learning progress, submissions and payment references needed to run the course.",
          "Payment card details would be handled by Paystack, not stored in SkillKonnect.",
          "Lesson video, when it exists, shows the learner’s email as a watermark on the picture. The email is not sent to a video vendor from this prototype, because no video is played.",
          "The general community is on WhatsApp. That service has its own privacy terms.",
          "The real product will need a policy that meets applicable Nigerian data protection duties before launch.",
        ]}
      />
    </div>
  );
}

export function Terms() {
  return (
    <div className="wrap prose-measure py-8 stack">
      <h1 className="text-3xl">Terms of this prototype</h1>
      <p>You are looking at a design prototype. It does not sell a course, take a payment or issue a real certificate.</p>
      <BulletList
        items={[
          PRICE_NOTE,
          refunds.selfPaced,
          refunds.cohort,
          refunds.subscription,
          "The pass mark shown is 70%. The late-submission rule of 10% per day, with nothing accepted after 3 days, is a placeholder.",
          "A purchased course is described as lifetime access. A subscription covers Leenkonnect’s eligible courses only.",
          "Cohort screens are marked phase 2. Self-paced study is the first release.",
        ]}
      />
    </div>
  );
}
