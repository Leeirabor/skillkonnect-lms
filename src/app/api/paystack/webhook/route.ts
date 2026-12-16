import { AppError, applyPaystackEvent } from "@/server/domain";

export async function POST(request: Request) {
  const raw = await request.text();
  try {
    await applyPaystackEvent(raw, request.headers.get("x-paystack-signature"));
    return Response.json({ received: true });
  } catch (error) {
    const message = error instanceof AppError ? error.message : "The payment notice could not be accepted.";
    return Response.json({ received: false, error: message }, { status: 400 });
  }
}
