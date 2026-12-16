import { PRICE_NOTE } from "@/lib/copy";
import { cx } from "@/lib/format";
import Link from "next/link";
import type { ReactNode } from "react";

export function PriceNote() {
  return <p className="hint">{PRICE_NOTE}</p>;
}

export function CohortBanner() {
  return (
    <div className="notice">
      <p className="font-display text-lg font-bold">Cohort courses are not open yet</p>
      <p className="mt-1">Self-paced study is available now. A later release will add one live cohort per course.</p>
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm font-semibold">
        <span>Lesson progress</span>
        <span>{value}%</span>
      </div>
      <div className="track" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label="Lesson progress">
        <span style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="bullets">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function Locked({ title, body, href, action }: { title: string; body: string; href: string; action: string }) {
  return (
    <div className="card stack">
      <h2>{title}</h2>
      <p>{body}</p>
      <Link className="btn btn-primary" href={href}>
        {action}
      </Link>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
      {error ? (
        <span className="error" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export function choiceClass(active: boolean) {
  return cx("choice", active && "is-active");
}
