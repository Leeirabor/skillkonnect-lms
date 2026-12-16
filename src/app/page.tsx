"use client";

import { brand } from "@/lib/copy";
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
      <section className="hero">
        <div className="wrap grid items-center gap-10 py-12 md:grid-cols-2 md:py-16">
          <div className="relative z-10">
            <p className="text-sm font-semibold tracking-wide text-white">A Leenkonnect company</p>
            <h1 className="mt-4 max-w-xl font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
              Build practical tech skills. Grow your future.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-white">
              Learn technology through practical, beginner-friendly courses designed to help you build real workplace skills.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="btn btn-on-dark" href="/catalogue">Explore courses</Link>
              <Link className="btn btn-on-dark-ghost" href="/signup">Get started</Link>
            </div>
          </div>
          <div className="relative">
            <img src={published.find((course) => course.imageUrl)?.imageUrl ?? "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85"} alt="Learner studying technology on a laptop" className="h-64 w-full rounded-2xl object-cover shadow-2xl md:h-96" />
            <div className="absolute -bottom-4 -left-3 rounded-xl bg-white px-4 py-3 font-semibold text-navy shadow-lg sm:left-4">Learn. Build. Grow.</div>
          </div>
        </div>
      </section>

      <section className="wrap py-12">
        <h2 className="text-3xl">Courses you can open today</h2>
        <p className="lede mt-2">Self-paced study is open. Cohort courses are not open yet.</p>
        <div className="grid-cards cols-3 mt-6">
          {published.map((course) => (
            <article key={course.slug} className="card flex flex-col gap-3">
              <img src={course.imageUrl ?? (course.slug.includes("cyber") ? "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=80" : "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80")} alt={course.title + " course"} className="h-44 w-full rounded-xl object-cover" />
              <div className="flex flex-wrap gap-2">
                {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)}</span>}
                <span className="badge badge-muted">Self-paced</span>
              </div>
              <h3 className="text-xl">{course.title}</h3>
              <p className="text-muted">{course.summary}</p>
              <p className="text-sm font-semibold">
                {course.level} · {course.duration}
              </p>
              <Link className="btn btn-primary mt-auto" href={`/courses/${course.slug}`}>
                View course
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-white py-12">
        <div className="wrap grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-3xl">Who it is for</h2>
            <ul className="bullets mt-4">
              <li>Complete beginners who want a way into technology.</li>
              <li>Graduates looking for entry-level technology work.</li>
              <li>People changing career, and young professionals who want practical skills.</li>
              <li>Instructors who want to teach, after their application is approved.</li>
            </ul>
            <p className="hint mt-4">Companies training staff are a later step.</p>
          </div>
          <div>
            <h2 className="text-3xl">How a lesson is taught</h2>
            <ol className="bullets mt-4" style={{ listStyle: "decimal" }}>
              <li>Why the idea matters at work.</li>
              <li>A demonstration, in writing or a short video.</li>
              <li>Guided practice with a lab guide.</li>
              <li>A task you complete on your own.</li>
              <li>A workplace scenario, then feedback.</li>
            </ol>
            <p className="hint mt-4">Language stays plain. Terms are explained before they are used. The aim is to think a problem through, not to memorise a script.</p>
          </div>
        </div>
      </section>

      <section className="wrap py-12">
        <h2 className="text-3xl">Ways to join</h2>
        <div className="grid-cards cols-3 mt-6">
          <article className="card">
            <h3>Free courses</h3>
            <p className="mt-2">Join with no payment. You keep access while the course stays published. Look for the Free badge in the catalogue.</p>
          </article>
          <article className="card">
            <h3>Buy one course</h3>
            <p className="mt-2">A purchase gives lifetime access, including if a subscription ends. Outside instructors receive 70%. SkillKonnect keeps 30%.</p>
          </article>
          <article className="card">
            <h3>Subscribe</h3>
            <p className="mt-2">Monthly or annual. Covers Leenkonnect’s own eligible courses only, not outside instructors. Cancel any time.</p>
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
              <p className="mt-3 text-lg text-white">Course discussions stay inside each course. The wider community is not another feed in the app.</p>
              <p className="mt-2 text-sm text-white">{brand.whatsappNote}</p>
            </div>
            <a className="btn btn-on-dark" href={whatsapp}>
              {brand.whatsappLabel}
            </a>
          </div>
        </section>
      ) : null}

      <section className="wrap py-12">
        <h2 className="text-3xl">Learner stories</h2>
        <p className="lede mt-2">Stories from learners will be published here after real courses finish. This site does not use invented testimonials, partner logos or claimed results.</p>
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
