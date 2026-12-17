import { SignupForm } from "@/components/public-forms";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Sign up" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  return <SignupForm next={next} />;
}
