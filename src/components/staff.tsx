"use client";

import { PriceNote } from "@/components/bits";
import { StatusBadge, Workspace } from "@/components/shell";
import {
  certificates,
  courses,
  getCourse,
  metrics,
  refunds,
  SPLIT,
  studentNames,
  users,
} from "@/data/mock-data";
import type { AccountRole, ApplicationStatus } from "@/data/mock-data";
import { useDemo } from "@/lib/demo-store";
import { formatDate, formatWhen, naira } from "@/lib/format";
import Link from "next/link";
import { useState } from "react";

export function Metrics() {
  return (
    <div className="stack">
      <p className="notice">Sample figures for the layout. They are not live platform data, and they are not a claim about SkillKonnect.</p>
      {metrics.map((group) => (
        <section key={group.id} className="stack">
          <h2 className="text-2xl">{group.title}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => (
              <article key={item.label} className="card">
                <h3 className="text-base">{item.label}</h3>
                <p className="font-display text-3xl">{item.value}</p>
                <p className="hint">{item.note}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function AdminHome() {
  return (
    <Workspace title="Administration" lede="Key measures from the product brief, shown with sample numbers so the layout can be reviewed.">
      <Metrics />
    </Workspace>
  );
}

export function ManageHome() {
  const demo = useDemo();
  const waitingCourses = courses.filter((course) => demo.courseStatus[course.slug] === "under_review").length;
  const waitingPeople = demo.applications.filter((item) => item.status === "under_review" || item.status === "submitted").length;
  return (
    <Workspace title="Course desk" lede="Course managers approve instructors and courses. Publishing is not left to the instructor alone.">
      <div className="stack">
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="card">
            <h2>Courses under review</h2>
            <p className="font-display text-3xl">{waitingCourses}</p>
            <Link href="/manage/courses">Open the queue</Link>
          </article>
          <article className="card">
            <h2>Instructor applications</h2>
            <p className="font-display text-3xl">{waitingPeople}</p>
            <Link href="/manage/instructors">Open the queue</Link>
          </article>
        </div>
        <Metrics />
      </div>
    </Workspace>
  );
}

export function CourseQueue() {
  const demo = useDemo();
  return (
    <Workspace title="Course approvals" lede="Every course is Draft, Under review, Published or Archived. Archived courses leave the catalogue and keep old enrolments.">
      <ul className="stack">
        {courses.map((course) => {
          const status = demo.courseStatus[course.slug];
          return (
            <li key={course.slug} className="card stack">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={status} />
                {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)}</span>}
              </div>
              <h2>{course.title}</h2>
              <p className="hint">{course.category} · {users.find((user) => user.id === course.instructorId)?.name}</p>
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
              {(["approved", "under_review", "returned"] as ApplicationStatus[]).map((status) => (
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
    <Workspace title="Users and roles" lede="Sample accounts. Changing a role or suspending someone is stored in this browser only.">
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
                  onChange={(event) => demo.setUser(user.id, { role: event.target.value as AccountRole })}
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
            <h2>{studentNames[item.studentId]}</h2>
            <p>{getCourse(item.courseSlug)?.title}</p>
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
    <Workspace title="Transactions and refunds" lede="Sample Paystack references. Refund actions follow the written rules.">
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
              {item.refundHint ? <span className="badge badge-muted">{item.refundHint.replaceAll("_", " ")}</span> : null}
            </div>
            <h2>{item.description}</h2>
            <p>
              {studentNames[item.studentId]} · {item.amountNaira === 0 ? "Free" : naira(item.amountNaira)} · {item.reference}
            </p>
            <p className="hint">{formatWhen(item.date)}</p>
            {item.status === "paid" ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  const result = demo.refund(item.id);
                  setMessage(
                    result === "ineligible"
                      ? "This sample request does not meet the refund rule, so it was not recorded. A billing error is the exception on a subscription."
                      : "Refund recorded. The enrolment is marked refunded where it was a course purchase.",
                  );
                }}
              >
                Record refund
              </button>
            ) : null}
          </article>
        ))}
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
            <h2>{studentNames[item.studentId]}</h2>
            <p>
              {item.planId} · <StatusBadge status={item.status} />
            </p>
            <p className="hint">
              Started {formatDate(item.startedOn)} · renews {formatDate(item.renewsOn)}
            </p>
          </li>
        ))}
      </ul>
      {demo.subscriptions.length === 0 ? <p>No subscriptions in this browser.</p> : null}
    </Workspace>
  );
}

export function CertificateAdmin() {
  return (
    <Workspace title="Certificates" lede="Each certificate has an ID and a public verification page.">
      <ul className="stack">
        {certificates.map((item) => (
          <li key={item.id} className="card stack">
            <h2>{item.id}</h2>
            <p>
              {studentNames[item.studentId]} · {getCourse(item.courseSlug)?.title}
            </p>
            <p className="hint">Issued {formatDate(item.issuedOn)}</p>
            <Link href={`/verify/${item.id}`}>Open public check</Link>
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function SupportAdmin() {
  const demo = useDemo();
  return (
    <Workspace title="Support requests" lede="A support officer would work this queue. It is included on the admin screens for the prototype.">
      <ul className="stack">
        {demo.support.map((item) => (
          <li key={item.id} className="card stack">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={item.status} />
              <span className="badge badge-muted">{item.topic}</span>
            </div>
            <h2>{studentNames[item.studentId]}</h2>
            <p>{item.body}</p>
            <p className="hint">{formatDate(item.openedOn)}</p>
            <label className="field max-w-xs">
              <span>Status</span>
              <select value={item.status} onChange={(event) => demo.setSupport(item.id, event.target.value as "open" | "waiting" | "resolved")}>
                <option value="open">Open</option>
                <option value="waiting">Waiting</option>
                <option value="resolved">Resolved</option>
              </select>
            </label>
          </li>
        ))}
      </ul>
    </Workspace>
  );
}

export function AuditLog() {
  const demo = useDemo();
  return (
    <Workspace title="Audit log" lede="Sample history, plus actions you take in this browser. Financial and approval changes are listed.">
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

