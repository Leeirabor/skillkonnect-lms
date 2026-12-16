"use client";

import { useEffect, useState } from "react";

const KEY = "sk_cookies";

function readChoice() {
  if (typeof document === "undefined") return "";
  const row = document.cookie.split("; ").find((item) => item.startsWith(`${KEY}=`));
  return row?.split("=")[1] ?? "";
}

export function CookieBanner() {
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    // The choice lives in document.cookie, which is unavailable while the page is rendered on the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(readChoice());
  }, []);

  if (choice === null || choice === "essential" || choice === "analytics") return null;

  function save(value: "essential" | "analytics") {
    document.cookie = `${KEY}=${value}; Max-Age=15552000; Path=/; SameSite=Lax`;
    setChoice(value);
  }

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white p-4 shadow-lg" role="dialog" aria-labelledby="cookie-title">
      <div className="wrap flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 id="cookie-title" className="text-lg">Cookies</h2>
          <p className="mt-1 text-sm">Essential cookies keep you signed in. They stay on. Analytics cookies stay off until you accept them. No analytics service is connected yet, so accepting does not send data anywhere.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => save("essential")}>
            Essential only
          </button>
          <button type="button" className="btn btn-primary" onClick={() => save("analytics")}>
            Accept analytics
          </button>
        </div>
      </div>
    </div>
  );
}
