export type InstructorPayoutMode = "ledger" | "split";

function envFlag(name: string): string {
  return process.env[name]?.trim().toLowerCase() ?? "";
}

/** Paid checkout stays off until Flutterwave live verification and legal sign-off. */
export function paidCheckoutEnabled(): boolean {
  return envFlag("PAID_CHECKOUT_ENABLED") === "true";
}

/** Default is the approved 7-day admin bank-transfer ledger. */
export function instructorPayoutMode(): InstructorPayoutMode {
  return envFlag("INSTRUCTOR_PAYOUT_MODE") === "split" ? "split" : "ledger";
}

export function marketplaceApproved(): boolean {
  return envFlag("FLW_MARKETPLACE_APPROVED") === "true";
}

/** Automatic Flutterwave splits stay dormant unless both flags are on. */
export function splitCheckoutEnabled(): boolean {
  return instructorPayoutMode() === "split" && marketplaceApproved();
}

/** Live cohorts stay hidden until Phase 2. */
export function cohortsEnabled(): boolean {
  return envFlag("COHORTS_ENABLED") === "true";
}

export function flutterwaveTestMode(): boolean {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  return secret.startsWith("FLWSECK_TEST") || secret.includes("_TEST");
}
