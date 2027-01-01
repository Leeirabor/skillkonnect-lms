import { createHmac, timingSafeEqual } from "node:crypto";

export type PaymentProvider = "flutterwave";
export type PaymentMode = PaymentProvider | "simulated";

export function paymentsMode(): PaymentMode {
  const secret = process.env.FLW_SECRET_KEY?.trim();
  const webhookHash = process.env.FLW_SECRET_HASH?.trim();
  if (secret && webhookHash) return "flutterwave";
  return "simulated";
}

export function splitAmount(amountNaira: number, kind: "course" | "subscription"): { instructor: number; platform: number } {
  if (kind !== "course") return { instructor: 0, platform: amountNaira };
  const instructor = Math.round(amountNaira * 0.7);
  return { instructor, platform: amountNaira - instructor };
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyPaystackSignature(raw: string, signature: string | null): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
  if (!secret || !signature) return false;
  return safeEqual(createHmac("sha512", secret).update(raw).digest("hex"), signature);
}

export function verifyFlutterwaveSignature(signature: string | null): boolean {
  const secret = process.env.FLW_SECRET_HASH?.trim() ?? "";
  return Boolean(secret && signature && safeEqual(secret, signature));
}

export function verifyPayScrowSignature(raw: Buffer, timestamp: string | null, signature: string | null): boolean {
  const secret = process.env.PAYSCROW_WEBHOOK_SECRET?.trim() ?? "";
  if (!secret || !timestamp || !signature || !/^\d{1,12}$/.test(timestamp) || !/^sha256=[0-9a-f]{64}$/.test(signature)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const digest = createHmac("sha256", secret).update(timestamp + ".").update(raw).digest("hex");
  return safeEqual(digest, signature.slice(7));
}

export async function createFlutterwaveSubaccount(input: {
  bankCode: string;
  accountNumber: string;
  businessName: string;
  email: string;
  mobile: string;
}): Promise<string> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret) throw new Error("Flutterwave is not configured. Instructor payment splitting is unavailable.");
  const mobile = input.mobile.replace(/[^0-9+]/g, "");
  if (mobile.replace(/\D/g, "").length < 10) throw new Error("Add a valid mobile number to receive direct instructor settlements.");
  const response = await fetch("https://api.flutterwave.com/v3/subaccounts", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      account_bank: input.bankCode,
      account_number: input.accountNumber,
      business_name: input.businessName,
      business_email: input.email,
      business_contact: input.businessName,
      business_mobile: mobile,
      business_contact_mobile: mobile,
      country: "NG",
      split_type: "percentage",
      split_value: 0.3,
    }),
  });
  const body = await response.json() as { status?: string; data?: { subaccount_id?: string }; message?: string };
  if (!response.ok || body.status !== "success" || !body.data?.subaccount_id) {
    throw new Error(body.message || "Flutterwave could not register the instructor's settlement account.");
  }
  return body.data.subaccount_id;
}

export async function initializeFlutterwave(input: {
  email: string; amountNaira: number; reference: string; callbackUrl: string; name: string;
  subaccountId?: string; platformShareNaira?: number;
}): Promise<string> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret) throw new Error("Flutterwave test credentials are not configured.");
  if (input.subaccountId && (!Number.isSafeInteger(input.platformShareNaira) || !input.platformShareNaira || input.platformShareNaira <= 0 || input.platformShareNaira >= input.amountNaira)) {
    throw new Error("The Flutterwave split amount is invalid.");
  }
  const response = await fetch("https://api.flutterwave.com/v3/payments", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      tx_ref: input.reference,
      amount: input.amountNaira,
      currency: "NGN",
      redirect_url: input.callbackUrl,
      session_duration: 60,
      customer: { email: input.email, name: input.name },
      // Do not add Flutterwave fees to the hosted amount. SkillKonnect bears
      // collection charges; the learner pays only the course or plan price plus VAT.
      ...(input.subaccountId ? {
        subaccounts: [{
          id: input.subaccountId,
          transaction_charge_type: "flat",
          transaction_charge: input.platformShareNaira,
        }],
      } : {}),
      customizations: { title: "SkillKonnect", description: "Course or subscription payment" },
    }),
  });
  const body = await response.json() as { status?: string; data?: { link?: string }; message?: string };
  if (!response.ok || body.status !== "success" || !body.data?.link) throw new Error(body.message || "Flutterwave could not start the payment.");
  return body.data.link;
}

