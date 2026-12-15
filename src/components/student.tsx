"use client";

import { CertificateSheet } from "@/components/certificate";
import { Progress } from "@/components/bits";
import { Workspace } from "@/components/shell";
import {
  assignments,
  certificates,
  courses,
  getCourse,
  portfolio,
  portfolioSlug,
  quizzes,
  refunds,
} from "@/data/mock-data";
import { useDemo } from "@/lib/demo-store";
import { formatDate, formatWhen, naira } from "@/lib/format";
import { nextLesson, progressPercent } from "@/lib/learning";
import Link from "next/link";
import { useState } from "react";

function accessBadges(enrolment: { access: string; cohortId?: string }, priceNaira: number) {
  const badges: { label: string; tone: string }[] = [];
  if (priceNaira === 0) badges.push({ label: "Free", tone: "badge-free" });
  if (enrolment.access === "purchase") badges.push({ label: "Lifetime", tone: "badge-outline" });
  if (enrolment.access === "subscription") badges.push({ label: "Subscription", tone: "badge-outline" });
  if (enrolment.cohortId || enrolment.access === "cohort") badges.push({ label: "Cohort", tone: "badge-outline" });
  if (badges.length === 0) badges.push({ label: "Enrolled", tone: "badge-muted" });
  return badges.map((badge) => (
    <span key={badge.label} className={`badge ${badge.tone}`}>
      {badge.label}
    </span>
  ));
}

function accessPhrase(enrolment: { access: string; cohortId?: string }) {
  const parts: string[] = [];
  if (enrolment.access === "free") parts.push("Free");
  if (enrolment.access === "purchase") parts.push("Lifetime access");
  if (enrolment.access === "subscription") parts.push("Subscription");
  if (enrolment.cohortId || enrolment.access === "cohort") parts.push("Cohort");
  return parts.join(" · ") || "Enrolled";
}

export function Dashboard() {
  const demo = useDemo();
  const mine = demo.enrolments.filter((item) => item.studentId === "ada" && item.status !== "refunded");
  const suspended = demo.users.find((user) => user.id === "ada")?.status === "suspended";
  const pending = assignments.filter((item) => {
    const enrolled = mine.some((row) => row.courseSlug === item.courseSlug);
    if (!enrolled) return false;
    const submission = demo.submissions.find((row) => row.assignmentId === item.id && row.studentId === "ada");
    return !submission || submission.status === "not_started" || submission.status === "revision_requested";
  });
  const cohort = demo.cohorts.find((item) => item.id === "its-dec-2026");
  const nextSession = cohort?.sessions.find((session) => session.date > "2026-12-15");
  const grades = [
    ...Object.values(demo.quizzes).map((attempt) => {
      const quiz = quizzes.find((item) => item.id === attempt.quizId);
      return { id: attempt.quizId, label: quiz?.title ?? "Quiz", detail: `${attempt.scorePercent}% · ${attempt.passed ? "Pass" : "Fail"}`, href: `/learn/${quiz?.courseSlug}/quiz/${attempt.quizId}` };
    }),
    ...demo.submissions
      .filter((item) => item.studentId === "ada" && item.status === "graded")
      .map((item) => {
        const assignment = assignments.find((row) => row.id === item.assignmentId);
        const grade = item.attempts.at(-1)?.grade;
        return { id: item.id, label: assignment?.title ?? "Assignment", detail: grade ? `${grade} · Graded` : "Graded", href: `/learn/${assignment?.courseSlug}/assignment/${item.assignmentId}` };
      }),
  ];

  return (
    <Workspace title={`Hello, ${demo.profile.name.split(" ")[0]}`} lede="Your sample learning home. Figures follow the sample enrolments, plus anything you change in this browser.">
      {suspended ? <p className="notice notice-bad mb-4">This sample account is suspended, so lessons stay locked until an administrator reactivates it.</p> : null}
      {!demo.signedIn ? <p className="notice mb-4">You are signed out. The dashboard still shows the sample learner so the screens can be reviewed.</p> : null}
      <div className="stack">
        <section className="stack">
          <h2 className="text-2xl">Continue learning</h2>
          {mine.map((enrolment) => {
            const course = getCourse(enrolment.courseSlug);
            const next = nextLesson(enrolment.courseSlug, demo.completed);
            if (!course) return null;
            return (
              <article key={enrolment.id} className="card stack">
                <div className="flex flex-wrap gap-2">{accessBadges(enrolment, course.priceNaira)}</div>
                <h3 className="text-xl">{course.title}</h3>
                <Progress value={progressPercent(enrolment.courseSlug, demo.completed)} />
                {next ? (
                  <Link className="btn btn-primary" href={`/learn/${course.slug}/${next.lesson.id}`}>
                    Continue: {next.lesson.title}
                  </Link>
                ) : (
                  <Link className="btn btn-secondary" href={`/learn/${course.slug}`}>
                    Review course
                  </Link>
                )}
              </article>
            );
          })}
        </section>
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="card stack">
            <h2>Pending assignments</h2>
            {pending.length === 0 ? <p>Nothing waiting.</p> : null}
            <ul className="stack">
              {pending.map((item) => (
                <li key={item.id}>
                  <Link href={`/learn/${item.courseSlug}/assignment/${item.id}`}>{item.title}</Link>
                  <span className="block text-sm text-muted">Due {formatWhen(item.due)}</span>
                </li>
              ))}
            </ul>
          </article>
          <article className="card stack">
            <h2>Upcoming live class</h2>
            <p className="badge badge-outline w-fit">Cohort mode · phase 2</p>
            {nextSession ? (
              <>
                <p className="font-semibold">{nextSession.title}</p>
                <p>
                  {formatWhen(nextSession.date)} · {nextSession.start}–{nextSession.end} WAT
                </p>
                <Link href="/learn/it-support-helpdesk/cohort">Open the timetable</Link>
              </>
            ) : (
              <p>No upcoming session in the sample cohort.</p>
            )}
          </article>
          <article className="card stack">
            <h2>Recent grades and feedback</h2>
            <ul className="stack">
              {grades.map((grade) => (
                <li key={grade.id}>
                  <Link href={grade.href}>{grade.label}</Link>
                  <span className="block text-sm text-muted">{grade.detail}</span>
                </li>
              ))}
            </ul>
          </article>
          <article className="card stack">
            <h2>Announcements</h2>
            {cohort?.announcements.map((item) => (
              <div key={item.id}>
                <p className="font-semibold">{item.title}</p>
                <p>{item.body}</p>
              </div>
            ))}
            <p className="hint">Lab guides are plain text files, so they stay small to download.</p>
          </article>
        </section>
        <section className="card flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2>Certificates</h2>
            <p className="hint">{certificates.length} sample certificate on this account.</p>
          </div>
          <Link className="btn btn-secondary" href="/student/certificates">
            View certificates
          </Link>
        </section>
      </div>
    </Workspace>
  );
}

