import { AppError, applyPayScrowEvent } from "@/server/domain";

export async function POST(request: Request) {
  const raw = Buffer.from(await request.arrayBuffer());
  try {
    await applyPayScrowEvent(raw, request.headers.get("x-payscrow-timestamp"), request.headers.get("x-payscrow-signature"));
    return new Response(null, { status: 204 });
  } catch (error) {
    const message = error instanceof AppError ? error.message : "The payment notice could not be accepted.";
    return Response.json({ received: false, error: message }, { status: 400 });
  }
}
