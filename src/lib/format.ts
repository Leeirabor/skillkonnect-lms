/** Fixed clock so sample due dates and late penalties stay stable for review. */
export const PROTOTYPE_NOW = new Date("2026-12-15T12:00:00+01:00");

const DAY = 24 * 60 * 60 * 1000;

export function naira(amount: number): string {
  const formatted = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `₦${formatted}`;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(iso));
}

export function formatWhen(iso: string): string {
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(iso));
  return date;
}

export function daysLate(dueIso: string, at: Date = PROTOTYPE_NOW): number {
  const delta = at.getTime() - new Date(dueIso).getTime();
  if (delta <= 0) return 0;
  return Math.ceil(delta / DAY);
}

export function latePenalty(days: number): { accepted: boolean; percent: number } {
  if (days <= 0) return { accepted: true, percent: 0 };
  if (days > 3) return { accepted: false, percent: 0 };
  return { accepted: true, percent: days * 10 };
}

export function recordedGrade(raw: number, penaltyPercent: number): number {
  return Math.max(0, Math.round(raw * (1 - penaltyPercent / 100)));
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
