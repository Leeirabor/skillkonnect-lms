"use client";

import { CertificateSheet } from "@/components/certificate";
import { Progress } from "@/components/bits";
import { Workspace } from "@/components/shell";
import { PASS_MARK, refunds } from "@/lib/copy";
import { useRecentCourses } from "@/lib/recent-courses";
import { useDemo } from "@/lib/demo-store";
import { formatDate, naira, recordedGrade } from "@/lib/format";
import { nextLesson, progressPercent } from "@/lib/learning";
import Link from "next/link";
import { useEffect, useState } from "react";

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
  const recentlyViewedSlugs = useRecentCourses();
  if (!demo.signedIn) {
    return (
      <Workspace title="Your learning" lede="Log in to see your courses, progress and certificates.">
        <Link className="btn btn-primary" href="/login">
          Log in
        </Link>
      </Workspace>
    );
  }
  const mine = demo.enrolments.filter((item) => item.studentId === demo.viewerId && (item.status === "active" || item.status === "completed"));
  const enrolledSlugs = new Set(mine.map((item) => item.courseSlug));
  const recentCourses = recentlyViewedSlugs.map((slug) => demo.getCourse(slug)).filter((course): course is NonNullable<typeof course> => Boolean(course && course.status === "published" && !enrolledSlugs.has(course.slug)));
  const preferenceTerms = [...demo.profile.interests, demo.profile.occupation].map((item) => item.trim().toLowerCase()).filter((item) => item.length > 1);
  const preferredCategories = new Set(mine.map((item) => demo.getCourse(item.courseSlug)?.category.toLowerCase()).filter((item): item is string => Boolean(item)));
  const relatedCourses = demo.courses.filter((course) => course.status === "published" && !enrolledSlugs.has(course.slug) && !recentlyViewedSlugs.includes(course.slug))
    .map((course) => ({ course, score: preferenceTerms.reduce((score, term) => score + ([course.title, course.summary, course.category, course.instructorName].some((value) => value.toLowerCase().includes(term)) ? 1 : 0), 0) + (preferredCategories.has(course.category.toLowerCase()) ? 1 : 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 6).map((item) => item.course);
  const suspended = demo.accountStatus === "suspended";
  const overallProgress = mine.length ? Math.round(mine.reduce((sum, item) => sum + progressPercent(item.courseSlug, demo.completed, demo.curricula), 0) / mine.length) : 0;
  const completedCourses = mine.filter((item) => progressPercent(item.courseSlug, demo.completed, demo.curricula) === 100).length;
  const pendingCoursework = mine.reduce((total, item) => {
    const quizzes = demo.quizList.filter((quiz) => quiz.courseSlug === item.courseSlug);
    const assignments = demo.assignments.filter((assignment) => assignment.courseSlug === item.courseSlug);
    return total + quizzes.filter((quiz) => !demo.quizzes[quiz.id]?.passed).length + assignments.filter((assignment) => {
      const submission = demo.submissions.find((row) => row.assignmentId === assignment.id && row.studentId === demo.viewerId);
      return !submission || submission.status === "revision_requested";
    }).length;
  }, 0);

  return (
    <Workspace title={`Welcome back, ${demo.profile.name.split(" ")[0] || "there"}`} lede="Your courses, progress and next steps.">
      <div className="mb-4 flex flex-wrap gap-2"><Link className="btn btn-primary" href="/catalogue">Browse courses</Link><Link className="btn btn-secondary" href="/student/payments">My enrolments</Link><Link className="btn btn-secondary" href="/student/cohorts">Tech cohorts</Link><Link className="btn btn-secondary" href="/student/growth">Career growth</Link><Link className="btn btn-secondary" href="/community">Community</Link></div>
      {demo.viewer.gate === "pending" ? <p className="notice mb-4">A parent or guardian still needs to confirm this account. You can browse and watch free previews. Enrolment, quizzes, assignments and discussion stay closed, and only the guardian can pay. If they do not confirm within 14 days, the account is deleted.</p> : null}
      {demo.viewer.gate === "revoked" ? <p className="notice notice-bad mb-4">Guardian consent was revoked. Enrolment, payment and coursework stay closed until an administrator records consent again.</p> : null}
      {suspended ? <p className="notice notice-bad mb-4">This account is suspended, so lessons stay locked until an administrator reactivates it.</p> : null}
      {mine.length > 0 ? <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Learning overview">
        <article className="card stack"><p className="text-sm text-muted">Enrolled courses</p><p className="font-display text-2xl font-bold">{mine.length}</p></article>
        <article className="card stack"><p className="text-sm text-muted">Completed courses</p><p className="font-display text-2xl font-bold">{completedCourses}</p></article>
        <article className="card stack"><p className="text-sm text-muted">Average progress</p><p className="font-display text-2xl font-bold">{overallProgress}%</p></article>
        <article className="card stack"><p className="text-sm text-muted">Coursework to do</p><p className="font-display text-2xl font-bold">{pendingCoursework}</p></article>
      </section> : null}
      {!demo.verified ? <p className="notice mb-4">Confirm your email before you enrol. The link is in your inbox, or it was shown once on the check-email page.</p> : null}
      <div className="stack">
        {mine.length > 0 ? <section className="stack">
          <h2 className="text-2xl">Continue learning</h2>
          <div className="grid-cards cols-5">
            {mine.map((enrolment) => {
              const course = demo.getCourse(enrolment.courseSlug);
              const next = nextLesson(enrolment.courseSlug, demo.completed, demo.curricula);
              const courseQuizzes = demo.quizList.filter((quiz) => quiz.courseSlug === enrolment.courseSlug);
              const courseAssignments = demo.assignments.filter((assignment) => assignment.courseSlug === enrolment.courseSlug);
              const attemptedQuizCount = courseQuizzes.filter((quiz) => Boolean(demo.quizzes[quiz.id])).length;
              const submittedAssignmentCount = courseAssignments.filter((assignment) => demo.submissions.some((item) => item.assignmentId === assignment.id && item.studentId === demo.viewerId && item.attempts.length > 0)).length;
              if (!course) return null;
              return <article key={enrolment.id} className="card stack">
                <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
                <div className="flex flex-wrap gap-1">{accessBadges(enrolment, course.priceNaira)}</div>
                <h3 className="text-base">{course.title}</h3>
                <Progress value={progressPercent(enrolment.courseSlug, demo.completed, demo.curricula)} />
                {(courseQuizzes.length > 0 || courseAssignments.length > 0) ? <p className="text-xs text-muted">Quizzes attempted: {attemptedQuizCount}/{courseQuizzes.length} · Assignments submitted: {submittedAssignmentCount}/{courseAssignments.length}</p> : null}
                {(courseQuizzes.length > 0 || courseAssignments.length > 0) ? (
                  <div className="stack border-t pt-3">
                    <h4 className="text-sm font-semibold">Coursework status</h4>
                    {courseQuizzes.map((quiz) => {
                      const attempt = demo.quizzes[quiz.id];
                      return <div key={quiz.id} className="flex items-center justify-between gap-2 text-sm">
                        <Link href={`/learn/${course.slug}/quiz/${quiz.id}`}>{quiz.title}</Link>
                        <span className="text-muted">{attempt ? `${attempt.best ?? attempt.scorePercent}% · ${attempt.passed ? "Passed" : "Retake needed"}` : "Not attempted"}</span>
                      </div>;
                    })}
                    {courseAssignments.map((assignment) => {
                      const submission = demo.submissions.find((item) => item.assignmentId === assignment.id && item.studentId === demo.viewerId);
                      const latest = submission?.attempts.at(-1);
                      const grade = latest?.grade;
                      const recorded = typeof grade === "number" ? recordedGrade(grade, latest?.penaltyPercent ?? 0) : null;
                      const label = !submission ? "Not submitted" : submission.status === "graded" && recorded !== null && recorded < PASS_MARK ? `Resubmit · ${recorded}% / ${PASS_MARK}%` : submission.status === "graded" ? (recorded !== null ? `Graded · ${recorded}%` : "Graded") : submission.status === "revision_requested" ? "Revision requested" : submission.status === "submitted" ? "Awaiting review" : submission.status.replaceAll("_", " ");
                      return <div key={assignment.id} className="flex items-center justify-between gap-2 text-sm">
                        <Link href={`/learn/${course.slug}/assignment/${assignment.id}`}>{assignment.title}</Link>
                        <span className="text-muted">{label}</span>
                      </div>;
                    })}
                  </div>
                ) : null}
                <Link className="btn btn-primary mt-auto" href={next ? `/learn/${course.slug}/${next.lesson.id}` : `/learn/${course.slug}`}>{next ? "Continue learning" : "Review course"}</Link>
              </article>;
            })}
          </div>
        </section> : recentCourses.length > 0 ? <section className="stack">
          <h2 className="text-2xl">Recently viewed</h2>
          <div className="grid-cards cols-5">{recentCourses.slice(0, 5).map((course) => <article key={course.slug} className="card stack">
            <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
            <h3 className="text-base">{course.title}</h3><p className="hint">{course.category}</p><Link className="btn btn-secondary mt-auto" href={`/courses/${course.slug}`}>Continue exploring</Link>
          </article>)}</div>
        </section> : null}
        {mine.length > 0 && recentCourses.length > 0 ? <section className="stack">
          <h2 className="text-2xl">Recently viewed</h2>
          <div className="grid-cards cols-5">{recentCourses.slice(0, 5).map((course) => <article key={course.slug} className="card stack">
            <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
            <h3 className="text-base">{course.title}</h3><p className="hint">{course.category}</p><Link className="btn btn-secondary mt-auto" href={`/courses/${course.slug}`}>View course</Link>
          </article>)}</div>
        </section> : null}
        <section className="stack">
          <h2 className="text-2xl">Courses picked for you</h2>
          <p className="hint">Suggestions based on your occupation, interests and courses you have taken.</p>
          {relatedCourses.length > 0 ? <div className="grid-cards cols-5">{relatedCourses.map((course) => <article key={course.slug} className="card stack">
            <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
            <p className="hint">{course.category}</p><h3 className="text-base">{course.title}</h3><p className="text-xs text-muted">{course.level} · {course.duration}</p><Link className="btn btn-secondary mt-auto" href={`/courses/${course.slug}`}>Explore course</Link>
          </article>)}</div> : <div className="card"><p>New courses will appear here as they become available.</p></div>}
        </section>
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="card stack">
            <h2>Cohorts</h2>
            <p>View your cohort, timetable and live sessions.</p><Link className="btn btn-secondary" href="/student/cohorts">View cohorts</Link>
          </article>
          
        </section>
        <section className="card flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2>Certificates</h2>
            <p className="hint">{demo.certificates.length} on this account.</p>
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
    <Workspace title="Certificates" lede="A certificate appears after every lesson is complete, every quiz is passed at 70%, and every assignment is graded at 70% or more after any late penalty.">
      <ul className="stack">
        {demo.certificates
          .filter((item) => item.studentId === demo.viewerId)
          .map((item) => (
            <li key={item.id} className="card stack">
              <h2>{demo.getCourse(item.courseSlug)?.title ?? item.courseSlug}</h2>
              <p>ID {item.id}</p>
              <p className="hint">Issued {formatDate(item.issuedOn)}</p>
              <div className="flex flex-wrap gap-2">
                <Link className="btn btn-primary" href={`/student/certificates/${item.id}`}>
                  View certificate
                </Link>
                <Link className="btn btn-secondary" href={`/verify/${item.id}`}>
                  Public check
                </Link>
                <Link className="btn btn-secondary" href={`/portfolio/${demo.profile.slug}`}>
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
  const certificate = demo.certificates.find((item) => item.id === id && item.studentId === demo.viewerId);
  const [copied, setCopied] = useState(false);
  if (!certificate) {
    return (
      <Workspace title="Certificate not on this account">
        <p>Check the ID on the public verification page.</p>
      </Workspace>
    );
  }
  const courseTitle = demo.getCourse(certificate.courseSlug)?.title ?? certificate.courseSlug;
  const issued = new Date(certificate.issuedOn);
  const linkedIn = () => {
    const origin = window.location.origin;
    const params = new URLSearchParams({
      startTask: "CERTIFICATION_NAME",
      name: courseTitle,
      organizationName: "SkillKonnect",
      issueYear: String(issued.getFullYear()),
      issueMonth: String(issued.getMonth() + 1),
      certId: certificate.id,
      certUrl: `${origin}/verify/${certificate.id}`,
    });
    window.open(`https://www.linkedin.com/profile/add?${params.toString()}`, "_blank", "noopener,noreferrer");
  };
  return (
    <Workspace title="Certificate">
      <CertificateSheet
        id={certificate.id}
        student={certificate.studentName || demo.profile.name}
        courseTitle={courseTitle}
        issuedOn={certificate.issuedOn}
        skillsLine={certificate.skillsLine}
        studyHours={certificate.studyHours}
        moduleCount={certificate.moduleCount}
        status={certificate.revoked ? "revoked" : "valid"}
      />
      <div className="no-print mt-4 flex flex-wrap gap-2">
        <a className="btn btn-primary" href={`/api/certificates/${certificate.id}?format=pdf`}>
          Download PDF
        </a>
        <a className="btn btn-secondary" href={`/api/certificates/${certificate.id}?format=png`}>
          Download PNG
        </a>
        <button type="button" className="btn btn-secondary" onClick={() => void demo.setCertificateListed(certificate.id, !certificate.listed)}>
          {certificate.listed ? "Hide public verification" : "List this certificate again"}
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
  const rows = demo.transactions.filter((item) => item.studentId === demo.viewerId);
  const sub = demo.subscriptions.find((item) => item.studentId === demo.viewerId && item.status !== "expired");
  const enrolments = demo.enrolments.filter((item) => item.studentId === demo.viewerId);
  return (
    <Workspace title="Payments and enrolments" lede="Purchases, subscription periods and free enrolments on this account.">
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
              <p>No subscription on this account. Free courses do not need one.</p>
              <Link className="btn btn-secondary" href="/pricing">
                View plans
              </Link>
            </>
          )}
        </section>
        <section className="stack">
          <h2 className="text-2xl">Enrolments</h2>
          {enrolments.map((item) => (
            <article key={item.id} className="card">
              <h3>{demo.getCourse(item.courseSlug)?.title}</h3>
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
              <p className="hint">{formatDate(item.date)} · {item.mode === "simulated" ? "Simulated payment. No money moved." : "Flutterwave"}</p>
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
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [banks, setBanks] = useState<Array<{ id: string; code: string; name: string; hasBranches: boolean }>>([]);
  const [branches, setBranches] = useState<Array<{ code: string; name: string }>>([]);
  useEffect(() => {
    let active = true;
    void demo.getFlutterwaveBanks().then((result) => { if (active && result.ok) setBanks(result.banks); });
    return () => { active = false; };
  }, [demo]);
  const selectedBank = banks.find((bank) => bank.code === profile.payoutBankCode);
  useEffect(() => {
    let active = true;
    if (!selectedBank?.hasBranches) return () => { active = false; };
    void demo.getFlutterwaveBranches(selectedBank.id).then((result) => {
      if (active && result.ok) setBranches(result.branches);
    });
    return () => { active = false; };
  }, [demo, selectedBank?.id, selectedBank?.hasBranches]);
  const [saved, setSaved] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  return (
    <Workspace title="Profile" lede="Your name is shown on certificates. Your email is the watermark on lesson video.">
      <section className="card stack max-w-xl">
        <div className="flex items-center gap-4">
          {profile.avatarUrl && !avatarFailed ? <img key={profile.avatarUrl} src={profile.avatarUrl} alt="Profile" className="h-20 w-20 rounded-full object-cover" onError={() => { setAvatarFailed(true); setSaved("The uploaded photo could not be displayed. Please check the image storage configuration."); }} /> : <div className="flex h-20 w-20 items-center justify-center rounded-full bg-surface text-2xl font-semibold">{profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "U"}</div>}
          <div><h2>Profile photo</h2><p className="hint">JPG, PNG or WebP · maximum 5 MB</p></div>
        </div>
        <label className="field"><span>Upload a new photo</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (event) => {
          const file = event.target.files?.[0]; if (!file) return;
          const result = await demo.uploadProfileImage(file);
          setSaved(result.ok ? "Profile photo updated." : result.error);
          if (result.ok && result.avatarUrl) { setProfile({ ...profile, avatarUrl: result.avatarUrl }); setAvatarFailed(false); }
          event.currentTarget.value = "";
        }} /></label>
      </section>
      <form
        className="card stack max-w-xl"
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await demo.updateProfile({ name: profile.name, location: profile.location, bio: profile.bio, occupation: profile.occupation, interests: profile.interests, portfolioPublic: profile.portfolioPublic, payoutBankCode: profile.payoutBankCode, payoutAccountNumber: profile.payoutAccountNumber, payoutBranchCode: profile.payoutBranchCode, payoutMobile: profile.payoutMobile });
          if (result.ok) { setProfile({ ...profile, payoutAccountName: result.payoutAccountName, payoutAccountVerified: result.payoutAccountVerified, payoutBranchCode: result.payoutBranchCode, payoutMobile: result.payoutMobile, payoutSubaccountReady: result.payoutSubaccountReady }); setSaved(result.payoutSubaccountReady ? "Profile saved. Flutterwave direct-settlement account is ready." : result.payoutAccountVerified ? "Profile saved. Direct instructor settlement is pending Flutterwave marketplace approval." : "Profile saved."); } else setSaved(result.error);
        }}
      >
        <label className="field">
          <span>Full name</span>
          <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required />
        </label>
        <p className="hint">Email {profile.email}. It is also the video watermark. Change it by contacting support.</p>
        <label className="field">
          <span>City</span>
          <input value={profile.location} onChange={(event) => setProfile({ ...profile, location: event.target.value })} />
        </label>
        <label className="field">
          <span>Short bio</span>
          <textarea value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} />
        </label>
        <label className="field">
          <span>Occupation</span>
          <input value={profile.occupation} maxLength={100} onChange={(event) => setProfile({ ...profile, occupation: event.target.value })} placeholder="e.g. Student, Business owner, Developer" />
        </label>
        <label className="field">
          <span>Learning interests</span>
          <input value={profile.interests.join(", ")} onChange={(event) => setProfile({ ...profile, interests: event.target.value.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 12) })} placeholder="e.g. Web development, Cloud, Cybersecurity" />
          <span className="hint">Separate interests with commas. We use these to suggest relevant courses.</span>
        </label>
        {demo.realRole === "instructor" ? (
          <section className="card stack">
            <h2>Instructor settlement bank account</h2>
            <p className="hint">Flutterwave verifies this Nigerian bank account so 70% of each eligible course purchase can be split directly to you at checkout. Your bank details are not shown publicly.</p>
            <label className="field">
              <span>Mobile number</span>
              <input type="tel" inputMode="tel" maxLength={16} value={profile.payoutMobile} onChange={(event) => setProfile({ ...profile, payoutMobile: event.target.value })} placeholder="e.g. 08012345678" />
              <span className="hint">Used by Flutterwave for your settlement subaccount contact details.</span>
            </label>
            <label className="field">
              <span>Bank</span>
              {banks.length > 0 ? (
                <select value={profile.payoutBankCode} onChange={(event) => { setBranches([]); setProfile({ ...profile, payoutBankCode: event.target.value, payoutBranchCode: "" }); }} required>
                  <option value="">Choose your bank</option>
                  {banks.map((bank) => <option key={bank.code} value={bank.code}>{bank.name}{bank.hasBranches ? " · branch required" : ""}</option>)}
                </select>
              ) : (
                <p className="hint">Flutterwave bank list is unavailable. Please try again later or contact support.</p>
              )}
            </label>
            {selectedBank?.hasBranches ? (
              <label className="field">
                <span>Bank branch</span>
                {branches.length > 0 ? (
                  <select value={profile.payoutBranchCode} onChange={(event) => setProfile({ ...profile, payoutBranchCode: event.target.value })} required>
                    <option value="">Choose your branch</option>
                    {branches.map((branch) => <option key={branch.code} value={branch.code}>{branch.name}</option>)}
                  </select>
                ) : <p className="hint">Loading available branches…</p>}
              </label>
            ) : null}
            <label className="field">
              <span>10-digit account number</span>
              <input inputMode="numeric" maxLength={10} value={profile.payoutAccountNumber} onChange={(event) => setProfile({ ...profile, payoutAccountNumber: event.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="Bank account number" />
            </label>
            {profile.payoutAccountName ? <p>Verified account name: <strong>{profile.payoutAccountName}</strong> {profile.payoutAccountVerified ? "· Verified" : ""}</p> : null}
            {profile.payoutAccountVerified ? <p className="hint">{profile.payoutSubaccountReady ? "Flutterwave direct-settlement account is ready." : "Bank account verified. Direct settlement setup is pending Flutterwave marketplace approval."}</p> : null}
          </section>
        ) : null}
        <label className="flex min-h-11 items-start gap-3">
          <input className="mt-1 h-5 w-5" type="checkbox" checked={profile.portfolioPublic} onChange={(event) => setProfile({ ...profile, portfolioPublic: event.target.checked })} />
          <span>Show my portfolio page. It stays off until you turn it on.</span>
        </label>
        <button className="btn btn-primary" type="submit">
          Save profile
        </button>
      </form>
      <form
        className="card stack mt-4 max-w-xl"
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await demo.changePassword(currentPassword, nextPassword);
          setSaved(result.ok ? "Password changed." : result.error);
          if (result.ok) {
            setCurrentPassword("");
            setNextPassword("");
          }
        }}
      >
        <h2>Password</h2>
        <label className="field">
          <span>Current password</span>
          <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required />
        </label>
        <label className="field">
          <span>New password</span>
          <input type="password" value={nextPassword} onChange={(event) => setNextPassword(event.target.value)} autoComplete="new-password" required minLength={8} />
        </label>
        <button className="btn btn-secondary" type="submit">
          Change password
        </button>
      </form>
      {saved ? <p role="status">{saved}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link className="btn btn-secondary" href="/help">
          Contact support
        </Link>
        <button type="button" className="btn btn-secondary" onClick={() => void demo.signOut()}>
          Log out
        </button>
      </div>
    </Workspace>
  );
}

export function PortfolioView({ person }: { person: { name: string; bio: string; items: { title: string; course: string; grade: number; feedback: string }[] } | null }) {
  if (!person) {
    return (
      <div className="wrap py-10">
        <h1 className="text-3xl">Portfolio not found</h1>
        <p className="mt-2">That public address does not match an account.</p>
      </div>
    );
  }
  return (
    <div className="wrap py-8 stack">
      <p className="text-sm font-semibold">Public portfolio</p>
      <h1 className="text-3xl">{person.name}</h1>
      {person.bio ? <p className="lede">{person.bio}</p> : null}
      <p>Graded practical work. This page does not show an email address.</p>
      {person.items.length === 0 ? <p>No graded work yet.</p> : null}
      <ul className="stack">
        {person.items.map((item) => (
          <li key={`${item.course}-${item.title}`} className="card stack">
            <p className="text-sm font-semibold">{item.course}</p>
            <h2>{item.title}</h2>
            <p className="font-semibold">Recorded grade {item.grade}</p>
            {item.feedback ? <p>Feedback: {item.feedback}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
