import { Logo } from "@/components/logo";
import { brand, courses } from "@/data/mock-data";
import { naira } from "@/lib/format";
import Link from "next/link";

const published = courses.filter((course) => course.status === "published");

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <svg className="pointer-events-none absolute inset-y-0 right-0 h-full w-[70%]" viewBox="0 0 400 600" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="160,0 400,0 400,600 40,600" fill="#20BFA9" opacity="0.16" />
          <polygon points="250,0 400,0 400,600 120,600" fill="#20BFA9" opacity="0.28" />
        </svg>
        <div className="wrap relative grid gap-10 py-12 md:grid-cols-[1.15fr_0.85fr] md:py-20">
          <div>
            <p className="text-sm font-semibold tracking-wide text-white">A Leenkonnect company</p>
            <h1 className="mt-4 font-display text-5xl font-bold tracking-tight text-white sm:text-6xl">
              <span>Skill</span>
              <span style={{ color: "#20BFA9" }}>Konnect</span>
            </h1>
            <p className="mt-4 font-display text-3xl text-white">Learn. Build. Grow.</p>
            <p className="mt-2 text-xl text-white">Your pathway into technology.</p>
            <p className="mt-5 max-w-xl text-lg text-white">
              Practical technology courses for beginners in Nigeria. Study at your own pace, practise on workplace tasks, and keep a record of what you can do.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="btn btn-on-dark" href="/catalogue">
                Browse courses
              </Link>
              <Link className="btn btn-on-dark-ghost" href="/signup">
                Create a free account
              </Link>
            </div>
            <p className="mt-4 max-w-xl text-sm text-white">Many courses are free. Any naira price elsewhere on this prototype is an example, not a published fee.</p>
          </div>
          <div className="grid gap-3">
            {[
              ["Learn", "Short lessons in plain language, with a lab guide you can download. Video, when a lesson has one, stays at a low resolution."],
              ["Build", "Guided practice, then a task you do yourself: a ticket, a checklist or a workplace scenario."],
              ["Grow", "Feedback on your work. A certificate when you meet the pass mark. A portfolio of graded practical work."],
            ].map(([title, copy]) => (
              <article key={title} className="rounded-[14px] bg-white p-4 text-navy">
                <h2 className="text-xl">{title}</h2>
                <p className="mt-1">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap py-12">
        <h2 className="text-3xl">Courses you can open today</h2>
        <p className="lede mt-2">Self-paced study is the first release. Cohort places are marked as phase 2.</p>
        <div className="grid-cards cols-3 mt-6">
          {published.map((course) => (
            <article key={course.slug} className="card flex flex-col gap-3">
              <div className="flex h-16 items-center gap-3 rounded-[10px] bg-navy px-3 text-white">
                <Logo tone="inverse" compact />
                <span className="text-sm font-semibold">{course.category}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {course.priceNaira === 0 ? <span className="badge badge-free">Free</span> : <span className="badge badge-outline">{naira(course.priceNaira)} example</span>}
                {course.formats.includes("self_paced") ? <span className="badge badge-muted">Self-paced</span> : null}
                {course.formats.includes("cohort") ? <span className="badge badge-outline">Cohort · phase 2</span> : null}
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
            <p className="hint mt-4">Companies training staff are a later step. They are not part of this prototype.</p>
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
              See example prices
            </Link>
          </article>
        </div>
      </section>

      <section className="bg-navy py-12 text-white on-dark">
        <div className="wrap grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-center">
          <div>
            <h2 className="text-3xl text-white">The community is on WhatsApp</h2>
            <p className="mt-3 text-lg text-white">Course discussions stay inside each course. The wider community is not another feed in the app.</p>
            <p className="mt-2 text-sm text-white">{brand.whatsappNote}</p>
          </div>
          <a className="btn btn-on-dark" href={brand.whatsappUrl}>
            {brand.whatsappLabel}
          </a>
        </div>
      </section>

      <section className="wrap py-12">
        <h2 className="text-3xl">Learner stories</h2>
        <p className="lede mt-2">Stories from learners will be published here after real courses finish. This prototype does not use sample testimonials, partner logos or claimed results.</p>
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
