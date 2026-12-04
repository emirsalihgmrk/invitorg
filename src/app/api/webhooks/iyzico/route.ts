import { verifyCheckoutWebhook } from "@/lib/iyzico";
import { confirmPaymentService } from "@/services/order";

// iyzico's server-to-server notification, set up in the merchant panel. It
// settles a payment even when the guest closes the page before the callback.
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const token = verifyCheckoutWebhook(body, request.headers.get("x-iyz-signature-v3"));
  if (!token) return new Response(null, { status: 401 });

  // Anything but a 2xx makes iyzico send it again, every 15 minutes, at most 3
  // times: the only retry a payment gets when iyzico could not be reached for
  // the result, as nothing else checks payments later. An unknown token
  // answers 200, so it is not sent again.
  const confirmation = await confirmPaymentService(token);
  return new Response(null, { status: confirmation && !confirmation.isSettled ? 500 : 200 });
}
