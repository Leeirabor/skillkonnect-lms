"use client";

import { PriceNote } from "@/components/bits";
import { CreateCourseForm } from "@/components/compose";
import { StatusBadge, Workspace } from "@/components/shell";
import { refunds, SPLIT } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { formatDate, formatWhen, naira } from "@/lib/format";
import Link from "next/link";
import { useState } from "react";

export function Metrics() {
  const demo = useDemo();
  return (
    <div className="stack">
      <p className="notice">Counts from this database. They are not a claim about a wider market.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {demo.metrics.map((item) => (
          <article key={item.label} className="card">
            <h3 className="text-base">{item.label}</h3>
            <p className="font-display text-3xl">{item.value}</p>
            <p className="hint">{item.note}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AdminHome() {
  const demo = useDemo();
  const paidTransactions = demo.transactions.filter((item) => item.status === "paid" && item.kind === "course");
  const coursesToReview = demo.courses.filter((course) => course.status === "under_review").length;
  const applicationsToReview = demo.applications.filter((item) => item.status === "under_review" || item.status === "submitted").length;
  const pendingAccounts = demo.users.filter((user) => user.status === "pending").length;
  const activeSupportRequests = demo.support.filter((item) => item.status !== "resolved").length;
  const courseRows = demo.courses.map((course) => ({
    ...course,
    learners: demo.enrolments.filter((item) => item.courseSlug === course.slug && item.status !== "refunded").length,
    revenue: paidTransactions.filter((item) => item.courseSlug === course.slug).reduce((sum, item) => sum + item.amountNaira, 0),
    completions: demo.certificates.filter((item) => item.courseSlug === course.slug && !item.revoked).length,
  })).sort((a, b) => b.learners - a.learners);
  const instructorRows = demo.users.filter((user) => user.role === "instructor").map((user) => {
    const owned = demo.courses.filter((course) => course.instructorId === user.id);
    const slugs = new Set(owned.map((course) => course.slug));
    return {
      id: user.id,
      name: user.name,
      courses: owned.length,
      learners: demo.enrolments.filter((item) => slugs.has(item.courseSlug) && item.status !== "refunded").length,
      revenue: paidTransactions.filter((item) => item.courseSlug && slugs.has(item.courseSlug)).reduce((sum, item) => sum + item.amountNaira, 0),
      completions: demo.certificates.filter((item) => slugs.has(item.courseSlug) && !item.revoked).length,
      rating: owned[0]?.instructorRating ?? 0,
      ratingCount: owned[0]?.instructorRatingCount ?? 0,
    };
  }).sort((a, b) => b.learners - a.learners);
  const courseRevenue = paidTransactions.reduce((sum, item) => sum + item.amountNaira, 0);
  const instructorEarnings = paidTransactions.reduce((sum, item) => sum + item.instructorShare, 0);
  const platformShare = paidTransactions.reduce((sum, item) => sum + item.platformShare, 0);
  const vatCollected = paidTransactions.reduce((sum, item) => sum + item.vatNaira, 0);
  const platformNet = platformShare - vatCollected;
  return (
    <Workspace title="Administration" lede="Your platform overview and the work that needs attention.">
      <div className="stack">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Admin action centre">
          <Link href="/admin/courses" className="card stack no-underline">
            <span className="text-sm text-muted">Courses awaiting review</span>
            <strong className="font-display text-3xl">{coursesToReview}</strong>
            <span className="font-semibold text-link">Review courses →</span>
          </Link>
          <Link href="/admin/instructors" className="card stack no-underline">
            <span className="text-sm text-muted">Instructor applications</span>
            <strong className="font-display text-3xl">{applicationsToReview}</strong>
            <span className="font-semibold text-link">Review applications →</span>
          </Link>
          <Link href="/admin/users" className="card stack no-underline">
            <span className="text-sm text-muted">Pending accounts</span>
            <strong className="font-display text-3xl">{pendingAccounts}</strong>
            <span className="font-semibold text-link">Manage users →</span>
          </Link>
          <Link href="/admin/support" className="card stack no-underline">
            <span className="text-sm text-muted">Unresolved support</span>
            <strong className="font-display text-3xl">{activeSupportRequests}</strong>
            <span className="font-semibold text-link">Open support queue →</span>
          </Link>
        </section>
        <Metrics />
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <article className="card"><h2 className="text-base">Gross course sales</h2><p className="font-display text-2xl">{naira(courseRevenue)}</p><p className="hint">Paid individual course purchases; excludes subscriptions and refunded transactions.</p></article>
          <article className="card"><h2 className="text-base">Instructor share (70%)</h2><p className="font-display text-2xl">{naira(instructorEarnings)}</p><p className="hint">70% of net price for instructor-led course sales, before provider fees.</p></article>
          <article className="card"><h2 className="text-base">Platform allocation (excl. VAT)</h2><p className="font-display text-2xl">{naira(platformNet)}</p><p className="hint">Includes Leenkonnect-owned course proceeds and instructor-course commission.</p></article>
          <article className="card"><h2 className="text-base">Course VAT recorded</h2><p className="font-display text-2xl">{naira(vatCollected)}</p><p className="hint">VAT charged on course prices; Flutterwave split-fee VAT is separate.</p></article>
          <article className="card"><h2 className="text-base">Active course enrolments</h2><p className="font-display text-2xl">{demo.enrolments.filter((item) => item.status !== "refunded").length}</p><p className="hint">Unique enrolment records, excluding refunds.</p></article>
          <article className="card stack"><div className="flex items-center justify-between gap-2"><h2 className="text-base">Cohort management</h2><span className="badge badge-muted">{demo.cohorts.length} total</span></div><p className="hint">Create cohorts, set dates and capacity, assign instructors and course managers, and monitor attendance.</p><Link className="btn btn-primary w-fit" href="/admin/cohorts">Manage cohorts</Link></article>\n          <article className="card"><h2 className="text-base">Attendance records</h2><p className="font-display text-2xl">{demo.attendance.length}</p><p className="hint">Attendance entries recorded by cohort staff.</p><Link href="/admin/cohorts">View attendance</Link></article>
        </section>
        <section className="card stack">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2>Course performance</h2><Link href="/admin/courses">Manage courses</Link><Link href="/admin/cohorts">Manage cohorts</Link></div>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th className="py-2 pr-3">Course</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Students</th><th className="py-2 pr-3">Completions</th><th className="py-2 pr-3">Paid sales</th><th className="py-2 pr-3">Rating</th><th className="py-2">Instructor</th></tr></thead><tbody>{courseRows.map((course) => <tr key={course.slug} className="border-t border-line"><td className="py-2 pr-3"><Link href={`/courses/${course.slug}`}>{course.title}</Link></td><td className="py-2 pr-3 capitalize">{course.status.replaceAll("_"," ")}</td><td className="py-2 pr-3 tabular-nums">{course.learners}</td><td className="py-2 pr-3 tabular-nums">{course.completions}</td><td className="py-2 pr-3 tabular-nums">{naira(course.revenue)}</td><td className="py-2 pr-3">{course.ratingCount ? `★ ${course.rating.toFixed(1)}` : "—"}</td><td className="py-2">{course.instructorName}</td></tr>)}</tbody></table></div>
          {courseRows.length === 0 ? <p className="hint">No courses have been created yet.</p> : null}
        </section>
        <section className="card stack">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2>Instructor performance</h2><Link href="/admin/instructors">Manage instructors</Link></div>
          {instructorRows.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th className="py-2 pr-3">Instructor</th><th className="py-2 pr-3">Courses</th><th className="py-2 pr-3">Students</th><th className="py-2 pr-3">Completions</th><th className="py-2 pr-3">Rating</th><th className="py-2">Paid sales</th></tr></thead><tbody>{instructorRows.map((item) => <tr key={item.id} className="border-t border-line"><td className="py-2 pr-3">{item.name}</td><td className="py-2 pr-3">{item.courses}</td><td className="py-2 pr-3">{item.learners}</td><td className="py-2 pr-3">{item.completions}</td><td className="py-2 pr-3">{item.ratingCount ? `★ ${item.rating.toFixed(1)}` : "—"}</td><td className="py-2">{naira(item.revenue)}</td></tr>)}</tbody></table></div> : <p className="hint">No instructor performance data yet.</p>}
        </section>
        <section className="flex flex-wrap gap-2"><Link className="btn btn-secondary" href="/admin/enrolments">View enrolments</Link><Link className="btn btn-secondary" href="/admin/transactions">Financial records</Link><Link className="btn btn-secondary" href="/admin/certificates">Certificates</Link></section>
      </div>
    </Workspace>
  );
}

export function ManageHome() {
  const demo = useDemo();
  const waitingCourses = demo.courses.filter((course) => course.status === "under_review").length;
  const waitingPeople = demo.applications.filter((item) => item.status === "under_review" || item.status === "submitted").length;
  return (
    <Workspace title="Course manager" lede="Review course quality, instructor applications and assigned cohorts.">
      <div className="stack">
        <section className="grid gap-3 sm:grid-cols-2" aria-label="Review queues">
          <article className="card stack">
            <p className="text-sm text-muted">Courses awaiting review</p>
            <p className="font-display text-3xl font-bold">{waitingCourses}</p>
            <Link className="btn btn-primary w-fit" href="/manage/courses">Review courses</Link>
          </article>
          <article className="card stack">
            <p className="text-sm text-muted">Instructor applications</p>
            <p className="font-display text-3xl font-bold">{waitingPeople}</p>
            <Link className="btn btn-primary w-fit" href="/manage/instructors">Review applications</Link>
          </article>
        </section>
        <section className="card stack">
          <h2 className="text-lg">Cohort operations</h2>
          <p className="hint">Work only with cohorts assigned to your account.</p>
          <div className="flex flex-wrap gap-2">
            <Link className="btn btn-primary" href="/manage/cohorts">Open assigned cohorts</Link>
            <Link className="btn btn-secondary" href="/manage/submissions">Grade submissions</Link>
            <Link className="btn btn-secondary" href="/manage/portfolio">Portfolio reviews</Link>
          </div>
        </section>
        <section className="flex flex-wrap gap-2">
          <Link className="btn btn-secondary" href="/manage/enrolments">View enrolments</Link>
          <Link className="btn btn-secondary" href="/notifications">Notifications</Link>
          <Link className="btn btn-secondary" href="/profile">My profile</Link>
        </section>
      </div>
    </Workspace>
  );
}

export function CourseQueue() {
  const demo = useDemo();
  return (
    <Workspace title="Course approvals" lede="Every course is Draft, Under review, Published or Archived. Archived courses leave the catalogue and keep old enrolments.">
      <CreateCourseForm canPublish={demo.role === "admin"} />
      <ul className="stack mt-4">
        {demo.courses.map((course) => {
          const status = demo.courseStatus[course.slug];
          return (
            <li key={course.slug} className="card stack">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={status} />
                {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)}</span>}
              </div>
              <h2>{course.title}</h2>
              <p className="hint">{course.category} · {course.instructorName} · {course.enrolledCount} {course.enrolledCount === 1 ? "student" : "students"} registered</p>              {course.imageUrl ? <img src={course.imageUrl} alt={course.title + " course cover"} className="h-36 w-full max-w-sm rounded-xl object-cover" loading="lazy" decoding="async" /> : null}
              <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const file = new FormData(form).get("image") as File | null;
                if (file && file.size) void demo.uploadCourseImage(course.slug, file);
                form.reset();
              }}>
                <label className="field"><span>Course image</span><input name="image" type="file" accept="image/*" required /></label>
                <button className="btn btn-secondary" type="submit">Upload / replace image</button>
              </form>
              <div className="flex flex-wrap gap-2">
                <Link className="btn btn-secondary" href={`/courses/${course.slug}`}>
                  Preview
                </Link>
                {status !== "published" ? (
                  <button type="button" className="btn btn-primary" onClick={() => demo.setCourseStatus(course.slug, "published")}>
                    Approve and publish
                  </button>
                ) : null}
                {status === "under_review" ? (
                  <button type="button" className="btn btn-secondary" onClick={() => demo.setCourseStatus(course.slug, "draft")}>
                    Return to draft
                  </button>
                ) : null}
                {status === "published" ? (
                  <button type="button" className="btn btn-danger" onClick={() => demo.setCourseStatus(course.slug, "archived")}>
                    Archive
                  </button>
                ) : null}
              </div>
              {demo.role === "admin" ? (
                <form
                  className="grid gap-2 sm:grid-cols-[8rem_auto_auto] sm:items-end"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    void demo.savePrice(course.slug, Number(data.get("price")), data.get("eligible") === "on");
                  }}
                >
                  <label className="field">
                    <span>Price (NGN)</span>
                    <input name="price" type="number" min={0} step={1} defaultValue={course.priceNaira} />
                  </label>
                  <label className="flex min-h-11 items-center gap-2">
                    <input name="eligible" type="checkbox" className="h-5 w-5" defaultChecked={course.subscriptionEligible} disabled={course.owner !== "leenkonnect"} />
                    Subscription
                  </label>
                  <button className="btn btn-secondary" type="submit">
                    Save price
                  </button>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Workspace>
  );
}

export function InstructorQueue() {
  const demo = useDemo();
  const [notes, setNotes] = useState<Record<string, string>>({});
  return (
    <Workspace title="Instructor applications" lede="People apply, are checked, and are approved before they can teach. A course still needs its own approval.">
      <ul className="stack">
        {demo.applications.map((item) => (
          <li key={item.id} className="card stack">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={item.status} />
            </div>
            <h2>{item.name}</h2>
            <p className="hint">
              {item.email} · {item.location}
            </p>
            <p>{item.areas}</p>
            <p>{item.outline}</p>
            <p className="hint">{item.note}</p>
            <label className="field">
              <span>Note to the applicant</span>
              <textarea value={notes[item.id] ?? item.note} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} />
            </label>
            <div className="flex flex-wrap gap-2">
              {["approved", "under_review", "returned"].map((status) => (
                <button key={status} type="button" className="btn btn-secondary" onClick={() => demo.setApplication(item.id, status, notes[item.id] ?? item.note)}>
                  Mark {status.replaceAll("_", " ")}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="hint mt-4">Approved instructors receive {SPLIT.instructorPercent}% of each individual course purchase. SkillKonnect keeps {SPLIT.platformPercent}%.</p>
    </Workspace>
  );
}

export function UserAdmin() {
  const demo = useDemo();
  return (
    <Workspace title="Users and roles" lede="Roles and suspension are stored on the account. A suspended student cannot open lessons.">
      <ul className="stack">
        {demo.users.map((user) => (
          <li key={user.id} className="card grid gap-3">
            <div>
              <h2>{user.name}</h2>
              <p className="hint">
                {user.email} · {user.location}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field">
                <span>Role</span>
                <select
                  value={user.role}
                  onChange={(event) => demo.setUser(user.id, { role: event.target.value })}
                >
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                  <option value="course_manager">Course manager</option>
                  <option value="admin">Admin</option>
                  <option value="support_officer">Support officer</option>
                </select>
              </label>
              <label className="field">
                <span>Status</span>
                <select value={user.status} onChange={(event) => demo.setUser(user.id, { status: event.target.value as "active" | "suspended" | "pending" })}>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="pending">Pending</option>
                </select>
              </label>
            </div>
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function EnrolmentAdmin() {
  const demo = useDemo();
  return (
    <Workspace title="Enrolments" lede="Free joins, lifetime purchases, subscriptions and cohort seats. Refunded rows stay on the record.">
      <ul className="stack">
        {demo.enrolments.map((item) => (
          <li key={item.id} className="card">
            <h2>{demo.names[item.studentId] ?? "Learner"}</h2>
            <p>{demo.getCourse(item.courseSlug)?.title}</p>
            <p className="hint">
              {item.access} · {item.status} · {formatDate(item.startedOn)}
              {item.cohortId ? ` · cohort ${item.cohortId}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function TransactionsAdmin() {
  const demo = useDemo();
  const [message, setMessage] = useState("");
  return (
    <Workspace title="Transactions and refunds" lede="Refunds follow the written rules. A simulated payment records the refund without moving money.">
      <div className="stack">
        <PriceNote />
        <ul className="bullets">
          <li>{refunds.selfPaced}</li>
          <li>{refunds.cohort}</li>
          <li>{refunds.subscription}</li>
        </ul>
        {demo.transactions.map((item) => (
          <article key={item.id} className="card stack">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={item.status} />
              {item.mode === "simulated" ? <span className="badge badge-muted">Simulated</span> : null}
            </div>
            <h2>{item.description}</h2>
            <p>
              {demo.names[item.studentId] ?? "Learner"} · {item.amountNaira === 0 ? "Free" : naira(item.amountNaira)} · {item.reference}
            </p>
            <p className="hint">{formatWhen(item.date)}</p>
            {item.status === "paid" ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  const billingError = item.kind === "subscription" && window.confirm("Record this as a billing error? Subscriptions are refunded only for a billing error.");
                  const result = await demo.refund(item.id, billingError);
                  setMessage(result.ok ? result.reason : result.error);
                }}
              >
                Record refund
              </button>
            ) : null}
          </article>
        ))}
        <section className="card stack">
          <h2>Legacy instructor payouts</h2>
          <p className="hint">This queue is only for instructor earnings from transactions processed before direct checkout splitting. New course purchases are split by Flutterwave at checkout and do not require manual transfers.</p>
          {demo.payoutBalances.length === 0 ? <p>No instructor balances are currently eligible for payout.</p> : null}
          {demo.payoutBalances.map((item) => (
            <article key={item.instructorId} className="border-t pt-3">
              <p><strong>{item.instructorName}</strong> · {naira(item.availableNaira)} available</p>
              <button type="button" className="btn btn-primary mt-2" onClick={async () => {
                if (!window.confirm("Initiate a Flutterwave bank transfer for " + item.instructorName + " from the eligible balance of " + naira(item.availableNaira) + "?")) return;
                const result = await demo.payInstructor(item.instructorId);
                setMessage(result.ok ? "Transfer submitted to Flutterwave. Check the payout status below." : result.error);
              }}>Approve and pay</button>
              <button type="button" className="btn btn-secondary mt-2" onClick={async () => {
                const reason = window.prompt("Enter the reason for rejecting this eligible instructor balance:");
                if (!reason || reason.trim().length < 5) { setMessage("A rejection reason of at least 5 characters is required."); return; }
                if (!window.confirm("Reject all currently eligible earnings for " + item.instructorName + "?")) return;
                const result = await demo.rejectInstructor(item.instructorId, reason);
                setMessage(result.ok ? "Eligible earnings rejected and audit logged." : result.error);
              }}>Reject with reason</button>
            </article>
          ))}
          <h3 className="mt-3">Payout history</h3>
          {demo.payouts.length === 0 ? <p>No payouts have been initiated.</p> : null}
          {demo.payouts.map((item) => (
            <article key={item.id} className="border-t pt-3">
              <p><strong>{item.instructorName}</strong> · {naira(item.grossAmount)} gross · {item.status}</p>
              <p className="hint">Instructor receives {naira(item.transferAmount)} · fee {naira(item.transferFee)} · {item.reference} · {item.providerStatus || "Awaiting provider status"}</p>
              {item.failureReason ? <p className="error">{item.failureReason}</p> : null}
              {item.status === "processing" && item.transferId ? <button type="button" className="btn btn-secondary mt-2" onClick={async () => { const result = await demo.refreshPayout(item.id); setMessage(result.ok ? "Flutterwave transfer status: " + result.status : result.error); }}>Check transfer status</button> : null}
              {item.status === "needs_review" ? (
                <div className="notice mt-2 stack">
                  <p>Check Flutterwave Dashboard using this transfer reference before taking further action. Do not initiate another transfer yet.</p>
                  <button type="button" className="btn btn-secondary" onClick={async () => {
                    const note = window.prompt("Confirm the transfer is SUCCESSFUL in Flutterwave Dashboard. Enter the evidence or reconciliation note:");
                    if (!note || note.trim().length < 10) { setMessage("A reconciliation note of at least 10 characters is required."); return; }
                    if (!window.confirm("Mark this payout as paid based on your Flutterwave verification?")) return;
                    const result = await demo.reconcilePayout(item.id, "paid", note);
                    setMessage(result.ok ? "Payout manually marked paid and audit logged." : result.error);
                  }}>Confirm successful transfer</button>
                  <button type="button" className="btn btn-secondary" onClick={async () => {
                    const note = window.prompt("Confirm the transfer FAILED in Flutterwave Dashboard. Enter the evidence or reconciliation note:");
                    if (!note || note.trim().length < 10) { setMessage("A reconciliation note of at least 10 characters is required."); return; }
                    if (!window.confirm("Mark this payout as failed and return the balance to the eligible queue?")) return;
                    const result = await demo.reconcilePayout(item.id, "failed", note);
                    setMessage(result.ok ? "Payout marked failed; eligible balance returned to the queue." : result.error);
                  }}>Confirm failed transfer</button>
                </div>
              ) : null}
            </article>
          ))}
        </section>
        {message ? <p role="status">{message}</p> : null}
      </div>
    </Workspace>
  );
}

export function SubscriptionAdmin() {
  const demo = useDemo();
  return (
    <Workspace title="Subscriptions" lede="Monthly and annual plans cover Leenkonnect’s eligible courses only. Cancelling stops the next renewal.">
      <ul className="stack">
        {demo.subscriptions.map((item) => (
          <li key={item.id} className="card">
            <h2>{demo.names[item.studentId] ?? "Learner"}</h2>
            <p>
              {item.planId} · <StatusBadge status={item.status} />
            </p>
            <p className="hint">
              Started {formatDate(item.startedOn)} · renews {formatDate(item.renewsOn)}
            </p>
          </li>
        ))}
      </ul>
      {demo.subscriptions.length === 0 ? <p>No subscriptions yet.</p> : null}
    </Workspace>
  );
}

export function CertificateAdmin() {
  const demo = useDemo();
  return (
    <Workspace title="Certificates" lede="Each certificate has an ID and a public verification page.">
      <ul className="stack">
        {demo.certificates.map((item) => (
          <li key={item.id} className="card stack">
            <h2>{item.id}</h2>
            <p>
              {item.studentName} · {demo.getCourse(item.courseSlug)?.title ?? item.courseSlug}
            </p>
            <p className="hint">Issued {formatDate(item.issuedOn)} · {item.revoked ? "Revoked" : item.listed ? "Listed" : "Hidden by the learner"}</p>
            {item.revoked && item.revokeReason ? <p>Reason on file: {item.revokeReason}</p> : null}
            <Link href={`/verify/${item.id}`}>Open public check</Link>
            {!item.revoked ? (
              <form
                className="stack"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  await demo.revokeCertificate(item.id, String(data.get("reason") ?? ""));
                }}
              >
                <label className="field">
                  <span>Reason for revocation</span>
                  <input name="reason" required minLength={3} />
                  <span className="hint">Stored for administrators. The public page shows the status only.</span>
                </label>
                <button className="btn btn-secondary" type="submit">
                  Revoke certificate
                </button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function SupportAdmin() {
  const demo = useDemo();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "waiting" | "resolved">("open");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const openCount = demo.support.filter((item) => item.status === "open").length;
  const waitingCount = demo.support.filter((item) => item.status === "waiting").length;
  const resolvedCount = demo.support.filter((item) => item.status === "resolved").length;
  const filteredRequests = [...demo.support]
    .filter((item) => statusFilter === "all" || item.status === statusFilter)
    .filter((item) => {
      const user = demo.users.find((entry) => entry.id === item.studentId);
      const haystack = [item.id, item.topic, item.body, demo.names[item.studentId] ?? "", user?.email ?? ""].join(" ").toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    })
    .sort((a, b) => new Date(b.openedOn).getTime() - new Date(a.openedOn).getTime());

  async function updateStatus(id: string, status: "open" | "waiting" | "resolved") {
    setUpdatingId(id);
    setMessage("");
    try {
      const result = await demo.setSupport(id, status);
      setMessage(result.ok ? "Request status updated." : result.error);
    } catch {
      setMessage("We could not update this request. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <Workspace title="Support desk" lede="Find learner requests, track their status and keep the queue moving.">
      <div className="stack">
        <section className="grid gap-3 sm:grid-cols-3" aria-label="Support queue summary">
          <button type="button" className={`card stack text-left ${statusFilter === "open" ? "border-2 border-[var(--brand)]" : ""}`} onClick={() => setStatusFilter("open")} aria-pressed={statusFilter === "open"}>
            <span className="hint">Open requests</span>
            <strong className="font-display text-3xl">{openCount}</strong>
            <span className="text-sm font-semibold">Needs attention</span>
          </button>
          <button type="button" className={`card stack text-left ${statusFilter === "waiting" ? "border-2 border-[var(--brand)]" : ""}`} onClick={() => setStatusFilter("waiting")} aria-pressed={statusFilter === "waiting"}>
            <span className="hint">Waiting</span>
            <strong className="font-display text-3xl">{waitingCount}</strong>
            <span className="text-sm font-semibold">Awaiting a response</span>
          </button>
          <button type="button" className={`card stack text-left ${statusFilter === "resolved" ? "border-2 border-[var(--brand)]" : ""}`} onClick={() => setStatusFilter("resolved")} aria-pressed={statusFilter === "resolved"}>
            <span className="hint">Resolved</span>
            <strong className="font-display text-3xl">{resolvedCount}</strong>
            <span className="text-sm font-semibold">Completed requests</span>
          </button>
        </section>
        <section className="card stack">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2>Request queue</h2>
              <p className="hint">{filteredRequests.length} of {demo.support.length} requests</p>
            </div>
            <label className="field min-w-0 flex-1 sm:max-w-sm">
              <span>Search requests</span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email, topic or request…" />
            </label>
            <label className="field w-full sm:w-44">
              <span>Filter by status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                <option value="open">Open</option>
                <option value="waiting">Waiting</option>
                <option value="resolved">Resolved</option>
                <option value="all">All requests</option>
              </select>
            </label>
          </div>
          {message ? <p role="status" className="notice">{message}</p> : null}
          {filteredRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed p-6 text-center">
              <h3>No matching requests</h3>
              <p className="hint">Try another search or status filter.</p>
              <button type="button" className="btn btn-secondary" onClick={() => { setQuery(""); setStatusFilter("all"); }}>Clear filters</button>
            </div>
          ) : (
            <ul className="stack">
              {filteredRequests.map((item) => {
                const user = demo.users.find((entry) => entry.id === item.studentId);
                return (
                  <li key={item.id} className="rounded-xl border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.status} />
                        <span className="badge badge-muted">{item.topic}</span>
                        <span className="hint">{item.id}</span>
                      </div>
                      <time className="hint" dateTime={item.openedOn}>{formatWhen(item.openedOn)}</time>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
                      <div className="min-w-0">
                        <h3>{demo.names[item.studentId] ?? "Learner"}</h3>
                        {user?.email ? <a className="text-sm" href={`mailto:${user.email}`}>{user.email}</a> : null}
                        <p className="mt-2 whitespace-pre-wrap">{item.body}</p>
                      </div>
                      <label className="field">
                        <span>Request status</span>
                        <select
                          value={item.status}
                          disabled={updatingId === item.id}
                          onChange={(event) => updateStatus(item.id, event.target.value as "open" | "waiting" | "resolved")}
                        >
                          <option value="open">Open</option>
                          <option value="waiting">Waiting</option>
                          <option value="resolved">Resolved</option>
                        </select>
                        {updatingId === item.id ? <span className="hint">Saving…</span> : null}
                      </label>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Workspace>
  );
}

export function SettingsPanel() {
  const demo = useDemo();
  const [message, setMessage] = useState("");
  return (
    <Workspace title="Prices and settings" lede="These amounts are what learners see. Saving here does not change a course that already has its own price.">
      <form
        className="card stack max-w-xl"
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const result = await demo.saveSettings({
            monthly: Number(data.get("monthly")),
            annual: Number(data.get("annual")),
            whatsapp: String(data.get("whatsapp") ?? ""),
            vatEnabled: data.get("vatEnabled") === "on",
            vatRate: Number(data.get("vatRate")),
            quizAttempts: Number(data.get("quizAttempts")),
            quizLockHours: Number(data.get("quizLockHours")),
            assignmentSubmissions: Number(data.get("assignmentSubmissions")),
          });
          setMessage(result.ok ? "Saved." : result.error);
        }}
      >
        <label className="field">
          <span>Monthly subscription (NGN)</span>
          <input name="monthly" type="number" min={0} step={1} defaultValue={demo.settings.monthly} required />
        </label>
        <label className="field">
          <span>Annual subscription (NGN)</span>
          <input name="annual" type="number" min={0} step={1} defaultValue={demo.settings.annual} required />
        </label>
        <label className="field">
          <span>WhatsApp community link</span>
          <input name="whatsapp" type="url" defaultValue={demo.settings.whatsapp} required />
        </label>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input name="vatEnabled" type="checkbox" defaultChecked={demo.settings.vatEnabled} />
          Charge VAT
        </label>
        <label className="field">
          <span>VAT rate (%)</span>
          <input name="vatRate" type="number" min={0} max={100} step="0.1" defaultValue={demo.settings.vatRate} required />
        </label>
        <label className="field">
          <span>Quiz attempts before a lock</span>
          <input name="quizAttempts" type="number" min={1} step={1} defaultValue={demo.settings.quizAttempts} required />
        </label>
        <label className="field">
          <span>Quiz lock (hours)</span>
          <input name="quizLockHours" type="number" min={1} step={1} defaultValue={demo.settings.quizLockHours} required />
        </label>
        <label className="field">
          <span>Assignment submissions (original plus resubmissions)</span>
          <input name="assignmentSubmissions" type="number" min={1} step={1} defaultValue={demo.settings.assignmentSubmissions} required />
        </label>
        <button className="btn btn-primary" type="submit">
          Save settings
        </button>
        {message ? <p role="status">{message}</p> : null}
      </form>
    </Workspace>
  );
}

export function AuditLog() {
  const demo = useDemo();
  return (
    <Workspace title="Audit log" lede="Sign-ins, enrolments, approvals, payments and certificate issues.">
      <ol className="stack">
        {demo.audit.map((item) => (
          <li key={item.id} className="card">
            <p className="font-semibold">{item.action}</p>
            <p>{item.target}</p>
            <p className="hint">
              {item.actor} · {formatWhen(item.at)}
            </p>
          </li>
        ))}
      </ol>
    </Workspace>
  );
}

