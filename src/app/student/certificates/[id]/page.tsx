import { CertificatePage } from "@/components/student";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Certificate" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CertificatePage id={id} />;
}
