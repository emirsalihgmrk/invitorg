import { verifyCheckoutWebhook } from "@/lib/iyzico";
import { confirmPaymentService } from "@/services/order";

// iyzico's server-to-server notification, set up in the merchant panel. It
// settles a payment even when the guest closes the page before the callback.
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const token = verifyCheckoutWebhook(body, request.headers.get("x-iyz-signature-v3"));
  if (!token) return new Response(null, { status: 401 });

  // When iyzico cannot be reached for the result, the service logs it and the
  // payment stays pending for a later confirmation, so this still answers 200.
  // Any other error answers 500 and iyzico retries.
  await confirmPaymentService(token);
  return new Response(null, { status: 200 });
}
