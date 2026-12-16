"use client";

import { verifyEmailAction } from "@/server/actions";
import Link from "next/link";
import { useEffect, useState } from "react";

export function ConfirmEmail({ token }: { token: string }) {
  const [message, setMessage] = useState("Confirming your email.");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let live = true;
    verifyEmailAction(token).then((result) => {
      if (!live) return;
      setOk(result.ok);
      setMessage(result.ok ? "Your email is confirmed. You can enrol and start learning." : result.error);
    });
    return () => {
      live = false;
    };
  }, [token]);

  return (
    <div className="wrap py-8 stack">
      <h1 className="text-3xl">{ok ? "Email confirmed" : "Confirm email"}</h1>
      <p role="status">{message}</p>
      {ok ? (
        <Link className="btn btn-primary" href="/catalogue">
          Browse courses
        </Link>
      ) : null}
    </div>
  );
}
