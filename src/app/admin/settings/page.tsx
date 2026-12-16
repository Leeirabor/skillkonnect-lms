import { SettingsPanel } from "@/components/staff";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <SettingsPanel />;
}
