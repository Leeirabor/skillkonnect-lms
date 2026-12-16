import { GuardianAdmin } from "@/components/guardians";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Guardian consent" };

export default function Page() {
  return <GuardianAdmin />;
}
