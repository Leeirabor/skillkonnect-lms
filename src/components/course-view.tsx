"use client";

import { BulletList, PriceNote } from "@/components/bits";
import { refunds } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import { rememberRecentCourse } from "@/lib/recent-courses";
import Link from "next/link";
import { useEffect, useState } from "react";

export function CourseView({ slug }: { slug: string }) {
  const demo = useDemo();
  const course = demo.getCourse(slug);
  useEffect(() => {
    if (course?.status === "published") rememberRecentCourse(slug);
  }, [slug, course?.status]);
  const [message, setMessage] = useState("");

  if (!course) {
    return (
      <div className="wrap py-10">
        <h1 className="text-3xl">Course not found</h1>
        <p className="mt-2">That address is not in the catalogue.</p>
        <Link className="btn btn-primary mt-4" href="/catalogue">
          Back to courses
        </Link>
      </div>
    );
  }

  const status = demo.courseStatus[slug] ?? course.status;
  const staff = demo.signedIn && demo.realRole !== "student";
  const enrolled = demo.enrolments.some((item) => item.studentId === demo.viewerId && item.courseSlug === slug && item.status !== "refunded");
  const modules = demo.curricula[slug] ?? [];
  const preview = modules.flatMap((mod) => mod.lessons).find((lesson) => lesson.preview);
  const waiting = demo.viewer.gate === "pending";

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
      {demo.signedIn ? <div className="mb-4 flex flex-wrap gap-2"><Link className="btn btn-secondary" href={demo.role === "student" ? "/student" : demo.role === "instructor" ? "/instructor" : demo.role === "course_manager" ? "/manage" : demo.role === "support_officer" ? "/support" : "/admin"}>← Back to dashboard</Link><Link className="btn btn-secondary" href="/catalogue">Course catalogue</Link></div> : <Link className="mb-4 inline-flex" href="/catalogue">← Back to course catalogue</Link>}
      {status !== "published" ? (
        <p className="notice-warn notice mb-4">Staff preview. Learners cannot see this course while it is {status.replaceAll("_", " ")}.</p>
      ) : null}
      <div className="split">
        <div className="stack order-2 md:order-1">
          <div className="flex flex-wrap gap-2">
            {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)}</span>}
            {course.formats.includes("cohort") ? <span className="badge badge-muted">Cohort</span> : null}{course.formats.includes("self_paced") ? <span className="badge badge-muted">Self-paced</span> : null}
            {course.owner === "leenkonnect" ? <span className="badge badge-muted">Leenkonnect</span> : <span className="badge badge-outline">Instructor</span>}
          </div>
          <h1 className="text-3xl sm:text-4xl">{course.title}</h1>
          <p className="lede">{course.summary}</p>
          <p className="text-sm font-semibold">
            {course.level} · {course.duration} · {course.category} · {course.enrolledCount} {course.enrolledCount === 1 ? "student" : "students"} enrolled
          </p>
          <p className="text-sm text-muted">{course.ratingCount > 0 ? `Course rating: ★ ${course.rating.toFixed(1)}/5 from ${course.ratingCount} verified learners` : "This course has not been rated yet"}{course.instructorRatingCount > 0 ? ` · Instructor rating: ★ ${course.instructorRating.toFixed(1)}/5` : ""}</p>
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
                      {lesson.preview ? (
                        <>
                          {" "}
                          · <Link href={`/learn/${slug}/${lesson.id}`}>Free preview</Link>
                        </>
                      ) : null}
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
        </div>
        <aside className="stack order-1 md:order-2">
          <div id="course-enrolment" className="card stack">
            <h2>{course.priceNaira === 0 ? "Free" : naira(course.priceNaira)}</h2>
            {course.priceNaira > 0 ? <PriceNote /> : <p className="hint">No payment. Join and start the first lesson.</p>}
            {staff ? <p className="notice">Student accounts are required to enrol.</p> : null}
            {!demo.signedIn && !staff && (course.priceNaira === 0 || demo.paidCheckoutEnabled) ? <div className="stack"><Link className="btn btn-primary" href={"/login?next=" + encodeURIComponent("/courses/" + slug)}>Sign in to enrol</Link><Link className="btn btn-secondary" href={"/signup?next=" + encodeURIComponent("/courses/" + slug)}>Create account</Link></div> : null}
            {!demo.signedIn && !staff && course.priceNaira > 0 && !demo.paidCheckoutEnabled ? <p className="notice">Paid checkout is closed for now. Free courses remain open.</p> : null}
            {!staff && demo.signedIn && waiting && preview ? (
              <Link className="btn btn-primary" href={`/learn/${slug}/${preview.id}`}>
                Watch the free preview
              </Link>
            ) : null}
            {!staff && demo.signedIn && waiting && course.priceNaira > 0 && demo.paidCheckoutEnabled ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  const asked = await demo.requestGuardianPay("course", slug, "");
                  setMessage(asked.ok ? (asked.url ? `Give this payment link to the guardian: ${asked.url}` : "A payment link has been emailed to the guardian.") : asked.error);
                }}
              >
                Email a payment link to my guardian
              </button>
            ) : null}
            {!staff && demo.signedIn && !waiting && demo.cohortsEnabled && course.formats.includes("cohort") && !enrolled ? <Link className="btn btn-primary" href="/student/cohorts">View cohort options</Link> : null}
            {!staff && demo.signedIn && !waiting && course.priceNaira === 0 && !course.formats.includes("cohort") ? (
              enrolled ? (
                <Link className="btn btn-primary" href={`/learn/${slug}`}>
                  Continue learning
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={async () => {
                    const result = await demo.enrolFree(slug);
                    if (!result.ok) setMessage(result.error);
                    else if (result.status === "payment") setMessage("This course needs a payment.");
                    else if (result.status === "already") setMessage("You are already enrolled.");
                    else setMessage("You are enrolled.");
                  }}
                >
                  Enrol free
                </button>
              )
            ) : null}
            {!staff && demo.signedIn && !waiting && course.priceNaira > 0 ? (
              enrolled ? (
                <Link className="btn btn-primary" href={`/learn/${slug}`}>
                  Continue learning
                </Link>
              ) : (
                demo.paidCheckoutEnabled ? (
                <Link className="btn btn-primary" href={`/checkout?kind=course&slug=${slug}`}>
                  Buy this course
                </Link>
                ) : (
                <p className="notice">Paid checkout is closed for now. Free courses remain open.</p>
                )
              )
            ) : null}
            {message ? <p role="status">{message}</p> : null}
            <p>{course.priceNaira === 0 ? "Access lasts while the course is published." : "A purchase gives lifetime access, even if a subscription ends."}</p>
            {course.owner === "leenkonnect" && course.subscriptionEligible ? (
              demo.paidCheckoutEnabled ? (
              <p>
                Included with a SkillKonnect subscription. Subscriptions cover Leenkonnect’s own courses only.{" "}
                <Link href="/pricing">See monthly and annual plans</Link>. Plans are {naira(demo.plans[0]?.priceNaira ?? 0)} a month and {naira(demo.plans[1]?.priceNaira ?? 0)} a year, before VAT.
              </p>
              ) : (
              <p>Subscriptions stay closed while paid checkout is closed. Free courses remain open.</p>
              )
            ) : (
              <p>Instructor courses are never included in a subscription. They are individual purchases.</p>
            )}
            {demo.viewer.gate === "pending" ? <p>Until a guardian confirms this account, you can watch the free preview only. Only the guardian can pay.</p> : null}
            <h3 className="text-base">Refunds</h3>
            <p>{course.formats.includes("cohort") ? refunds.cohort : refunds.selfPaced}</p>
            <Link href="/faq">Full refund terms</Link>
          </div>
          <div className="card stack">
            <h2>Instructor</h2>
            <p className="font-display text-xl font-bold">{course.instructorName}</p>
            <p className="hint">{course.owner === "leenkonnect" ? "Leenkonnect" : "Instructor"}</p>
          </div>
        </aside>
      </div>
      <section className="mt-10 stack">
        <h2 className="text-2xl font-bold">Related courses</h2>
        <div className="grid-cards cols-5">
          {demo.courses.filter((item) => item.status === "published" && item.slug !== course.slug && item.category === course.category).slice(0, 4).map((item) => (
            <article key={item.slug} className="card flex min-w-0 flex-col gap-2">
              <img src={item.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" />
              <h3 className="text-sm font-semibold">{item.title}</h3>
              <Link className="btn btn-secondary mt-auto" href={"/courses/" + item.slug}>View course</Link>
            </article>
          ))}
        </div>
        <Link className="font-semibold text-link" href="/catalogue">Browse all courses</Link>
      </section>
    </div>
  );
}

