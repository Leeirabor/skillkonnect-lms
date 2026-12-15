"use client";

import { BulletList, CohortBanner, PriceNote } from "@/components/bits";
import { courses, curricula, getPerson, people, plans, refunds } from "@/data/mock-data";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import Link from "next/link";
import { useState } from "react";

export function CourseView({ slug }: { slug: string }) {
  const demo = useDemo();
  const base = courses.find((item) => item.slug === slug);
  const course = base ? { ...base, summary: demo.courseEdits[slug]?.summary || base.summary } : undefined;
  const [message, setMessage] = useState("");

  if (!course) {
    return (
      <div className="wrap py-10">
        <h1 className="text-3xl">Course not found</h1>
        <p className="mt-2">That address is not in the sample catalogue.</p>
        <Link className="btn btn-primary mt-4" href="/catalogue">
          Back to courses
        </Link>
      </div>
    );
  }

  const status = demo.courseStatus[slug] ?? course.status;
  const staff = demo.role !== "student";
  const enrolled = demo.enrolments.some((item) => item.studentId === "ada" && item.courseSlug === slug && item.status !== "refunded");
  const instructor = people.find((person) => person.id === course.instructorId) ?? getPerson(course.instructorId);
  const modules = curricula[slug] ?? [];
  const mine = demo.enrolments.find((item) => item.studentId === "ada" && item.courseSlug === slug && item.status === "active");

  if (status !== "published" && !staff) {
    return (
      <div className="wrap py-10">
        <h1 className="text-3xl">This course is not in the catalogue</h1>
        <p className="lede mt-2">Draft, in-review and archived courses stay hidden from learners. A course manager publishes a course after approval.</p>
        <Link className="btn btn-primary mt-4" href="/catalogue">
          Browse published courses
        </Link>
      </div>
    );
  }

  return (
    <div className="wrap py-6">
      {status !== "published" ? (
        <p className="notice-warn notice mb-4">Staff preview. Learners cannot see this course while it is {status.replaceAll("_", " ")}.</p>
      ) : null}
      {course.exampleCourse ? <p className="notice-warn notice mb-4">Example course for the prototype. It is not one of the approved launch curricula.</p> : null}
      <div className="split">
        <div className="stack">
          <div className="flex flex-wrap gap-2">
            {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)} example</span>}
            {course.formats.includes("self_paced") ? <span className="badge badge-muted">Self-paced</span> : null}
            {course.formats.includes("cohort") ? <span className="badge badge-outline">Cohort · phase 2</span> : null}
            {course.owner === "leenkonnect" ? <span className="badge badge-muted">Leenkonnect</span> : <span className="badge badge-outline">Outside instructor</span>}
          </div>
          <h1 className="text-3xl sm:text-4xl">{course.title}</h1>
          <p className="lede">{course.description}</p>
          <p className="text-sm font-semibold">
            {course.level} · {course.duration} · {course.category}
          </p>
          <section className="card stack">
            <h2>What you should be able to do</h2>
            <BulletList items={course.objectives} />
          </section>
          <section className="card stack">
            <h2>Who it is for</h2>
            <p>{course.audience}</p>
            <h3 className="text-base">Prerequisites</h3>
            <BulletList items={course.prerequisites} />
          </section>
          <section className="stack">
            <h2 className="text-2xl">Curriculum</h2>
            {modules.map((mod, index) => (
              <details key={mod.id} className="fold" open={index === 0}>
                <summary>
                  Week {mod.week} · {mod.title}
                </summary>
                <p className="hint">{mod.outcome}</p>
                <ol className="bullets mt-3" style={{ listStyle: "decimal" }}>
                  {mod.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <span className="font-semibold">{lesson.title}</span>
                      <span className="text-muted"> · {lesson.minutes} min · {lesson.kind}</span>
                    </li>
                  ))}
                </ol>
              </details>
            ))}
          </section>
          <section className="card stack">
            <h2>Completion and the certificate</h2>
            <BulletList items={course.completion} />
            <p className="hint">Quizzes need 70% to pass. Assignments can be resubmitted. Late work loses 10% a day and is not accepted after 3 days.</p>
          </section>
          {course.boundaries.length ? (
            <section className="card stack">
              <h2>Out of scope</h2>
              <BulletList items={course.boundaries} />
            </section>
          ) : null}
          {course.formats.includes("cohort") ? (
            <section className="stack">
              <CohortBanner />
              <div className="card stack">
                <h2>December 2026 cohort</h2>
                <p>One live session a week, about two hours, plus the same lessons. A student can hold one active cohort seat per course.</p>
                {mine?.cohortId === "its-dec-2026" ? <p className="font-semibold">You already have this cohort seat in the sample account.</p> : null}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    const result = demo.joinCohort(slug, "its-jan-2027");
                    setMessage(
                      result === "one-cohort"
                        ? "You already have an active cohort for this course. A student can be in one cohort per course. You can transfer once, for free, instead of holding two seats."
                        : result === "already"
                          ? "You are already in that cohort."
                          : "Cohort seat saved in this prototype.",
                    );
                  }}
                >
                  Try to join the January cohort as well
                </button>
                {message ? <p role="status">{message}</p> : null}
              </div>
            </section>
          ) : null}
        </div>
        <aside className="stack">
          <div className="card stack">
            <h2>{course.priceNaira === 0 ? "Free" : naira(course.priceNaira)}</h2>
            {course.priceNaira > 0 ? <PriceNote /> : <p className="hint">No payment. Join and start the first lesson.</p>}
            {course.priceNaira === 0 ? (
              enrolled ? (
                <Link className="btn btn-primary" href={`/learn/${slug}`}>
                  Continue learning
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const result = demo.enrolFree(slug);
                    setMessage(result === "enrolled" ? "You are enrolled. This sample did not take a payment." : "You are already enrolled.");
                  }}
                >
                  Enrol free
                </button>
              )
            ) : enrolled ? (
              <Link className="btn btn-primary" href={`/learn/${slug}`}>
                Continue learning
              </Link>
            ) : (
              <Link className="btn btn-primary" href={`/checkout?kind=course&slug=${slug}`}>
                Buy this course
              </Link>
            )}
            {message && course.priceNaira === 0 ? <p role="status">{message}</p> : null}
            <p>{course.priceNaira === 0 ? "Access lasts while the course is published." : "A purchase gives lifetime access, even if a subscription ends."}</p>
            {course.subscriptionEligible ? (
              <p>
                Also included with a SkillKonnect subscription when the course is eligible.{" "}
                <Link href="/pricing">See monthly and annual plans</Link>. Today’s example plans are {naira(plans[0].priceNaira)} and {naira(plans[1].priceNaira)}.
              </p>
            ) : (
              <p>Outside instructor courses are not included in the subscription. They are individual purchases.</p>
            )}
            <h3 className="text-base">Refunds</h3>
            <p>{course.formats.includes("cohort") ? refunds.cohort : refunds.selfPaced}</p>
            <Link href="/faq">Full refund terms</Link>
          </div>
          <div className="card stack">
            <h2>Instructor</h2>
            <p className="font-display text-xl font-bold">{instructor?.name}</p>
            <p className="hint">{instructor && "roleLabel" in instructor ? instructor.roleLabel : "Instructor"}</p>
            <p>{instructor && "bio" in instructor ? instructor.bio : "Sample instructor profile."}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

