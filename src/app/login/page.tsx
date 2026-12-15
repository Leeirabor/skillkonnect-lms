import { LoginForm } from "@/components/public-forms";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Log in" };
export default function Page() { return <LoginForm />; }
