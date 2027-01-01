"use client";

import { brand } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";

export function WhatsAppCommunityLink({ compact = false }: { compact?: boolean }) {
  const demo = useDemo();
  if (demo.viewer.under18) {
    return <p className="hint">The WhatsApp community is for learners aged 18 and over, and is hidden on accounts under 18.</p>;
  }
  const whatsapp = demo.settings.whatsapp || brand.whatsappUrl;
  return (
    <p className={compact ? "hint" : undefined}>
      <a className={compact ? "font-semibold text-link" : "btn btn-secondary"} href={whatsapp}>
        {brand.whatsappLabel} (18+)
      </a>
    </p>
  );
}
