import { createHmac, timingSafeEqual } from "node:crypto";

export function paymentsMode(): "paystack" | "simulated" {
  return process.env.PAYSTACK_SECRET_KEY?.trim() ? "paystack" : "simulated";
}

export function splitAmount(amountNaira: number, kind: "course" | "subscription"): { instructor: number; platform: number } {
  if (kind !== "course") return { instructor: 0, platform: amountNaira };
  const instructor = Math.round(amountNaira * 0.7);
  return { instructor, platform: amountNaira - instructor };
}

export function verifyPaystackSignature(raw: string, signature: string | null): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
  if (!secret || !signature) return false;
  const digest = createHmac("sha512", secret).update(raw).digest("hex");
  const left = Buffer.from(digest);
  const right = Buffer.from(signature);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function initializePaystack(input: {
  email: string;
  amountNaira: number;
  reference: string;
  callbackUrl: string;
  subaccount?: string;
  metadata: Record<string, string>;
}): Promise<string> {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
  const payload: Record<string, unknown> = {
    email: input.email,
    amount: input.amountNaira * 100,
    reference: input.reference,
    callback_url: input.callbackUrl,
    metadata: input.metadata,
  };
  if (input.subaccount) payload.subaccount = input.subaccount;
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = (await response.json()) as { status?: boolean; data?: { authorization_url?: string }; message?: string };
  if (!response.ok || !body.data?.authorization_url) throw new Error(body.message || "Paystack did not start the payment.");
  return body.data.authorization_url;
}

export async function refundPaystack(reference: string): Promise<void> {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
  if (!secret) return;
  const response = await fetch("https://api.paystack.co/refund", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ transaction: reference }),
  });
  if (!response.ok) throw new Error("Paystack did not accept the refund.");
}
