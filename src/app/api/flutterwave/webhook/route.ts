import { applyFlutterwaveEvent } from "@/server/domain";
import { apiError, apiSuccess } from "@/server/api-response";

export async function POST(request: Request) {
  const raw = await request.text();
  try {
    await applyFlutterwaveEvent(raw, request.headers.get("verif-hash"));
    return apiSuccess("Payment notification accepted.", { received: true });
  } catch (error) {
    return apiError(error, "The payment notice could not be accepted.");
  }
}
