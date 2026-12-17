"use client";

import { Workspace } from "@/components/shell";
import { useDemo } from "@/lib/demo-store";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function NotificationPage() {
  const demo = useDemo();
  const router = useRouter();
  const items = demo.notifications ?? [];
  return (
    <Workspace title="Notifications" lede="Updates about your account, courses and activity.">
      {items.length === 0 ? <div className="card"><p>You are all caught up. New activity will appear here.</p></div> : (
        <div className="stack gap-2">
          {items.map((item) => (
            <article key={item.id} className={`card !gap-2 p-3 ${item.readAt ? "" : "border-l-4 border-l-[var(--brand)]"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{item.title}</h2>
                {!item.readAt ? <span className="badge badge-free">New</span> : <span className="badge badge-muted">Read</span>}
              </div>
              <p className="text-sm">{item.message}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="hint text-xs">{new Date(item.createdAt).toLocaleString("en-NG")}</p>
                <Link href={item.href} className="text-sm font-semibold text-link" onClick={async (event) => {
                  event.preventDefault();
                  if (!item.readAt) await demo.markNotificationRead(item.id);
                  router.push(item.href);
                }}>Open →</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </Workspace>
  );
}
