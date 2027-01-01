"use client";

import { PriceNote } from "@/components/bits";
import { refunds, SPLIT } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { formatDate, naira } from "@/lib/format";
import { vatOf } from "@/server/rules";
import { PriceBreakdown } from "@/components/public-forms";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function Checkout({ kind, slug, plan }: { kind?: string; slug?: string; plan?: string }) {
  const demo = useDemo();
  const router = useRouter();
  const course = slug ? demo.getCourse(slug) : undefined;
  const chosen = demo.plans.find((item) => item.id === plan) ?? demo.plans[0];
  const isSub = kind === "subscription";
  const amount = isSub ? chosen?.priceNaira ?? 0 : course?.priceNaira ?? 0;
  const title = isSub ? `${chosen?.name ?? "Subscription"} subscription` : course?.title ?? "Choose what to pay for";
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
    const simulated = demo.paymentsMode === "simulated";
  const waiting = demo.viewer.gate === "pending";
  const returnTo = isSub ? "/checkout?kind=subscription&plan=" + (chosen?.id ?? "monthly") : "/checkout?kind=course&slug=" + (slug ?? "");
  useEffect(() => {
    if (!demo.signedIn) router.replace("/login?next=" + encodeURIComponent(returnTo));
  }, [demo.signedIn, returnTo, router]);

  if (!demo.signedIn) {
    return <div className="wrap py-8 stack"><h1 className="text-2xl">Sign in to continue</h1><p>We’ll return you to checkout after sign-in.</p><Link className="btn btn-primary self-start" href={"/login?next=" + encodeURIComponent(returnTo)}>Sign in</Link><Link className="font-semibold text-link" href={"/signup?next=" + encodeURIComponent(returnTo)}>Create account</Link></div>;
  }

  if (!demo.paidCheckoutEnabled) {
    return (
      <div className="wrap py-8 stack">
        <h1 className="text-3xl">Paid checkout is closed</h1>
        <p>Free courses remain open. Paid courses and subscriptions will open after Flutterwave live verification and legal sign-off.</p>
        <Link className="btn btn-primary" href="/catalogue">Browse courses</Link>
      </div>
    );
  }

  if (!isSub && !course) {
    return (
      <div className="wrap py-8 stack">
        <h1 className="text-3xl">Checkout</h1>
        <p>Choose a paid course from the catalogue, or a subscription. Free courses enrol without this page.</p>
        <Link className="btn btn-primary" href="/catalogue">
          Browse courses
        </Link>
        <Link className="btn btn-secondary" href="/pricing">
          Compare plans
        </Link>
      </div>
    );
  }

  async function pay() {
    setBusy(true);
    setError("");
    setNotice("");
    if (waiting) {
      const asked = await demo.requestGuardianPay(isSub ? "subscription" : "course", course?.slug ?? "", isSub ? (chosen?.id === "annual" ? "annual" : "monthly") : "");
      setBusy(false);
      if (!asked.ok) setError(asked.error);
      else setNotice(asked.url ? `Give this payment link to the guardian: ${asked.url}` : "A payment link has been emailed to the guardian.");
      return;
    }
    const result = await demo.checkout({
      kind: isSub ? "subscription" : "course",
      slug: course?.slug,
      planId: isSub ? (chosen?.id === "annual" ? "annual" : "monthly") : undefined,
      provider: "flutterwave",
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    window.location.assign(result.url);
  }

  return (
    <div className="wrap py-8">
      <h1 className="text-3xl">Checkout</h1>
      <p className="lede mt-2">
        {simulated
          ? "Simulated payment. No card number is collected and no money moves. A successful simulation records the enrolment so you can keep testing."
          : "Choose a payment provider. Your payment is verified by the provider before course access is granted."}
      </p>
      {simulated ? <p className="notice mt-4">No payment provider credentials are configured. Live checkout is unavailable.</p> : null}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="card stack">
          <h2>Order summary</h2>
          <p className="font-display text-2xl font-bold">{title}</p>
          <p className="text-2xl font-semibold">{naira(vatOf(amount, demo.settings.vatRate, demo.settings.vatEnabled).total)}</p>
          <PriceBreakdown net={amount} />
          <PriceNote />
          {isSub ? (
            <ul className="bullets">
              <li>Covers Leenkonnect’s own eligible courses only.</li>
              <li>Does not include outside instructors.</li>
              <li>Each period is one payment. Cancel any time to stop the next renewal. It does not renew automatically.</li>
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
              <Link className={`btn ${chosen?.id === "monthly" ? "btn-primary" : "btn-secondary"}`} href="/checkout?kind=subscription&plan=monthly">
                Monthly · {naira(demo.plans[0]?.priceNaira ?? 0)}
              </Link>
              <Link className={`btn ${chosen?.id === "annual" ? "btn-primary" : "btn-secondary"}`} href="/checkout?kind=subscription&plan=annual">
                Annual · {naira(demo.plans[1]?.priceNaira ?? 0)}
              </Link>
            </div>
          ) : null}
        </section>
        <section className="card stack">
          <h2>Payment method</h2>
          <p className="hint">Secure payment through Flutterwave. Your payment is verified before course access is granted.</p>
          {!demo.signedIn ? <p>Log in before you pay.</p> : <p>Paying as {demo.profile.name}.</p>}
          {notice ? <p className="notice" role="status">{notice}</p> : null}
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="button" className="btn btn-primary" disabled={busy || !demo.signedIn || simulated} onClick={() => void pay()}>
            {busy ? "Please wait" : waiting ? "Email a payment link to my guardian" : simulated ? "Payments unavailable" : "Continue to Flutterwave"}
          </button>
          <Link className="btn btn-secondary" href="/catalogue">
            Back
          </Link>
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
      <h1 className="text-3xl">{ok ? "Payment succeeded" : "Payment did not complete"}</h1>
      <div className={ok ? "notice" : "notice notice-bad"} role="status">
        {ok
          ? txn?.mode === "simulated"
            ? "This was a simulated payment. No money moved. Access is recorded."
            : "Payment received. Access is recorded."
          : "No enrolment was created."}
      </div>
      {txn ? (
        <article className="card stack">
          <h2>Receipt</h2>
          <p>{txn.description}</p>
          <p>Price {naira(txn.netNaira)} · VAT {naira(txn.vatNaira)} · Total {naira(txn.amountNaira)} · {txn.status}</p>
          <p>A refund, when one is due, returns this total, including VAT.</p>
          <p>Reference {txn.reference}</p>
          <p className="hint">{formatDate(txn.date)}</p>
          {ok && txn.kind === "course" ? <p>Lifetime access. {refunds.selfPaced}</p> : null}
          {ok && txn.kind === "subscription" ? <p>{refunds.subscription}</p> : null}
        </article>
      ) : reference ? (
        <p>That reference is not on this account yet. Refresh if the payment has just completed.</p>
      ) : (
        <p>Open this page from checkout so the receipt can be matched.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {ok && txn?.courseSlug ? (
          <Link className="btn btn-primary" href={`/learn/${txn.courseSlug}`}>
            Start the course
          </Link>
        ) : null}
        {ok && txn?.kind === "subscription" ? (
          <Link className="btn btn-primary" href="/catalogue">
            Browse included courses
          </Link>
        ) : null}
        <Link className="btn btn-secondary" href="/student/payments">
          Payment history
        </Link>
      </div>
    </div>
  );
}
