"use client";

import { categories } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export function Catalogue() {
  const demo = useDemo();
  const courses = demo.courses;
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [recentlyViewedSlugs, setRecentlyViewedSlugs] = useState<string[]>([]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") ?? "");
    try {
      const stored = JSON.parse(window.localStorage.getItem("sk_recent_courses") ?? "[]") as unknown;
      if (Array.isArray(stored)) setRecentlyViewedSlugs(stored.filter((item): item is string => typeof item === "string").slice(0, 8));
    } catch { setRecentlyViewedSlugs([]); }
  }, []);
  const [category, setCategory] = useState("all");
  const [format, setFormat] = useState("all");
  const [price, setPrice] = useState("all");
  const [freeOnly, setFreeOnly] = useState(false);
  const myEnrolments = demo.enrolments.filter((item) => item.studentId === demo.viewerId && (item.status === "active" || item.status === "completed"));
  const enrolledSlugs = new Set(myEnrolments.map((item) => item.courseSlug));
  const enrolledCourses = myEnrolments.map((item) => demo.getCourse(item.courseSlug)).filter((course): course is NonNullable<typeof course> => Boolean(course));
  const recentCourses = recentlyViewedSlugs.map((slug) => demo.getCourse(slug)).filter((course): course is NonNullable<typeof course> => Boolean(course && course.status === "published" && !enrolledSlugs.has(course.slug)));
  const terms = [...demo.profile.interests, demo.profile.occupation].map((item) => item.toLowerCase().trim()).filter((item) => item.length > 1);
  const preferredCategories = new Set(enrolledCourses.map((course) => course.category.toLowerCase()));
  const recommended = courses.filter((course) => course.status === "published" && !enrolledSlugs.has(course.slug) && !recentlyViewedSlugs.includes(course.slug))
    .map((course) => ({ course, score: terms.reduce((score, term) => score + ([course.title, course.summary, course.category, course.instructorName].some((value) => value.toLowerCase().includes(term)) ? 1 : 0), 0) + (preferredCategories.has(course.category.toLowerCase()) ? 1 : 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 6).map((item) => item.course);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (course.status !== "published") return false;
      if (category !== "all" && course.category !== category) return false;
      if (format === "self_paced" && !course.formats.includes("self_paced")) return false;
      if (format === "cohort") return false;
      if ((price === "free" || freeOnly) && course.priceNaira !== 0) return false;
      if (price === "paid" && course.priceNaira === 0) return false;
      if (!needle) return true;
      const instructor = course.instructorName;
      const haystack = `${course.title} ${course.summary} ${course.category} ${instructor}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [category, courses, format, freeOnly, price, query]);

  return (
    <div className="stack-lg">
      {demo.signedIn && demo.role === "student" ? <>
        <section className="stack">
          <h1 className="text-3xl">Welcome back, {demo.profile.name.split(" ")[0] || "there"}</h1>
          <p className="lede">Continue learning or discover something new.</p>
          {enrolledCourses.length > 0 ? <>
            <h2 className="text-xl">Your enrolled courses</h2>
            <div className="grid-cards cols-5">{enrolledCourses.slice(0, 5).map((course) => <article key={course.slug} className="card stack">
              <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
              <h3 className="text-base">{course.title}</h3><p className="hint">{course.category}</p><Link className="btn btn-secondary mt-auto" href={`/learn/${course.slug}`}>Continue learning</Link>
            </article>)}</div>
          </> : recentCourses.length > 0 ? <>
            <h2 className="text-xl">Recently viewed</h2>
            <div className="grid-cards cols-5">{recentCourses.slice(0, 5).map((course) => <article key={course.slug} className="card stack">
              <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
              <h3 className="text-base">{course.title}</h3><Link className="btn btn-secondary mt-auto" href={`/courses/${course.slug}`}>View course</Link>
            </article>)}</div>
          </> : null}
          {enrolledCourses.length > 0 && recentCourses.length > 0 ? <>
            <h2 className="text-xl">Recently viewed</h2>
            <div className="grid-cards cols-5">{recentCourses.slice(0, 5).map((course) => <article key={course.slug} className="card stack">
              <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
              <h3 className="text-base">{course.title}</h3><Link className="btn btn-secondary mt-auto" href={`/courses/${course.slug}`}>View course</Link>
            </article>)}</div>
          </> : null}
          <h2 className="text-xl">Courses related to your interests</h2>
          {recommended.length > 0 ? <div className="grid-cards cols-5">{recommended.map((course) => <article key={course.slug} className="card stack">
            <img src={course.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=75"} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
            <h3 className="text-base">{course.title}</h3><p className="hint">{course.category}</p><Link className="btn btn-secondary mt-auto" href={`/courses/${course.slug}`}>Explore course</Link>
          </article>)}</div> : <p className="hint">Update your occupation and interests in your profile to improve these suggestions.</p>}
          <Link className="btn btn-secondary self-start" href="/student">My courses and progress</Link>
        </section>
      </> : <><h1 className="text-3xl">Courses</h1><p className="lede">Search and explore published courses.</p></>}
      <section className={`catalogue-filter-wrap ${filtersOpen ? "filters-open" : ""}`}>
        <button type="button" className="catalogue-filter-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>
          <span>Filters</span><span className="text-sm text-muted">{category === "all" && format === "all" && price === "all" && !freeOnly ? "All courses" : "Filters applied"}</span><span aria-hidden="true">{filtersOpen ? "−" : "+"}</span>
        </button>
        <div className="catalogue-filter-panel">
        <div className="card grid gap-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Format</span>
            <select value={format} onChange={(event) => setFormat(event.target.value)}>
              <option value="all">Self-paced</option>
              <option value="self_paced">Self-paced</option>
            </select>
          </label>
          <label className="field">
            <span>Price</span>
            <select value={price} onChange={(event) => setPrice(event.target.value)}>
              <option value="all">Free and paid</option>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
          </label>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" className="h-5 w-5" checked={freeOnly} onChange={(event) => setFreeOnly(event.target.checked)} />
          Show free courses only
        </label>
        </div>
        </div>
      </section>

      <p>A subscription covers Leenkonnect’s own courses only. It never includes an instructor’s course.</p>
      <p className="font-semibold" role="status">
        {visible.length} {visible.length === 1 ? "course" : "courses"}
      </p>

      {visible.length === 0 ? (
        <div className="card">
          <h2>No courses match</h2>
          <p className="mt-2">Try another search or adjust the filters. Draft and archived courses stay out of the catalogue.</p>
        </div>
      ) : (
        <div className="grid-cards cols-5">
          {visible.map((course) => {
            return (
              <article key={course.slug} className="course-card group" tabIndex={0} aria-label={course.title + " course details"}>
                <div className="course-card-inner">
                  <div className="course-card-face course-card-front card flex flex-col gap-2">
                    <img src={course.imageUrl ?? (course.slug.includes("cyber") ? "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=80" : "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80")} alt={course.title + " course"} className="h-32 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
                    <div className="flex flex-wrap gap-1">
                      {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)}</span>}
                      {course.formats.includes("self_paced") ? <span className="badge badge-muted">Self-paced</span> : null}
                    </div>
                    <h2 className="text-base font-semibold leading-snug"><Link href={`/courses/${course.slug}`}>{course.title}</Link></h2>
                    <p className="text-xs text-muted">{course.enrolledCount} enrolled · {course.level}</p>
                    <p className="text-xs text-muted">{course.ratingCount > 0 ? `★ ${course.rating.toFixed(1)} · ${course.ratingCount} ratings` : "Not yet rated"}</p>
                    <span className="mt-auto text-sm font-semibold text-link">Hover or focus for details ↗</span>
                  </div>
                  <div className="course-card-face course-card-back card flex flex-col gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{course.category}</p>
                    <h2 className="text-base font-semibold leading-snug">{course.title}</h2>
                    <p className="text-sm">{course.summary}</p>
                    <p className="text-xs text-muted">{course.level} · {course.duration}</p>
                    <p className="text-xs text-muted">Instructor: {course.instructorName || "SkillKonnect"}{course.instructorRatingCount > 0 ? ` · ★ ${course.instructorRating.toFixed(1)} instructor rating` : ""}</p>
                    {course.owner === "leenkonnect" && course.subscriptionEligible ? <p className="text-xs text-muted">Included with a SkillKonnect subscription</p> : null}
                    <Link className="btn btn-primary mt-auto" href={`/courses/${course.slug}`}>View course</Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
