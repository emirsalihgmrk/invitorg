import { isCronRequest } from "@/lib/cron";
import { expireOrdersService } from "@/services/order";

// Set here rather than left to the plan's default, so it stays above the
// service's time budget (PAYMENT_RECONCILE_SECONDS plus one iyzico timeout).
// Next reads it statically, so it cannot be imported from constants.
export const maxDuration = 60;

// Scheduled in vercel.json. Reading the request headers also keeps this route
// from being prerendered.
export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response(null, { status: 401 });

  await expireOrdersService();
  return new Response(null, { status: 200 });
}
