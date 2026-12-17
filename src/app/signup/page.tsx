import { SignupForm } from "@/components/public-forms";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Sign up" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next = "", email = "" } = await searchParams;
  return <SignupForm next={next} email={email} />;
}
