import { Catalogue } from "@/components/catalogue";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Courses" };

export default function Page() {
  return (
    <div className="wrap py-8 stack">
      <h1 className="text-3xl">Courses</h1>
      <p className="lede">Search, filter by category, and separate self-paced courses from cohorts. Free courses carry a Free badge and can be filtered on their own.</p>
      <Catalogue />
    </div>
  );
}