export function Certificates() {
  const demo = useDemo();
  return (
    <Workspace title="Certificates" lede="A certificate appears after the course rules are met. This sample already has one, so the verification page and LinkedIn link can be reviewed.">
      <ul className="stack">
        {certificates
          .filter((item) => item.studentId === "ada")
          .map((item) => (
            <li key={item.id} className="card stack">
              <h2>{getCourse(item.courseSlug)?.title}</h2>
              <p>ID {item.id}</p>
              <p className="hint">Issued {formatDate(item.issuedOn)}</p>
              <div className="flex flex-wrap gap-2">
                <Link className="btn btn-primary" href={`/student/certificates/${item.id}`}>
                  View certificate
                </Link>
                <Link className="btn btn-secondary" href={`/verify/${item.id}`}>
                  Public check
                </Link>
                <Link className="btn btn-secondary" href={`/portfolio/${portfolioSlug}`}>
                  Portfolio
                </Link>
              </div>
            </li>
          ))}
      </ul>
      <p className="hint mt-4">Courses still in progress stay without a certificate, even if some assignments are graded. Signed in as {demo.profile.name}.</p>
    </Workspace>
  );
}

export function CertificatePage({ id }: { id: string }) {
  const demo = useDemo();
  const certificate = certificates.find((item) => item.id === id && item.studentId === "ada");
  const [copied, setCopied] = useState(false);
  if (!certificate) {
    return (
      <Workspace title="Certificate not on this account">
        <p>Check the ID on the public verification page.</p>
      </Workspace>
    );
  }
  const course = getCourse(certificate.courseSlug);
  const linkedIn = () => {
    const origin = window.location.origin;
    const params = new URLSearchParams({
      startTask: "CERTIFICATION_NAME",
      name: course?.title ?? "SkillKonnect course",
      organizationName: "SkillKonnect",
      issueYear: "2026",
      issueMonth: "12",
      certId: certificate.id,
      certUrl: `${origin}/verify/${certificate.id}`,
    });
    window.open(`https://www.linkedin.com/profile/add?${params.toString()}`, "_blank", "noopener,noreferrer");
  };
  return (
    <Workspace title="Certificate">
      <CertificateSheet id={certificate.id} student={demo.profile.name} courseSlug={certificate.courseSlug} issuedOn={certificate.issuedOn} />
      <div className="no-print mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          Print or save as PDF
        </button>
        <button type="button" className="btn btn-secondary" onClick={linkedIn}>
          Add to LinkedIn
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={async () => {
            const url = `${window.location.origin}/verify/${certificate.id}`;
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Link copied" : "Copy verification link"}
        </button>
      </div>
    </Workspace>
  );
}

export function Payments() {
  const demo = useDemo();
  const rows = demo.transactions.filter((item) => item.studentId === "ada");
  const sub = demo.subscriptions.find((item) => item.studentId === "ada");
  const enrolments = demo.enrolments.filter((item) => item.studentId === "ada");
  return (
    <Workspace title="Payments and enrolments" lede="Sample history for Ada Okafor. A failed payment did not create an enrolment.">
      <div className="stack">
        <section className="card stack">
          <h2>Subscription</h2>
          {sub ? (
            <>
              <p>
                {sub.planId === "annual" ? "Annual" : "Monthly"} · {sub.status.replaceAll("_", " ")} · renews {formatDate(sub.renewsOn)}
              </p>
              <p>{refunds.subscription}</p>
              {sub.status === "active" ? (
                <button type="button" className="btn btn-secondary" onClick={() => demo.cancelRenewal()}>
                  Cancel renewal
                </button>
              ) : (
                <p>Renewal is already set to stop. Access for the started period remains.</p>
              )}
            </>
          ) : (
            <>
              <p>No subscription on this sample account. Free courses do not need one.</p>
              <Link className="btn btn-secondary" href="/pricing">
                View example plans
              </Link>
            </>
          )}
        </section>
        <section className="stack">
          <h2 className="text-2xl">Enrolments</h2>
          {enrolments.map((item) => (
            <article key={item.id} className="card">
              <h3>{getCourse(item.courseSlug)?.title}</h3>
              <p className="hint">
                {accessPhrase(item)} · {item.status} · started {formatDate(item.startedOn)}
              </p>
            </article>
          ))}
        </section>
        <section className="stack">
          <h2 className="text-2xl">Transactions</h2>
          {rows.map((item) => (
            <article key={item.id} className="card">
              <h3>{item.description}</h3>
              <p>
                {item.amountNaira === 0 ? "Free" : naira(item.amountNaira)} · {item.status} · {item.reference}
              </p>
              <p className="hint">{formatDate(item.date)} · sample reference, not a Paystack receipt</p>
            </article>
          ))}
        </section>
        <p className="hint">{refunds.selfPaced}</p>
      </div>
    </Workspace>
  );
}

export function Profile() {
  const demo = useDemo();
  const [profile, setProfile] = useState(demo.profile);
  const [saved, setSaved] = useState(false);
  return (
    <Workspace title="Profile" lede="This edits the sample learner in your browser. The email is also the watermark on lesson video.">
      <form
        className="card stack max-w-xl"
        onSubmit={(event) => {
          event.preventDefault();
          demo.updateProfile(profile);
          setSaved(true);
        }}
      >
        <label className="field">
          <span>Full name</span>
          <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required />
        </label>
        <label className="field">
          <span>Phone</span>
          <input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
        </label>
        <label className="field">
          <span>City</span>
          <input value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} />
        </label>
        <label className="field">
          <span>What do you want to be able to do?</span>
          <textarea value={profile.goal} onChange={(event) => setProfile({ ...profile, goal: event.target.value })} />
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={profile.assignmentReminders} onChange={(event) => setProfile({ ...profile, assignmentReminders: event.target.checked })} />
          Assignment reminders
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={profile.productUpdates} onChange={(event) => setProfile({ ...profile, productUpdates: event.target.checked })} />
          Product updates
        </label>
        <button className="btn btn-primary" type="submit">
          Save profile
        </button>
        {saved ? <p role="status">Saved in this browser.</p> : null}
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link className="btn btn-secondary" href="/help">
          Contact support
        </Link>
        <button type="button" className="btn btn-secondary" onClick={() => demo.signOut()}>
          Log out
        </button>
      </div>
      <p className="hint mt-4">Password changes are not stored. The real app would email a reset link.</p>
    </Workspace>
  );
}

export function PortfolioView({ slug }: { slug: string }) {
  const items = portfolio.filter((item) => item.slug === slug);
  if (!items.length) {
    return (
      <div className="wrap py-10">
        <h1 className="text-3xl">Portfolio not found</h1>
        <p className="mt-2">Sample portfolios use the learner’s public slug, for example ada-okafor.</p>
      </div>
    );
  }
  return (
    <div className="wrap py-8 stack">
      <p className="text-sm font-semibold">Public portfolio · sample work</p>
      <h1 className="text-3xl">Ada Okafor</h1>
      <p className="lede">Graded practical work from SkillKonnect. This page is shareable. It is not a job claim.</p>
      <ul className="stack">
        {items.map((item) => (
          <li key={item.id} className="card stack">
            <p className="text-sm font-semibold">{courses.find((course) => course.slug === item.courseSlug)?.title}</p>
            <h2>{item.title}</h2>
            <p>{item.summary}</p>
            <p className="font-semibold">Grade {item.grade}</p>
            <p>Instructor feedback: {item.feedback}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
