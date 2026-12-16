import { SetupForm } from "@/components/compose";
import { hasAdmin } from "@/server/domain";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Set up" };

export default async function Page() {
  if (await hasAdmin()) redirect("/login");
  return <SetupForm />;
}
