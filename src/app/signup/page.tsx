import { SignupForm } from "@/components/public-forms";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Sign up" };
export default function Page() { return <SignupForm />; }
