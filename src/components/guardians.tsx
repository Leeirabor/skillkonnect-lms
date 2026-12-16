"use client";

import { Workspace } from "@/components/shell";
import { useDemo } from "@/lib/demo-store";
import { formatDate } from "@/lib/format";
import { useState } from "react";

export function GuardianAdmin() {
  const demo = useDemo();
  const [note, setNote] = useState("");
  return (
    <Workspace title="Guardian consent" lede="Consent records for learners aged 13 to 17. Revoking consent limits the account again. The note is kept for administrators.">
      <ul className="stack">
        {demo.consents.map((item) => (
          <li key={item.id} className="card stack">
            <h2>{item.learnerName}</h2>
            <p>{item.learnerEmail}</p>
            <p>
              {item.guardianName} · {item.relationship} · {item.guardianEmail} · {item.guardianPhone}
            </p>
            <p className="hint">
              Consent recorded {formatDate(item.consentedAt)}
              {item.consentIp ? ` · ${item.consentIp}` : ""}
            </p>
            <p>{item.confirmedAt ? `Confirmed ${formatDate(item.confirmedAt)}` : "Waiting for the guardian. Unconfirmed accounts are deleted after 14 days."}</p>
            {item.revokedAt ? <p>Consent revoked {formatDate(item.revokedAt)}.</p> : null}
            {item.confirmedAt && !item.revokedAt ? (
              <form
                className="stack"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  const result = await demo.revokeConsent(item.id, String(data.get("note") ?? ""));
                  setNote(result.ok ? "Consent revoked." : result.error);
                }}
              >
                <label className="field">
                  <span>Note</span>
                  <input name="note" required />
                </label>
                <button className="btn btn-secondary" type="submit">
                  Revoke consent
                </button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
      {demo.consents.length === 0 ? <p>No guardian records yet.</p> : null}
      {note ? <p role="status">{note}</p> : null}
    </Workspace>
  );
}
