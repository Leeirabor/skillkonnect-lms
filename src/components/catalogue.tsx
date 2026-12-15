"use client";

import { Logo } from "@/components/logo";
import { categories, courses, getPerson } from "@/data/mock-data";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import Link from "next/link";
import { useMemo, useState } from "react";

export function Catalogue() {
  const { courseStatus } = useDemo();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [format, setFormat] = useState("all");
  const [price, setPrice] = useState("all");
  const [freeOnly, setFreeOnly] = useState(false);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return courses.filter((course) => {
      if (courseStatus[course.slug] !== "published") return false;
      if (category !== "all" && course.category !== category) return false;
      if (format === "self_paced" && !course.formats.includes("self_paced")) return false;
      if (format === "cohort" && !course.formats.includes("cohort")) return false;
      if ((price === "free" || freeOnly) && course.priceNaira !== 0) return false;
      if (price === "paid" && course.priceNaira === 0) return false;
      if (!needle) return true;
      const instructor = getPerson(course.instructorId);
      const haystack = `${course.title} ${course.summary} ${course.category} ${instructor && "name" in instructor ? instructor.name : ""}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [category, courseStatus, format, freeOnly, price, query]);

  return (
    <div className="stack-lg">
      <form className="card grid gap-4" role="search" onSubmit={(event) => event.preventDefault()}>
        <label className="field">
          <span>Search</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Course, topic or instructor" />
        </label>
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
              <option value="all">Self-paced and cohort</option>
              <option value="self_paced">Self-paced</option>
              <option value="cohort">Cohort</option>
            </select>
          </label>
          <label className="field">
            <span>Price</span>
            <select value={price} onChange={(event) => setPrice(event.target.value)}>
              <option value="all">Free and paid</option>
              <option value="free">Free</option>
              <option value="paid">Paid examples</option>
            </select>
          </label>
        </div>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" className="h-5 w-5" checked={freeOnly} onChange={(event) => setFreeOnly(event.target.checked)} />
          Show free courses only
        </label>
      </form>

      <p className="font-semibold" role="status">
        {visible.length} {visible.length === 1 ? "course" : "courses"}
      </p>

      {visible.length === 0 ? (
        <div className="card">
          <h2>No courses match</h2>
          <p className="mt-2">Try another word, or clear the free-only filter. Draft and archived courses stay out of the catalogue.</p>
        </div>
      ) : (
        <div className="grid-cards cols-3">
          {visible.map((course) => {
            const instructor = getPerson(course.instructorId);
            return (
              <article key={course.slug} className="card flex flex-col gap-3">
                <div className="flex h-14 items-center gap-2 rounded-[10px] bg-navy px-3 text-white">
                  <Logo tone="inverse" compact />
                  <span className="text-sm font-semibold">{course.category}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)} example</span>}
                  {course.formats.includes("self_paced") ? <span className="badge badge-muted">Self-paced</span> : null}
                  {course.formats.includes("cohort") ? <span className="badge badge-outline">Cohort · phase 2</span> : null}
                  {course.subscriptionEligible ? <span className="badge badge-muted">Subscription eligible</span> : null}
                </div>
                <h2 className="text-xl">
                  <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                </h2>
                <p>{course.summary}</p>
                <p className="text-sm text-muted">
                  {course.level} · {course.duration}
                  {instructor ? ` · ${instructor.name}` : ""}
                </p>
                <Link className="btn btn-primary mt-auto" href={`/courses/${course.slug}`}>
                  View course
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
