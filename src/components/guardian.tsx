"use client";

import { guardianCheckoutAction, confirmGuardianAction } from "@/server/actions";
import { useDemo } from "@/lib/demo-store";
import { naira } from "@/lib/format";
import { vatOf } from "@/server/rules";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function GuardianConfirm() {
  const token = useSearchParams().get("token") ?? "";
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Confirm a learner</h1>
        <p>Confirming lets this learner enrol, take quizzes and submit work. You are not signed in as the learner. If you do nothing for 14 days, the account is deleted.</p>
        {message ? <p className={done ? "notice" : "notice notice-bad"} role="status">{message}</p> : null}
        {done ? null : (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !token}
            onClick={async () => {
              setBusy(true);
              const result = await confirmGuardianAction(token);
              setBusy(false);
              setDone(result.ok);
              setMessage(result.ok ? "The account is confirmed. You are not signed in as the learner." : result.error);
            }}
          >
            {busy ? "Please wait" : "Confirm this account"}
          </button>
        )}
      </div>
    </div>
  );
}

export function GuardianPay() {
  const params = useSearchParams();
  const demo = useDemo();
  const token = params.get("token") ?? "";
  const kind = params.get("kind") === "subscription" ? "subscription" : "course";
  const slug = params.get("slug") ?? "";
  const plan = params.get("plan") === "annual" ? "annual" : "monthly";
  const course = demo.getCourse(slug);
  const chosen = demo.plans.find((item) => item.id === plan) ?? demo.plans[0];
  const net = kind === "subscription" ? chosen?.priceNaira ?? 0 : course?.priceNaira ?? 0;
  const priced = vatOf(net, demo.settings.vatRate, demo.settings.vatEnabled);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const title = kind === "subscription" ? `${chosen?.name ?? "Subscription"} subscription` : course?.title ?? "Course";
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Pay as the guardian</h1>
        <p>This payment is for the learner’s account. You are not signed in as the learner. Full course access still waits until you confirm the account.</p>
        <p className="font-semibold">{title}</p>
        <p>Price {naira(priced.net)} · VAT {naira(priced.vat)} · Total {naira(priced.total)}</p>
        {message ? <p className="notice" role="status">{message}</p> : null}
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !token}
          onClick={async () => {
            setBusy(true);
            const result = await guardianCheckoutAction(token, { kind, slug, planId: kind === "subscription" ? plan : undefined });
            setBusy(false);
            if (!result.ok) {
              setMessage(result.error);
              return;
            }
            window.location.assign(result.url);
          }}
        >
          {busy ? "Please wait" : demo.paymentsMode === "flutterwave" ? "Continue to Flutterwave" : "Record a simulated payment"}
        </button>
      </div>
    </div>
  );
}
