import { AuditLog } from "@/components/staff";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Audit log" };
export default function Page() { return <AuditLog />; }
