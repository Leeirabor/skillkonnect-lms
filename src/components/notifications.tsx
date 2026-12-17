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
        <div className="stack">
          {items.map((item) => (
            <article key={item.id} className={`card stack ${item.readAt ? "" : "border-2 border-[var(--brand)]"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg">{item.title}</h2>
                {!item.readAt ? <span className="badge badge-free">New</span> : <span className="badge badge-muted">Read</span>}
              </div>
              <p>{item.message}</p>
              <p className="hint">{new Date(item.createdAt).toLocaleString("en-NG")}</p>
              <Link href={item.href} className="btn btn-secondary self-start" onClick={async (event) => {
                event.preventDefault();
                if (!item.readAt) await demo.markNotificationRead(item.id);
                router.push(item.href);
              }}>Open</Link>
            </article>
          ))}
        </div>
      )}
    </Workspace>
  );
}
