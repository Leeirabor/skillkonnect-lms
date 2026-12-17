import { CheckEmail } from "@/components/public-forms";
import type { Metadata } from "next";
import { cookies } from "next/headers";

export const metadata: Metadata = { title: "Check your email" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  const jar = await cookies();
  const link = jar.get("sk_flash")?.value ?? "";
  const guardianLink = jar.get("sk_guardian")?.value ?? "";
  return <CheckEmail link={link} guardianLink={guardianLink} next={next} />;
}
