import { Catalogue } from "@/components/catalogue";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Courses" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  return (
    <div className="wrap py-8">
      <Catalogue key={q} initialQuery={q} />
    </div>
  );
}
