import { VerifyResult } from "@/components/public-forms";
import { publicCertificate } from "@/server/domain";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Certificate" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await publicCertificate(decodeURIComponent(id));
  return <VerifyResult record={record} />;
}
