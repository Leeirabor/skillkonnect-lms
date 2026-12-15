import { CertificatePage } from "@/components/student";
import { certificates } from "@/data/mock-data";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Certificate" };
export function generateStaticParams() {
  return certificates.map((item) => ({ id: item.id }));
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CertificatePage id={id} />;
}
