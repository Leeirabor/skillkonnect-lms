"use client";

import { PriceNote } from "@/components/bits";
import { getCourse, plans, refunds, SPLIT } from "@/data/mock-data";
import { useDemo } from "@/lib/demo-store";
import { formatDate, naira } from "@/lib/format";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function Checkout({ kind, slug, plan }: { kind?: string; slug?: string; plan?: string }) {
  const demo = useDemo();
  const router = useRouter();
  const course = slug ? getCourse(slug) : undefined;
  const chosen = plans.find((item) => item.id === plan) ?? plans[0];
  const isSub = kind === "subscription";
  const amount = isSub ? chosen.priceNaira : course?.priceNaira ?? 0;
  const title = isSub ? `${chosen.name} subscription` : course?.title ?? "Choose what to pay for";

  if (!isSub && !course) {
    return (
      <div className="wrap py-8 stack">
        <h1 className="text-3xl">Checkout</h1>
        <p>Pick a paid example course, or a subscription. Free courses enrol without this page.</p>
        <Link className="btn btn-primary" href="/checkout?kind=course&slug=spreadsheets-for-support">
          Example course · {naira(1500)}
        </Link>
        <Link className="btn btn-secondary" href="/checkout?kind=subscription&plan=monthly">
          Monthly subscription
        </Link>
        <Link className="btn btn-secondary" href="/pricing">
          Compare plans
        </Link>
      </div>
    );
  }

  function pay(result: "success" | "fail") {
    const reference = demo.checkout({
      kind: isSub ? "subscription" : "course",
      result,
      slug: course?.slug,
      planId: isSub ? chosen.id : undefined,
    });
    router.push(result === "success" ? `/checkout/success?ref=${reference}` : `/checkout/failed?ref=${reference}`);
  }

  return (
    <div className="wrap py-8">
      <h1 className="text-3xl">Checkout</h1>
      <p className="lede mt-2">No card number is collected and no money moves. Paystack would take the payment in the real app.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="card stack">
          <h2>Order summary</h2>
          <p className="font-display text-2xl font-bold">{title}</p>
          <p className="text-2xl font-semibold">{naira(amount)}</p>
          <PriceNote />
          {isSub ? (
            <ul className="bullets">
              <li>Covers Leenkonnect’s own eligible courses only.</li>
              <li>Does not include outside instructors.</li>
              <li>Billed {chosen.interval}. Cancel any time to stop the next renewal.</li>
              <li>{refunds.subscription}</li>
            </ul>
          ) : (
            <ul className="bullets">
              <li>Lifetime access after a successful payment.</li>
              <li>Access remains if a subscription ends.</li>
              <li>
                Instructor share {SPLIT.instructorPercent}%. SkillKonnect {SPLIT.platformPercent}%. The split is not an extra charge.
              </li>
              <li>{refunds.selfPaced}</li>
            </ul>
          )}
          {isSub ? (
            <div className="flex flex-wrap gap-2">
              <Link className={`btn ${chosen.id === "monthly" ? "btn-primary" : "btn-secondary"}`} href="/checkout?kind=subscription&plan=monthly">
                Monthly
              </Link>
              <Link className={`btn ${chosen.id === "annual" ? "btn-primary" : "btn-secondary"}`} href="/checkout?kind=subscription&plan=annual">
                Annual
              </Link>
            </div>
          ) : null}
        </section>
        <section className="card stack">
          <h2>Simulated Paystack</h2>
          <p>Choose a result to preview. A failed or interrupted payment does not grant access.</p>
          <button type="button" className="btn btn-primary" onClick={() => pay("success")}>
            Simulate a successful payment
          </button>
          <button type="button" className="btn btn-danger" onClick={() => pay("fail")}>
            Simulate a failed payment
          </button>
          <p className="hint">Sample payer: {demo.profile.name}. Sample date: 15 Dec 2026.</p>
        </section>
      </div>
    </div>
  );
}

export function CheckoutResult({ ok, reference }: { ok: boolean; reference?: string }) {
  const demo = useDemo();
  const txn = demo.transactions.find((item) => item.reference === reference);
  return (
    <div className="wrap py-8 stack">
      <h1 className="text-3xl">{ok ? "Payment succeeded" : "Payment failed"}</h1>
      <div className={ok ? "notice" : "notice notice-bad"} role="status">
        {ok ? "Access has been recorded for this sample account." : "No enrolment was created. You can try the simulation again."}
      </div>
      {txn ? (
        <article className="card stack">
          <h2>Receipt preview</h2>
          <p>{txn.description}</p>
          <p>
            {naira(txn.amountNaira)} · {txn.status}
          </p>
          <p>Reference {txn.reference}</p>
          <p className="hint">{formatDate(txn.date)} · sample reference, not a live Paystack receipt</p>
          {ok && txn.kind === "course" ? <p>Lifetime access. {refunds.selfPaced}</p> : null}
          {ok && txn.kind === "subscription" ? <p>{refunds.subscription}</p> : null}
        </article>
      ) : (
        <p>That reference is not in this browser’s sample history. Run checkout again if you reset the demo.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {ok && txn?.courseSlug ? (
          <Link className="btn btn-primary" href={`/learn/${txn.courseSlug}`}>
            Start the course
          </Link>
        ) : null}
        {ok && txn?.kind === "subscription" ? (
          <Link className="btn btn-primary" href="/student/payments">
            View subscription
          </Link>
        ) : null}
        {!ok ? (
          <Link className="btn btn-primary" href={txn?.kind === "subscription" ? "/checkout?kind=subscription&plan=monthly" : `/checkout?kind=course&slug=${txn?.courseSlug ?? "spreadsheets-for-support"}`}>
            Try again
          </Link>
        ) : null}
        <Link className="btn btn-secondary" href="/student/payments">
          Payment history
        </Link>
      </div>
    </div>
  );
}
