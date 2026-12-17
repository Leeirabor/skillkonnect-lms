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
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") ?? "");
  }, []);
  const [category, setCategory] = useState("all");
  const [format, setFormat] = useState("all");
  const [price, setPrice] = useState("all");
  const [freeOnly, setFreeOnly] = useState(false);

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
      {demo.signedIn && demo.role === "student" ? <div className="flex justify-end"><Link className="btn btn-secondary" href="/student">My courses</Link></div> : null}
      <section className={`catalogue-filter-wrap ${filtersOpen ? "filters-open" : ""}`}>
        <button type="button" className="catalogue-filter-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>
          <span>Filters</span><span className="text-sm text-muted">{category === "all" && format === "all" && price === "all" && !freeOnly ? "All courses" : "Filters applied"}</span><span aria-hidden="true">{filtersOpen ? "−" : "+"}</span>
        </button>
        <div className="catalogue-filter-panel" aria-hidden={!filtersOpen}>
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
