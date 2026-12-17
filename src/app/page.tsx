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

      <section className="wrap py-12">
        <h2 className="text-3xl">Courses you can open today</h2>
        <p className="lede mt-2">Self-paced study is open. Cohort courses are not open yet.</p>
        <div className="grid-cards cols-3 mt-6">
          {published.map((course) => (
            <article key={course.slug} className="card flex flex-col gap-3">
              <img src={course.imageUrl ?? (course.slug.includes("cyber") ? "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=80" : "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80")} alt={course.title + " course"} className="h-44 w-full rounded-xl object-cover" loading="lazy" decoding="async" />
              <div className="flex flex-wrap gap-2">
                {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)}</span>}
                <span className="badge badge-muted">Self-paced</span>
              </div>
              <h3 className="text-xl">{course.title}</h3>
              <Link className="btn btn-primary mt-auto" href={`/courses/${course.slug}`}>
                View course
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap py-12">
        <h2 className="text-3xl">Ways to join</h2>
        <div className="grid-cards cols-3 mt-6">
          <article className="card">
            <h3>Free courses</h3>
            <p className="mt-2">Learn at no cost.</p>
          </article>
          <article className="card">
            <h3>Buy one course</h3>
            <p className="mt-2">Lifetime access. 70% goes to instructors and 30% to SkillKonnect.</p>
          </article>
          <article className="card">
            <h3>Subscribe</h3>
            <p className="mt-2">Monthly or annual access to eligible Leenkonnect courses.</p>
            <Link className="mt-3 inline-flex min-h-11 items-center font-semibold" href="/pricing">
              See prices
            </Link>
          </article>
        </div>
      </section>

      {showCommunity ? (
        <section className="bg-navy py-12 text-white on-dark">
          <div className="wrap grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-center">
            <div>
              <h2 className="text-3xl text-white">The community is on WhatsApp</h2>
            </div>
            <a className="btn btn-on-dark" href={whatsapp}>
              {brand.whatsappLabel}
            </a>
          </div>
        </section>
      ) : null}

      <section className="wrap py-12">
        <h2 className="text-3xl">Learner stories</h2>
        <p className="lede mt-2">Learner stories will appear here as courses are completed.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="btn btn-primary" href="/catalogue">
            Browse the catalogue
          </Link>
          <Link className="btn btn-secondary" href="/faq">
            Read refunds and the pass mark
          </Link>
        </div>
      </section>
    </>
  );
}
