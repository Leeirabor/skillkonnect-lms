import { PASS_MARK } from "@/lib/copy";

const DAY = 24 * 60 * 60 * 1000;

export function daysLate(dueIso: string | null, at: Date): number {
  if (!dueIso) return 0;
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

export type Choice = { id: string; text: string };

export type QuizQuestion = {
  id: string;
  kind: "multiple_choice" | "true_false";
  prompt: string;
  choices: Choice[];
  correctId: string;
  explanation: string;
};

export function scoreQuiz(questions: QuizQuestion[], answers: Record<string, string>, passMark = PASS_MARK) {
  const correct = questions.filter((question) => answers[question.id] === question.correctId).length;
  const total = questions.length;
  const scorePercent = total === 0 ? 0 : Math.round((correct / total) * 100);
  return { correct, total, scorePercent, passed: scorePercent >= passMark };
}

export function publicQuestions(questions: QuizQuestion[]): Array<Omit<QuizQuestion, "correctId" | "explanation">> {
  return questions.map((question) => ({ id: question.id, kind: question.kind, prompt: question.prompt, choices: question.choices }));
}

export function refundDecision(input: {
  kind: "course" | "subscription" | "free_enrolment";
  paidAt: Date;
  now: Date;
  progressPercent: number;
  hasCertificate: boolean;
  billingError?: boolean;
}): { ok: boolean; reason: string } {
  if (input.kind === "free_enrolment") return { ok: false, reason: "A free enrolment has no payment to refund." };
  if (input.kind === "subscription") {
    if (input.billingError) return { ok: true, reason: "Billing error." };
    return { ok: false, reason: "A subscription period that has started is not refunded, except for a billing error." };
  }
  const within = input.now.getTime() - input.paidAt.getTime() <= 7 * DAY;
  if (!within) return { ok: false, reason: "The 7-day refund window has passed." };
  if (input.progressPercent >= 20) return { ok: false, reason: "The course is already 20% complete or more." };
  if (input.hasCertificate) return { ok: false, reason: "A certificate has already been issued." };
  return { ok: true, reason: "Within 7 days, under 20% complete, and no certificate. The refund is the full amount paid, including VAT." };
}

export function dueFromEnrolment(startedOn: string, dueDays: number | null): string | null {
  if (dueDays == null) return null;
  const start = new Date(startedOn);
  start.setUTCDate(start.getUTCDate() + dueDays);
  return start.toISOString();
}

export function ageYears(dateOfBirth: string, now: Date): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null;
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  if (!year || !month || !day) return null;
  const born = new Date(Date.UTC(year, month - 1, day));
  if (born.getUTCFullYear() !== year || born.getUTCMonth() !== month - 1 || born.getUTCDate() !== day) return null;
  if (born.getTime() > now.getTime()) return null;
  let age = now.getUTCFullYear() - year;
  const beforeBirthday = now.getUTCMonth() < month - 1 || (now.getUTCMonth() === month - 1 && now.getUTCDate() < day);
  if (beforeBirthday) age -= 1;
  return age;
}

export function vatOf(netNaira: number, ratePercent: number, enabled: boolean): { net: number; vat: number; total: number } {
  if (!enabled || netNaira <= 0 || ratePercent <= 0) return { net: netNaira, vat: 0, total: netNaira };
  const vat = Math.round((netNaira * ratePercent) / 100);
  return { net: netNaira, vat, total: netNaira + vat };
}

export type AttemptStamp = { passed: boolean; scorePercent: number; createdAt: string };

export function quizAllowance(input: { attempts: AttemptStamp[]; lockedUntil: string | null; now: Date; limit: number }): {
  locked: boolean;
  lockedUntil: string | null;
  used: number;
  remaining: number;
  best: number;
  bestPassed: boolean;
  shouldLock: boolean;
} {
  const limit = Math.max(1, Math.floor(input.limit));
  const best = input.attempts.reduce(
    (current, item) => ({ score: Math.max(current.score, item.scorePercent), passed: current.passed || item.passed }),
    { score: 0, passed: false },
  );
  const lockEnd = input.lockedUntil ? new Date(input.lockedUntil) : null;
  if (lockEnd && lockEnd.getTime() > input.now.getTime()) {
    return { locked: true, lockedUntil: lockEnd.toISOString(), used: limit, remaining: 0, best: best.score, bestPassed: best.passed, shouldLock: false };
  }
  const start = lockEnd ? lockEnd.getTime() : 0;
  const window = input.attempts.filter((item) => new Date(item.createdAt).getTime() > start);
  const used = window.length;
  const failures = window.filter((item) => !item.passed).length;
  return {
    locked: false,
    lockedUntil: null,
    used,
    remaining: Math.max(0, limit - used),
    best: best.score,
    bestPassed: best.passed,
    shouldLock: used >= limit && failures >= limit,
  };
}

export function priceBand(owner: "leenkonnect" | "instructor", price: number, admin: boolean): string | null {
  if (!Number.isInteger(price) || price < 0) return "Enter a whole naira amount.";
  if (admin) return null;
  if (owner === "instructor" && price !== 0 && (price < 5000 || price > 15000)) {
    return "Outside-instructor courses are priced from ₦5,000 to ₦15,000.";
  }
  return null;
}