export async function verifyFlutterwaveTransaction(transactionId: string, reference: string, amountNaira: number): Promise<boolean> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret || !/^\d+$/.test(transactionId)) return false;
  const response = await fetch(`https://api.flutterwave.com/v3/transactions/${transactionId}/verify`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!response.ok) return false;
  const body = await response.json() as { status?: string; data?: { status?: string; tx_ref?: string; currency?: string; amount?: number; charged_amount?: number } };
  const data = body.data;
  const charged = data?.charged_amount == null ? Number(data?.amount) : Number(data.charged_amount);
  return body.status === "success" && data?.status === "successful" && data.tx_ref === reference &&
    data.currency === "NGN" && Number(data.amount) === amountNaira && charged === amountNaira;
}

export async function initializePayScrow(input: {
  reference: string; description: string; amountNaira: number; instructorShareNaira: number; customerName: string; customerEmail: string; customerPhone: string;
  merchantName: string; merchantEmail: string; merchantPhone: string; returnUrl: string; webhookUrl: string;
  merchantBankCode: string; merchantAccountNumber: string; merchantAccountName: string;
  platformBankCode: string; platformAccountNumber: string; platformAccountName: string;
}): Promise<{ url: string; transactionNumber: string }> {
  const key = process.env.PAYSCROW_BROKER_KEY?.trim() ?? "";
  if (!key) throw new Error("PayScrow Marketplace API key is not configured.");
  const brokerEmail = process.env.PAYSCROW_BROKER_EMAIL?.trim() ?? "";
  if (!brokerEmail || brokerEmail.toLowerCase() === input.customerEmail.toLowerCase() || brokerEmail.toLowerCase() === input.merchantEmail.toLowerCase()) {
    throw new Error("Configure a PayScrow broker email that is different from the learner and merchant emails.");
  }
  if (input.customerEmail.toLowerCase() === input.merchantEmail.toLowerCase()) throw new Error("The learner and merchant must have different email addresses for PayScrow.");
  const quoteUrl = new URL("https://api.payscrow.net/api/v3/marketplace/charges/calculate");
  quoteUrl.searchParams.set("currencyCode", "NGN");
  quoteUrl.searchParams.set("amount", String(input.amountNaira));
  quoteUrl.searchParams.set("merchantChargePercentage", "100");
  const quoteResponse = await fetch(quoteUrl, { headers: { BrokerApiKey: key } });
  const quote = await quoteResponse.json() as { success?: boolean; data?: { totalSettlementAmount?: number; grandTotalPayable?: number; merchantCharge?: number }; message?: string; errors?: string[] };
  if (!quoteResponse.ok || !quote.success || quote.data?.totalSettlementAmount == null || quote.data?.grandTotalPayable == null || quote.data?.merchantCharge == null) throw new Error(quote.message || quote.errors?.join(" ") || "PayScrow could not calculate escrow fees.");
  const settlement = Number(quote.data.totalSettlementAmount);
  // PayScrow applies its escrow fee before release. Split the actual net settlement,
  // not the gross checkout price, so the two beneficiaries receive exactly 30% / 70%.
  const platformShare = Math.round(settlement * 0.3 * 100) / 100;
  const merchantShare = Math.round((settlement - platformShare) * 100) / 100;
  if (platformShare <= 0 || merchantShare <= 0 || Math.abs(platformShare + merchantShare - settlement) > 0.01) {
    throw new Error("PayScrow's quoted settlement cannot be allocated using the agreed 30/70 split. No order was created.");
  }
  const response = await fetch("https://api.payscrow.net/api/v3/marketplace/transactions/start", {
    method: "POST",
    headers: { BrokerApiKey: key, "Content-Type": "application/json" },
    body: JSON.stringify({
      transactionReference: input.reference,
      merchantName: input.merchantName,
      merchantPhoneNo: input.merchantPhone,
      merchantEmailAddress: input.merchantEmail,
      customerName: input.customerName,
      customerEmailAddress: input.customerEmail,
      customerPhoneNo: input.customerPhone,
      currencyCode: "NGN",
      merchantChargePercentage: 100,
      settlementAccounts: [
        { bankCode: input.platformBankCode, accountNumber: input.platformAccountNumber, accountName: input.platformAccountName, amount: platformShare },
        { bankCode: input.merchantBankCode, accountNumber: input.merchantAccountNumber, accountName: input.merchantAccountName, amount: merchantShare },
      ],
      returnUrl: input.returnUrl,
      webhookNotificationUrl: input.webhookUrl,
      items: [{ name: input.description, description: input.description, quantity: 1, price: input.amountNaira }],
    }),
  });
  const body = await response.json() as { success?: boolean; data?: { paymentLink?: string; transactionNumber?: string }; message?: string; errors?: string[] };
  if (!response.ok || !body.success || !body.data?.paymentLink || !body.data.transactionNumber) {
    throw new Error(body.message || body.errors?.join(" ") || "PayScrow could not create the escrow order.");
  }
  return { url: body.data.paymentLink, transactionNumber: body.data.transactionNumber };
}

