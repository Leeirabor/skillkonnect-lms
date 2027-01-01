import { CommunityHub } from "@/components/learner-growth";
import { WhatsAppCommunityLink } from "@/components/whatsapp-community";
import { requireRole } from "@/server/route-guard";
import { loadCommunityHub } from "@/server/cohort-actions";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Learner community" };
export default async function Page() { await requireRole(["student"]); const data=await loadCommunityHub(); return <main className="wrap py-8"><div className="stack"><h1 className="font-display text-3xl">Learner community</h1><p className="hint">Connect with other learners, ask questions and share progress. Keep discussions respectful and do not post personal or sensitive information.</p><WhatsAppCommunityLink /><CommunityHub data={data}/></div></main>; }
