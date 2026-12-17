import { apiFailure } from "@/server/api-response";

export async function POST() {
  return apiFailure(
    "This payment provider is disabled. Use Flutterwave checkout.",
    "PAYMENT_PROVIDER_DISABLED",
    410,
  );
}
