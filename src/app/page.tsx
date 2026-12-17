"use client";

import { brand } from "@/lib/copy";
import { HeroCarousel } from "@/components/hero-carousel";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import Link from "next/link";

export default function HomePage() {
  const demo = useDemo();
  const published = demo.courses.filter((course) => course.status === "published");
  const whatsapp = demo.settings.whatsapp || brand.whatsappUrl;
  const showCommunity = !demo.viewer.under18;
  return (
    <>
      <HeroCarousel />
      <section className="wrap py-10">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Explore courses</h2>
          <div className="flex gap-3"><Link className="font-semibold text-link" href="/career-paths">Career paths</Link><Link className="font-semibold text-link" href="/catalogue">View all</Link></div>
        </div>
        <div className="grid-cards cols-5">
          {published.slice(0, 8).map((course) => (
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
      </section>
      {showCommunity ? (
        <section className="bg-navy py-8 text-white on-dark">
          <div className="wrap flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-white">Join the SkillKonnect community</h2>
            <a className="btn btn-on-dark" href={whatsapp}>{brand.whatsappLabel}</a>
          </div>
        </section>
      ) : null}
    </>
  );
}
