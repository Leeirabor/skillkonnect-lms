"use client";

import { brand } from "@/lib/copy";
import { HeroCarousel } from "@/components/hero-carousel";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function HomePage() {
  const demo = useDemo();
  const published = demo.courses.filter((course) => course.status === "published");
  const [visibleCount, setVisibleCount] = useState(2);
  const [activeCoursePage, setActiveCoursePage] = useState(0);
  const [courseCarouselPaused, setCourseCarouselPaused] = useState(false);
  useEffect(() => {
    const updateVisibleCount = () => setVisibleCount(window.matchMedia("(min-width: 960px)").matches ? 4 : 2);
    updateVisibleCount();
    window.addEventListener("resize", updateVisibleCount);
    return () => window.removeEventListener("resize", updateVisibleCount);
  }, []);
  const coursePageCount = Math.max(1, Math.ceil(published.length / visibleCount));
  const currentCoursePage = activeCoursePage % coursePageCount;
  useEffect(() => {
    if (coursePageCount < 2 || courseCarouselPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActiveCoursePage((current) => (current + 1) % coursePageCount), 7000);
    return () => window.clearInterval(timer);
  }, [coursePageCount, courseCarouselPaused]);
  const whatsapp = demo.settings.whatsapp || brand.whatsappUrl;
  const showCommunity = !demo.viewer.under18;
  return (
    <>
      <HeroCarousel />
      <section className="wrap py-10">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Explore courses</h2>
            <p className="mt-1 text-sm text-muted">Practical learning paths to help you build in-demand technology skills.</p>
          </div>
          <div className="flex gap-3"><Link className="font-semibold text-link" href="/career-paths">Career paths</Link><Link className="font-semibold text-link" href="/catalogue">View all</Link></div>
        </div>
        <div className="grid-cards cols-5" aria-live="polite">
          {published.slice(currentCoursePage * visibleCount, currentCoursePage * visibleCount + visibleCount).map((course) => (
            <article key={course.slug} className="card flex min-w-0 flex-col gap-2">
              <img src={course.imageUrl ?? (course.slug.includes("cyber") ? "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=80" : "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80")} alt="" className="h-28 w-full rounded-lg object-cover" loading="lazy" decoding="async" />
              <div className="flex flex-wrap gap-1">
                {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)}</span>}
                {course.formats.includes("cohort") ? <span className="badge badge-muted">Cohort</span> : null}
                {course.formats.includes("self_paced") ? <span className="badge badge-muted">Self-paced</span> : null}
                <span className={course.owner === "leenkonnect" ? "badge badge-muted" : "badge badge-outline"}>{course.owner === "leenkonnect" ? "Leenkonnect" : "Instructor"}</span>
              </div>
              <h3 className="text-sm font-semibold leading-snug">{course.title}</h3>
              <p className="text-xs text-muted">{course.level} · {course.duration}</p>
              <Link className="btn btn-primary mt-auto" href={"/courses/" + course.slug}>View course</Link>
            </article>
          ))}
        </div>
        {coursePageCount > 1 ? (
          <div className="mt-4 flex items-center justify-center gap-3" aria-label="Course carousel controls">
            <button type="button" className="btn btn-secondary px-3 py-1" onClick={() => setCourseCarouselPaused((value) => !value)} aria-label={courseCarouselPaused ? "Resume course rotation" : "Pause course rotation"}>{courseCarouselPaused ? "Play" : "Pause"}</button>
            <button type="button" className="btn btn-secondary px-3 py-1" onClick={() => setActiveCoursePage((current) => (current - 1 + coursePageCount) % coursePageCount)} aria-label="Previous courses">‹</button>
            <div className="flex items-center gap-2" role="group" aria-label="Choose course page">
              {Array.from({ length: coursePageCount }, (_, index) => (
                <button key={index} type="button" className={index === currentCoursePage ? "h-2.5 w-2.5 rounded-full bg-[var(--brand)]" : "h-2.5 w-2.5 rounded-full bg-[var(--line)]"} onClick={() => setActiveCoursePage(index)} aria-label={"Show course page " + (index + 1)} aria-current={index === currentCoursePage ? "true" : undefined} />
              ))}
            </div>
            <button type="button" className="btn btn-secondary px-3 py-1" onClick={() => setActiveCoursePage((current) => (current + 1) % coursePageCount)} aria-label="Next courses">›</button>
          </div>
        ) : null}
      </section>
      {showCommunity ? (
        <section className="bg-navy py-8 text-white on-dark">
          <div className="wrap flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-white">Join the SkillKonnect community (18+)</h2>
            <a className="btn btn-on-dark" href={whatsapp}>{brand.whatsappLabel}</a>
          </div>
        </section>
      ) : null}
    </>
  );
}
