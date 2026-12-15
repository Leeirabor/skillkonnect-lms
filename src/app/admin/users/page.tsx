import { UserAdmin } from "@/components/staff";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Users" };
export default function Page() { return <UserAdmin />; }
