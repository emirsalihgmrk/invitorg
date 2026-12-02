import { confirmPaymentService } from "@/services/order";

// iyzico returns the guest's browser here with a form POST carrying the token.
// The result itself is fetched from iyzico, never taken from this request.
export async function POST(request: Request) {
  const formData = await request.formData();
  const token = formData.get("token");
  const orderId = typeof token === "string" ? await confirmPaymentService(token) : null;
  // 303, so the browser follows with a GET, which also carries the session
  // cookie that this cross-site POST did not.
  return Response.redirect(new URL(orderId ? `/orders/${orderId}` : "/", request.url), 303);
}
