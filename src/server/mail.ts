import { asActor, sql } from "@/lib/db";
import { nid } from "@/server/auth";

const service = { id: "", role: "service" };

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendEmail(input: { to: string; subject: string; text: string }): Promise<{ sent: boolean }> {
  const key = process.env.RESEND_API_KEY?.trim() ?? "";
  const from = process.env.RESEND_FROM?.trim() || "SkillKonnect <onboarding@resend.dev>";
  let status = "logged";
  if (key) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, text: input.text }),
    });
    status = response.ok ? "sent" : "failed";
    if (!response.ok) console.error("[email] Resend refused the message", response.status);
  } else {
    console.log(`[email] ${input.subject} → ${input.to}\n${input.text}`);
  }
  await asActor(service, () =>
    sql("insert into email_log (id, to_addr, subject, body, status) values ($1, $2, $3, $4, $5)", [nid(), input.to, input.subject, input.text, status]),
  );
  return { sent: status === "sent" };
}