export async function verifyPayScrowStatus(transactionNumber: string): Promise<{ paid: boolean; inEscrow: boolean; inDispute: boolean }> {
  const key = process.env.PAYSCROW_BROKER_KEY?.trim() ?? "";
  if (!key) return { paid: false, inEscrow: false, inDispute: false };
  const response = await fetch(`https://api.payscrow.net/api/v3/marketplace/transactions/${encodeURIComponent(transactionNumber)}/status`, {
    headers: { BrokerApiKey: key },
  });
  if (!response.ok) return { paid: false, inEscrow: false, inDispute: false };
  const body = await response.json() as { data?: { status?: string; inEscrow?: boolean; inDispute?: boolean } };
  return { paid: body.data?.status === "Paid" || Boolean(body.data?.inEscrow), inEscrow: Boolean(body.data?.inEscrow), inDispute: Boolean(body.data?.inDispute) };
}

export async function initializePaystack(input: {
  email: string; amountNaira: number; reference: string; callbackUrl: string; subaccount?: string; metadata: Record<string, string>;
}): Promise<string> {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
  if (!secret) throw new Error("Paystack is not configured.");
  const payload: Record<string, unknown> = { email: input.email, amount: input.amountNaira * 100, reference: input.reference, callback_url: input.callbackUrl, metadata: input.metadata };
  if (input.subaccount) payload.subaccount = input.subaccount;
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST", headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const body = await response.json() as { status?: boolean; data?: { authorization_url?: string }; message?: string };
  if (!response.ok || !body.data?.authorization_url) throw new Error(body.message || "Paystack did not start the payment.");
  return body.data.authorization_url;
}

export async function refundPaystack(reference: string): Promise<void> {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
  if (!secret) return;
  const response = await fetch("https://api.paystack.co/refund", {
    method: "POST", headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify({ transaction: reference }),
  });
  if (!response.ok) throw new Error("Paystack did not accept the refund.");
}

export async function refundFlutterwave(transactionId: string, amountNaira: number): Promise<void> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret) throw new Error("Flutterwave is not configured. The refund cannot be sent.");
  if (!/^\d+$/.test(transactionId)) throw new Error("This payment has no Flutterwave transaction ID to refund.");
  const response = await fetch(`https://api.flutterwave.com/v3/transactions/${transactionId}/refund`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountNaira }),
  });
  const body = await response.json() as { status?: string; message?: string };
  if (!response.ok || body.status !== "success") {
    throw new Error(body.message || "Flutterwave did not accept the refund.");
  }
}
