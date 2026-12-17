import Link from "next/link";
import type { Metadata } from "next";
import { loadPublishedLearningPaths } from "@/server/cohort-actions";

export const metadata: Metadata = { title: "Career paths" };

export default async function Page() {
  const paths = await loadPublishedLearningPaths();
  return (
    <main className="wrap py-8 stack-lg">
      <div className="stack">
        <h1 className="text-3xl font-bold">Explore career paths</h1>
        <p className="lede">Choose a direction and follow the courses in sequence.</p>
      </div>
      {paths.length ? <div className="grid-cards cols-3">
        {paths.map((path) => (
          <article key={path.id} className="card stack">
            <h2 className="text-xl font-bold">{path.title}</h2>
            <p className="text-sm text-muted">{path.skillLevel} · About {path.estimatedWeeks} weeks</p>
            <p>{path.description}</p>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              {path.courses.map((course, index) => (
                <li key={course.slug}><Link className="font-semibold text-link" href={"/courses/" + course.slug}>{index + 1}. {course.title}</Link></li>
              ))}
            </ol>
            <p className="text-sm text-muted">Goal: {path.careerGoal}</p>
          </article>
        ))}
      </div> : <p className="hint">Career paths will appear here as they are published.</p>}
      <Link className="btn btn-secondary self-start" href="/catalogue">Browse all courses</Link>
    </main>
  );
}
