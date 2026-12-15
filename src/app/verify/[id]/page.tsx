import { VerifyResult } from "@/components/public-forms";
import { certificates } from "@/data/mock-data";
import type { Metadata } from "next";

export function generateStaticParams() {
  return certificates.map((item) => ({ id: item.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Certificate ${id}` };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VerifyResult id={id} />;
}
