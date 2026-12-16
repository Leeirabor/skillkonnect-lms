export async function POST() {
  return Response.json({ received: false, error: "This payment provider is disabled. Use Flutterwave checkout." }, { status: 410 });
}
